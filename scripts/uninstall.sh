#!/bin/sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
if [ -x "$ROOT/scripts/remove-autostart.sh" ]; then
  "$ROOT/scripts/remove-autostart.sh" || true
fi
TARGET="$HOME/.gpt-look"
if [ -d "$TARGET" ]; then
  DEST="$HOME/.Trash/gpt-look-$(date +%Y%m%d-%H%M%S)"
  mkdir -p "$HOME/.Trash"
  mv "$TARGET" "$DEST"
  echo "已移入废纸篓：$DEST"
else
  echo "没有找到 $TARGET"
fi
