#!/usr/bin/env bash
# PreToolUse (Bash): chặn lệnh nguy hiểm. Bổ sung cho permissions.deny (vốn so khớp theo tiền tố).
set -uo pipefail

command -v jq >/dev/null 2>&1 || exit 0

CMD=$(jq -r '.tool_input.command // empty')
[ -z "$CMD" ] && exit 0
LOWER=$(printf '%s' "$CMD" | tr '[:upper:]' '[:lower:]')

block() {
  echo "Blocked: $1" >&2
  exit 2
}

# Xoá hàng loạt ở root / home / thư mục cha
if printf '%s' "$LOWER" | grep -Eq 'rm[[:space:]]+(-[a-z]*r[a-z]*f|-[a-z]*f[a-z]*r|-r[[:space:]]+-f|-f[[:space:]]+-r)[a-z]*[[:space:]]+(/|~|\$home|\.\.|\*)([[:space:]]|/|$)'; then
  block "recursive delete of a root/home/parent path. Delete specific files inside the project instead."
fi

# Force push (mọi nhánh) và push thẳng lên main/master
if printf '%s' "$LOWER" | grep -Eq 'git[[:space:]]+push.*(--force|[[:space:]]-f([[:space:]]|$)|--force-with-lease)'; then
  block "force push is not allowed. Ask the user to do it manually if truly needed."
fi
if printf '%s' "$LOWER" | grep -Eq 'git[[:space:]]+push[[:space:]]+[^[:space:]]+[[:space:]]+(main|master)([[:space:]]|$)'; then
  block "pushing directly to main/master. Push a feature branch and open a PR."
fi

# Viết lại lịch sử / xoá thay đổi chưa commit
if printf '%s' "$LOWER" | grep -Eq 'git[[:space:]]+(reset[[:space:]]+--hard|clean[[:space:]]+-[a-z]*f)'; then
  block "this discards uncommitted work. Ask the user first."
fi

# Database phá huỷ
if printf '%s' "$LOWER" | grep -Eq '(migrate[[:space:]]+reset|db[[:space:]]+push[[:space:]].*--force-reset|drop[[:space:]]+(table|database|schema)|truncate[[:space:]]+table)'; then
  block "destructive database command. Write a migration or ask the user."
fi

# Đọc secret qua shell
if printf '%s' "$LOWER" | grep -Eq '(cat|less|more|head|tail|grep|source|\.)[[:space:]]+[^|;&]*\.env([[:space:]]|$|\.[a-z]+)' \
   && ! printf '%s' "$LOWER" | grep -q '\.env\.example'; then
  block "reading .env files is not allowed. Use .env.example to learn variable names."
fi

# Tải và chạy script từ Internet
if printf '%s' "$LOWER" | grep -Eq '(curl|wget)[^|]*\|[[:space:]]*(sudo[[:space:]]+)?(ba|z)?sh'; then
  block "piping a downloaded script into a shell. Download, review, then run explicitly."
fi

# Publish / deploy
if printf '%s' "$LOWER" | grep -Eq '(npm|pnpm|yarn)[[:space:]]+publish|vercel[[:space:]]+(deploy[[:space:]]+)?--prod'; then
  block "publishing/deploying to production must be done by a human or CI."
fi

exit 0
