# 快速启动说明

## 电脑端预览

双击运行：

```text
app/start-local.bat
```

启动后打开：

```text
http://127.0.0.1:4190/index.html
```

## 手机端预览

双击运行：

```text
app/start-mobile.bat
```

终端里会显示类似下面的手机访问地址：

```text
http://你的电脑局域网IP:4190/index.html
```

手机和电脑需要连接同一个 Wi-Fi。服务器窗口不要关闭，关闭后预览地址就不能访问。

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
