#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
INSTALL_DIR="$HOME/.gpt-look"
APP_DIR="$HOME/Applications/Codex GPT Look.app"
PLIST_DIR="$HOME/Library/LaunchAgents"
PLIST_PATH="$PLIST_DIR/com.gpt-look.autostart.plist"
ICON_SRC="/Applications/ChatGPT.app/Contents/Resources/electron.icns"

# 1. Sync latest gpt-look files into ~/.gpt-look
"$ROOT/scripts/install.sh" >/dev/null

# 2. Resolve absolute Node.js path so launchd works even with minimal PATH
NODE_BIN=$(command -v node 2>/dev/null || true)
if [ -z "$NODE_BIN" ]; then
  for candidate in "$HOME/.local/bin/node" /opt/homebrew/bin/node /usr/local/bin/node /Applications/ChatGPT.app/Contents/Resources/node; do
    if [ -x "$candidate" ]; then
      NODE_BIN="$candidate"
      break
    fi
  done
fi
if [ -z "$NODE_BIN" ]; then
  echo "找不到 Node.js，请先安装 Node.js 20+。" >&2
  exit 1
fi

# 3. Create lightweight native macOS launcher bundle ~/Applications/Codex GPT Look.app
mkdir -p "$APP_DIR/Contents/MacOS" "$APP_DIR/Contents/Resources"
if [ -f "$ICON_SRC" ]; then
  cp "$ICON_SRC" "$APP_DIR/Contents/Resources/electron.icns"
fi

cat > "$APP_DIR/Contents/Info.plist" << 'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>zh_CN</string>
  <key>CFBundleExecutable</key>
  <string>CodexGPTLook</string>
  <key>CFBundleIconFile</key>
  <string>electron.icns</string>
  <key>CFBundleIdentifier</key>
  <string>com.gpt-look.launcher</string>
  <key>CFBundleInfoDictionaryVersion</key>
  <string>6.0</string>
  <key>CFBundleName</key>
  <string>Codex GPT Look</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleShortVersionString</key>
  <string>1.0.0</string>
  <key>LSMinimumSystemVersion</key>
  <string>13.0</string>
  <key>LSUIElement</key>
  <true/>
</dict>
</plist>
PLIST

cat > "$APP_DIR/Contents/MacOS/CodexGPTLook" << LAUNCHER
#!/bin/sh
set -eu
PORT="\${GPT_LOOK_PORT:-9229}"
INSTALL_DIR="\$HOME/.gpt-look"
APP_BIN="/Applications/ChatGPT.app/Contents/MacOS/ChatGPT"

NODE_BIN="$NODE_BIN"
if [ ! -x "\$NODE_BIN" ]; then
  for candidate in "\$HOME/.local/bin/node" /opt/homebrew/bin/node /usr/local/bin/node /Applications/ChatGPT.app/Contents/Resources/node; do
    if [ -x "\$candidate" ]; then NODE_BIN="\$candidate"; break; fi
  done
fi

if [ ! -x "\$APP_BIN" ] || [ ! -x "\$NODE_BIN" ] || [ ! -f "\$INSTALL_DIR/src/cli.mjs" ]; then
  exit 1
fi

# If Codex is already running without debug port, notify cleanly instead of hanging
if ! /usr/bin/curl -sf "http://127.0.0.1:\$PORT/json/list" >/dev/null 2>&1; then
  if /usr/bin/pgrep -f "\$APP_BIN" >/dev/null 2>&1; then
    /usr/bin/osascript -e 'display notification "请先按 ⌘Q 退出原版 Codex，再点击 Codex GPT Look 启动。" with title "GPT Look"' >/dev/null 2>&1 || true
    exit 0
  fi
fi

"\$NODE_BIN" "\$INSTALL_DIR/src/cli.mjs" start --port "\$PORT" >/tmp/gpt-look-autostart.log 2>&1 || true
/usr/bin/open -a /Applications/ChatGPT.app >/dev/null 2>&1 || true
exit 0
LAUNCHER
chmod +x "$APP_DIR/Contents/MacOS/CodexGPTLook"

# 4. Create one-shot LaunchAgent (RunAtLoad=true, KeepAlive=false => zero background daemon)
mkdir -p "$PLIST_DIR"
cat > "$PLIST_PATH" << AGENT
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.gpt-look.autostart</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/sh</string>
    <string>-c</string>
    <string>sleep 4 &amp;&amp; exec "$APP_DIR/Contents/MacOS/CodexGPTLook"</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <false/>
  <key>LimitLoadToSessionType</key>
  <string>Aqua</string>
  <key>StandardOutPath</key>
  <string>/tmp/gpt-look-autostart.log</string>
  <key>StandardErrorPath</key>
  <string>/tmp/gpt-look-autostart.log</string>
</dict>
</plist>
AGENT

/usr/bin/plutil -lint "$PLIST_PATH" >/dev/null

# Register with launchd cleanly (unload previous if any)
UID_NUM=$(id -u)
/bin/launchctl bootout "gui/$UID_NUM/com.gpt-look.autostart" >/dev/null 2>&1 || true
/bin/launchctl bootstrap "gui/$UID_NUM" "$PLIST_PATH"

printf '%s\n' "✓ 已创建无黑框启动器：${APP_DIR}（可拖到程序坞 Dock 替代原图标）"
printf '%s\n' "✓ 已启用零常驻开机自启：${PLIST_PATH}（登录后运行一次并自动退出）"
printf '%s\n' "如需取消开机自启：~/.gpt-look/scripts/remove-autostart.sh"
