#!/bin/sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
mkdir -p "$HOME/.gpt-look"
cp -R "$ROOT/assets" "$ROOT/src" "$ROOT/scripts" "$ROOT/preview.html" "$ROOT/preview.js" "$ROOT/preview.css" "$ROOT/package.json" "$ROOT/README.md" "$HOME/.gpt-look/"
chmod +x "$HOME/.gpt-look/scripts/"*.sh "$HOME/.gpt-look/scripts/"*.command 2>/dev/null || true
printf '%s\n' "gpt-look 已安装到 $HOME/.gpt-look（不修改 ChatGPT.app 任何文件）。"
printf '%s\n' "一键启动：~/.gpt-look/scripts/launch-codex.sh 或双击 ~/.gpt-look/scripts/start-gpt-look.command"
