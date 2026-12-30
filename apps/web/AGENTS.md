# AGENTS Guide (`apps/web`)

Execution contract for AI agents working under `apps/web`.

## Scope

- Applies to all changes inside `apps/web`. The contract of the repository ([AGENTS.md](../../AGENTS.md)) applies too.
- This is the storefront of a template. What only one shop needs belongs in the copy of that shop.
- Rendering, caching, tags, prefetching, warm-up, first load and measuring:
  [STOREFRONT-PERFORMANCE.md](../../docs/architecture/STOREFRONT-PERFORMANCE.md). Read it before you touch a route, a read of the CMS,
  a link or the layout.
- What belongs to the look and what to the functionality: [STOREFRONT-FEATURES.md](../../docs/architecture/STOREFRONT-FEATURES.md).
  Read it before any change. A new look edits only `.page`, `.layout`, `.skeleton`, `.comp`, `.hook`,
  `shared/ui`, CSS, and the markup in a `*.page.server` or `*.layout.server`; the reads there stay.

## Skills

Skills live under `.claude/skills` (Claude Code) and `.agents/skills` (other agents), the same set in both.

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
| `impeccable`                    | Shape, critique, audit, polish                                    |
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
| `learn-taste`                   | Owner design corrections into rules in `docs/design/DESIGN-SYSTEM.md`|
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
| `next-cache-components-optimizer` | A route that shows too little at once |
| `next-partial-prefetching-adoption` | Warnings about shells and prefetching |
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

## Architecture

Maintain the 3-layer structure:

```text
src/app      → routing only
src/modules  → domain logic + feature UI
src/shared   → reusable primitives + infrastructure
```

### `src/app`

Keep routes thin:

- Route files only export module pages, layouts, metadata, `ensureStatic` and `generateStaticParams`.
- No business logic.

### Modules

- Public UI API: `src/modules/<feature>/index.ts`
- Functionality for other modules: `src/modules/<feature>/features.ts`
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
| Local (same directory)     | Relative                                                            | `import { CardPrice } from "./card-price.comp.client"`   |
| Within same module         | Relative                                                            | `import { listTags } from "./_list-cache.util"` |
| Another module (look)      | `@/modules/<name>`                                                  | `import { ProductReviews } from "@/modules/reviews"`        |
| Another module (features)  | `@/modules/<name>/features`                                         | `import { useCart } from "@/modules/carts/features"`        |
| Another module (server)    | `@/modules/<name>/server`                                           | `import { getCatalog } from "@/modules/catalog/server"`     |
| Shared primitives          | `@/shared/ui`, `@/shared/lib` (or their `/server`, `/client` doors) | `import { LinkButton } from "@/shared/ui"`                  |
| Workspace package          | package name via `exports`                                          | `import { CACHE_TAGS } from "@repo/contracts/cache-tags"`   |
| Private intra-package path | `#...` via `package.json#imports`                                   | `import { normalize } from "#internal/normalize"`           |

### Enforced invariants (ESLint)

The ESLint rule `no-restricted-imports` in `eslint.config.js` will error on:

```ts
// ❌ bypasses module's public API — reaches into internal file
import { X } from "@/modules/auth/unified-auth-card.comp.client";

// ❌ imports another module's private (_-prefixed) file
import { OtpForm } from "@/modules/auth/_otp-form.comp.client";

// ✅ correct — public entry point
import { sanitizePhoneNumber } from "@/modules/auth/features";
```

### Module public entry points

Each module exposes at most four public entry points:

- `index.ts` — default export surface (RSC-safe or mixed)
- `server.ts` — server-only exports (never import on the client)
- `client.ts` — client-only exports (never import in RSC)
- `features.ts` — hooks and rules for other modules, no component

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
- Auth calls: `requestOtp`, `verifyOtp`, `loginWithPassword`, `completeProfile`

## UI & Hooks

### HeroUI

HeroUI v3 is the project's UI component library.

Do not introduce another general-purpose component system without explicit justification.

For storefront color, type, space, radius, elevation, layer, control and motion tokens,
light-theme behavior, Button/Chip variant choices, RTL, icons and images,
follow the [web design system](../../docs/design/DESIGN-SYSTEM.md).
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
- hotkeys/events: write an effect for a plain window listener, because `useEventListener` adds 4 KB to the page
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

## Required Validation

Before finalizing changes:

```bash
pnpm --filter web check-types
pnpm --filter web lint
```

and `bun test` in `apps/web`. A change that a visitor can feel also needs `pnpm --filter web e2e` against the running shop
([how](../../docs/architecture/STOREFRONT-PERFORMANCE.md#prove-that-a-change-did-not-slow-the-storefront)).

Also verify:

- no legacy alias imports
- no cross-module private imports
- no server-only leakage into the client graph
- no new request-time read in a layout or on a stored page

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
