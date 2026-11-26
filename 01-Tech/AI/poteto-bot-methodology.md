---
created: 2026-11-26
updated: 2026-11-26
---

# poteto 的 Grok Bot 团队方法论

## 人物与出处

- **作者**：Lauren Tan，网名 **@poteto**。据公开报道，她负责 Grok Bot 的工程（xAI / SpaceXAI）；此前在 Meta React 团队、后在 Cursor 工作。
- **主帖**：<https://x.com/poteto/status/2116576229319233596>，2026-10-31 17:01 UTC，共 7 条。
- **续帖**：<https://x.com/poteto/status/2116580481236115933>，同日 17:18 UTC，补充 5 条。
- **核实说明**：x.com 正文需登录，未直接打开原帖；以下英文引文取自 X 帖子存档镜像 <https://archive.superhuman.ai/2116576229319233596>，时间戳与正文完整。
- **整理时间**：2026-11-26。

正文只有她本人的话。每条先引英文原句，再给中文要点和一两句展开。

---

## 一、主帖 7 条

### 1. 先招一个 Bot 设计师

> "add dr eggbot to your team! he's my bot designer that i use to create bots"

**要点**：不用自己写系统提示词，先拉一个专门造 Bot 的 Bot 进团队。

**展开**：她把这个 Bot 叫 dr eggbot，自己造 Bot 时就用它。官方页面上写着它先问几个偏好问题，然后直接把 Bot 建出来。

### 2. 兵贵精不贵多

> "you don't need a lot of bots. a few good bots can be more useful and easier to manage than a large team"

**要点**：几个好 Bot 比一大群 Bot 更有用、也更好管。

**展开**：这是她对「团队规模」的明确立场：数量不是资产，管理成本才是负担。

### 3. 让 Bot 给自己写 skill，存进私有 GitHub

> "tell your bots to create skills for itself as you give it instructions on how to do tasks. this lets them do them more consistently even over long conversations. you can even ask it to create a private github repo for you to store all your skills if you want them preserved independently"

**要点**：教它做事的同时，让它把方法沉淀成 skill；还能建私有仓库单独保存。

**展开**：她给的理由很具体：长对话里 Bot 容易不一致，skill 能把做法固定下来。

### 4. 把工具权限交给它

> "add connectors, use the vault, and give access to all the tools you use to do your work. you can also ask your bot to setup its own email and it can sign up for its own accounts for better separation"

**要点**：接 connectors、用 vault 存凭据、开放你干活用的工具；让它有自己的邮箱和账号。

**展开**：她强调这样做的目的是 separation——Bot 的身份和你个人账号分开。

### 5. 找出你在手工复制粘贴的环节

> "thinking about all the work you do by hand, or steps in your workflows where you have to copy and paste information back to your bot. ask your bot how it can do that for you instead!"

**要点**：凡是需要你手动搬运信息的地方，都反过来问 Bot 能不能自己干。

**展开**：她把「人肉复制粘贴」当作最该被消灭的一类工作。

### 6. 像带实习生一样 onboarding

> "imagine you hired an intern, how would you onboard them and help them do the work correctly and efficiently? introduce yourself to your bot and describe the work you do, then ask it how it can help you automate it"

**要点**：先自我介绍、讲清你做什么，再问它怎么帮你自动化。

**展开**：不是直接派活，而是给足背景后让它提方案——和带新人的方式一样。

### 7. 【她最推荐】语音倾倒 + 让它复述

> "and my favorite tip: use voice mode or the transcription option! it's a good way to just brain dump a lot of information. then, at the end, tell your bot to "restate this in your own words" so you can confirm it understood you"

**要点**：用语音或转写把背景一次倒干净，最后让它用自己的话复述，确认它听懂了。

**展开**：这是她自称最喜欢的一条，复述的作用是当场校验理解，而不是等交付后才发现跑偏。

---

## 二、续帖 5 条

### 8. 用 routine 让它主动干活

> "routines help your bot be more proactive. you can setup a scheduled one, like "check our issue tracker every morning for new bugs", or a subscription routine that responds to something happening, like "whenever i get an email from client X, automatically summarize and add their feedback and suggestions to my notion doc""

**要点**：定时（每天早上查 issue tracker）或订阅式（收到某客户邮件就摘要写进 Notion）。

**展开**：两种形态：按时间触发，按事件触发。

### 9. routine 很贵，别开太勤

> "routines can be expensive if they fire too often. hourly is the most frequent interval i would recommend for scheduled ones, and for a subscription you should filter the events first"

**要点**：定时任务最密到每小时一次；订阅式先过滤事件。

**展开**：她给的是上限建议，理由直接写在原句里：触发太频繁会很贵。

### 10. 能用代码就别让它每次动手

> "ask your bot to write code for you to automate tasks! code is much more efficient as it doesn't require as many tokens as the bot doing the task itself. just ask your bot which parts of your workflows could be turned into scripts and skills instead. and tell it to store the scripts in a private github repo"

**要点**：让 Bot 把流程写成脚本，脚本比每次让 Bot 重做更省 token；脚本同样存私有仓库。

**展开**：她给的判断标准是 token 效率——代码跑一次，比 Bot 每次重新做一遍便宜。

### 11. 团队版就把 Bot 分享到 Slack

> "if you work on a team plan, share your bot in slack! it's a great way to share workflows with your colleagues, and to reuse high quality bots your team already maintains"

**要点**：好用的 Bot 放到 Slack，同事可以直接复用。

**展开**：分享的不只是 Bot，还有团队已经在维护的工作流。

### 12. 像管理者一样思考

> "think like a manager: how do you get bots to do your tasks with the same or even better quality than you can? if you can setup your bots this way, this frees you up to do much more ambitious things"

**要点**：目标不是让 Bot 干活，而是让它做到和你一样好甚至更好，把你解放出来。

**展开**：她把这句放在续帖最后，作为整套方法的收口。

---

## 三、她另外做的东西：pstack / poteto-mode

pstack 是她面向 coding agent 的方法论（含 `poteto-mode` 工作风格：简短、克制的子 agent、去 slop 的文字、可验证的产出）。这和上面的「带一队 Bot 干活」不是一回事：一个管代码怎么写对，一个管团队怎么组。她的 dr eggbot 页面也写明：编码类 Bot 按 poteto-mode 的标准来（one job, unslopped, verified）。

---

## 来源

1. 原帖：<https://x.com/poteto/status/2116576229319233596>
2. 续帖：<https://x.com/poteto/status/2116580481236115933>
3. 原帖存档镜像：<https://archive.superhuman.ai/2116576229319233596>
4. dr eggbot 页面：<https://x.ai/bot/marketplace/bots/dr-eggbot-v2>
