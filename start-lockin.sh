#!/usr/bin/env bash
# LockIn Material You starter for Linux/macOS.
# Double-clicking the desktop icon (made by install.sh) runs this file:
# it starts a tiny Python web server for app/dist if needed, then opens
# the app in the default browser at http://127.0.0.1:8767/todo/
# This file finds its own folder, so it works wherever the repo was cloned.

set -u

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="$SCRIPT_DIR/app/dist"
SRC_DIR="$SCRIPT_DIR/app/src"
PORT="${LOCKIN_PORT:-8767}"
URL="http://127.0.0.1:${PORT}/todo/"
LOG_FILE="/tmp/lockin-material-you-server-${PORT}.log"

# First run after a fresh clone: make the ready-to-open dist copy.
if [ ! -d "$APP_DIR" ]; then
  if [ ! -d "$SRC_DIR" ]; then
    echo "LockIn app files not found next to this starter (expected app/src)."
    exit 1
  fi
  cp -r "$SRC_DIR" "$APP_DIR"
fi

PYTHON_BIN=""
if command -v python3 >/dev/null 2>&1; then
  PYTHON_BIN="python3"
elif command -v python >/dev/null 2>&1; then
  PYTHON_BIN="python"
else
  echo "Python was not found on this device."
  echo "Install Python once (python.org, or your Linux package manager), then run this again."
  exit 1
fi

server_up() {
  if command -v curl >/dev/null 2>&1; then
    curl -fsS --max-time 2 "$URL" >/dev/null 2>&1
  else
    return 1
  fi
}

if ! server_up; then
  nohup "$PYTHON_BIN" -m http.server "$PORT" --bind 127.0.0.1 --directory "$APP_DIR" >"$LOG_FILE" 2>&1 &
  for _ in $(seq 1 25); do
    if server_up; then
      break
    fi
    sleep 0.2
  done
fi

if [ "${LOCKIN_NO_OPEN:-0}" != "1" ]; then
  if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$URL" >/dev/null 2>&1 || true
  elif command -v open >/dev/null 2>&1; then
    open "$URL" >/dev/null 2>&1 || true
  fi
fi

echo "LockIn Material You is running at: $URL"
