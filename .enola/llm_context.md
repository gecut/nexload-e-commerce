# Architecture Snapshot

## Repository Map

469 modules, 9775 symbols, grouped by area. Every module is in `facts.jsonl`, or query_facts(kind="module").

| Area | Modules | Symbols | Languages |
|------|---------|---------|-----------|
| `apps` | 110 | 3374 | typescript |
| `.agents` | 153 | 2623 | python, typescript |
| `.claude` | 153 | 2623 | python, typescript |
| `.superpowers` | 2 | 546 | typescript |
| `packages` | 43 | 362 | typescript |
| `.codex` | 6 | 170 | python |
| `scripts` | 1 | 76 | typescript |
| `.` | 1 | 1 | typescript |

Largest modules:
- `apps/cms/src/generated` — 1130 symbols (typescript)
- `.agents/skills/design-taste-frontend/scripts` — 572 symbols (typescript)
- `.claude/skills/design-taste-frontend/scripts` — 572 symbols (typescript)
- `.superpowers/sdd/2026-12-04-remediation-backlog` — 418 symbols (typescript)
- `apps/web/src/modules/catalog` — 160 symbols (typescript)
- `apps/web/src/shared/ui` — 156 symbols (typescript)
- `.agents/skills/ui-ux-pro-max/scripts` — 149 symbols (python)
- `.claude/skills/ui-ux-pro-max/scripts` — 149 symbols (python)
- `.agents/skills/design-taste-frontend/assets/objects/product-render` — 129 symbols (typescript)
- `.claude/skills/design-taste-frontend/assets/objects/product-render` — 129 symbols (typescript)
- `.superpowers/sdd/2026-12-06-nexload-way-bigbang` — 128 symbols (typescript)
- `apps/web/src/shared/lib` — 109 symbols (typescript)
- `.agents/skills/design-taste-frontend/assets/effects` — 106 symbols (typescript)
- `.claude/skills/design-taste-frontend/assets/effects` — 106 symbols (typescript)
- `.agents/skills/design-taste-frontend/assets/diagrams` — 100 symbols (typescript)
- `.claude/skills/design-taste-frontend/assets/diagrams` — 100 symbols (typescript)
- `.agents/skills/design-taste-frontend/assets/objects/_print-core` — 97 symbols (typescript)
- `.claude/skills/design-taste-frontend/assets/objects/_print-core` — 97 symbols (typescript)
- `apps/cms/src/modules/sms` — 97 symbols (typescript)
- `apps/cms/src/modules/orders` — 96 symbols (typescript)

## Extraction Quality

- Files parsed: **3305** / 15095 seen (281 file(s) + 28 directory tree(s) skipped by ignore globs)
- Parse errors: 0

## Architecture Pattern

**Architecture pattern: nextjs** (confidence: 38%)

Recognised nextjs from directory names: 158 of 421 typescript modules classified — 97% of this repository's 435 modules. Of 44 imports between ordered layers, 39 run inward and 5 against it (89% obey the order); the 5 are reported separately below.

Layer mapping:
- module ".agents/skills/design-taste-frontend/assets/components" maps to layer "components"
- module ".agents/skills/design-taste-frontend/assets/components/fx-avatar" maps to layer "components"
- module ".agents/skills/design-taste-frontend/assets/components/fx-band" maps to layer "components"
- module ".agents/skills/design-taste-frontend/assets/components/fx-bars" maps to layer "components"
- module ".agents/skills/design-taste-frontend/assets/components/fx-button" maps to layer "components"
- module ".agents/skills/design-taste-frontend/assets/components/fx-chart" maps to layer "components"
- module ".agents/skills/design-taste-frontend/assets/components/fx-dither-object" maps to layer "components"
- module ".agents/skills/design-taste-frontend/assets/components/fx-feature-card" maps to layer "components"
- module ".agents/skills/design-taste-frontend/assets/components/fx-globe" maps to layer "components"
- module ".agents/skills/design-taste-frontend/assets/components/fx-headline" maps to layer "components"
- module ".agents/skills/design-taste-frontend/assets/components/fx-icon-tiles" maps to layer "components"
- module ".agents/skills/design-taste-frontend/assets/components/fx-logos" maps to layer "components"
- … and 146 more (query_insights(explainer="layers") for all)

