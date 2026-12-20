@echo off
rem LockIn Material You uninstaller for Windows. Double-click uninstall.bat
rem in the cloned folder. It removes the Desktop shortcut made by
rem install.bat, stops the LockIn server on port 8767, and then asks
rem before deleting the cloned folder itself. It does NOT uninstall
rem Python, does NOT touch GitHub, and cannot clear browser-saved tasks
rem (clear site data for 127.0.0.1:8767 in your browser for those).

setlocal
cd /d "%~dp0"

del "%USERPROFILE%\Desktop\LockIn Material You.lnk" >nul 2>nul
echo Desktop shortcut removed.

powershell -NoProfile -ExecutionPolicy Bypass -Command "$p=(Get-NetTCPConnection -LocalPort 8767 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty OwningProcess); if($p){Stop-Process -Id $p -Force; 'LockIn server stopped.'}"

set /p DELETEFOLDER="Delete this cloned LockIn folder too? Type Y and press Enter for yes, anything else for no: "
if /I "%DELETEFOLDER%"=="Y" (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Sleep 2; Remove-Item -LiteralPath '%~dp0' -Recurse -Force"
  echo Removing the cloned folder now. Python is left installed, and GitHub is not touched.
) else (
  echo Folder kept. LockIn shortcut and server are removed; delete the folder yourself anytime.
  echo Note: tasks saved in your browser are not deleted by this script.
)
pause
exit /b 0
