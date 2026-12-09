---
created: 2026-12-09
updated: 2026-12-09
---

# Lilex vs JetBrains Mono（现用 Lilex）

**结论：现在编程字体用 Lilex。** 2026-12-09 做过一次同文本渲染对比后选定 Lilex。对比用的字体文件直接从 GitHub release 下载（与本机 `~/Library/Fonts/` 安装的版本逐字节一致，cmp 校验过 30 个文件）。ttf 不入库，用随附脚本下载到 `fonts/`：

```shell
cd 02-Tools/Fonts/lilex-vs-jetbrains-mono && ./download-fonts.sh
```

## 资源下载（GitHub release）

| 字体 | 版本 | release | 直链 |
|---|---|---|---|
| Lilex | 2.630 (2026-10-05) | [mishamyrt/Lilex@2.630](https://github.com/mishamyrt/Lilex/releases/tag/2.630) | [Lilex.zip](https://github.com/mishamyrt/Lilex/releases/download/2.630/Lilex.zip)（4.0MB） |
| JetBrains Mono | 2.304 (2023-01-14) | [JetBrains/JetBrainsMono@v2.304](https://github.com/JetBrains/JetBrainsMono/releases/tag/v2.304) | [JetBrainsMono-2.304.zip](https://github.com/JetBrains/JetBrainsMono/releases/download/v2.304/JetBrainsMono-2.304.zip)（5.6MB） |

zip 内都有 ttf / otf / webfonts / variable 几种格式（JBM 在 `fonts/` 子目录下，另含 `JetBrainsMonoNL-*` 无连字变体）。对比取 ttf：Lilex 14 个（无 ExtraBold）+ JBM 16 个。

[download-fonts.sh](./lilex-vs-jetbrains-mono/download-fonts.sh) 会下载这两个 zip 并只解出上述 ttf 到 `fonts/`（已存在则跳过，`--force` 重新下载）；`fonts/` 已在目录级 `.gitignore` 中排除。

## 对比口径

用 hb-view（HarfBuzz + cairo）渲染，开启连字，与编辑器 shaping 一致。两款字体 advance 均为 600/1000 em，同字号下列宽相同；逐行校验 26 行代码宽度 **0 处偏差**，并强制统一 ascent/descent 使基线严格对齐。

## 对比数据（units/em = 1000）

| 指标 | Lilex | JetBrains Mono | 说明 |
|---|---|---|---|
| advance（列宽） | 600 | 600 | 相同，同字号下逐列对齐 |
| x-height | 516 | 550 | JBM 大 6.6%，同字号下字母更"撑满行" |
| capHeight | 698 | 730 | JBM 大 4.6% |
| ascent / descent | 999 / -301 | 1020 / -300 | 行高略有差异 |

观感差异主要来自 x-height：JBM 更饱满，Lilex 更秀气、行间留白更多。

## 并排对比

同一段 TypeScript，26px：

![并排对比](./lilex-vs-jetbrains-mono/out/01-side-by-side.png)

逐行交替（奇数行 Lilex，标 L；偶数行 JBM，标 j），同一列直接比字形：

![逐行交替](./lilex-vs-jetbrains-mono/out/02-interleaved.png)

## 字形差异

易混字符两家都处理得不错：`0` 带斜杠、`l` 带弯尾、`1` 有底横；JBM 的 `i`/`l` 衬线更明显。

![易混字符](./lilex-vs-jetbrains-mono/out/03-glyphs.png)

红 = Lilex、青 = JBM 相加叠加，**白色 = 位置形状完全重合**，彩色残留处即差异字形（f、g、r、k、标点等）：

![叠加对比](./lilex-vs-jetbrains-mono/out/05-overlay.png)

## 连字差异

每组上行连字 ON / 下行 OFF：

- 共同连字：`-> => <- != === !== <= >= <=> ## ** &&& |||` 等，形状几乎一致。
- **JBM 独有**：`|>` `<|` 合成实心三角（▷ ◁），`>>=` `<<=` 也连；Lilex 不连。

![连字对照](./lilex-vs-jetbrains-mono/out/04-ligatures.png)

## 全字重

Thin → Bold + Italic（JBM 还有 ExtraLight / SemiBold / ExtraBold，本地已装全家族）：

![全字重](./lilex-vs-jetbrains-mono/out/06-weights.png)

## 附件与复现

对比产物都在同目录 [lilex-vs-jetbrains-mono/](./lilex-vs-jetbrains-mono/) 下。图片和页面入库，字体不入库（先跑 `./download-fonts.sh`）：

- [index.html](./lilex-vs-jetbrains-mono/index.html)：交互式对比页（字号/字重/连字开关 + 上面六张图）。浏览器不允许 `file://` 加载字体，需起个本地服务：

  ```shell
  cd 02-Tools/Fonts/lilex-vs-jetbrains-mono && python3 -m http.server 8642
  # 打开 http://127.0.0.1:8642/index.html
  ```

- [render.py](./lilex-vs-jetbrains-mono/render.py)：重新生成 `out/*.png`。字体读脚本下载的 `fonts/`（不依赖系统字体目录，缺字体时会提示先跑下载脚本），外部依赖只有 hb-view（`brew install harfbuzz`）和 pillow：

  ```shell
  cd 02-Tools/Fonts/lilex-vs-jetbrains-mono
  uv venv .venv && uv pip install --python .venv/bin/python pillow
  .venv/bin/python render.py
  ```
