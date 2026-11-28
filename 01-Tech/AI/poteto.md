---
created: 2026-11-27
updated: 2026-11-27
---
# Poteto 方法论：面向高可信度的 AI 工程体系

**Poteto**（GitHub：`@poteto`，本名 **Lauren Tan**，曾任 React Core / React Compiler 团队成员，后在 Cursor 及 SpaceX AI / Grok Bot 团队担任 Principal Engineer）提出了一套反“AI Slop（低质量冗余代码）”的 AI 编程方法论。

她的核心命题不是“如何写出更好的 Prompt”，而是：**如何把 AI Coding Agent 从不可靠的聊天代码生成器，改造成可验证、可信任、可规模化并行的工程系统。**

---

## 一、核心哲学：先建立信任，再谈并行

1. **Trust First, Then Parallel（信任优先于并行） / Deep First, Then Fast**
   * 许多开发者试图通过同时开启十几个 Agent 来提升吞吐量，结果只是把瓶颈转移到了人类 Code Review 上，最终被大量“半成品”淹没。
   * 真正的吞吐量来自**信任**——即在无人实时盯防的情况下，Agent 依然能稳定产出可合并的代码。在验证闭环尚未跑通前盲目并行，只会规模化生产垃圾代码（*Automating a chaotic loop simply results in automated slop*）。
2. **代码工厂必须在闭环打磨之后**
   * 她在 AI Engineer CODE 大会演讲 *《All Code Is Slop (Except Mine)》* 中分享过团队实现月均数千个 AI PR、同时将回滚率压到极低水平的经验：高产出的前提是前期投入数月打磨环境边界、错误拦截与验证基建，而不是直接追求自动化数量。

---

## 二、环境与约束设计（信任倒金字塔）

针对“如何防止 Agent 犯错”，Poteto 提出了反直觉的**硬约束优先**原则：

1. **硬规则胜过软规则（Codebase over Prose）**
   * 当 Agent 犯错时，人们习惯往 `AGENTS.md` 或提示词里加一句“不要做 X”。但自然语言属于“软规则”，人类会忽略，Agent 也会曲解或绕过。
   * 必须把规则**向下沉淀**到确定性的硬边界中：**API 设计、类型系统、静态分析、Lint 规则、编译约束与 CI 测试**，让错误在机械层面“不可能发生”。
2. **Never Repeat a Correction in Chat（不要在对话里重复纠正）**
   * 每一次你在聊天窗口里纠正 Agent，如果只是口头改完当前代码，这条经验就会随上下文消失。
   * 正确做法是把每次纠正固化到基础设施里：修架构、补 Lint、加测试，或更新可复用的 Playbook，确保下一个 Agent 绝对不会再踩同一个坑。
3. **把代码库当成“花园”维护**
   * Agent 最主要的上下文窗口就是代码库本身。仓库里残留的任何临时凑合、脏技巧或历史包袱，都会被 Agent 当作“项目既定规范”去模仿和放大。保持代码库洁净，是保证 Agent 产出洁净的前提。
4. **限制不可强制校验的产物**
   * 严格限制无用的代码注释与非结构化说明——注释极易过时，还会成为 Agent 用来合理化糟糕实现或绕过约束的语义漏洞。
5. **Verification is the New Code Review（验证即新的代码审查）**
   * 当 PR 数量达到极高规模时，人工逐行 Review 必然失效。信任不能寄托在模型本身，而必须全部转移到**自动化运行时验证与形式化检查闭环**上（大量 Token 应消耗在验证而非代码生成上）。

---

## 三、Agent 编码与调试的六大核心原则

在日常执行层面，Poteto 将资深工程师的直觉拆解为可执行的非妥协原则：

### 1. Laziness Protocol（懒惰协议）
* **问题**：对 AI 而言写代码几乎零成本，因此它天然倾向于过度设计、堆砌抽象层、制造不必要的包装器。
* **原则**：**借用人类维护者的“疲惫感”。** 优先选择删减代码和能解决问题的最小改动——如果人类维护者看到这段代码会觉得繁琐费解，它就是坏方案。

### 2. Prove It Works（证明它能跑）
* **问题**：Agent 常患“能编译综合征”，以为语法通过或局部单测变绿就等于功能已交付。
* **原则**：**在真实运行时产物或用户可观测界面上实证。** 代理检查（Proxy check）只能证明代理本身没问题，无法证明真实系统工作正常；拿不出实证前禁止标记完成。

