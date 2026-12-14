---
created: 2025-01-17
updated: 2026-12-14
---
# Arch / Manjaro 装机脚本

## Pacman 常用命令

- 安装软件（同时更新软件包列表）：`pacman -Syu pkg`
- 仅安装软件（不更新软件包列表）：`pacman -S pkg`
- 卸载软件（包括配置文件和依赖）：`pacman -Rsc pkg`
- 搜索软件：`pacman -Ss keywords`
- 升级所有软件：`pacman -Syu`

## 更新 mirror 源

使用 reflector 更新 mirror 地址：

```shell
sudo pacman -S reflector
sudo reflector --country China --protocol https --age 12 --sort rate --save /etc/pacman.d/mirrorlist
```

> Manjaro 使用 `sudo pacman-mirrors -i -c China -m rank` 更新镜像。

## 基础依赖

```shell
sudo pacman -Syu zsh vim git tig tmux fzf ncdu htop proxychains-ng

# 搜索工具：rg 首选，ag/ack 备选
sudo pacman -S ripgrep the_silver_searcher ack
```

## oh-my-zsh

```shell
# 安装
sh -c "$(curl -fsSL https://raw.githubusercontent.com/ohmyzsh/ohmyzsh/master/tools/install.sh)"

# 下载 powerlevel10k 主题
git clone --depth=1 https://github.com/romkatv/powerlevel10k.git ${ZSH_CUSTOM:-~/.oh-my-zsh/custom}/themes/powerlevel10k

# 下载插件
git clone --depth=1 https://github.com/zsh-users/zsh-autosuggestions ${ZSH_CUSTOM:-~/.oh-my-zsh/custom}/plugins/zsh-autosuggestions
git clone --depth=1 https://github.com/zsh-users/zsh-syntax-highlighting.git ${ZSH_CUSTOM:-~/.oh-my-zsh/custom}/plugins/zsh-syntax-highlighting
```

编辑 `~/.zshrc`：

```shell
ZSH_THEME="powerlevel10k/powerlevel10k"

plugins=(... zsh-autosuggestions zsh-syntax-highlighting z)
```

应用配置：

```shell
source ~/.zshrc
```

## tmux 配置

```shell
cd ~
git clone https://github.com/gpakosz/.tmux.git
ln -s -f .tmux/.tmux.conf
cp .tmux/.tmux.conf.local .
```

tmux-resurrect - 持久化 session：

```shell
git clone https://github.com/tmux-plugins/tmux-resurrect ~/.tmux-resurrect
```

编辑 `~/.tmux.conf`，添加：

```
run-shell ~/.tmux-resurrect/resurrect.tmux
```

设置默认 shell，在 `~/.tmux.conf` 或 `/etc/tmux.conf` 中：

```
set-option -g default-shell /usr/bin/zsh
```

## jenv

```shell
git clone https://github.com/jenv/jenv.git ~/.jenv
echo 'export PATH="$HOME/.jenv/bin:$PATH"' >> ~/.zshrc
echo 'eval "$(jenv init -)"' >> ~/.zshrc
```

## zed（主力编辑器）

```shell
# 通过官方脚本（推荐）
curl -f https://zed.dev/install.sh | sh

# 或通过 pacman
sudo pacman -S zed
```

## ghostty（终端）

```shell
sudo pacman -S ghostty
```

换主题：

```shell
ghostty +list-themes
```

## vscodium

```shell
# 通过 AUR 助手（如 yay 或 paru）
yay -S vscodium-bin

# 或直接安装社区包
sudo pacman -S vscodium-bin
```

## 字体

### Lilex（主力编程字体，2026/12 起）

```shell
# 从 GitHub releases 下载（zip 内含 ttf），取 ttf 安装到系统字体目录后刷新缓存
# https://github.com/mishamyrt/Lilex/releases/download/2.630/Lilex.zip
sudo mkdir -p /usr/share/fonts/truetype/lilex
sudo fc-cache -fv
```

### Sarasa Mono（曾经的主力编程字体）

```shell
sudo pacman -S ttf-sarasa-gothic
```

### Jetbrains Mono

```shell
sudo pacman -S ttf-jetbrains-mono
```

### Cascadia Mono（曾经搭配 Windows Terminal）

```shell
# 通过 AUR
yay -S ttf-cascadia-code

# 或直接下载 Nerd Font 变体
# https://www.nerdfonts.com/font-downloads
```

### Noto Sans CJK

```shell
sudo pacman -S noto-fonts-cjk
```

## pi coding agent

```shell
npm install -g @earendil-works/pi-coding-agent

# 启动
pi
```

## codex

```shell
npm install -g @anthropic/codex

# 启动（yolo 模式直接一把梭）
codex
```

## diff-so-fancy

```shell
npm install -g diff-so-fancy

git config --global core.pager "diff-so-fancy | less --tabs=4 -RF"
git config --global interactive.diffFilter "diff-so-fancy --patch"
```

## neovim 配置

> 主力使用 lazyvim，仅用于编辑单个文件（如 .zshrc）。项目级别使用 zed。

https://www.lazyvim.org/

先备份：

```shell
# required
mv ~/.config/nvim{,.bak}

# optional but recommended
mv ~/.local/share/nvim{,.bak}
mv ~/.local/state/nvim{,.bak}
mv ~/.cache/nvim{,.bak}
```

Clone the starter：

```shell
git clone https://github.com/LazyVim/starter ~/.config/nvim
```

Remove the .git folder：

```shell
rm -rf ~/.config/nvim/.git
```

启动 neovim，会自动下载插件（最好打开网络代理）：

```shell
nvim
```

## 输入法（fcitx5）

> 以下仅限 Manjaro / KDE 环境，其他桌面参见 fcitx5 文档。

安装依赖：

```shell
sudo pacman -S fcitx5 fcitx5-qt fcitx5-gtk fcitx5-configtool fcitx5-rime
```

下载五笔（可选）：

下载 https://github.com/rime/rime-wubi ，将所有 `.yaml` 文件移动到 `/usr/share/rime-data`。

并在 `default.yaml` 里添加：

```yaml
schema_list:
  - schema: wubi86
```

添加启动配置，在 `~/.xprofile` 里添加：

```
export GTK_IM_MODULE=fcitx
export QT_IM_MODULE=fcitx
export XMODIFIERS="@im=fcitx"
```

开机时启动 fcitx5（仅限 KDE）：

System Settings -> Workspace -> Startup and Shutdown -> Autostart -> Add -> Add Application，搜索 `Fcitx5` 并添加。

## 命令行下连接蓝牙鼠标

```shell
bluetoothctl
```
