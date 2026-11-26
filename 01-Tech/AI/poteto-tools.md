---
created: 2026-11-27
updated: 2026-11-27
---
# Poteto 工具生态：pstack、Noodle、Brainmaxxing 与 How

本文档整理 `@poteto`（Lauren Tan）围绕 AI 编程工作流开源的工程化工具与插件生态。关于其背后的工程理念与方法论，见 [poteto.md](./poteto.md)。

---

## 1. `pstack` 与 `/poteto-mode`

`pstack` 是托管在 Cursor 官方插件仓库（`cursor/plugins`）中的开源 Agent 技能包，将 `@poteto` 的工程原则与工作流固化为可执行插件，同时支持移植或适配至 Claude Code、OpenAI Codex、OpenCode、Pi 等工具。

### 组件构成（约 50+ 个组件）

* **Task Playbooks（约 22 个）**：常见研发任务的标准化分步剧本，涵盖 Bug Fix、Feature 开发、重构、只读调研（Read-Only Investigation）、多 PR 协同（Orchestrating multi-PR programs）等。
* **Workflow & Utility Skills（约 24+ 个）**：既可由 `/poteto-mode` 自动编排调用，也可单独手动触发：
  * `/how`：追踪并解释某个子系统的工作原理。
  * `/why`：挖掘 Git 历史或架构演进背景。
  * `/tdd`：驱动测试驱动开发（先写失败测试再实现）。
  * `/unslop`：清理过度设计、冗余代码，以及文档/回复中的 AI 套话（如 *delve*、*crucial*、空洞客套语等）。
  * `/architect` & `/arena`：在写代码前对比设计方案或多个独立 Agent 的实现尝试。
  * `/interrogate`：对代码 Diff 进行严格审查并给出评审结论。
* **Engineering Principles（约 21 条）**：嵌入 Agent 行为约束的底层准则（如 *Laziness Protocol*、*Prove It Works*、*Fix Root Causes*、*Attack the Premise*、*Test Behavior Not Implementation*）。

### `/poteto-mode` 执行流程

1. **初始化原则**：加载工程原则（如最小改动、必须实证）。
2. **匹配 Playbook**：根据输入的任务描述，匹配对应的标准剧本。
3. **构建 Todo 清单**：在动手改代码前，将 Playbook 步骤逐条写入结构化任务列表。
4. **委派与并行**：按步骤调用专业技能，并在复杂任务中派发子 Agent（如代码库探索、测试面板、交叉评审）并行处理。
5. **强制验证闭环**：要求提供测试输出或真实运行状态等确凿证据，否则拒绝标记完成。

### 安装与使用

#### Cursor
1. 在 Cursor Marketplace 安装 `pstack`，或在聊天中执行：
   ```text
   /add-plugin pstack
   ```
2. 首次使用运行初始化命令配置偏好模型：
   ```text
   /setup-pstack
   ```
3. 通过 `/poteto-mode` 启动任务：
   ```text
   /poteto-mode <任务或 Bug 描述>
   ```

#### Claude Code（官方插件市场）
```bash
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```
> 注：Claude Code 会为插件命令自动加上命名空间前缀，入口命令为 `/pstack:poteto-mode`。

#### 通用 CLI（`skills.sh`）与社区移植
```bash
npx skills add cursor/plugins --skill poteto-mode
```
其他工具生态中也存在社区移植仓库，例如 `backnotprop/pstack`、`potetos-for-everyone`、`pstack-claude` 等。

---

## 2. `poteto/noodle`

**Noodle**（`github.com/poteto/noodle`）是 `@poteto` 开源的 Agent 编排框架，核心定位为 **“skills that run themselves”**。

### 核心能力

* **Skills（可组合技能）**：以模块化、可复用的 Markdown 指令与工具定义 Agent 处理特定任务的方式。
* **Scheduling（Agent 驱动调度）**：由 Agent 自主调度任务并在合适时机路由至对应模型，具备完整的执行可观测性。
* **Brainmaxxing 集成**：支持接入持久化记忆目录（`brain/`），让 Agent 在多会话之间保留项目上下文与经验。
* **Execution Modes（执行模式）**：提供三档自主权控制：
  * **Auto**：全自动执行
  * **Supervised**：受监督执行
  * **Manual**：手动确认执行

---

## 3. `poteto/brainmaxxing`

定位为 *“stupid simple persistent memory and skill improvement”*，用于为 Claude Code 等编程 Agent 提供跨会话的持久记忆与自我改进能力。

### 组织结构与工作流

