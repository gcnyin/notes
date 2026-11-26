---
created: 2026-11-26
updated: 2026-11-26
---

# pstack / poteto-mode：给 coding agent 的工程方法论

## 她是谁，这是什么

Lauren Tan（@poteto）。她在 README 里自述：

> "i'm not a president or ceo, but i've worked with millions of lines of code at Meta, Netflix, and Cursor. i'm also on the react core team where i help build and maintain react compiler."

pstack 是她在 Cursor 里每天用的一套 skill 集合，以 Cursor 插件形式发布，MIT 许可。

> "**pstack is my answer.** these are the same skills i use everyday to ship high quality code at Cursor. this turns cursor into a real engineering team."

安装就一行：

```bash
/add-plugin pstack
```

## 她要解决什么问题：slop 代码

> "there's a growing sense that ai writes too much slop code. i agree. i don't want to ship like a team of twenty slop artists. throughput without quality is not a goal i aspire to. if you want to go fast, go deep first."

她的目标不是提高产量，而是反过来：

> "the goal is not to maximize loc, in fact it's the opposite. pstack helps you write less, but higher quality code."

## 核心主张：先深后快，所以敢并行

「先深后快」是这套东西的支点：

> "if you want to go fast, go deep first."

深到能信任一个 agent 之后，并行才成立：

> "**pstack gives you fearless parallelism.** when you can go deep on one agent and trust it to write good, verifiable code, you can truly parallelize with confidence. start multiple agents up with `poteto-mode` and trust that they'll apply rigorous engineering principles to their work."

她也不绑定模型：

> "use any model with pstack. in fact, many of my skills use multi-model workflows to take advantage of each model's unique strengths."

## 怎么用

### `/poteto-mode`：主入口

> "use `/poteto-mode` at the start of a task. it reads your request, picks from a set of playbooks, and runs the other skills as the steps need them."

调用后它做四件事：

1. 开 todo list，第一项是读 skill 里内联的 principle 索引；
2. 把任务匹配到一个 playbook，**逐字**抄下步骤；
3. 步骤触发时路由到其他 skill；
4. 用 unslopped 的写法回复。

它可以和 Cursor 的 `/loop` 叠用：

> "`/poteto-mode` works extremely well with cursor's `/loop` command. you can make cursor work for many hours without sacrificing rigor."

### 15 个 playbook

她给的是「按任务类型选打法」，不是一套通用流程：

| playbook | 适用 |
|---|---|
| investigation | 只读问题：X 怎么工作、Y 为什么这么建、我们确定吗 |
| bug fix | 复现缺陷、找根因、用运行时证据修 |
| perf | 追测量出来的慢，对着 baseline 改进 |
| runtime forensics | 从活的 instrumentation 诊断症状（泄漏、空转、抖动） |
| trace forensics | 诊断事后的 profiling 产物（cpuprofile、trace、spindump、堆快照） |
| feature | 新行为或改行为，先命名数据形状 |
| refactoring | 保持行为不变的结构调整 |
| prototype | 丢弃式草图，用观察代替询问来做决定 |
| visual parity | 两个实现的像素级一致 |
| authoring a skill | 写或改 SKILL.md |
| eval | 盲测 skill / prompt 改动对行为的影响 |
| autonomous run | 长任务一口气推到完成 |
| session pickup | 接手前一个 agent 的在途工作 |
| pause safely | 干净地挂起，方便以后恢复 |
| multi-phase plan | 跨阶段、堆叠 PR 的活 |

另有 `opening-a-pr.md`，每个 playbook 收尾都会调用它。

### `/setup-pstack`：配模型角色

> "it detects the models you have access to and writes a small always-applied rule mapping each role (code, judgment, the review panels) to a model."

角色（写代码、判断、评审面板）各配一个模型，skill 读这条规则，没有就落到默认值。

### `/automate-me`：生成你自己的 mode

> "it mines your recent transcripts, drafts a `<your-name>-mode` skill from how you've actually worked, and routes through pstack underneath."

也就是说：pstack 当底座，poteto-mode 是她的风格，你可以换成从自己历史记录里长出来的风格。

### `poteto-agent` 子 agent

> "pstack also ships a subagent that runs my style end to end. spawn it from a parent agent via `subagent_type: "poteto-agent"`."

它开工前必须先完整读 `poteto-mode` 的 SKILL.md（含 principle 索引）；换成 `generalPurpose` 就会漂。

## skill 体系怎么组织

目录下 34 个条目，分三层：

- **20 条原则**（`principle-*`）：一条一个 skill，分 core（9）、architecture（5）、verification（3）、delegation（2）、meta（1）。她的 README 原文写「twenty short skills, one principle each」。
- **执行型 skill**：`how`、`why`、`architect`、`arena`、`interrogate`、`tdd`、`unslop`、`reflect`、`show-me-your-work`、`figure-it-out`、`typescript-best-practices`、`setup-pstack`、`automate-me`。
- **15 个 playbook**：挂在 `poteto-mode` 下面，按任务选。

关系是：`poteto-mode` 开局先读原则索引，按 playbook 走步骤，步骤需要时调执行型 skill；原则文件单独存在，是为了能被其他 skill 按名字引用、也能让索引指向完整规则。

几条原则的单句原文：

- **Laziness Protocol**：偏删除，「Bias to deletion and the smallest change that solves the problem.」
- **Prove It Works**：「Verify against the real artifact, not a proxy or "it compiles".」
- **Never Block on the Human**：可逆的活直接做，「Proceed, present the result, let the human course-correct.」
- **Encode Lessons in Structure**：同一句指令写第二遍时，「Encode it as a lint, metadata flag, runtime check, or script instead of more text.」

## 她写死的几条行为约束

来自 SKILL.md 的 Non-negotiables 和 Autonomy：

> "**Just do it.** Use any MCP tool. Reversible work and external actions (team chat, ticket updates, kicking off evals) proceed without asking."

> "**Always pause** for irreversible writes: force-push to shared branches, deploys, data deletion, customer messages."

> "**No is an acceptable answer.** ... A recommendation is a judgment, not a validation. Agreement is not the default, candor over sycophancy."

写作上有一条很硬的规定：

> "**The long-dash character is banned outright.**"

以及一条对「引用原则」的要求：

> "A citation with no decision behind it means you skipped its leaf skill; it must trace to a real choice the leaf's rule drove."

关于计划，她的态度很直接：

> "personally, i don't believe in planning. the best spec is code."

## 和「Grok Bot 团队方法论」的区别

那篇讲怎么带一队 Bot 干活（招设计师、控数量、沉淀 skill、下放工具），是**团队组织**；这篇讲一个 coding agent 怎么把代码写对、怎么敢并行，是**工程方法**。两者都重视验证，但不是一套东西——见 [poteto 的 Grok Bot 团队方法论](./poteto-bot-methodology.md)。

## 来源

1. 仓库目录：<https://github.com/poteto/plugins/tree/main/pstack>
2. README：<https://raw.githubusercontent.com/poteto/plugins/main/pstack/README.md>
3. `poteto-mode` 定义：<https://raw.githubusercontent.com/poteto/plugins/main/pstack/skills/poteto-mode/SKILL.md>
4. 子 agent 定义：<https://raw.githubusercontent.com/poteto/plugins/main/pstack/agents/poteto-agent.md>
5. skills 目录：<https://github.com/poteto/plugins/tree/main/pstack/skills>
6. 她的 X：<https://x.com/poteto>

以上均取自她本人仓库（原文为第一人称），未使用任何第三方 fork、打包版或转述。
