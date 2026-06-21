# 快速启动说明

## 先记住

`app/start-mobile.bat` 是电脑上双击运行的启动脚本，不是手机浏览器地址。

手机不要打开：

```text
app/start-mobile.bat
```

手机要打开的是脚本启动后显示的 `Mobile preview` 地址，格式是：

```text
http://电脑局域网IP:4190/index.html
```

当前这台电脑的 WLAN IPv4 地址可能类似：

```text
http://10.149.237.177:4190/index.html
```

IP 会随着网络变化而变化，每次换 Wi-Fi 或重连热点后都要看启动窗口里的最新地址。

## 电脑端预览

1. 在电脑上双击运行：

```text
app/start-local.bat
```

2. 电脑浏览器打开：

```text
http://127.0.0.1:4190/index.html
```

## 手机端预览

1. 确认手机和电脑连接同一个 Wi-Fi，或者手机开热点给电脑连接。
2. 在电脑上双击运行：

```text
app/start-mobile.bat
```

3. 不要关闭弹出的启动窗口。
4. 找到窗口里的 `Mobile preview` 地址。
5. 把这个 `http://...:4190/index.html` 地址发到手机微信或手机浏览器打开。

## 命令行启动

电脑端：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File app/start.ps1
```

手机端：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File app/start.ps1 -Lan
```

停止服务：在启动窗口按 `Ctrl+C`。

## 手机显示没有网络时

优先检查这几项：

1. 手机打开的是 `http://电脑IP:4190/index.html`，不是 `app/start-mobile.bat`。
2. 电脑上的启动窗口还开着，关闭窗口后手机一定打不开。
3. 手机和电脑在同一个局域网里。公司网络、校园网、部分路由器访客 Wi-Fi 可能会禁止设备互相访问。
4. Windows 防火墙如果弹窗询问是否允许 Node.js 访问网络，要点允许。
5. 换了 Wi-Fi 或热点后，电脑 IP 会变化，要重新运行 `app/start-mobile.bat`，使用新的 `Mobile preview` 地址。

