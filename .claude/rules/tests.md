---
paths:
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "**/*.spec.ts"
  - "e2e/**"
  - "test/**"
---

# Test rules (engineering-standards/core/testing.md)

- Test behavior through the public API, not implementation details.
- AAA; test names "when … then …"; each test independent.
- Data from factories; do not copy-paste large objects.
- Mock only external boundaries; HTTP with MSW; time with fake timers.
- No fixed `sleep`; wait on a condition.
- React: query by role/label (`getByRole`), not class/test-id unless unavoidable.
- Snapshots only for small, stable output; never bulk `-u`.
- Run narrow: `pnpm vitest run <file>`.
