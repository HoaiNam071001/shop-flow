#!/usr/bin/env bash
# PostToolUse (Edit|Write): lint file JS/TS vừa sửa. Có lỗi → exit 2, gửi lỗi lại cho AI tự sửa.
set -uo pipefail

command -v jq >/dev/null 2>&1 || exit 0
FILE_PATH=$(jq -r '.tool_input.file_path // empty')
[ -z "$FILE_PATH" ] || [ ! -f "$FILE_PATH" ] && exit 0

case "$FILE_PATH" in
  *.ts|*.tsx|*.js|*.jsx|*.mjs|*.cjs) ;;
  *) exit 0 ;;
esac

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

if [ -x node_modules/.bin/eslint ]; then
  OUTPUT=$(node_modules/.bin/eslint --no-warn-ignored --max-warnings=0 "$FILE_PATH" 2>&1)
elif [ -x node_modules/.bin/oxlint ]; then
  OUTPUT=$(node_modules/.bin/oxlint --deny-warnings "$FILE_PATH" 2>&1)
else
  exit 0
fi
STATUS=$?

if [ $STATUS -ne 0 ]; then
  {
    echo "Lint failed for $FILE_PATH. Fix these issues (do not disable rules unless justified with a comment):"
    printf '%s\n' "$OUTPUT" | head -40
  } >&2
  exit 2
fi
exit 0