## How to Add a Feature

This code is laid out as **nextjs**. A dependency runs from an outer layer to an inner one, so a feature is built inward:

1. **pages** — e.g. `apps/cms/src/app/(frontend)`
2. **components** — e.g. `.agents/skills/design-taste-frontend/assets/components`
3. **api** — e.g. `.agents/skills/zod/.github/check/stubs/api/users`
4. **lib, types** — e.g. `apps/api/src/shared/lib`

## Entry Points

79 handlers, 15 shown:
- **handler**: `apps/api/src/modules/health.createApiHealthRouteHandlers` (apps/api/src/modules/health/probe.endpoint.ts)
- **handler**: `apps/api/src/modules/health.registerApiServerHealthMetrics` (apps/api/src/modules/health/manager.service.ts)
- **handler**: `apps/api/src/modules/payments.createZibalCallbackHandler` (apps/api/src/modules/payments/zibal-callback.endpoint.ts)
- **handler**: `apps/api/src/modules/payments.handleZibalCallback.allow` (apps/api/src/modules/payments/zibal-callback.endpoint.ts)
- **handler**: `apps/api/src/modules/payments.handleZibalCallback.recordGatewayFailure` (apps/api/src/modules/payments/zibal-callback.endpoint.ts)
- **handler**: `apps/cms/src/modules/auth.authHandlers.authenticatePassword` (apps/cms/src/modules/auth/login.operations.ts)
- **handler**: `apps/cms/src/modules/auth.authHandlers.requestOtp` (apps/cms/src/modules/auth/login.operations.ts)
- **handler**: `apps/cms/src/modules/auth.authHandlers.revokeSessions` (apps/cms/src/modules/auth/login.operations.ts)
- **handler**: `apps/cms/src/modules/auth.authHandlers.setPassword` (apps/cms/src/modules/auth/login.operations.ts)
- **handler**: `apps/cms/src/modules/auth.verifyOtpHandler` (apps/cms/src/modules/auth/_verify-otp.operations.ts)
- **handler**: `apps/cms/src/modules/carts.cartHandlers.clear` (apps/cms/src/modules/carts/cart.operations.ts)
- **handler**: `apps/cms/src/modules/carts.cartHandlers.get` (apps/cms/src/modules/carts/cart.operations.ts)
- **handler**: `apps/cms/src/modules/carts.cartHandlers.merge` (apps/cms/src/modules/carts/cart.operations.ts)
- **handler**: `apps/cms/src/modules/carts.cartHandlers.quote` (apps/cms/src/modules/carts/cart.operations.ts)
- **handler**: `apps/cms/src/modules/carts.cartHandlers.removeItem` (apps/cms/src/modules/carts/cart.operations.ts)
- … and 64 more (query_facts(kind="route") for all)
- **main**: `.agents/skills/heroui-migration/scripts.main` (.agents/skills/heroui-migration/scripts/get_component_migration_guides.mjs)
- **main**: `.agents/skills/heroui-migration/scripts.main` (.agents/skills/heroui-migration/scripts/get_hooks_migration_guide.mjs)
- **main**: `.agents/skills/heroui-migration/scripts.main` (.agents/skills/heroui-migration/scripts/get_migration_guide.mjs)
- **main**: `.agents/skills/heroui-migration/scripts.main` (.agents/skills/heroui-migration/scripts/get_styling_migration_guide.mjs)
- **main**: `.agents/skills/heroui-migration/scripts.main` (.agents/skills/heroui-migration/scripts/list_migration_guides.mjs)
- **main**: `.agents/skills/heroui-react/scripts.main` (.agents/skills/heroui-react/scripts/get_component_docs.mjs)
- **main**: `.agents/skills/heroui-react/scripts.main` (.agents/skills/heroui-react/scripts/get_docs.mjs)
- **main**: `.agents/skills/heroui-react/scripts.main` (.agents/skills/heroui-react/scripts/get_source.mjs)
- **main**: `.agents/skills/heroui-react/scripts.main` (.agents/skills/heroui-react/scripts/get_styles.mjs)
- **main**: `.agents/skills/heroui-react/scripts.main` (.agents/skills/heroui-react/scripts/get_theme.mjs)
- **main**: `.agents/skills/heroui-react/scripts.main` (.agents/skills/heroui-react/scripts/list_components.mjs)
- **main**: `.agents/skills/nexload-design-context/scripts/validate.main` (.agents/skills/nexload-design-context/scripts/validate.py)
- **main**: `.agents/skills/nexload-way/scripts.main` (.agents/skills/nexload-way/scripts/doctrine.mjs)
- **main**: `.agents/skills/skill-creator/eval-viewer/generate_review.main` (.agents/skills/skill-creator/eval-viewer/generate_review.py)
- **main**: `.agents/skills/skill-creator/scripts/aggregate_benchmark.main` (.agents/skills/skill-creator/scripts/aggregate_benchmark.py)
- **main**: `.agents/skills/skill-creator/scripts/generate_report.main` (.agents/skills/skill-creator/scripts/generate_report.py)
- **main**: `.agents/skills/skill-creator/scripts/improve_description.main` (.agents/skills/skill-creator/scripts/improve_description.py)
- **main**: `.agents/skills/skill-creator/scripts/package_skill.main` (.agents/skills/skill-creator/scripts/package_skill.py)
- **main**: `.agents/skills/skill-creator/scripts/run_eval.main` (.agents/skills/skill-creator/scripts/run_eval.py)
- **main**: `.agents/skills/skill-creator/scripts/run_loop.main` (.agents/skills/skill-creator/scripts/run_loop.py)
- **main**: `.agents/skills/ui-ux-pro-max/scripts/validate_data.main` (.agents/skills/ui-ux-pro-max/scripts/validate_data.py)
- **main**: `.agents/skills/writing-skills.main` (.agents/skills/writing-skills/render-graphs.js)
- **main**: `.claude/skills/heroui-migration/scripts.main` (.claude/skills/heroui-migration/scripts/get_component_migration_guides.mjs)
- **main**: `.claude/skills/heroui-migration/scripts.main` (.claude/skills/heroui-migration/scripts/get_hooks_migration_guide.mjs)
- **main**: `.claude/skills/heroui-migration/scripts.main` (.claude/skills/heroui-migration/scripts/get_migration_guide.mjs)
- **main**: `.claude/skills/heroui-migration/scripts.main` (.claude/skills/heroui-migration/scripts/get_styling_migration_guide.mjs)
- **main**: `.claude/skills/heroui-migration/scripts.main` (.claude/skills/heroui-migration/scripts/list_migration_guides.mjs)
- **main**: `.claude/skills/heroui-react/scripts.main` (.claude/skills/heroui-react/scripts/get_component_docs.mjs)
- **main**: `.claude/skills/heroui-react/scripts.main` (.claude/skills/heroui-react/scripts/get_docs.mjs)
- **main**: `.claude/skills/heroui-react/scripts.main` (.claude/skills/heroui-react/scripts/get_source.mjs)
- **main**: `.claude/skills/heroui-react/scripts.main` (.claude/skills/heroui-react/scripts/get_styles.mjs)
- **main**: `.claude/skills/heroui-react/scripts.main` (.claude/skills/heroui-react/scripts/get_theme.mjs)
- **main**: `.claude/skills/heroui-react/scripts.main` (.claude/skills/heroui-react/scripts/list_components.mjs)
- **main**: `.claude/skills/nexload-design-context/scripts/validate.main` (.claude/skills/nexload-design-context/scripts/validate.py)
- **main**: `.claude/skills/nexload-way/scripts.main` (.claude/skills/nexload-way/scripts/doctrine.mjs)
- **main**: `.claude/skills/skill-creator/eval-viewer/generate_review.main` (.claude/skills/skill-creator/eval-viewer/generate_review.py)
- **main**: `.claude/skills/skill-creator/scripts/aggregate_benchmark.main` (.claude/skills/skill-creator/scripts/aggregate_benchmark.py)
- **main**: `.claude/skills/skill-creator/scripts/generate_report.main` (.claude/skills/skill-creator/scripts/generate_report.py)
- **main**: `.claude/skills/skill-creator/scripts/improve_description.main` (.claude/skills/skill-creator/scripts/improve_description.py)
- **main**: `.claude/skills/skill-creator/scripts/package_skill.main` (.claude/skills/skill-creator/scripts/package_skill.py)
- **main**: `.claude/skills/skill-creator/scripts/run_eval.main` (.claude/skills/skill-creator/scripts/run_eval.py)
- **main**: `.claude/skills/skill-creator/scripts/run_loop.main` (.claude/skills/skill-creator/scripts/run_loop.py)
- **main**: `.claude/skills/ui-ux-pro-max/scripts/validate_data.main` (.claude/skills/ui-ux-pro-max/scripts/validate_data.py)
- **main**: `.claude/skills/writing-skills.main` (.claude/skills/writing-skills/render-graphs.js)
- **main**: `.codex/skills/design-system/scripts/fetch-background.main` (.codex/skills/design-system/scripts/fetch-background.py)
- **main**: `.codex/skills/design-system/scripts/generate-slide.main` (.codex/skills/design-system/scripts/generate-slide.py)
- **main**: `.codex/skills/design-system/scripts/html-token-validator.main` (.codex/skills/design-system/scripts/html-token-validator.py)
- **main**: `.codex/skills/design-system/scripts/search-slides.main` (.codex/skills/design-system/scripts/search-slides.py)
- **main**: `.codex/skills/design-system/scripts/slide-token-validator.main` (.codex/skills/design-system/scripts/slide-token-validator.py)
- **main**: `.codex/skills/design/scripts/cip/generate.main` (.codex/skills/design/scripts/cip/generate.py)
- **main**: `.codex/skills/design/scripts/cip/render-html.main` (.codex/skills/design/scripts/cip/render-html.py)
- **main**: `.codex/skills/design/scripts/cip/search.main` (.codex/skills/design/scripts/cip/search.py)
- **main**: `.codex/skills/design/scripts/icon/generate.main` (.codex/skills/design/scripts/icon/generate.py)
- **main**: `.codex/skills/design/scripts/logo/generate.main` (.codex/skills/design/scripts/logo/generate.py)
- **main**: `.codex/skills/ui-styling/scripts/shadcn_add.main` (.codex/skills/ui-styling/scripts/shadcn_add.py)
- **main**: `.codex/skills/ui-styling/scripts/tailwind_config_gen.main` (.codex/skills/ui-styling/scripts/tailwind_config_gen.py)
- **main**: `apps/cms/scripts.main` (apps/cms/scripts/seed-production.ts)
- **main**: `scripts.main` (scripts/check-design-tokens.mjs)
- **main**: `scripts.main` (scripts/check-doctrine-names.mjs)
62 routes, 15 shown:
- **route** ALL `/api/[...slug]` (apps/cms/src/app/(payload)/api/[...slug]/route.ts)
- **route** ALL `/api/health/diagnostics` (apps/cms/src/app/api/health/diagnostics/route.ts)
- **route** ALL `/api/health/diagnostics` (apps/web/src/app/api/health/diagnostics/route.ts)
- **route** ALL `/api/health/livez` (apps/cms/src/app/api/health/livez/route.ts)
- **route** ALL `/api/health/livez` (apps/web/src/app/api/health/livez/route.ts)
- **route** ALL `/api/health/readyz` (apps/cms/src/app/api/health/readyz/route.ts)
- **route** ALL `/api/health/readyz` (apps/web/src/app/api/health/readyz/route.ts)
- **route** GET `/[slug]` (apps/web/src/app/(storefront)/[slug]/page.tsx)
- **route** GET `/` (apps/cms/src/app/(frontend)/layout.tsx)
- **route** GET `/` (apps/cms/src/app/(payload)/layout.tsx)
- **route** GET `/` (apps/web/src/app/(storefront)/error.tsx)
- **route** GET `/` (apps/web/src/app/(storefront)/layout.tsx)
- **route** GET `/` (apps/web/src/app/(storefront)/loading.tsx)
- **route** GET `/` (apps/web/src/app/(storefront)/page.tsx)
- **route** GET `/` (apps/web/src/app/error.tsx)
- … and 47 more (query_facts(kind="route") for all)

