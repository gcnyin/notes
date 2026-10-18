# 1017 · 掀翻底牌

提示词：新起一个子目录，出一个风格清新，鼓励用大胆的撞色和各种平面设计技巧的方式做一个html ppt，内容是 deepseek1017 掀翻国内大模型底牌，要写黄金钩子，内容要求多还要有趣，不要太枯燥尽量展示出你的美学和设计感，鼓励用交互式设计，以及小窗的互动设计和 deepseek 官方鲸鱼图标互动等等炫酷的动效（也可以搜索社区鲸鱼娘形象），多做动画交互效果，其余创意完全你自己发挥

一份**非官方**的 DeepSeek V4.1-Flash-1017 视觉复盘，做成一页一屏、可交互的 HTML PPT。

![preview](preview.png)

## 打开

直接双击 `index.html` 即可。所有字体都以 base64 内嵌，断网也能打开；无需构建、无需后端。

如果浏览器限制本地文件，或者想用更稳的方式演示：

```bash
cd ds1017
python3 -m http.server 8080
# 打开 http://127.0.0.1:8080
```

最佳观看尺寸：1440 × 900 或 1280 × 720。支持全屏演示。

## 打包成单一 HTML

项目支持把 `index.html + fonts.css + styles.css + app.js` 打包成一个**完全自包含**的 HTML 文件。字体已经以 base64 内嵌，构建脚本只做内联和校验，无 npm 依赖。

```bash
node build.js
# 或
npm run build
```

输出：`dist/deepseek-1017.html`（约 2.2 MB）。

- 没有外部图片、字体、CSS 或 JS 请求，断网可用。
- 可以单独发给别人，双击即可放映。
- 构建脚本会自动检查是否残留本地相对引用。
- 自定义输出路径：`node build.js --out=my-deck.html`。

> 构建后如果改了 `index.html` / `styles.css` / `app.js`，重新执行一次 `node build.js` 即可。

## 操作

| 按键 | 功能 |
| --- | --- |
| `→` / `Space` / 滚轮 | 下一页 |
| `←` / `PageUp` | 上一页 |
| `O` | 目录 |
| `S` | 数据来源 |
| `F` | 全屏 |
| `M` | 轻音效 |
| `Esc` | 关闭弹层 / 小鲸窗 |
| `?` | 帮助 |

底部进度条可点击跳页。右下角的鲸鱼娘点一下即可打开「小鲸窗」，可以拖拽、问问题、切到 1017 速查。

## 里面有什么

- **14 页**：封面 → 72 小时时间线 → 坐标系论点 → 1.6 元成本计算器 → 官方 Benchmark 表 → 帕累托前沿／预算线 → 少绕路机制 → 许愿式编程小窗 → 搜索 API 账单 → 四张牌 → 国内牌桌 → 冷水时间 → 身份行动清单 → 许愿收尾。
- **可玩交互**：成本滑块、Benchmark 分类、可拖预算线、Agent 跑一单动画、四个许愿案例、搜索计费计算器、四张可翻的牌、身份切换与打卡清单、结尾愿望投递。
- **视觉**：奶油纸感 + 钴蓝 / 珊瑚橙 / 酸性柠檬 / 冰蓝撞色，得意黑大标题、网点、网格、胶带、贴纸、票根、risograph 颗粒、无限滚动条与手绘 SVG 鲸鱼娘。
- **动效**：翻页擦除、逐项入场、Canvas 气泡与彩纸屑、官方鲸鱼声呐、鲸鱼娘眼动／眨眼／尾巴／情绪，以及原生 WebAudio 轻音效。
- **所有图形均为 CSS / 内联 SVG**，无外链图片，无外部依赖。

## 数据口径

- Benchmark 分数、DeepSWE 性能—成本图、Search / Fetch 定价来自 [DeepSeek 官方发布](https://api-docs.deepseek.com/zh-cn/news/news261017/)。
- 宕机与补偿、6 元赠金、案例描述来自公开报道（已列在页内「数据来源」）。
- 「每任务 1.6 元」「旧版 3–4 元」是基于官方图和公开报道的量级表达；实际成本随 harness、重试次数、输出长度变化。
- 「4 项第一」指官方对比表内 11 项 benchmark 中的 DeepSWE、Automation、Agents' Last Exam、Apex 四项，不是对所有模型的全面排名。
- 「掀翻」「斩杀线」是叙事化表达，不构成对任何公司的胜负定论。

## 版权与致谢

- 官方 DeepSeek 鲸鱼图标 © DeepSeek，仅用于标识与互动，非官方作品。
- 鲸鱼娘为本次原创 SVG 演绎，灵感来自社区的「鲸鱼娘 / 大肥鱼」二创文化；未使用 [deepseek-whale-girl](https://github.com/TreapGoGo/deepseek-whale-girl) 项目中的美术素材，特此致谢。
- 字体：Smiley Sans 得意黑、Archivo Black、Space Grotesk、DM Mono，均以 SIL Open Font License 1.1 授权并已嵌入 `fonts.css`。字体版权归原作者所有。
- 本作品为非官方、非商业演示，不构成投资建议。

## 文件

```
index.html                 # 14 页幻灯片 + SVG + 交互（源文件）
styles.css                 # 视觉、布局、动画、响应式
app.js                     # 翻页、图表、计算器、小窗、Canvas、音效
fonts.css                  # 内嵌字体（base64）
build.js                   # 单文件打包脚本
package.json               # npm scripts（build / preview）
preview.png                # 封面预览
README.md
dist/
  deepseek-1017.html       # 自包含单文件构建产物，可直接分发
```
