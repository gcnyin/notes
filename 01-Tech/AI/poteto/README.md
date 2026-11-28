---
created: 2026-11-28
updated: 2026-11-28
---
# Poteto（土豆姐）资料地图：两套方法论 + 原件存档

> 土豆姐 = Lauren Tan（`@poteto`）。她公开的东西确实分两套：**A 套给写代码的人**——pstack，把 agent 产出变成可验证、可独立审阅、能自动推进到合并的 PR；**B 套给用机器人的人**——Grok Bot 长文，讲怎么把一件重复工作的「目标」讲清楚，让 bot 自己串流程、自己找反馈、按时跑。
>
> A 套的哲学与 24 条原则见上一级笔记 [poteto.md](../poteto.md)；本文件负责**两套的分工、实操要点、原件在哪、怎么读**。

## 1. 两套怎么分

| | **A：写代码 → PR → review** | **B：用机器人 / 工作流自动化** |
| --- | --- | --- |
| 关心的问题 | 一个人月产几千个 PR，质量怎么不塌 | 一件每天/每周重复的工作，怎么彻底交出去 |
| 使用者 | 工程师 | 不写代码的人（对工程师同样适用） |
| 输入 | 一句话目标 + 「怎样算做完」 | 业务目标 + 口述的现有流程 |
| 核心机制 | 独立审阅、验证技能、确定性约束、PR 自动驾驶 | 目标/流程分离、让 bot 复述、教判断、自反馈、routine、审批点 |
| 载体 | `pstack` 插件（Cursor / Claude Code / Codex 移植） | Grok Bot（云电脑 + bot 团队） |
| 原件 | [pstack/](./pstack/) | [英文原文](./grok-bot/automate-anything-with-grok-bot.md) / [中文翻译](./grok-bot/automate-anything-with-grok-bot.zh.md) |

容易混淆：`poteto-mode` **只属于 A 套**（pstack 的入口技能）；B 套的对应物是 **Dr Eggbot v2**——一个帮你设计和生成其他 bot 的 bot。

## 2. A 套实操要点（机制层面）

原则清单不在这里重复（见 [poteto.md](../poteto.md) §三），这里只记 pstack 作为「可以跑起来的东西」长什么样。

### 2.1 构成

- **59 个 skill**：24 条 `principle-*`、22 个 playbook（`skills/poteto-mode/playbooks/`：`bug-fix`、`feature`、`refactoring`、`investigation`、`shipping`、`babysit`、`autopilot-full`、`autopilot-stack` 等），其余为工具/工作流技能（`how`、`why`、`tdd`、`unslop`、`no-comments`、`architect`、`arena`、`interrogate`、`swarm`、`create-verification-skill`、`correct`、`recall`、`ketchup`、`benchmark-checklist`、`statechart` 等）。
- 入口一条命令 + 一句自然语言，**不给技能清单**（原文明确反对手写技能序列，因为会漏步或乱序）：

  ```text
  /poteto-mode the export writes duplicate rows when a retry lands mid-run. repro first, then fix and verify.
  ```

### 2.2 关于 review 的三条硬规矩

- **写代码的 agent 不能给自己判合格。** `autopilot-full` 原文："no owner merges on its own verdict"——owner agent 从写码管到合并，但合并前必须由一组新的 verifier 复核；rebase 或小修之后也要新的 verifier 再看。见 [docs/guide/07-overnight.md](./pstack/docs/guide/07-overnight.md)。
- **验证是仓库基础设施，不是一次性脚本。** `create-verification-skill` 访谈代码库（不是访谈你），生成带 Launch / Doctor / Drive / Evidence / Cleanup 的仓库级验证技能，交付前自证跑通一次；`maintain-verification-skill` 只读审计这份技能本身，不改产品代码。见 [docs/guide/06-verify-and-ship.md](./pstack/docs/guide/06-verify-and-ship.md)。
- **重复犯错不靠往 AGENTS.md 加一行。** 用 `/correct` 把教训沉进代码结构、类型、lint、测试；自然语言规则是最后手段。见 [docs/guide/09-make-it-yours.md](./pstack/docs/guide/09-make-it-yours.md)。