* **本地纯文本知识库**：以类似 Obsidian Vault 的 Markdown 目录存储上下文，典型结构包括：
  * `brain/principles.md`（核心工程原则）
  * `brain/codebase/`（代码库结构与认知）
  * `brain/plans/`（规划与决策记录）
* **记忆演化循环技能**：Agent 在会话开始时读取记忆、学到新东西时写入，并通过三个核心技能维持记忆质量：
  * `reflect`：单次会话结束后复盘教训；
  * `ruminate`：回溯过往对话历史提炼规律；
  * `meditate`：定期审计、整理与剪枝冗余或冲突的记忆条目。

---

## 4. `poteto/how`

专注于代码库架构理解与方案评审的独立插件，用于帮助开发者或 Agent 快速建立对复杂代码库的认知：

* **Explain Mode**：探索代码库并输出资深工程师级别的架构拆解，结构通常包含：Overview（概览）、Key Concepts（核心概念）、How It Works（运行机制）、Where Things Live（代码分布）、Gotchas（常见陷阱）。
* **Critique Mode**：在 Explain 基础上引入多模型对抗评审（adversarial review），在正式修改代码前暴露架构缺陷与潜在瓶颈。

---

## 5. 在 OpenAI Codex 中使用

### 安装 `pstack` / `poteto-mode`

可通过 `npx skills` CLI 或 Codex 原生插件命令安装社区移植包（安装后技能文件位于项目级 `.codex/skills/` 或全局 `~/.codex/skills/`）：

* **方式 A：使用 `npx skills`（推荐）**
  ```bash
  # 从独立多端镜像安装全部技能到 Codex
  npx skills add backnotprop/pstack --agent codex

  # 或先查看列表按需挑选
  npx skills add backnotprop/pstack --list --agent codex

  # 或使用通用多端移植包
  npx skills add TheOnlyFusionCube/potetos-for-everyone --agent codex
  ```

* **方式 B：使用 Codex 原生插件命令**
  ```bash
  codex plugin marketplace add michael-denyer/pstack-claude
  codex plugin add pstack@pstack-claude
  ```
  > 若 Codex 提示需要信任路由 hook，按提示通过 `/hooks` 确认即可。

### 在 Codex 中调用

Codex 中通常使用 `$` 前缀显式触发已安装的 Skill（部分移植包也兼容 `/`）：

```text
$poteto-mode 排查这个 Bug，先证明根因，再修复并在真实环境下验证。
```

也可单独调用常用子技能：
* `$architect`：先敲定高层设计方案
* `$tdd`：强制先写失败测试再实现
* `$arena`：对比多个独立实现方案后再选型
* `$blast-radius`：评估改动的影响面
* `$how` / `$why`：追踪代码架构与 Git 历史

### 配合 `noodle` 与 `brainmaxxing`

* **接入 `poteto/noodle`**：`noodle` 支持将 Codex CLI 作为执行 Provider，配合独立 Git Worktree 调度任务；在跨模型对抗评审（如 `adversarial-review`）中，可通过 `codex exec` 调用 Codex 审查代码 Diff。
* **接入 `brainmaxxing`**：在项目中维护 `brain/`（`principles.md`、`codebase/`、`plans/`），让 Codex 在每次新会话启动时先读取该目录，并在结束后通过 `reflect` / `ruminate` / `meditate` 更新经验。

### 方法论在 Codex 中的日常落地方式

1. **`AGENTS.md` 只放基线事实，不堆自然语言禁令**：在仓库根目录用 `AGENTS.md`（可用 Codex CLI 的 `/init` 生成模板）记录构建命令、测试命令与硬性边界；日常只靠 `.codex/skills/` 按需加载复杂 Playbook，避免常驻上下文膨胀。
2. **遵循“硬规则胜过软规则”**：每次在 Codex 对话中纠正了问题，不要只留在聊天记录或 `AGENTS.md` 的文字警告里，而是把约束沉淀到类型检查、Lint 规则、测试断言或 CI 门禁中。
3. **坚持验证闭环**：要求 Codex 在结束前跑通真实测试或运行时检查命令，给出可观测证据再收尾。

---

## 附：同名项目区分

GitHub 上另有一个同名 Go 语言轻量级 Web API 框架 **`poteto-go/poteto`**（包含 `poteto`、`poteto-cli`、`poteto-extensions`、`poteto-examples`、`poteto-oidc-example` 等仓库），属于 Go 后端框架生态，与上述 `@poteto`（Lauren Tan）的 AI 编程工具链无关。
