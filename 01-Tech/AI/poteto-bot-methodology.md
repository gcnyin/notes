---
created: 2026-11-26
updated: 2026-11-26
---

# poteto 的 Grok Bot 团队方法论

## 人物与出处

- **作者**：Lauren Tan，网名 **@poteto**（中文社区叫「土豆姐」）。据 Grok Bot 官方 Marketplace 与多方报道，她是 **Grok Bot 的工程负责人**（xAI / SpaceXAI）；此前在 Meta React 团队、后加入 Cursor，长期做前端与 AI 工程。
- **原帖**：<https://x.com/poteto/status/2116576229319233596>，2026-10-31 17:01 UTC 发布（主帖，7 条）。
- **续帖**：<https://x.com/poteto/status/2116580481236115933>，同日 17:18 UTC（补充 5 条）。
- **dr eggbot 官方页**：<https://x.ai/bot/marketplace/bots/dr-eggbot-v2>（署名 Lauren Tan）。
- **核实说明**：x.com 正文需登录，未能直接打开原帖页面；本文英文引文取自 X 帖子存档镜像 <https://archive.superhuman.ai/2116576229319233596>，其正文、时间戳与掘金中文拆解、grokbot.guru 的逐条转述一致。凡本文未加引号的内容均为转述，不是原话。
- **整理时间**：2026-11-26。

一句话：**少而精、把工具交给 Bot、把它当实习生带**——把「写提示词」换成「设计一个小团队」。

---

## 一、原帖 7 条（主帖）

### 1. 先招一个「Bot 设计师」进团队

**要点**：不要自己硬写系统提示词，先拉一个专门设计和审计 Bot 的 Bot。

Lauren 用的这个 Bot 叫 **dr eggbot**。官方页描述它「先问几个偏好问题，然后用 CreateAgent 把 Bot 造出来」；非编码类 Bot 的验收标准是「一个职责、一种口吻、明确的 anti-jobs（明确不做什么）、不留多余工具」。它还会定期做两个体检：`transcript-healthcheck`（扫对话里的摩擦点）和 `routine-healthcheck`（查定时任务的 token 浪费）。

> "add dr eggbot to your team! he's my bot designer that i use to create bots"

### 2. 兵贵精不贵多

**要点**：几个调教好的 Bot，比十几个半成品更好用、也更好管。

Bot 越多，协调成本越高——每个都要喂上下文、都要维护 skill、都可能在长对话里跑偏。加 Bot 之前先问：现有的某个 Bot 能不能兼下来。

> "you don't need a lot of bots. a few good bots can be more useful and easier to manage than a large team"

### 3. 边教边让 Bot 给自己写 skill，存进私有 GitHub

**要点**：每次教它做事，就让它把方法沉淀成 skill，长对话里才不会走样。

这是对抗「上下文一长就失忆」的手段：skill 是落在文件里的、可复用的，而不是飘在对话历史里。还能让它建一个私有仓库专门存这些 skill，做成自己的资产。

> "tell your bots to create skills for itself as you give it instructions on how to do tasks. this lets them do them more consistently even over long conversations. you can even ask it to create a private github repo for you to store all your skills if you want them preserved independently"

### 4. 把工具使用权交给它，而不是自己当人肉中转

**要点**：接 connectors、用 vault 存凭据、开放你干活真正用的工具；甚至可以让它有自己的邮箱和账号。

「独立邮箱/账号」的重点不是炫技，是**权限隔离**：Bot 用 Bot 的身份去注册、订阅、收信，不和你个人账号混在一起，出事也好收场。

> "add connectors, use the vault, and give access to all the tools you use to do your work. you can also ask your bot to setup its own email and it can sign up for its own accounts for better separation"

### 5. 揪出所有「人肉复制粘贴」

**要点**：凡是你在手动搬运信息的地方，都是 Bot 该接手的接口。

判断标准很朴素：如果这一步是「从别处复制、粘回对话框」，就停下来问 Bot——这一步你能不能自己干？

