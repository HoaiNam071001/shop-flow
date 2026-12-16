#!/usr/bin/env bash
# PreToolUse (Edit|Write): chặn AI sửa file nhạy cảm / không được sửa tay.
# Exit 2 + stderr = chặn và gửi lý do lại cho AI.
set -uo pipefail

command -v jq >/dev/null 2>&1 || exit 0   # thiếu jq → không chặn (fail-open)

FILE_PATH=$(jq -r '.tool_input.file_path // empty')
[ -z "$FILE_PATH" ] && exit 0
FILE_PATH="${FILE_PATH//\\//}"            # chuẩn hoá đường dẫn Windows

# Mẫu được bảo vệ → lý do + cách làm đúng
declare -a PATTERNS=(
  "/.env|Secrets live in .env files. Ask the user to change them manually; update .env.example instead."
  "/.git/|Never edit git internals."
  "pnpm-lock.yaml|Lockfiles are generated. Use 'pnpm add/remove' (requires user approval)."
  "package-lock.json|Lockfiles are generated. Use the package manager instead."
  "yarn.lock|Lockfiles are generated. Use the package manager instead."
  "/src/generated/|Generated code is overwritten on build. Change the generator input instead."
  "/node_modules/|Never edit dependencies in node_modules."
)

for entry in "${PATTERNS[@]}"; do
  pattern="${entry%%|*}"
  reason="${entry#*|}"
  if [[ "/$FILE_PATH" == *"$pattern"* ]] && [[ "$FILE_PATH" != *".env.example" ]]; then
    echo "Blocked: '$FILE_PATH' is protected. $reason" >&2
    exit 2
  fi
done

# Migration đã commit thì không sửa, chỉ tạo migration mới
if [[ "$FILE_PATH" == *"/migrations/"* ]] && [ -e "$FILE_PATH" ]; then
  if git -C "${CLAUDE_PROJECT_DIR:-.}" ls-files --error-unmatch "$FILE_PATH" >/dev/null 2>&1; then
    echo "Blocked: '$FILE_PATH' is a committed migration. Create a new migration instead of editing it (see engineering-standards/architecture/database.md)." >&2
    exit 2
  fi
fi

exit 0
