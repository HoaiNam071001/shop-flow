---
paths:
  - "apps/api/prisma/schema.prisma"
  - "apps/api/prisma/migrations/**"
  - "**/migrations/**"
---

# Database & migration rules (engineering-standards/architecture/database.md)

- Never edit a committed migration; always create a new one.
- Use expand → migrate → contract: renaming a column, adding NOT NULL or dropping a column takes several steps, one deploy each.
- Tables `snake_case` plural; columns `snake_case`; timestamps `timestamptz` named `*_at`; money `bigint`/`numeric`, never float.
- Index foreign keys; `CREATE INDEX CONCURRENTLY` on large tables.
- Separate schema migrations from data migrations; backfill in batches.
- A migration that deletes data or large tables → state risk + rollback plan in the PR description and ask the user first.
