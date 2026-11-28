#!/usr/bin/env python3
"""
feedpull - 把 RSS/Atom 订阅拉成结构化数据，并按天/周/月生成摘要。

用法示例:
    uv run feedpull.py --period day
    uv run feedpull.py --period week --all
    uv run feedpull.py --only Phoronix,LWN.net --limit 1 --no-body

输出:
    out/items-YYYY-MM-DD.jsonl   每条一行，含 title / body / summary / 元数据
    out/digest-<period>-YYYY-MM-DD.md   Markdown 摘要（标题 + 正文节选）
"""

from __future__ import annotations

import argparse
import hashlib
import json
import random
import re
import sys
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlparse

import feedparser
import trafilatura

ROOT = Path(__file__).resolve().parent
STATE_PATH = ROOT / "state.json"
MIN_INTERVAL_PER_HOST = 1.0  # 秒，同一域名两次请求的最小间隔
BODY_MAX_CHARS = 50000  # 正文上限，防止抽到整页导航/评论
UA = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/126.0 Safari/537.36 feedpull/0.1"
)
SHORT_UA = "Mozilla/5.0"

PERIOD_DAYS = {"day": 1, "week": 7, "month": 30, "quarter": 90}

_lock = threading.Lock()
_host_last: dict[str, float] = {}


# ---------------------------------------------------------------- helpers

def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def log(msg: str) -> None:
    print(msg, file=sys.stderr, flush=True)


def throttle(url: str) -> None:
    """限制同一 host 的请求频率，避免打崩站点。"""
    host = urlparse(url).netloc
    while True:
        with _lock:
            now = time.monotonic()
            last = _host_last.get(host, 0.0)
            if now - last >= MIN_INTERVAL_PER_HOST:
                _host_last[host] = now
                return
            wait = MIN_INTERVAL_PER_HOST - (now - last)
        time.sleep(wait)


def http_get(url: str, timeout: int, retries: int = 2, ua: str | None = None) -> str | None:
    """抓页面，返回解码后的文本。失败返回 None。

    部分站点(9to5Linux / It's FOSS 等)的 WAF 只放行最简 UA，403 时自动降级重试。
    """
    candidates = [ua or UA]
    if candidates[0] != SHORT_UA:
        candidates.append(SHORT_UA)

    for agent in candidates:
        for attempt in range(retries + 1):
            throttle(url)
            req = urllib.request.Request(
                url,
                headers={
                    "User-Agent": agent,
                    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                    "Accept-Language": "en-US,en;q=0.9,zh-CN;q=0.8",
                    "Accept-Encoding": "identity",
                },
            )
            try:
                with urllib.request.urlopen(req, timeout=timeout) as resp:
                    raw = resp.read()
                    charset = resp.headers.get_content_charset() or "utf-8"
                try:
                    return raw.decode(charset, errors="replace")
                except LookupError:
                    return raw.decode("utf-8", errors="replace")
            except urllib.error.HTTPError as e:
                if e.code == 403:
                    break  # 换 UA 重试
                if e.code in (429, 500, 502, 503, 504) and attempt < retries:
                    time.sleep(2**attempt + random.random())
                    continue
                return None
            except (urllib.error.URLError, TimeoutError, OSError):
                if attempt < retries:
                    time.sleep(1.5 * (attempt + 1) + random.random())
                    continue
                return None
    return None


def strip_html(s: str | None) -> str:
    if not s:
        return ""
    try:
        return (trafilatura.html2txt(s) or "").strip()
    except Exception:
        return re.sub(r"<[^>]+>", " ", s).strip()


def entry_dt(entry) -> datetime | None:
    for key in ("published_parsed", "updated_parsed", "created_parsed"):
        st = entry.get(key)
        if st:
            try:
                return datetime(*st[:6], tzinfo=timezone.utc)
            except Exception:
                pass
    return None


def strip_leading_title(body: str, title: str) -> str:
    """正文抽取常把页面 <h1> 带进来，去掉开头重复的标题。"""
    if not body or not title:
        return body
    cleaned = re.sub(r"^\s*" + re.escape(title.strip()) + r"\s*", "", body,
                     count=1, flags=re.IGNORECASE)
    return cleaned.strip() or body


def extract_body(html: str, url: str) -> str:
    try:
        text = trafilatura.extract(
            html,
            url=url,
            include_comments=False,
            include_tables=True,
            favor_precision=True,
            deduplicate=True,
        )
    except Exception:
        text = None
    return (text or "").strip()


def item_key(feed_url: str, entry) -> str:
    ident = entry.get("id") or entry.get("link") or entry.get("title") or ""
    return hashlib.sha1(f"{feed_url}|{ident}".encode("utf-8")).hexdigest()


