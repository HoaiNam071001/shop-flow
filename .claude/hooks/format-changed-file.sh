#!/usr/bin/env bash
# PostToolUse (Edit|Write): format file vừa sửa bằng Prettier. Không bao giờ chặn.
set -uo pipefail

command -v jq >/dev/null 2>&1 || exit 0
FILE_PATH=$(jq -r '.tool_input.file_path // empty')
[ -z "$FILE_PATH" ] || [ ! -f "$FILE_PATH" ] && exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
[ -x node_modules/.bin/prettier ] || exit 0   # dự án chưa cài Prettier → bỏ qua

node_modules/.bin/prettier --write --ignore-unknown "$FILE_PATH" >/dev/null 2>&1 || true
exit 0
