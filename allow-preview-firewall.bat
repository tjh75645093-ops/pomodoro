@echo off
setlocal

net session >nul 2>&1
if not %errorlevel%==0 (
  echo Please right-click this file and choose "Run as administrator".
  pause
  exit /b 1
)

netsh advfirewall firewall add rule name="Pomodoro Preview 4190" dir=in action=allow protocol=TCP localport=4190
echo.
echo Done. Port 4190 is allowed for Pomodoro preview.
pause
