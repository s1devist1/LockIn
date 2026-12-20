#!/usr/bin/env bash
# LockIn Material You installer for Linux/macOS. Run once after git clone:
#   ./install.sh
# It makes the ready app copy (app/dist) and puts a clickable
# "LockIn Material You" shortcut on the Desktop. After that, just click
# the desktop shortcut. Windows users: double-click install.bat instead.

set -eu

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

if [ ! -d "app/src" ]; then
  echo "LockIn app files not found (expected app/src next to install.sh)."
  exit 1
fi

# dist is generated output, so it is safe to rebuild it fresh.
rm -rf app/dist
cp -r app/src app/dist
chmod +x "$SCRIPT_DIR/start-lockin.sh"

case "$(uname -s)" in
  Darwin)
    DESKTOP_DIR="$HOME/Desktop"
    mkdir -p "$DESKTOP_DIR"
    COMMAND_FILE="$DESKTOP_DIR/LockIn Material You.command"
    printf '#!/bin/bash\n"%s/start-lockin.sh"\n' "$SCRIPT_DIR" > "$COMMAND_FILE"
    chmod +x "$COMMAND_FILE"
    echo "Done. Double-click 'LockIn Material You.command' on your Desktop."
    ;;
  Linux*)
    DESKTOP_DIR="$HOME/Desktop"
    MENU_DIR="$HOME/.local/share/applications"
    mkdir -p "$DESKTOP_DIR" "$MENU_DIR"
    for TARGET in "$DESKTOP_DIR/lockin-material-you-clone.desktop" "$MENU_DIR/lockin-material-you-clone.desktop"; do
      cat > "$TARGET" <<EOF
[Desktop Entry]
Type=Application
Version=1.0
Name=LockIn Material You
GenericName=LockIn Material You (local)
Comment=Your local LockIn Material You app
Exec="$SCRIPT_DIR/start-lockin.sh"
Icon=$SCRIPT_DIR/launcher/lockin.svg
Terminal=false
StartupNotify=true
Categories=Utility;
Keywords=lockin;todo;focus;timer;productivity;material;
EOF
      chmod +x "$TARGET"
    done
    if command -v update-desktop-database >/dev/null 2>&1; then
      update-desktop-database "$MENU_DIR" >/dev/null 2>&1 || true
    fi
    echo "Done. Click 'LockIn Material You' on your Desktop (or in your app menu)."
    ;;
  *)
    echo "Done. Run ./start-lockin.sh to open LockIn Material You."
    ;;
esac