### 3. Fix Root Causes（修复根因）
* **问题**：Agent 擅长打浅层补丁（加空值兜底、吞掉异常、硬加重试），掩盖而非消除问题。
* **原则**：**递归追问“为什么”，直到定位系统最初出错的位置并从根源修复。** 只有当某异常状态在业务上确实合法时，防御性判断才算有效修复。

### 4. Attack the Premise（质疑前提）
* **原则**：**当基于同一前提的两次及以上修复都在同一个检查门禁失败时，怀疑前提本身，而不是继续微调补丁。**
* **操作流**：立即停止写新修复 → 用一句话写出此前所有尝试共同依赖的未验证假设 → 设计一个直接观察或实验去证伪该假设 → 推翻错误前提后再重构方案。

### 5. Test Behavior, Not Implementation（测行为而非实现）
* **原则**：测试断言应严格绑定调用方或用户可观测的行为。做到“只改内部实现时测试依然通过，外部行为退化时测试必挂”，避免测试锁死内部重构空间。

### 6. Verifiable Units & Unslop（小步可验证 + 表达去噪）
* **小步可验证**：将复杂任务拆解为小单元，每个单元必须以确定性的验证脚本或检查命令收尾，再进入下一步。
* **Unslop（去 AI 腔）**：清理文档、Commit 信息与回复中的 AI 套话（如 *delve*、*crucial*、空洞客套语等）与冗余注释，保持简练、直接、有人味的工程沟通。

---

## 四、跨会话记忆与自我演化闭环

为了解决 Agent 每次新开会话都“失忆”的问题，Poteto 倡导用极简纯文本构建持久记忆与自我改进循环（即 `brainmaxxing` 背后的工作流）：

* **外部化知识库**：用结构化 Markdown 目录（如 `brain/principles.md`、`brain/codebase/`、`brain/plans/`）沉淀项目约定、踩坑记录与架构认知，在会话开始时加载、学到新经验时写入。
* **三段式记忆演化循环**：
  1. **Reflect**：每次会话结束后复盘本次教训与新认知；
  2. **Ruminate**：回溯过往对话历史，提炼跨会话的共性模式；
  3. **Meditate**：定期审计、合并与剪枝记忆库，防止上下文膨胀与规则冲突。

---

## 五、方法论对应的开源落地载体（速览）

上述方法论分别对应 `@poteto` 开源的几套轻量级工程化载体（可用于 Cursor、Claude Code、Codex 等工具）：

| 载体 | 定位 | 对应方法论落地 |
| :--- | :--- | :--- |
| **`pstack` / `/poteto-mode`** | 插件与技能路由入口（托管于 `cursor/plugins`） | 将六大工程原则、20+ 任务 Playbook 与 `/tdd`、`/unslop`、`/interrogate` 等流程编排为强制门禁闭环 |
| **`poteto/noodle`** | Agent 编排框架（*skills that run themselves*） | 可组合技能调度、多模型路由，以及 Auto / Supervised / Manual 三档自主权控制 |
| **`poteto/brainmaxxing`** | 持久记忆与自我改进框架 | 落地 `brain/` 知识库与 `reflect → ruminate → meditate` 记忆演化循环 |
| **`poteto/how`** | 架构梳理与评审插件 | Explain Mode（资深工程师视角拆解代码库）与 Critique Mode（多模型对抗评审架构缺陷） |