> "thinking about all the work you do by hand, or steps in your workflows where you have to copy and paste information back to your bot. ask your bot how it can do that for you instead!"

### 6. 用「带实习生」的方式做 onboarding

**要点**：先介绍你是谁、你每天干什么，再让它提方案，而不是直接丢任务。

实习生不会读心，Bot 也一样。把工作背景讲清楚，然后问它：哪些环节可以帮你自动化？这一步是把「指令执行者」变成「提出改进方案的人」。

> "imagine you hired an intern, how would you onboard them and help them do the work correctly and efficiently? introduce yourself to your bot and describe the work you do, then ask it how it can help you automate it"

### 7. 【她最推荐】语音一股脑倾倒，再让它用自己的话复述

**要点**：打字会漏背景，用语音/转写把上下文一次倒干净；最后一句口令校验理解。

「restate this in your own words」是一道极便宜的理解测试：它复述得对不对，一眼就能看出来，不用等交付了才发现跑偏。

> "and my favorite tip: use voice mode or the transcription option! it's a good way to just brain dump a lot of information. then, at the end, tell your bot to "restate this in your own words" so you can confirm it understood you"

---

## 二、续帖补充 5 条

### 8. 用 routine 让它主动干活

**要点**：定时任务（如每天早上查 issue tracker）或订阅式任务（如收到某客户邮件就摘要并写进 Notion）。

主动性的来源不是模型变聪明了，而是你把「什么时候该动」写成了触发器。原帖里举的两个例子就是这两种形态。

> "routines help your bot be more proactive. you can setup a scheduled one, like "check our issue tracker every morning for new bugs", or a subscription routine that responds to something happening..."

### 9. 但 routine 很贵，别开太勤

**要点**：定时任务最密到「每小时」；订阅式先过滤事件再触发。

这条是成本纪律，不是能力限制。高频轮询烧额度，还会让 Bot 显得像个过度热情的跟踪狂（评论区有人现身说法）。

> "routines can be expensive if they fire too often. hourly is the most frequent interval i would recommend for scheduled ones, and for a subscription you should filter the events first"

### 10. 能用代码解决的事，别让它每次动手

**要点**：脚本比「Bot 每次重新做一遍」省 token，也更稳定；让它指出哪些流程可以脚本化，脚本照样存私有仓库。

这是把一次性劳动变成工具。和 skill 的区别：skill 是「怎么做」的方法，脚本是「直接做完」的执行体。

> "code is much more efficient as it doesn't require as many tokens as the bot doing the task itself. just ask your bot which parts of your workflows could be turned into scripts and skills instead."

### 11. 团队版：把 Bot 分享到 Slack

**要点**：好用的 Bot 不值得每人重造一遍，共享出来让同事复用。

共享的不只是 Bot 本身，还有里面沉淀的 workflow 和 skill——团队资产而不是个人玩具。

> "if you work on a team plan, share your bot in slack! it's a great way to share workflows with your colleagues, and to reuse high quality bots your team already maintains"

### 12. 最后：像管理者一样思考

**要点**：目标不是「让 Bot 干活」，是让它的产出达到甚至超过你自己的水平，把你解放去做更大的事。

这句是整篇的收口：Bot 团队管理的本质是管理，不是工具配置。

> "think like a manager: how do you get bots to do your tasks with the same or even better quality than you can? if you can setup your bots this way, this frees you up to do much more ambitious things"

---

## 三、评论区里值得记的两条（不是 Lauren 的原则）

- **最小权限 + 验证闭环**（@CobaltHere）：不要因为给得起权限就全给；每个 Bot 单一职责、受限权限、并且有办法证明任务真的完成了。「Skills 解决一致性，Verification 解决信任。」Lauren 回复「good tips!」。
- **主动性应该内建**（@Fdfdz90）：Bot 应主动追问、主动配置信息源，而不是等人来复盘工作流——他称之为 `SOUL.md` 式的设定。Lauren 回复说团队一直在改进这点，并点了负责 proactivity 的 @parkersmith。

来源：掘金拆解文（见文末）。

---

## 四、我的解读

