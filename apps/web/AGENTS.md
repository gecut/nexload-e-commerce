# AGENTS Guide (`apps/web`)

Execution contract for AI agents working under `apps/web`.

## Scope

- Applies to all changes inside `apps/web`.
- Primary architecture reference: `apps/web/README.md`.

## Skills

Skills live under `.agents/skills`.

Use a skill when:

1. The user explicitly requests it.
2. The task clearly matches its purpose.

Use the **minimum sufficient set**, state the application order, and read each selected `SKILL.md` before implementation. Load only required referenced material.

If a skill is unavailable, state it briefly and continue with the best fallback.

### Registry

Only installed skills are listed. Design skills run in the order given in
[`docs/design/DESIGN-SKILLS.md`](../../docs/design/DESIGN-SKILLS.md).

**Design and interaction**

| Skill                           | Purpose                                                            |
| ------------------------------- | ------------------------------------------------------------------ |
| `nexload-design-context`        | Validated context before a new surface or redesign                 |
| `impeccable`                    | `PRODUCT.md`, `DESIGN.md`, shape, critique, audit, polish          |
| `frontend-design`               | Visual decisions inside the committed system                       |
| `nexload-design`                | Tokens, spacing, radius, surfaces, RTL, CSS-system rules           |
| `heroui-react`                  | HeroUI v3 patterns                                                 |
| `heroui-migration`              | HeroUI v2 → v3 migration                                           |
| `emil-design-eng`               | Press, hover, popover and transition polish                        |
| `animate`                       | Building one animation                                             |
| `choreograph`                   | A group of elements that move together                             |
| `review-animations`             | Gate for every diff that adds or changes motion                    |
| `mobile-native`                 | Phone feel: tap highlight, `100dvh`, input zoom, safe areas        |
| `break-ui`                      | Worst-case Persian data before merge                               |
| `fix-layout-shift`              | CLS on load and after interaction                                  |
| `learn-taste`                   | Owner design corrections into rules in `DESIGN.md`                 |
| `prototype`                     | Competing variants behind a dev-only picker; explicit request only |
| `vercel-react-view-transitions` | View Transition API                                                |
| `persian`                       | Persian digits, text, money and dates                              |

**Quality and review**

| Skill                      | Purpose                               |
| -------------------------- | ------------------------------------- |
| `web-design-guidelines`    | UI guideline review                   |
| `accessibility`            | WCAG 2.2 audits/fixes                 |
| `web-quality-audit`        | Perf/a11y/SEO/best-practice audit     |
| `core-web-vitals`          | LCP/INP/CLS optimization              |
| `performance`              | General web performance               |
| `performance-optimization` | Profile-driven optimization           |
| `best-practices`           | Security, compatibility, code quality |
| `code-review-and-quality`  | Pre-merge code review                 |
| `seo`                      | SEO and metadata                      |

**Engineering**

| Skill                         | Purpose                                      |
| ----------------------------- | -------------------------------------------- |
| `nexload-way`                 | File roles, names, module layout, boundaries |
| `building-components`         | Accessible composable UI                     |
| `frontend-ui-engineering`     | Production UI engineering                    |
| `vercel-composition-patterns` | React composition patterns                   |
| `vercel-react-best-practices` | React/Next performance                       |
| `api-and-interface-design`    | API/module boundary design                   |
| `code-simplification`         | Behavior-preserving simplification           |
| `source-driven-development`   | Official-doc-driven implementation           |
| `planning-and-task-breakdown` | Implementation planning                      |
| `idea-refine`                 | Idea refinement                              |
| `context-engineering`         | Context/rule quality                         |
| `payload`                     | Payload CMS                                  |

Skill path:

```text
.agents/skills/<skill>/SKILL.md
```

## Architecture

Maintain the 3-layer structure:

```text
src/app      → routing only
src/modules  → domain logic + feature UI
src/shared   → reusable primitives + infrastructure
```

### `src/app`

Keep routes thin:

- Route files should delegate/re-export module pages/layouts.
- No business logic.

### Modules

- Public UI API: `src/modules/<feature>/index.ts`
- Server API: `src/modules/<feature>/server.ts`
- Never import another module's internals.
- `_`-prefixed files are private to their owning module.

### Shared

Reusable cross-feature logic belongs in `src/shared`.

Runtime boundaries:

- `src/shared/lib/client.ts`, `src/shared/ui/index.ts`, `src/shared/lib/index.ts` → never re-export a `.server` file
- `src/shared/lib/server.ts`, `src/shared/ui/server.ts` → server-only

Never expose server-only code through client-consumed barrels.

## Import Boundaries

### Allowed dependency directions

```text
app       → modules (public entry point)
app       → shared
modules   → shared
modules/A → modules/B (public entry point only)
```

### Import style rules

