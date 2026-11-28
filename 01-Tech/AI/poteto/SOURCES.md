---
created: 2026-11-28
updated: 2026-11-28
---
# 来源与存档说明

抓取时间：2026-11-28（Asia/Shanghai）。本目录只放**一手材料**，二手解读只列链接、不入库。

## 1. pstack（A 套：写代码 / PR review）

| 项 | 值 |
| --- | --- |
| 仓库 | <https://github.com/cursor/plugins> |
| 子目录 | `pstack/` |
| 版本 | `0.15.48`（见 `.cursor-plugin/plugin.json`、`plugin.json`） |
| 提交 | `b7b93c36be9bcc36a74db438e0fd385d660bc559`（2026-11-26） |
| 许可 | MIT，Copyright (c) 2026 Lauren Tan —— 原文 [LICENSE](./pstack/LICENSE) 已随快照保留 |
| 本地路径 | [pstack/](./pstack/) |

### 收录规则（重要）

快照保留目录结构与文件正文，但**只收文本类文件**：

- 收录：`README.md`、`LICENSE`、`plugin.json`、`.cursor-plugin/plugin.json`、`docs/**/*.md`、`skills/**/*.md`（含 24 条 `principle-*` 与 22 个 playbook）。
- 排除：`*.jpg` / `*.png`（`docs/guide/images/` 配图、`assets/logo.png`）、`*.py` / `*.ts` / `*.sh` 脚本、测试语料（如 `skills/statechart/scripts/test/corpus/*.out`）。
- 因此：**快照内 md 里指向图片或脚本的相对链接会失效**，需要时按上面 commit 回上游看。被清空的目录（如 `docs/guide/images/`、`assets/`、部分 `scripts/`）已删除。

### 复核方法

```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/cursor/plugins /tmp/cursor-plugins
cd /tmp/cursor-plugins && git sparse-checkout set pstack
git log -1 --format=%H          # 对照上面的 commit
```

## 2. Grok Bot 长文（B 套：怎么用机器人）

| 项 | 值 |
| --- | --- |
| 标题 | Automate Anything with Grok Bot |
| 作者 | Lauren Tan (@poteto) |
| 平台 | X 长文（article） |
| 地址 | <https://x.com/poteto/status/2123159537016533493> |
| 发布时间 | 2026-11-18T21:00:54Z（北京时间 11-19 05:00） |
| 本地路径 | [grok-bot/automate-anything-with-grok-bot.md](./grok-bot/automate-anything-with-grok-bot.md) |
| 中文翻译 | [grok-bot/automate-anything-with-grok-bot.zh.md](./grok-bot/automate-anything-with-grok-bot.zh.md)，2026-11-28 译，未逐句对照校对 |

存档说明：X 原帖需登录，本文正文取自公开可读的渲染页，按原顺序整理为纯文本 Markdown（保留原文英文与分段，去掉图片标记）。**图片未保存，版权归原作者。**

翻译说明：中文版按段落对应翻译，标题层级与原文一致；文中的提示词模板保留英文原文并附中文对照，方便直接粘贴到 Grok Bot。译文属二次加工，若与原意有出入，以英文原文为准。

## 3. 查到但没入库的一手材料

| 材料 | 为什么没存 |
| --- | --- |
| AI Engineer CODE 2026 演讲《All Code Is Slop (Except Mine)》 | 视频，需转写；内容与 pstack 文档 + §4 的提炼高度重合。bilibili：<https://www.bilibili.com/video/BV12JWB6jEL8/> |
| X 帖「Grok Bot 团队打造指南」（2026-11-01，7 条经验：dr eggbot、少而精、让 bot 写 skill、接真实工具、复述任务、让 bot 申请独立账号、消掉人肉复制粘贴） | 短帖，与 §2 长文重叠；未定位到稳定原文链接，暂不存档 |
| Dr Eggbot v2 市场页 | 产品页，会变。链接：<https://x.ai/bot/marketplace/bots/dr-eggbot-v2> |
| Matt Pocock × poteto 播客（2026-10-03，讲月产千级 PR） | 音频，未转写 |
| AI 懶人報 EP435（pstack 解读，含「抽样审查」说法） | 二手中文播客，作为本文 §2.4 补充说法的出处 |

## 4. 二手解读（仅供对照，不入库）

- 量子位《全网疯传！Grok 一姐教你如何月提交 3000 个 PR》<https://hub.baai.ac.cn/view/59925>
- zhaozhiming《把 slop 变成黄金》<https://zhaozhiming.github.io/2026/11/17/all-code-is-slop/>
- 掘金《土豆姐 Lauren 关于 Grok Bot 团队打造指南》<https://juejin.cn/post/7702895830278275123>
- 老章《土豆姐最新教程：手把手教你用 Grok Bot 搞定工作流自动化》<https://www.woshipm.com/ai/6497143.html>
- 香港經濟日報《駕馭 AI「黃金戰隊」》（含 pstack 与「土豆姐」称呼）<https://paper.hket.com/article/4222348/>

> 注意：中文二手文章的数字（如「3000 个 PR」「撤回率 0.5%」）多为转述，本笔记引用时已标注「二手」；一手材料里可核对的是 pstack 文档本身和 X 长文。