> 在 **OpenAI Codex** 中的安装命令、`$poteto-mode` 调用方式以及 `AGENTS.md` + `.codex/skills/` 的具体配合指南，见 [poteto-tools.md](./poteto-tools.md#5-在-openai-codex-中使用)。

---

## 六、Q&A

### Q：如何实践“硬规则胜过软规则”？如果是代码风格问题，很难用静态工具约束，只有人类自然语言描述怎么办？

不是所有东西都能写成 Lint，但绝大多数看似“只能靠自然语言描述”的规范其实都能工具化；而真正无法工具化的主观品味，则需要换一种方式管理。

#### 1. 先把“伪装成风格问题”的规范转成硬规则

很多写在文档里的规范其实都能变成自动化检查，且**可以直接让 Codex 帮忙编写这些规则**：

| 常被当作“代码风格”的问题 | 实际可沉淀的硬约束 |
| :--- | :--- |
| 缩进、空行、引号、import 顺序 | Formatter（Prettier / Biome / Ruff / gofmt / Spotless） |
| 禁止 `any`、禁止默认导出、命名风格、禁用特定 API | ESLint / Ruff / Clippy 内置规则或**自定义 AST 规则** |
| “Service 层不能直接调 Controller”、“禁止用某个旧库” | **Semgrep**（几行 YAML 即可匹配语法树）或 **ArchUnit / dependency-cruiser** |
| 函数太长、嵌套太深、参数过多 | Lint 复杂度阈值（`max-depth`、`complexity`、`max-lines-per-function`） |
| 禁止留 `TODO`、禁止多余调试日志 | `no-console` / `no-warning-comments` / CI 检查 |

**实践技巧**：当 Codex 犯了一个你想纠正的错，直接在对话里要求：
> “别只改这处代码，帮我写一条 Semgrep / ESLint 规则（或单测）来永久禁止这种写法，并加到检查脚本里。”

#### 2. 真正无法写成工具的“主观品味”，怎么处理？

例如“抽象粒度是否合适”“函数拆得是否自然”“代码是否有 AI 味（过度封装、套壳、防御性冗余）”，Poteto 体系下通常用三种方式替代在 `AGENTS.md` 里写长篇警告：

1. **维护“花园”（Codebase as Context）**：Agent 写代码时参考权重最高的是它正在修改的文件及同目录下的现有代码。把核心模块重构为干净、克制的范本，比在 `AGENTS.md` 里写“保持简洁”有效得多。
2. **把品味检查从“写前警告”改成“写后独立审查”**：与其让同一个 Agent 一边写代码一边记住几十条偏好，不如在收尾阶段用专门的清理/审查 Skill（类似 `pstack` 的 `/unslop`、`/interrogate`）或独立会话 / `codex exec` 对着 `git diff` 做对抗性审查，集中清理过度抽象与无用注释。
3. **区分“必须死守”与“主动放手”**：如果某类风格差异既不影响运行正确性、也无法被测试/Lint 校验、又不显著影响可维护性，就主动放弃人工纠偏，避免往 `AGENTS.md` 里不断追加无法校验的软规则而稀释真正重要的上下文。

#### 3. 落地决策闭环

每次在 Codex 中想纠正一个问题时，按以下顺序决策：

1. **能不能写成编译器/类型/Lint/Semgrep/测试？** → 能：让 Codex 当场补规则或补测试，不靠嘴说。
2. **不能，但它是不是高频出现的“AI 坏毛病”（如过度抽象、乱加注释、废话多）？** → 是：放进提交前的 `unslop` / Diff Review 审查清单，提交前专门过一遍。
3. **既写不成工具，也只是个人审美偏好？** → 检查周围参照代码是否干净；只要逻辑正确、测试通过，不往 `AGENTS.md` 里堆规则。

---

## 七、原始材料存档（本地）

上面偏「理念与原则」。原始材料已按来源抓取存档在 [poteto/](./poteto/) 目录：

| 材料 | 路径 | 说明 |
| :--- | :--- | :--- |
| pstack 全量文本快照 | [poteto/pstack/](./poteto/pstack/) | MIT，v0.15.48，commit `b7b93c3`；只收 Markdown，配图与脚本未收录 |
| Grok Bot 长文全文 | [poteto/grok-bot/automate-anything-with-grok-bot.md](./poteto/grok-bot/automate-anything-with-grok-bot.md) | 2026-11-18，另一套面向「怎么用这种机器人」的方法 |
| 两套方法论对照 + 阅读路径 | [poteto/README.md](./poteto/README.md) | 含 pstack 的 review 三条硬规矩、autopilot 两档、Grok Bot 七步 |
| 来源、版本与未存档清单 | [poteto/SOURCES.md](./poteto/SOURCES.md) | 抓取时间、commit、排除规则 |

三条线索的分工：本笔记讲「为什么」，pstack 快照给「怎么做」，Grok Bot 长文是给自动化使用者的同一套思路。

---

> **附注（同名区分）**：GitHub 上另有一个 Go 语言轻量级 Web API 框架 `poteto-go/poteto`，与上述 Lauren Tan（`@poteto`）的 AI 工程方法论及工具生态无关。