| Scope                      | Style                                                               | Example                                                     |
| -------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------- |
| Local (same directory)     | Relative                                                            | `import { ProductPrice } from "./product-price"`            |
| Within same module         | Relative                                                            | `import { calculatePrice } from "../model/calculate-price"` |
| Another module             | `@/modules/<name>`                                                  | `import { useCart } from "@/modules/carts"`                 |
| Another module (server)    | `@/modules/<name>/server`                                           | `import { getSession } from "@/modules/auth/server"`        |
| Shared primitives          | `@/shared/ui`, `@/shared/lib` (or their `/server`, `/client` doors) | `import { LinkButton } from "@/shared/ui"`                  |
| Workspace package          | package name via `exports`                                          | `import { productSchema } from "@repo/contracts/api"`       |
| Private intra-package path | `#...` via `package.json#imports`                                   | `import { normalize } from "#internal/normalize"`           |

### Enforced invariants (ESLint)

The ESLint rule `no-restricted-imports` in `eslint.config.js` will error on:

```ts
// ❌ bypasses module's public API — reaches into internal file
import { X } from "@/modules/auth/unified-auth-card.comp.client";

// ❌ imports another module's private (_-prefixed) file
import { OtpForm } from "@/modules/auth/_otp-form.comp.client";

// ✅ correct — public entry point
import { sanitizePhoneNumber } from "@/modules/auth";
```

### Module public entry points

Each module exposes at most three public entry points:

- `index.ts` — default export surface (RSC-safe or mixed)
- `server.ts` — server-only exports (never import on the client)
- `client.ts` — client-only exports (never import in RSC)

`_`-prefixed files are always private to their owning module.

### Forbidden patterns

```ts
import { x } from "@/modules/auth/_otp-form.comp.client"; // private file of another module
import { x } from "@/modules/articles/card.comp"; // internal file — use @/modules/articles
import { x } from "@/components/..."; // legacy alias — does not exist
import { x } from "@/libs/..."; // legacy alias — does not exist
import { x } from "@/providers/..."; // legacy alias — does not exist
import { x } from "@repo/contracts/src/..."; // direct src import — use package exports
```

## Naming

- Files: `kebab-case`
- Components: `PascalCase`
- Module pages: semantic `*.page.tsx`
- Auth actions:
  - `signIn`
  - `sendOtp`
  - `verifyOtp`
  - `completeProfile`

## UI & Hooks

### HeroUI

HeroUI v3 is the project's UI component library.

Do not introduce another general-purpose component system without explicit justification.

For storefront color, type, space, radius, elevation, layer, control and motion tokens,
light-theme behavior, Button/Chip variant choices, RTL, icons and images,
follow the [KolahatBox Web Design System](../../docs/design/DESIGN-SYSTEM.md).
For design, redesign and motion work, follow the skill order and rules in
[Design Skills](../../docs/design/DESIGN-SKILLS.md).

### ReactUse Hooks

`@reactuses/core` is the canonical general-purpose hooks library.

For generic React/browser behavior, prefer:

```text
React built-ins
→ existing project abstraction
→ @reactuses/core
→ custom generic hook
```

Before creating a reusable generic hook, check whether `@reactuses/core` already provides a suitable solution and verify its current API/SSR behavior.

This especially applies to:

- disclosure/open state (`useDisclosure`)
- debounce/throttle (`useDebounce`, `useDebounceFn`, `useThrottle`, `useThrottleFn`)
- media queries (`useMediaQuery`)
- storage (`useLocalStorage`, `useSessionStorage`)
- viewport/scroll (`useScroll`, `useWindowSize`, `useScreenSafeArea`)
- DOM measurement (`useElementSize`)
- resize/intersection observers (`useResizeObserver`, `useIntersectionObserver`, `useMutationObserver`)
- clipboard (`useClipboard`)
- click-outside (`useClickOutside`)
- hotkeys/events (`useEventListener`, `useKeyPress`)
- timers/lifecycle (`useTimeout`, `useInterval`, `useMount`, `useUnmount`)
- other generic browser utilities

Rules:

- Prefer ReactUse when it cleanly solves the problem.
- Prefer direct subpath imports:
  ```ts
  import { useDebounce } from "@reactuses/core/useDebounce";
  ```
- Do not wrap a ReactUse hook merely to rename it.
- Custom hooks should primarily represent domain-specific behavior.
- Do not add another general-purpose hooks library without explicit justification.
- HeroUI remains the UI layer.
- In Next.js, keep `"use client"` at the smallest necessary boundary; never convert a Server Component merely for convenience.

## Active Routes

```text
/
/shop
/shop/c/[slug]
/shop/c/[slug]/page/[page]
/shop/[slug]
/auth
/auth/login-password
/auth/login-otp
/auth/verify
/auth/complete-profile
/profile
/profile/orders
/profile/orders/[id]
/profile/wish-list
```

## Required Validation

Before finalizing changes:

```bash
pnpm --filter web check-types
pnpm --filter web lint
```

Also verify:

- no legacy alias imports
- no cross-module private imports
- no server-only leakage into the client graph

## Default Decision Rules

When uncertain:

- Prefer architectural boundaries over convenience.
- Cross-feature reusable logic → `src/shared`
- Feature-specific logic → owning `src/modules/<feature>`
- Generic React/browser behavior → check `@reactuses/core` before creating new abstractions

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