## Routes

62 routes, grouped by path prefix. query_facts(kind="route") for all of them.

| Prefix | Routes | Methods | Example |
|--------|--------|---------|----------|
| `/api` | 11 | ALL, GET, HEAD, POST | `/api/[...slug]` |
| `/` | 9 | GET | `/` |
| `/auth` | 9 | GET | `/auth` |
| `/profile` | 9 | GET | `/profile` |
| `/shop` | 5 | GET | `/shop` |
| `/blogs` | 2 | GET | `/blogs` |
| `/react` | 2 | GET | `/react/llms.txt` |
| `/w` | 2 | GET | `/w/api.php` |
| `/[slug]` | 1 | GET | `/[slug]` |
| `/about-us` | 1 | GET | `/about-us` |
| `/admin` | 1 | GET | `/admin/[[...segments]]` |
| `/cart` | 1 | GET | `/cart` |
| `/checkout` | 1 | GET | `/checkout` |
| `/contact` | 1 | GET | `/contact` |
| `/cooperation` | 1 | GET | `/cooperation` |
| `/custom-order` | 1 | GET | `/custom-order/demo` |
| `/payment` | 1 | GET | `/payment/result` |
| `/portfolio` | 1 | GET | `/portfolio` |
| `/privacy` | 1 | GET | `/privacy` |
| `/returns` | 1 | GET | `/returns` |
| `/terms` | 1 | GET | `/terms` |