# ---------------------------------------------------------------- state

def load_state() -> dict:
    if STATE_PATH.exists():
        try:
            return json.loads(STATE_PATH.read_text("utf-8"))
        except Exception:
            log(f"! state.json 损坏，忽略: {STATE_PATH}")
    return {"version": 1, "last_run": None, "seen": {}}


def save_state(state: dict) -> None:
    seen = state.get("seen", {})
    if len(seen) > 30000:
        newest = sorted(seen.items(), key=lambda kv: kv[1], reverse=True)[:30000]
        state["seen"] = dict(newest)
    state["last_run"] = now_utc().isoformat(timespec="seconds")
    tmp = STATE_PATH.with_suffix(".tmp")
    tmp.write_text(json.dumps(state, ensure_ascii=False), "utf-8")
    tmp.replace(STATE_PATH)


# ---------------------------------------------------------------- fetching

def fetch_feed(feed: dict, start: datetime, end: datetime, cfg: dict,
               body_enabled: bool, max_articles: int,
               state: dict, ignore_state: bool) -> tuple[dict, list[dict], str | None]:
    """返回 (feed, items, error)。"""
    name, url = feed["name"], feed["url"]
    timeout = cfg["timeout"]

    raw = http_get(url, timeout, ua=feed.get("ua"))
    if raw is None:
        return feed, [], "抓取失败"

    parsed = feedparser.parse(raw)
    entries = parsed.get("entries") or []
    if not entries:
        return feed, [], f"没有条目 (bozo={parsed.get('bozo', 0)})"

    seen = state.setdefault("seen", {})
    picked: list[tuple] = []
    for entry in entries:
        dt = entry_dt(entry)
        if dt is not None and not (start <= dt <= end):
            continue
        key = item_key(url, entry)
        if not ignore_state and key in seen:
            continue
        picked.append((entry, dt, key))

    # 新条目里取最近的 max_articles 篇抓正文
    picked.sort(key=lambda t: t[1] or end, reverse=True)
    picked = picked[:max_articles]

    items: list[dict] = []
    for entry, dt, key in picked:
        link = entry.get("link") or ""
        content_html = ""
        if entry.get("content"):
            content_html = entry["content"][0].get("value") or ""
        summary = strip_html(entry.get("summary") or content_html)
        body = ""
        if body_enabled and link:
            page = http_get(link, timeout, ua=feed.get("ua"))
            if page:
                body = extract_body(page, link)
        if not body:
            body = strip_html(content_html) or summary
        body = strip_leading_title(body, (entry.get("title") or "").strip())
        if len(body) > BODY_MAX_CHARS:
            body = body[:BODY_MAX_CHARS].rstrip() + "\n…[truncated]"

        items.append(
            {
                "feed": name,
                "feed_url": url,
                "tags": feed.get("tags", []),
                "title": (entry.get("title") or "").strip(),
                "link": link,
                "published": dt.isoformat(timespec="minutes") if dt else None,
                "author": (entry.get("author") or "").strip() or None,
                "summary": summary[:1000],
                "body": body,
                "body_chars": len(body),
                "fetched_at": now_utc().isoformat(timespec="seconds"),
                "key": key,
            }
        )
        seen[key] = items[-1]["fetched_at"]

    return feed, items, None


# ---------------------------------------------------------------- output

def write_items(items: list[dict], out_dir: Path, day: str) -> Path:
    path = out_dir / f"items-{day}.jsonl"
    if not items:
        return path
    with path.open("a", encoding="utf-8") as fh:
        for it in items:
            fh.write(json.dumps(it, ensure_ascii=False) + "\n")
    return path


def render_digest(period: str, day: str, grouped: list[tuple[dict, list[dict]]],
                  start: datetime, end: datetime) -> str:
    total = sum(len(items) for _, items in grouped)
    lines = [
        f"# Feed digest · {day} · {period}",
        "",
        f"窗口: {start:%Y-%m-%d %H:%M} → {end:%Y-%m-%d %H:%M} UTC ｜ "
        f"{len(grouped)} 个源 ｜ {total} 条",
        "",
    ]
    for feed, items in grouped:
        if not items:
            continue
        lines.append(f"## {feed['name']} ({len(items)})")
        lines.append("")
        for it in items:
            when = (it["published"] or "")[:16].replace("T", " ")
            lines.append(f"- [{it['title']}]({it['link']})" + (f" · {when}" if when else ""))
            excerpt = " ".join((it["body"] or it["summary"] or "").split())
            if excerpt:
                if len(excerpt) > 400:
                    excerpt = excerpt[:400].rstrip() + "…"
                lines.append(f"  > {excerpt}")
        lines.append("")
    return "\n".join(lines).rstrip() + "\n"


