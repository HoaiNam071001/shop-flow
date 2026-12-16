#!/usr/bin/env bash
# Stop: trước khi AI báo xong, nếu có file JS/TS thay đổi thì chạy kiểm tra nhanh.
# Lỗi → exit 2: AI chưa được dừng, nhận lỗi để sửa tiếp.
# Chỉ chạy kiểm tra nhanh (typecheck); test đầy đủ để AI chạy hẹp và CI chạy toàn bộ.
set -uo pipefail

INPUT=$(cat)
command -v jq >/dev/null 2>&1 || exit 0

# Đã bị chặn một lần và AI đang tiếp tục → không chặn lặp vô hạn
if [ "$(printf '%s' "$INPUT" | jq -r '.stop_hook_active // false')" = "true" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0

CHANGED=$( { git diff --name-only HEAD 2>/dev/null; git ls-files --others --exclude-standard 2>/dev/null; } \
  | grep -E '\.(ts|tsx|js|jsx|mjs|cjs)$' || true)
[ -z "$CHANGED" ] && exit 0

# Package manager theo lockfile (mặc định pnpm)
if [ -f pnpm-lock.yaml ]; then PM=pnpm
elif [ -f yarn.lock ]; then PM=yarn
elif [ -f package-lock.json ]; then PM=npm
else PM=pnpm; fi

# Ưu tiên script của dự án: verify:quick → typecheck
if [ -f package.json ] && jq -e '.scripts["verify:quick"]' package.json >/dev/null 2>&1; then
  CMD="$PM run -s verify:quick"
elif [ -f package.json ] && jq -e '.scripts.typecheck' package.json >/dev/null 2>&1; then
  CMD="$PM run -s typecheck"
else
  exit 0
fi
command -v "$PM" >/dev/null 2>&1 || exit 0

OUTPUT=$($CMD 2>&1)
if [ $? -ne 0 ]; then
  {
    echo "Verification failed ('$CMD'). Fix these errors before finishing, or explain to the user why they remain:"
    printf '%s\n' "$OUTPUT" | grep -v '^\s*$' | head -40
  } >&2
  exit 2
fi
exit 0
