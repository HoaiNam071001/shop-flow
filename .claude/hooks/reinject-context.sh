#!/usr/bin/env bash
# SessionStart (compact): sau khi hội thoại bị nén, nhắc lại điều quan trọng.
# stdout của hook SessionStart được thêm vào ngữ cảnh của AI.
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

if [ -f yarn.lock ]; then PM=yarn; elif [ -f package-lock.json ]; then PM=npm; else PM=pnpm; fi

cat <<EOF
Reminder after compaction:
- Verify before finishing: \`$PM run verify:quick\` (or \`$PM run verify\`); run narrow tests with \`$PM exec vitest run <path>\`.
- Follow CLAUDE.md and engineering-standards. Keep diffs small and in scope.
- Do not invent business content or data; ask when unclear.
EOF

if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "- Current branch: $(git branch --show-current 2>/dev/null)"
  echo "- Recent commits:"
  git log --oneline -5 2>/dev/null | sed 's/^/    /'
  CHANGED=$(git status --short 2>/dev/null | head -15)
  [ -n "$CHANGED" ] && { echo "- Uncommitted changes:"; printf '%s\n' "$CHANGED" | sed 's/^/    /'; }
fi
exit 0
