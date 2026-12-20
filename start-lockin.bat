@echo off
rem LockIn Material You starter for Windows.
rem Double-clicking this file (or its Desktop shortcut) starts a tiny
rem Python web server for app\dist if needed, then opens the browser
rem at http://127.0.0.1:8767/todo/

setlocal
cd /d "%~dp0"

if not exist app\dist (
  if not exist app\src (
    echo LockIn app files not found next to this starter ^(expected app\src^).
    pause
    exit /b 1
  )
  xcopy app\src app\dist /E /I /Q >nul
)

set "PY="
where py >nul 2>nul && set "PY=py"
if not defined PY where python >nul 2>nul && set "PY=python"
if not defined PY (
  echo Python was not found on this device.
  echo Install Python once from python.org ^(tick "Add python.exe to PATH"^), then run this again.
  pause
  exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%PY%' -ArgumentList '-m http.server 8767 --bind 127.0.0.1' -WorkingDirectory '%~dp0app\dist' -WindowStyle Minimized"
timeout /t 1 /nobreak >nul
start "" "http://127.0.0.1:8767/todo/"
exit /b 0
