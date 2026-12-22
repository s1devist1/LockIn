@echo off
rem LockIn installer for Windows. Run once after git clone:
rem double-click install.bat. It makes the ready app copy (app\dist)
rem and puts a clickable "LockIn" shortcut on the Desktop.

setlocal
cd /d "%~dp0"

if not exist app\src (
  echo LockIn app files not found ^(expected app\src next to install.bat^).
  pause
  exit /b 1
)

if exist app\dist rmdir /s /q app\dist
xcopy app\src app\dist /E /I /Q >nul

powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut('%USERPROFILE%\Desktop\LockIn.lnk'); $s.TargetPath='%~dp0start-lockin.bat'; $s.WorkingDirectory='%~dp0'; $s.Description='LockIn'; $s.Save()"

echo Done. Double-click "LockIn" on your Desktop.
echo If no shortcut appeared, just double-click start-lockin.bat in this folder.
pause
exit /b 0