# ---------------------------------------------------------------- main

def main() -> int:
    ap = argparse.ArgumentParser(description="拉取 RSS/Atom 并按天/周/月生成摘要")
    ap.add_argument("--period", choices=sorted(PERIOD_DAYS), default=None,
                    help="时间窗口长度：day(1天) / week(7天) / month(30天) / quarter(90天)")
    ap.add_argument("--since", help="显式起始时间，ISO 格式，如 2026-11-01 或 2026-11-01T08:00")
    ap.add_argument("--only", help="只跑这些源，逗号分隔，名称不区分大小写")
    ap.add_argument("--tag", help="只跑含该 tag 的源")
    ap.add_argument("--limit", type=int, help="每个源最多抓几篇正文（默认取 feeds.json）")
    ap.add_argument("--no-body", action="store_true", help="不抓正文，只留 RSS 摘要（快）")
    ap.add_argument("--all", action="store_true", help="忽略增量状态，按时间窗全量导出（周报/月报）")
    ap.add_argument("--out", default=str(ROOT / "out"), help="输出目录")
    ap.add_argument("--config", default=str(ROOT / "feeds.json"), help="源配置")
    ap.add_argument("--list", action="store_true", help="列出所有源后退出")
    args = ap.parse_args()

    cfg_all = json.loads(Path(args.config).read_text("utf-8"))
    cfg = {**{"period": "day", "concurrency": 4, "timeout": 20,
              "max_articles_per_feed": 15, "body": True}, **cfg_all.get("defaults", {})}
    feeds = [f for f in cfg_all["feeds"] if f.get("enabled", True)]

    if args.list:
        for f in feeds:
            print(f"{f['name']:<22} {f['url']}  [{','.join(f.get('tags', []))}]")
        return 0

    if args.only:
        wanted = {n.strip().lower() for n in args.only.split(",") if n.strip()}
        feeds = [f for f in feeds if f["name"].lower() in wanted]
    if args.tag:
        feeds = [f for f in feeds if args.tag in f.get("tags", [])]
    if not feeds:
        log("! 没有匹配的源")
        return 0

    period = args.period or cfg["period"]
    end = now_utc()
    start = end - timedelta(days=PERIOD_DAYS[period])
    if args.since:
        try:
            start = datetime.fromisoformat(args.since).replace(tzinfo=timezone.utc)
        except ValueError:
            log(f"! --since 格式不对: {args.since}")
            return 2

    state = load_state()
    if not args.all and not args.since and state.get("last_run"):
        try:
            last = datetime.fromisoformat(state["last_run"])
            start = max(start, last - timedelta(hours=6))  # 6h 重叠，防漏
        except ValueError:
            pass

    body_enabled = cfg["body"] and not args.no_body
    max_articles = args.limit or cfg["max_articles_per_feed"]
    out_dir = Path(args.out).expanduser()
    out_dir.mkdir(parents=True, exist_ok=True)
    day = end.strftime("%Y-%m-%d")

    log(f"period={period} window={start:%Y-%m-%d %H:%M}→{end:%Y-%m-%d %H:%M} "
        f"feeds={len(feeds)} body={'on' if body_enabled else 'off'}")

    results: dict[str, tuple[dict, list[dict], str | None]] = {}
    with ThreadPoolExecutor(max_workers=min(cfg["concurrency"], len(feeds))) as pool:
        futures = {
            pool.submit(fetch_feed, f, start, end, cfg, body_enabled,
                        max_articles, state, args.all): f
            for f in feeds
        }
        for fut in as_completed(futures):
            feed = futures[fut]
            try:
                got_feed, items, err = fut.result()
            except Exception as exc:  # 单个源异常不影响整体
                got_feed, items, err = feed, [], f"异常: {exc}"
            results[feed["name"]] = (got_feed, items, err)
            if err:
                log(f"  [--] {feed['name']}: {err}")
            else:
                chars = sum(i["body_chars"] for i in items)
                log(f"  [ok] {feed['name']}: {len(items)} 条, 文本 {chars} 字")

    ordered = [(results[f["name"]][0], results[f["name"]][1]) for f in feeds]
    all_items = [it for _, items in ordered for it in items]

    items_path = write_items(all_items, out_dir, day)
    digest_path = out_dir / f"digest-{period}-{day}.md"
    digest_path.write_text(render_digest(period, day, ordered, start, end), "utf-8")
    save_state(state)

    failed = [n for n, (_, _, err) in results.items() if err]
    print(f"{len(all_items)} 条 → {items_path}")
    print(f"摘要 → {digest_path}")
    if failed:
        print(f"失败源: {', '.join(failed)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
