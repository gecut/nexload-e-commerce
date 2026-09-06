# AGENTS Guide (`apps/web`)

This file defines the execution contract for AI agents working inside `apps/web`.

## Scope

- Applies to all changes under `apps/web`.
- Primary architecture reference: `apps/web/README.md`.

## Skills Registry (`.agents/skills`)

Use the following skills as first-class guidance when planning and implementing changes.

| Skill                           | Purpose                                                  | Path                                                    |
| ------------------------------- | -------------------------------------------------------- | ------------------------------------------------------- |
| `accessibility`                 | WCAG 2.2 accessibility audits and fixes                  | `.agents/skills/accessibility/SKILL.md`                 |
| `api-and-interface-design`      | Stable API and module/interface boundary design          | `.agents/skills/api-and-interface-design/SKILL.md`      |
| `best-practices`                | Security, compatibility, and code-quality best practices | `.agents/skills/best-practices/SKILL.md`                |
| `building-components`           | Build accessible, composable UI components               | `.agents/skills/building-components/SKILL.md`           |
| `code-review-and-quality`       | Multi-axis code review before merge                      | `.agents/skills/code-review-and-quality/SKILL.md`       |
| `code-simplification`           | Refactor for clarity without behavior changes            | `.agents/skills/code-simplification/SKILL.md`           |
| `context-engineering`           | Improve context setup and rule quality                   | `.agents/skills/context-engineering/SKILL.md`           |
| `core-web-vitals`               | Improve LCP/INP/CLS and page experience                  | `.agents/skills/core-web-vitals/SKILL.md`               |
| `frontend-ui-engineering`       | Production-quality UI engineering                        | `.agents/skills/frontend-ui-engineering/SKILL.md`       |
| `heroui-migration`              | HeroUI v2 to v3 migration guidance                       | `.agents/skills/heroui-migration/SKILL.md`              |
| `heroui-react`                  | HeroUI v3 React usage patterns                           | `.agents/skills/heroui-react/SKILL.md`                  |
| `idea-refine`                   | Divergent/convergent idea refinement                     | `.agents/skills/idea-refine/SKILL.md`                   |
| `next-best-practices`           | Next.js architecture and runtime best practices          | `.agents/skills/next-best-practices/SKILL.md`           |
| `next-cache-components`         | Next.js 16 cache components patterns                     | `.agents/skills/next-cache-components/SKILL.md`         |
| `next-upgrade`                  | Upgrade to latest Next.js safely                         | `.agents/skills/next-upgrade/SKILL.md`                  |
| `payload`                       | Payload CMS modeling, hooks, and API troubleshooting     | `.agents/skills/payload/SKILL.md`                       |
| `performance`                   | General web-performance optimization                     | `.agents/skills/performance/SKILL.md`                   |
| `performance-optimization`      | Profile-driven performance improvements                  | `.agents/skills/performance-optimization/SKILL.md`      |
| `planning-and-task-breakdown`   | Break work into ordered implementation tasks             | `.agents/skills/planning-and-task-breakdown/SKILL.md`   |
| `seo`                           | Search optimization and metadata improvements            | `.agents/skills/seo/SKILL.md`                           |
| `source-driven-development`     | Source-cited implementation using official docs          | `.agents/skills/source-driven-development/SKILL.md`     |
| `vercel-composition-patterns`   | Scalable React composition patterns                      | `.agents/skills/vercel-composition-patterns/SKILL.md`   |
| `vercel-react-best-practices`   | Vercel React/Next.js performance patterns                | `.agents/skills/vercel-react-best-practices/SKILL.md`   |
| `vercel-react-view-transitions` | React View Transition API patterns                       | `.agents/skills/vercel-react-view-transitions/SKILL.md` |
| `web-design-guidelines`         | UI review against web interface guidelines               | `.agents/skills/web-design-guidelines/SKILL.md`         |
| `web-quality-audit`             | Full web quality audits (perf/a11y/SEO/best practices)   | `.agents/skills/web-quality-audit/SKILL.md`             |

## Skill Selection Policy

1. If a user explicitly names a skill, that skill must be used for the task.
2. If a task clearly matches a skill description, use that skill even when not explicitly named.
3. Use the minimum set of skills that fully covers the task, then state the order in which they are applied.
4. Open and follow each selected `SKILL.md` before implementation; load only the minimum referenced material required.
5. If a skill is missing or cannot be loaded, state this briefly and continue with the best fallback approach.

## Non-Negotiable Architecture Rules

1. Keep the 3-layer architecture:

- `src/app` = routing only
- `src/modules` = domain logic and feature UI
- `src/shared` = infrastructure and reusable primitives

2. Keep `src/app` thin:

- Route files should re-export module pages/layouts.
- No business logic in route files.

3. Keep module encapsulation:

- Public module UI API goes through `src/modules/<feature>/index.ts`; server-only APIs use `src/modules/<feature>/server.ts`.
- Never import another module internals directly.
- Files prefixed with `_` are private and must not be imported outside their module folder.

4. Keep runtime boundaries:

- `src/shared/lib/client.ts` is client-only.
- `src/shared/lib/env.ts` and `src/shared/lib/payload.ts` are server-only.
- Do not expose server-only imports through barrels consumed by client components.

5. Keep naming conventions:

- Files: `kebab-case`
- Components: `PascalCase`
- Semantic page names in module pages (`*.page.tsx`)
- Auth naming: `signIn` / `sendOtp` / `verifyOtp` / `completeProfile`

## Import Boundary Rules

Allowed:

- `app -> modules`
- `app -> shared`
- `modules -> shared`
- `modules/A -> modules/B` only via `@/modules/B` or its explicit server entrypoint

Forbidden:

- `modules/A -> modules/B/<internal-file>`
- importing `_private` files from outside owning module
- using legacy aliases (`@/components`, `@/libs`, `@/providers`)

## Route Contract

Active routes:

- `/`
- `/shop`
- `/shop/c/[slug]`
- `/shop/c/[slug]/page/[page]`
- `/shop/[slug]`
- `/auth`
- `/auth/login-password`
- `/auth/login-otp`
- `/auth/verify`
- `/auth/complete-profile`
- `/profile`
- `/profile/orders`
- `/profile/orders/[id]`
- `/profile/wish-list`

## Change Checklist (Required)

Before finalizing any change, run:

```bash
pnpm --filter web check-types
pnpm --filter web lint
```

And ensure:

- No import from `@/components`, `@/libs`, `@/providers`
- No cross-module import from `_` private files
- No server-only leakage to client graph

## When in doubt

- Prefer strict boundaries over convenience.
- If reusable across features, move to `src/shared`.
- If feature-specific, keep in owning module.
