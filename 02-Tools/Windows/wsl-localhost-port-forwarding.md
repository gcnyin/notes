---
created: 2026-12-18
updated: 2026-12-18
---
# WSL2 端口在 Windows 访问被拒（保留端口段冲突）

## 现象

WSL 内服务监听 `127.0.0.1:3080`（如 `dsh --profile web`），Windows 浏览器/Socket 访问 `http://127.0.0.1:3080` 直接连接被拒，经常要**重启电脑**才恢复，之后还会复发。

## 排查

```bash
# WSL 内确认监听正常
ss -ltnp | grep 3080
# -> LISTEN 127.0.0.1:3080  node (dsh --profile web)

# 从 Windows 逐个测试 WSL 的回环端口
powershell -NoProfile -Command "foreach ($p in 3080,9000,8890,23456) { ... ConnectAsync('127.0.0.1',$p) ... }"
# -> 3080 ERR，其它端口 OPEN
```

其它走同一个 `wslrelay` 的 WSL 端口全通，只有 3080 不通 → 不是 `wslrelay`、防火墙或 IPv6 解析问题，是**单个端口被 Windows 占用**。

再看 Windows 的 TCP 排除/保留端口段：

```powershell
netsh interface ipv4 show excludedportrange protocol=tcp
#   开始端口  结束端口
#       3028      3127     <- 3080 落在里面
```

## 根因

Hyper-V/WinNAT 的 HNS 会在**每次开机时动态重新分配**一批 excluded portrange。落在保留段内的端口，Windows 侧 WSL 的 localhost 端口代理无法绑定/转发，于是访问 `127.0.0.1:<port>` 被拒。

- 重启后 HNS 重新随机挑保留段，3080 多半不再被覆盖 → 看起来“重启就好”。
- 下次开机保留段可能又挪回来 → 反复复发。
- `wsl --shutdown` 通常无效：保留段是 Windows 启动时分配的，不随 WSL 重启变化。

## 解决办法

### A. 换端口（立刻生效）

```bash
dsh --profile web --port 4080   # 选一个不在保留段里的端口
```

`--port` 是官方参数，也可 `--port 0` 让系统随机分配空闲端口。

### B. 静态排除该端口（管理员 PowerShell）

```powershell
net stop winnat
netsh int ipv4 add excludedportrange protocol=tcp startport=3080 numberofports=1
net start winnat
```

把 3080 固定保留后，winnat 不再动态占用它。

### C. 改用 WSL mirrored 网络模式（推荐，一劳永逸）

Windows 11 22H2+ / WSL 2.0+，编辑 `C:\Users\<user>\.wslconfig`：

```ini
[wsl2]
networkingMode=mirrored
```

mirrored 模式下 WSL 与 Windows 共享同一个 loopback 协议栈，不再依赖 wslrelay 端口转发，也不受保留端口段影响。改完执行 `wsl --shutdown` 重启 WSL。

### 临时法（不推荐）

`dsh --profile web --host <WSL-IP>` 后 Windows 访问该 IP；但 WSL IP 每次重启会变，且 dsh 出于安全设计拒绝 `0.0.0.0` 通配绑定。
