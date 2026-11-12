---
created: 2026-11-12
updated: 2026-11-12
---
# macos network

连接vpn后，让指定域名的流量走vpn。

```
sudo route add -host prod-mysql-01.mysql.database.chinacloudapi.cn -interface ppp0 && \
  sudo route add -host proxysql.stey.com -interface ppp0
```
