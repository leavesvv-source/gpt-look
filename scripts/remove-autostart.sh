#!/bin/sh
set -eu

PLIST_PATH="$HOME/Library/LaunchAgents/com.gpt-look.autostart.plist"
APP_DIR="$HOME/Applications/Codex GPT Look.app"
UID_NUM=$(id -u)

/bin/launchctl bootout "gui/$UID_NUM/com.gpt-look.autostart" >/dev/null 2>&1 || true

if [ -f "$PLIST_PATH" ]; then
  rm -f "$PLIST_PATH"
  echo "✓ 已移除开机自启配置：$PLIST_PATH"
fi

if [ -d "$APP_DIR" ]; then
  mkdir -p "$HOME/.Trash"
  DEST="$HOME/.Trash/Codex-GPT-Look-$(date +%Y%m%d-%H%M%S).app"
  mv "$APP_DIR" "$DEST"
  echo "✓ 已将启动器移入废纸篓：$DEST"
fi

echo "已完成清理，未修改 /Applications/ChatGPT.app。"
