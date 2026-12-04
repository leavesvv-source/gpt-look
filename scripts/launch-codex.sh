#!/bin/sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
PORT="${GPT_LOOK_PORT:-9229}"
APP="/Applications/ChatGPT.app/Contents/MacOS/ChatGPT"

if [ ! -x "$APP" ]; then
  echo "找不到 ChatGPT.app 内的 Codex 启动程序。" >&2
  exit 1
fi

# 如果端口已经就绪，直接注入即可；如果进程存在但端口未开，提示先退出
if ! curl -sf "http://127.0.0.1:$PORT/json/list" >/dev/null 2>&1; then
  if pgrep -f "$APP" >/dev/null 2>&1; then
    echo "检测到已有未开启调试端口的 Codex 进程。请先按 ⌘Q 退出 Codex，再重新运行本脚本。" >&2
    exit 2
  fi
fi

exec node "$ROOT/src/cli.mjs" start --port "$PORT" "$@"