### 2.3 两档自动驾驶

| playbook | 停在哪 | 适用 |
| --- | --- | --- |
| `autopilot-full` | PR 合并完成 | 一串相互独立的 PR，醒来要结果 |
| `autopilot-stack` | 验证完成、等你 land | 想亲自过一眼再合并 |

配合 overnight 的决策日志 `decisions.tsv`（时间、阶段、决策、理由、证据指针、结果），早上一眼能审计夜里发生了什么。

> 补充（**二手**，来自播客解读）：几千个 PR 她不是逐个看而是抽样，抽到问题回头改流程，而不是只修这一个 PR。一手材料里没有「抽样比例」的文字。

## 3. B 套：Grok Bot 七个动作

原文全文见 [英文存档](./grok-bot/automate-anything-with-grok-bot.md)，中译见 [中文翻译](./grok-bot/automate-anything-with-grok-bot.zh.md)（译文保留原英文提示词，便于直接粘贴）。

1. **分开「目标」和「流程」。** 填表、发邮件、提工单都是流程，不是目标；目标只有两类——多赚钱，或省钱省时间。先把流程扒掉，bot 才可能给出更短的路径。
2. **先讲目标，让它自己起名。** 起手式："Hi Potato, this is the goal I want you to be responsible for: `<goal>`. Pick out a name and picture for yourself based on it."
3. **让它复述、确认，然后才动手。** 原文明确要求先别执行："Before you begin, restate what you think my goal and process is in simple English so I can give you feedback and confirm it. I don't want you to start executing on this yet."
4. **用语音口述流程（brain dump）。** 讲六件事：通常的步骤、要盯的点、用到的 app/工具、怎么检查做对了、信息从哪来、反馈从哪来。
5. **教它你怎么判断。** 那些「你觉得理所当然」的决策才是关键（哪单耗时长、谁能做、什么时候留缓冲）；用真实案例教，尤其是出过错的案例；一次问一个问题。
6. **让它自己拿反馈、自己改进。** 把评价来源（邮件、社媒、Google/Yelp 评论）接给它；跨系统数据用唯一 ID（客户号、订单号、邮箱）打通。原文："the more computerized your business is, the better for bots and automation."
7. **用 routine 决定「什么时候干」。** 事件触发或定时；没有 routine，bot 只在你开口时干活，你就是瓶颈。

落点是 **Dr Eggbot v2**：她把这套方法教给了这个 bot 设计师——你描述目标，它问几个偏好问题，然后生成职责单一、含明确「绝对不做什么」的 bot。

## 4. 我的提炼（二手，非原文）

1. 两套解的都是**信任**，不是速度：A 套靠「独立验证 + 可审计日志」把 review 从人身上卸下来，B 套靠「复述确认 + 反馈闭环 + 审批点」把执行从人身上卸下来。
2. 顺序一致：隐性知识 → 确定性约束 → 自然语言规则。反过来，**往提示词里堆禁令是最贵、最不可复现的一层**。
3. 对本地 agent 工作流可直接借用的两条：任何被纠正过的坑都要落进测试/lint/类型/脚本（`/correct` 思路）；复杂需求先让 agent 复述理解，再让它动手（B 套第 3 条）。

## 5. 怎么读

- **20 分钟版**：本文件 §2.2 + §2.3 + §3。
- **A 套实操**：从 [pstack/docs/guide/README.md](./pstack/docs/guide/README.md) 开始，01→10 顺序读；原则清单在 [08-principles.md](./pstack/docs/guide/08-principles.md)。
- **B 套实操**：读 [原文存档](./grok-bot/automate-anything-with-grok-bot.md) 或 [中文翻译](./grok-bot/automate-anything-with-grok-bot.zh.md)，再按 §3 第 1、3、7 条写一遍自己的 bot。
- **核对出处**：[SOURCES.md](./SOURCES.md)（版本、commit、收录与排除规则、未存档清单）。