以下是我的延伸，不是 Lauren 的观点。

1. **这 12 条不是并列的技巧，是一条流水线**：招设计师（1）→ 控制数量（2）→ 沉淀 skill（3）→ 打通工具（4）→ 找手工环节（5）→ 讲清背景（6）→ 校验理解（7）→ 加自动化（8-9）→ 脚本化（10）→ 团队复用（11）→ 管理者视角（12）。
2. **dr eggbot 的真正价值是降低「设计 Bot」的门槛**。大部分人卡在写系统提示词和划职责边界，而不是卡在想法。让一个 Bot 产出另一个 Bot，是把 prompt engineering 变成流程。
3. **skill + 私有仓库 = 记忆外置**。长对话必然漂移，把方法论写进文件，等于给 Bot 一个不会随上下文消失的「岗位手册」。
4. **独立邮箱那条最容易被忽略，但工程上最实在**：它把「权限」从口头约定变成了可审计的账号边界。
5. **成本意识贯穿全篇**：routine 别开太勤、能用脚本别用 token、Bot 别贪多。这和市面上「堆 Agent」的叙事是反的。
6. **她自己的实践和这套说法自洽**：dr eggbot 的验收标准就是「一个职责、一种口吻、明确不做什么」，加上两个定期体检 routine——原则被写进了产品。

---

## 五、相关但不同：`poteto-mode` / `pstack`

这是另一套东西，面向**写代码的 coding agent**，不是 Bot 团队管理，别混为一谈：

- **poteto-mode**：一种 agent 工作风格（style），强调简短但详细的回答、克制的子 agent、去 slop 的文字、简单的代码、可验证的产出；核心原则包括 Laziness Protocol、Subtract Before Add、Prove It Works 等。skill 原文见 <https://github.com/viseshrp/ai-skills-archive/blob/main/archives/cursor__plugins/snapshot/pstack/skills/poteto-mode/SKILL.md>。
- **pstack**：这套方法论的打包形态，含 skills、playbooks、本地子 agent 角色和执行路由。npm 包 `poteto-pi` 自述为「45 skills, 23 playbooks, 37 local role agents」（<https://www.npmjs.com/package/poteto-pi>）；我抽验的 pstack 快照里 `skills/` 目录下有 58 个条目（含 principle-* 与 playbook 类），数字口径不同，以各自来源为准。上游仓库：<https://github.com/cursor/plugins/tree/main/pstack>。
- 两者共享的底层信念是**验证（verification）**：代码要在真实环境里证明能用，Bot 要能证明任务真的完成了。但 X 上那篇讲的是「怎么带一队 Bot 干活」，pstack 讲的是「一个 coding agent 怎么把代码写对」。

---

## 来源

1. Lauren Tan 原帖（X，2026-10-31）：<https://x.com/poteto/status/2116576229319233596>
2. 续帖（X，同日）：<https://x.com/poteto/status/2116580481236115933>
3. 原帖逐字存档镜像：<https://archive.superhuman.ai/2116576229319233596>
4. dr eggbot 官方页（x.ai Marketplace）：<https://x.ai/bot/marketplace/bots/dr-eggbot-v2>
5. 掘金中文拆解（XiaoLei_Liu，2026-11-01）：<https://juejin.cn/post/7702895830278275123>
6. grokbot.guru 逐条操作版：<https://grokbot.guru/poteto-guide-build-and-manage-a-bot-team/>
7. 量子位报道（身份与 PR 数据背景）：<https://hub.baai.ac.cn/view/59925>
8. Behind the Craft 播客（Peng & Lauren，Grok Bot 团队）：<https://podcasts.apple.com/sg/podcast/we-built-grok-bot-here-are-our-14-best-bots-peng-zheng/id1736359687?i=1000791872961>
9. poteto-mode SKILL.md 快照：<https://github.com/viseshrp/ai-skills-archive/blob/main/archives/cursor__plugins/snapshot/pstack/skills/poteto-mode/SKILL.md>
10. poteto-pi npm 包：<https://www.npmjs.com/package/poteto-pi>
