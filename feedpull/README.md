# feedpull

把一批 Linux/硬件类 RSS 拉成本地数据：**标题 + 正文**，并按天/周/月出摘要。

类似 Phoronix 的源已预置在 `feeds.json`，可自行增删。

## 快速开始

```bash
cd ~/dev/notes/feedpull
uv sync                                  # 首次装依赖（Python 3.13 venv）
uv run feedpull.py --list                # 看所有源
uv run feedpull.py --period day          # 拉最近 1 天，抓正文
```

产物：

| 文件 | 内容 |
|---|---|
| `out/items-YYYY-MM-DD.jsonl` | 每条一行 JSON，字段见下 |
| `out/digest-<period>-YYYY-MM-DD.md` | Markdown 摘要，标题 + 正文节选 |
| `state.json` | 增量水位 + 已见条目去重 |

JSON 字段：`feed / feed_url / tags / title / link / published / author / summary / body / body_chars / fetched_at / key`

正文由 [trafilatura](https://github.com/adbar/trafilatura) 从原文页抽取；抽不到时退回 RSS 里的 `content`/`summary`。

## 常用参数

```bash
uv run feedpull.py --period week --all          # 忽略增量，导出最近 7 天（周报）
uv run feedpull.py --period month --all         # 最近 30 天（月报）
uv run feedpull.py --since 2026-11-01           # 指定起点，补数据
uv run feedpull.py --only Phoronix,LWN.net      # 只跑指定源
uv run feedpull.py --tag hardware               # 按 tag 过滤
uv run feedpull.py --no-body --limit 5          # 不抓正文，快；每源最多 5 篇
uv run feedpull.py --out ~/feeds/2026-11       # 换输出目录
```

默认是**增量**：从上一次运行前 6 小时开始，跳过 `state.json` 里已见的条目。
要重出一份完整周报/月报，加 `--all`。

## 定时

macOS 用 cron（`crontab -e`）：

```cron
# 每天 08:00 增量
0 8 * * *   cd /Users/smith/dev/notes/feedpull && /Users/smith/.local/bin/uv run feedpull.py --period day     >> out/cron.log 2>&1
# 每周一 08:10 出周报（全量重扫）
10 8 * * 1  cd /Users/smith/dev/notes/feedpull && /Users/smith/.local/bin/uv run feedpull.py --period week --all >> out/cron.log 2>&1
# 每月 1 号 08:20 出月报
20 8 1 * *  cd /Users/smith/dev/notes/feedpull && /Users/smith/.local/bin/uv run feedpull.py --period month --all >> out/cron.log 2>&1
```

想用 launchd（默认 08:00 每天），存成 `~/Library/LaunchAgents/dev.feedpull.daily.plist` 再
`launchctl load ~/Library/LaunchAgents/dev.feedpull.daily.plist`：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>dev.feedpull.daily</string>
  <key>WorkingDirectory</key><string>/Users/smith/dev/notes/feedpull</string>
  <key>ProgramArguments</key>
  <array>
    <string>/Users/smith/.local/bin/uv</string>
    <string>run</string>
    <string>feedpull.py</string>
    <string>--period</string><string>day</string>
  </array>
  <key>StartCalendarInterval</key>
  <dict><key>Hour</key><integer>8</integer><key>Minute</key><integer>0</integer></dict>
  <key>StandardOutPath</key><string>/Users/smith/dev/notes/feedpull/out/launchd.log</string>
  <key>StandardErrorPath</key><string>/Users/smith/dev/notes/feedpull/out/launchd.err.log</string>
</dict>
</plist>
```

## 坑与对策

- **WAF 403**（9to5Linux、It's FOSS 等）：脚本遇到 403 会自动换最简 UA 重试；仍失败可在 `feeds.json` 里给该源加 `"ua": "Mozilla/5.0"`。
- **SPA 站点**（如 OSChina）：页面是 JS 渲染，正文抽不到，只留标题和链接。可把该源 `"enabled": false`。
- **付费墙**（LWN 近期文章）：只能拿到公开部分。
- 礼貌抓取：同一域名请求间隔 ≥1s，串行处理单源条目；16 个源全量约 20 秒。
- 正文上限 50000 字，超出截断，防抽到整页导航。

## 加源

编辑 `feeds.json` 的 `feeds` 数组：

```json
{"name": "Example", "url": "https://example.com/feed", "tags": ["linux"], "enabled": true}
```
