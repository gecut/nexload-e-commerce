# Contributing to `apps/web`

## Prerequisites

- Node/pnpm workspace is installed.
- Dependencies installed at repository root.

## Local Development

From repository root:

```bash
pnpm --filter web dev
```

## Project Structure Contract

- `src/app`: route wiring only
- `src/modules`: feature/domain code
- `src/shared`: reusable infrastructure

Do not add new code to legacy-style folders (`components`, `libs`, `providers`).

## Naming Rules

- Files: `kebab-case`
- Components: `PascalCase`
- Private/internal file in module: prefix with `_`
- Module pages: semantic `*.page.tsx` names
- Auth terms: `signIn`, `sendOtp`, `verifyOtp`, `completeProfile`

## Adding a New Feature Module

1. Create `src/modules/<feature>/`.
2. Add:

- `pages/`
- `components/`
- `hooks/`
- `index.ts`

3. Export public UI API from `index.ts`; use `server.ts` for an explicit server-only public API.
4. Keep internals private (`_` prefix).
5. Add thin re-export route files in `src/app`.

## Import Rules

Allowed:

- `@/modules/<feature>`
- `@/modules/<feature>/server` from server code only
- `@/shared/ui`, `@/shared/lib`, `@/shared/ui/server`, `@/shared/lib/server`, `@/shared/lib/client`

Forbidden:

- importing another module internals directly
- importing another module `_private` files
- importing from legacy aliases (`@/components`, `@/libs`, `@/providers`)

## Runtime Rules

- Server-only code must remain server-only.
- Never export server-only code from barrels used by client components.
- Keep `payload/env` server-only and `client.ts` client-side.

## Pull Request Checklist

Before opening PR:

```bash
pnpm --filter web check-types
pnpm --filter web lint
```

PR must include:

- Architecture compliance (`app/modules/shared`)
- Boundary compliance (module index-only cross imports)
- No server/client leakage
- README update if route contracts or architectural rules changed

## Review Focus

Reviewers should prioritize:

- Behavioral regressions
- Boundary violations
- Server/client runtime leaks
- Missing type/lint validation