## Dependency Rules

197 internal module dependencies. The modules that reach furthest; traverse() or query_facts(kind="dependency") for the edges themselves.

| Module | Depends on |
|--------|------------|
| `apps/cms/src` | 17 modules |
| `apps/api/src/routes` | 13 modules |
| `apps/cms/src/modules/checkout` | 7 modules |
| `apps/cms/src/modules/carts` | 5 modules |
| `apps/cms/src/modules/orders` | 5 modules |
| `apps/cms/src/modules/content` | 4 modules |
| `apps/cms/src/modules/payments` | 4 modules |
| `apps/cms/src/modules/reviews` | 4 modules |
| `apps/web/src/modules/catalog` | 4 modules |
| `apps/web/src/modules/site-chrome` | 4 modules |
| `.agents/skills/design-taste-frontend/assets/objects` | 3 modules |
| `.claude/skills/design-taste-frontend/assets/objects` | 3 modules |
| `apps/api/src` | 3 modules |
| `apps/cms/scripts/seed` | 3 modules |
| `apps/cms/src/modules` | 3 modules |
| `apps/cms/src/modules/catalog` | 3 modules |
| `apps/cms/src/modules/notifications` | 3 modules |
| `apps/cms/src/modules/wishlist` | 3 modules |
| `apps/web/src/modules` | 3 modules |
| `apps/web/src/modules/account` | 3 modules |
| `apps/web/src/modules/landing` | 3 modules |
| `apps/web/src/modules/orders` | 3 modules |
| `apps/api/src/modules/customers` | 2 modules |
| `apps/api/src/shared` | 2 modules |
| `apps/cms` | 2 modules |
| `apps/cms/src/modules/auth` | 2 modules |
| `apps/cms/src/modules/customers` | 2 modules |
| `apps/cms/src/modules/settings` | 2 modules |
| `apps/cms/src/modules/sms` | 2 modules |
| `apps/cms/src/shared` | 2 modules |
| `apps/cms/test` | 2 modules |
| `apps/web` | 2 modules |
| `apps/web/src/app` | 2 modules |
| `apps/web/src/app/auth` | 2 modules |
| `apps/web/src/modules/articles` | 2 modules |
| `apps/web/src/modules/auth` | 2 modules |
| `apps/web/src/modules/carts` | 2 modules |
| `apps/web/src/modules/checkout` | 2 modules |
| `apps/web/src/modules/content` | 2 modules |
| `apps/web/src/modules/custom-orders` | 2 modules |
| `apps/web/src/modules/inquiries` | 2 modules |
| `apps/web/src/modules/reviews` | 2 modules |
| `apps/web/src/shared` | 2 modules |
| `.agents/skills/design-taste-frontend` | 1 modules |
| `.agents/skills/design-taste-frontend/assets/components` | 1 modules |
| `.agents/skills/design-taste-frontend/assets/effects` | 1 modules |
| `.agents/skills/design-taste-frontend/assets/scenes` | 1 modules |
| `.agents/skills/design-taste-frontend/assets/ui` | 1 modules |
| `.claude/skills/design-taste-frontend` | 1 modules |
| `.claude/skills/design-taste-frontend/assets/components` | 1 modules |
| `.claude/skills/design-taste-frontend/assets/effects` | 1 modules |
| `.claude/skills/design-taste-frontend/assets/scenes` | 1 modules |
| `.claude/skills/design-taste-frontend/assets/ui` | 1 modules |
| `.claude/skills/skill-creator` | 1 modules |
| `.claude/skills/ui-ux-pro-max` | 1 modules |
| `.codex/skills/design/scripts` | 1 modules |
| `.codex/skills/ui-ux-pro-max` | 1 modules |
| `apps/api` | 1 modules |
| `apps/api/src/modules/auth` | 1 modules |
| `apps/api/src/modules/carts` | 1 modules |

