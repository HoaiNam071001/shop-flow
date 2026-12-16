@AGENTS.md

## Claude Code specifics

- Subagents: `code-reviewer` (use before opening a PR), `test-writer`.
- Hooks in `.claude/settings.json`: format + lint after edits, block dangerous files/commands, quick check before stopping.
- Path-scoped rules: `.claude/rules/` (api, migrations, tests, components).
