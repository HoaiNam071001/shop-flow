---
paths:
  - "apps/web/src/components/**"
  - "apps/web/src/features/**/components/**"
  - "apps/web/src/**/*.tsx"
---

# Component rules (engineering-standards/stacks/react/)

- Component ≤ 150 lines (max 250); one main exported component per file; named export (unless the framework requires default).
- Before writing a new one, look for an existing shared component (table in CLAUDE.md). UI repeated a 2nd time → extract a component.
- `src/components/` never imports from `features/`, calls APIs, or holds business logic.
- Server data via TanStack Query (or Server Components); no `useEffect` + `fetch`.
- Handle loading / error / empty states.
- No hardcoding: text → i18n, routes → `ROUTES`, colors/spacing → tokens; no arbitrary Tailwind values.
- With SSR/SSG: no `Date.now()`, `Math.random()`, `window` during render.
- Select controls: only `Dropdown` (`@shopflow/ui`) or `FormDropdown` (react-hook-form); never a native `<select>` (ESLint blocks it).
- a11y: semantic elements, labels on inputs, keyboard operable.