## Critical Modules

| Module | Fan-In | Fan-Out | Criticality |
|--------|--------|---------|-------------|
| `apps/web/src/shared/ui` | 134 | 6 | high |
| `apps/cms/src/shared/lib` | 93 | 0 | high |
| `apps/web/src/shared/lib` | 90 | 0 | high |
| `apps/web/src/modules/catalog` | 3 | 48 | high |
| `.agents/skills/design-taste-frontend/assets/effects` | 24 | 23 | high |
| `.claude/skills/design-taste-frontend/assets/effects` | 24 | 23 | high |
| `.agents/skills/design-taste-frontend/assets/components` | 20 | 20 | high |
| `.claude/skills/design-taste-frontend/assets/components` | 20 | 20 | high |
| `.agents/skills/design-taste-frontend/assets/ui` | 19 | 19 | high |
| `.claude/skills/design-taste-frontend/assets/ui` | 19 | 19 | high |

## Risk Zones

- **Layer violation: lib -> api (nextjs)** (confidence: 80%): Module "apps/api/src/shared/lib" (layer: lib, level 0) imports module "packages/contracts/src/modules/api" (layer: api, level 1). Inner layers should not depend on outer layers.
- **Layer violation: lib -> api (nextjs)** (confidence: 80%): Module "apps/web/src/shared/lib" (layer: lib, level 0) imports module "packages/contracts/src/modules/api" (layer: api, level 1). Inner layers should not depend on outer layers.

---

*Generated at 2026-12-06T17:52:34Z in 4.818284292s. 35210 facts, 180 insights.*
