#!/usr/bin/env bash
# LockIn uninstaller for Linux/macOS. Run from the cloned folder:
#   ./uninstall.sh
# It removes the Desktop shortcut made by install.sh and stops this clone's
# tiny server. It then asks before deleting the cloned folder itself.
# It does NOT uninstall Python, does NOT touch GitHub, and cannot clear
# browser-saved tasks (clear site data for 127.0.0.1:8767 in your browser
# if you also want those erased).

set -u

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PORT="${LOCKIN_PORT:-8767}"

# 1) Remove shortcuts created by install.sh (known filenames only).
rm -f "$HOME/Desktop/lockin-material-you-clone.desktop"
rm -f "$HOME/.local/share/applications/lockin-material-you-clone.desktop"
rm -f "$HOME/Desktop/LockIn.command"
rm -f "$HOME/Desktop/LockIn Material You.command"
echo "Desktop shortcut removed."

# 2) Stop this clone's server if it is running (match port + this folder).
if command -v pgrep >/dev/null 2>&1; then
  for PID in $(pgrep -f "http.server ${PORT} .*${SCRIPT_DIR}/app/dist" 2>/dev/null || true); do
    kill "$PID" 2>/dev/null || true
    echo "LockIn server stopped (process $PID)."
  done
fi

# 3) Ask before deleting the cloned folder itself.
printf "Delete this cloned LockIn folder too? Type y and press Enter for yes, anything else for no: "
read -r ANSWER || ANSWER=""
case "$ANSWER" in
  y|Y|yes|YES)
    (sleep 1; rm -rf "$SCRIPT_DIR") >/dev/null 2>&1 &
    echo "Removing the cloned folder now. Python is left installed, and GitHub is not touched."
    ;;
  *)
    echo "Folder kept. LockIn shortcut and server are removed; delete the folder yourself anytime."
    echo "Note: tasks saved in your browser are not deleted by this script."
    ;;
esac
