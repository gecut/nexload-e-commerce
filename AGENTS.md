# AGENTS Guide

Execution contract for AI agents in this repository. `CLAUDE.md` imports this file.

**This repository is a template, not a shop.** A shop is a copy of it with its own remote ([NEW-SHOP.md](docs/operations/NEW-SHOP.md)). What every shop needs belongs here; what one shop needs belongs in its copy. What to work on next: [ROADMAP.md](docs/ROADMAP.md).

## 1. Source of truth

Use this priority order:

1. Explicit task or user requirements.
2. The matching skill in `.claude/skills/` (Claude Code) or `.agents/skills/` (other agents). Both directories hold the same set; `skills-lock.json` records the sources.
3. Project documentation: `docs/architecture`, `docs/design`, `docs/operations` and `docs/ROADMAP.md`. `docs/superpowers`, `docs/product`, `docs/migration` and `output` are history: they say why something was built, not how it works now. A plan in `docs/superpowers/plans` holds for its own piece of work and is history when that is merged.
4. Current source code and configuration, for actual runtime behavior.
5. enola (`.enola/`) and Graphify (`graphify-out/`), for discovery and dependency navigation only.

Never treat a graph, generated context, an assumption or a previous implementation as authoritative over the matching skill, the project documentation or the inspected source. Do not infer the rules of a skill from its name: read its `SKILL.md`.

## 2. Skill routing

Load the skill before the work starts. Load only the skills whose scope matches the task.

| Task domain                                                                                                                                | Skills                                                                                                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Logs, `catch` blocks, jobs, outbound calls                                                                                                 | `logger`                                                                                                                                                                                                                                       |
| Persian digits, text, mobile, national code, bank, money, Jalali dates                                                                     | `persian`                                                                                                                                                                                                                                      |
| Metadata, JSON-LD, sitemap, robots                                                                                                         | `seo`                                                                                                                                                                                                                                          |
| Payload config, plugins, admin language                                                                                                    | `payload-preset`                                                                                                                                                                                                                               |
| Any change to what staff see in the admin panel: forms, lists, menu, start page, order actions, panel texts and CSS                        | `payload-support-panel`, then `docs/architecture/ADMIN-PANEL.md` for the files, recipes and settled decisions of this repository                                                                                                               |
| Side effects after a transaction commits, audit                                                                                            | `payload-hooks`                                                                                                                                                                                                                                |
| Cache invalidation from Payload to Next.js                                                                                                 | `payload-revalidate`                                                                                                                                                                                                                           |
| Rendering, caching, prefetching, loading states or speed of `apps/web` | `docs/architecture/STOREFRONT-PERFORMANCE.md` first, then `next-cache-components-optimizer`, `next-partial-prefetching-adoption` |
| Collection and relationship design                                                                                                         | `payload-collection-design`, `payload`                                                                                                                                                                                                         |
| Payload field factories                                                                                                                    | `payload-fields-core`, `payload-fields-slug`, `payload-fields-money`, `payload-fields-jalali-date`, `payload-fields-iranian-fields`                                                                                                            |
| Entities in `packages/schema`                                                                                                              | `payload-schema-use`                                                                                                                                                                                                                           |
| CMS operations and their clients                                                                                                           | `payload-operations-core`, `payload-operations-server`, `payload-operations-client`                                                                                                                                                            |
| Rich text                                                                                                                                  | `payload-editor-core`, `payload-editor-presets`, `payload-editor-extensions`                                                                                                                                                                   |
| Health endpoints and checks                                                                                                                | `healthcheck-core`, `healthcheck-payload`, `healthcheck-nextjs-routes`, `healthcheck-bun`, `healthcheck-custom-checks`, `healthcheck-container-resources`, `healthcheck-monitoring-exporters`, `healthcheck-diagnostics-security`              |
| SMS: templates, queue, providers, the worker | `sms-cms`, `sms-api` |
| Payment: plugin, invoices, gateways, the worker | `payment-cms`, `payment-api` |
| Credentials that the CMS stores and only the API opens | `seal` |
| TypeScript and React: file roles and names, module layout, helpers, exports, trust boundaries, components, hooks, Server/Client boundaries | `nexload-way`                                                                                                                                                                                                                                  |
| Package boundaries, exports, dependencies                                                                                                  | `nexload-package`                                                                                                                                                                                                                              |
| Visual system, tokens, layout, RTL, CSS                                                                                                    | `nexload-design`; `nexload-design-context` before a new surface                                                                                                                                                                                |
| Any change to `apps/web`: what stands in a feature and what in the look | `docs/architecture/STOREFRONT-FEATURES.md` first |
| Storefront design, redesign, critique, polish                                                                                             | `impeccable`, then `frontend-design` for visual decisions inside the system                                                                                                                                                                    |
| Interaction polish: press, hover, popover, transition                                                                                      | `emil-design-eng`                                                                                                                                                                                                                              |
| Building motion: one animation, or a group that moves together                                                                             | `animate`, `choreograph`; `review-animations` on every motion diff                                                                                                                                                                             |
| Phone feel, worst-case data, layout shift                                                                                                  | `mobile-native`, `break-ui`, `fix-layout-shift`                                                                                                                                                                                                |
| Owner design corrections into rules; competing variants                                                                                    | `learn-taste`; `prototype` (only on explicit request)                                                                                                                                                                                          |
| Explicit architecture or code review                                                                                                       | `nexload-cto-review` (review only, no implementation)                                                                                                                                                                                          |
| Complex, ambiguous or high-stakes reasoning                                                                                                | `nexload-reasoning`, then the specialist it selects: `nexload-reasoning-discovery`, `nexload-reasoning-investigation`, `nexload-reasoning-ideation`, `nexload-reasoning-design`, `nexload-reasoning-evaluation`, `nexload-reasoning-execution` |
| Branching over unions, statuses, variants                                                                                                  | `ts-pattern`                                                                                                                                                                                                                                   |
| Validation schemas                                                                                                                         | `zod`                                                                                                                                                                                                                                          |
| New behavior or a bug fix                                                                                                                  | `tdd`                                                                                                                                                                                                                                          |
| Multi-step work before code                                                                                                                | `writing-plans`                                                                                                                                                                                                                                |
| A bug, a test failure, unexpected behavior                                                                                                 | `systematic-debugging`                                                                                                                                                                                                                         |
| Before any claim that work is complete                                                                                                     | `verification-before-completion`                                                                                                                                                                                                               |

The order of the design skills, what each one decides and the rules they enforce are in `docs/design/DESIGN-SKILLS.md`.

There is no Nexload skill for Next.js, oRPC, security, accessibility or CI/CD. For these domains use the installed third-party skill if one matches, plus `docs/` and the source.

## 3. Mandatory rules

### Logging — MANDATORY

Before adding, changing or reviewing any log call, console call, catch block, job/worker or outbound call, load the installed `logger` skill and follow its Decision flow. Use `@nexload-sdk/logger` for application and package logging. Never use `console.*` in package or app source.

In this repository, apps reach `@nexload-sdk/logger` through `@repo/observability` (`configureServiceLogger`, `createServiceLogger`).

### Branching: ts-pattern

- Use `match(value).with(...).exhaustive()` for discriminated unions, enum-like string unions, order/payment/cart status values and Payload `blockType` values.
- `.exhaustive()` is the default. Use `.otherwise()` only with a comment that says why the input is open.
- Use `P.union`, `P.string` and `P.select()` instead of nested `if` statements.
- Use `isMatching(pattern)` at a trust boundary only after a Zod parse. ts-pattern does not replace Zod.
- Do not use `match` for a single boolean `if`.

### Storefront colour — fixed owner rules

- The page background of `apps/web` is pure white, `#ffffff`, in every state. No tinted canvas and no alternating section bands.
- There is no dark mode: one light theme, no theme switch, no `dark:` styles.
- The palette keeps the site alive: one saturated brand accent and one event colour for moments.

Detail: `docs/design/DESIGN-SKILLS.md` §1.1 and §5.

### Shop identity

The name, the texts and the two colours of the shop stand in `packages/schema/src/modules/content/shop-identity.constants.ts`, the logo in `brand/mark.svg` (`pnpm brand:build`), the pictures of the site in `apps/web/assets/source/shop`. Never write a shop name, a domain or a brand colour anywhere else. Keep `docs/operations/NEW-SHOP.md` true when one of these places changes.

### Storefront features and look

In `apps/web` the look (`.page`, `.layout`, `.skeleton`, `.comp`, `.hook`, `shared/ui`, CSS) and the functionality (`.feature` and every other role, `shared/lib`) stand in different files. A new look edits no functionality. New behaviour goes into the functionality first, with its test, then the look calls it. `src/app`, `*.page.server` and `*.layout.server` connect the two. Rules, recipes and the list of features: [STOREFRONT-FEATURES.md](docs/architecture/STOREFRONT-FEATURES.md).

### Storefront speed

Public pages of `apps/web` are stored complete and cleared by tags. Before you add a route, a cached read, a `catch` around a read, a link that loads ahead or a client component of the layout, read [STOREFRONT-PERFORMANCE.md](docs/architecture/STOREFRONT-PERFORMANCE.md): it has the rules, the recipes and the way to prove that nothing got slower.

### SDK ownership

Each concern below has one owner package. The current adoption status of each package is in `docs/architecture/NEXLOAD-SDK-ADOPTION.md`. Do not add new hand-written code for a concern that has an owner; when the package is not adopted yet, look for it in `docs/ROADMAP.md` instead of extending the local implementation.

| Concern                                                           | Owner                                                                      |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Persian digits, text, mobile, identity, bank, money, Jalali dates | `@nexload-sdk/persian`                                                     |
| Cache invalidation from Payload to Next.js                        | `@nexload-sdk/payload-revalidate`                                          |
| Metadata, JSON-LD, sitemap, robots                                | `@nexload-sdk/seo`                                                         |
| Side effects after a transaction commits                          | `@nexload-sdk/payload-hooks`                                               |
| Payload config baseline                                           | `@nexload-sdk/payload-preset`                                              |
| Environment variables                                             | `@t3-oss/env-core`, `@t3-oss/env-nextjs`. `@nexload-sdk/env` is forbidden. |

More rules: `docs/architecture/CODING-STANDARDS.md`.

## 4. Architecture invariants

pnpm/Turborepo modular commerce kit.

```text
Browser / apps/web
        │ mutations/session
        ▼
     apps/api
        │ authenticated service RPC
        ▼
     apps/cms
        ▲
        │ public server-side reads
     apps/web

apps/* → packages/contracts → packages/schema
```

- `apps/cms` owns Payload CMS, PostgreSQL, transactions, durable state and data integrity. It owns SMS state (providers, queue, log, settings, daily limit) and queues every SMS, the login code included, through `@nexload-sdk/sms`; it sends none itself. Only this app initializes Payload or accesses PostgreSQL.
- `apps/api` is the Bun + oRPC BFF. It owns sessions, public mutation APIs, abuse protection and payment gateways. It sends every SMS (the SDK worker for queued messages, `sendNow` for the login code) and holds the only seal private key that opens provider credentials; it owns no SMS or payment state. It does not access the database.
- `apps/web` is the Next.js storefront. It owns presentation, RTL/localization, Server/Client boundaries, stored pages and their warm-up. Public reads may use CMS service endpoints. Customer mutations go through `apps/api`.
- `packages/schema` owns canonical framework-independent entity definitions and schemas.
- `packages/contracts` owns network/service contracts and end-to-end type boundaries.
- `packages/observability` owns shared logging, metrics and tracing.

Hard boundaries:

- No `apps/* → apps/*` source imports. Cross-app communication uses HTTP/RPC and shared contracts.
- No PostgreSQL or Payload runtime outside `apps/cms`.
- Store canonical dates and data formats internally; localization belongs at presentation boundaries.
- Preserve the Persian/RTL and currency rules in `docs/architecture/CURRENCY-AND-PRICING.md`.
- Never edit generated output: `dist/`, `.next/`, `apps/cms/src/generated/`, `graphify-out/`, and Payload migrations you did not create.

Read `docs/architecture/SERVICE-BOUNDARIES.md` before any change that touches a boundary or ownership.

## 5. Discovery: enola and Graphify

Both are navigation aids, not sources of runtime truth. Inspect the affected source before you conclude or change anything.

- **enola** (`.enola/`): structure map served over MCP. Use `impact_analysis`, `traverse`, `find_path`, `endpoint_impact` and `diff_snapshot` for dependents, call paths and change impact. Run `enola doctor` to check the local installation.
- **Graphify** (`graphify-out/`): the earlier knowledge graph. The scripts `pnpm graphify:build`, `pnpm graphify:query` and `pnpm graphify:check` remain. Do not delete `graphify-out/` or these scripts; the removal is a planned step that needs user approval.

If a tool is unavailable or stale, use targeted `rg`, file inspection and configuration inspection.

## 6. Change strategy

Keep changes local and respect ownership.

```text
packages/schema → packages/contracts → apps/cms / apps/api → apps/web
```

Before a new abstraction, package, utility, component, hook or pattern: search the repository for an equivalent, check the matching skill, check `docs/`, and prefer extending the established pattern.

Prefer single-responsibility files, small deterministic modules, explicit boundaries, minimal public APIs, one primary export per file where practical, `kebab-case` filenames, and clear React Server/Client separation.

A push to `main` publishes container images, so work goes to a branch and into a pull request that the owner merges.

## 7. Verification

Run what is relevant to the changed scope.

```bash
pnpm check-types
pnpm lint
pnpm check-workspace-boundaries
pnpm check-cycles
pnpm check-payload-schema-coverage
pnpm check-nexload-adoption
pnpm check-doctrine-names
pnpm check-design-tokens
pnpm brand:check
pnpm build:ci
```

Tests use the Bun runner: run `bun test` inside `apps/api`, `apps/cms`, `apps/web`, `packages/schema`, `packages/contracts` or `packages/observability`. A change that a visitor can feel also needs the regression tests of the storefront, against the running shop: [how](docs/architecture/STOREFRONT-PERFORMANCE.md#prove-that-a-change-did-not-slow-the-storefront).

Architectural changes must verify at least type correctness and workspace boundaries. Do not claim runtime behavior, compatibility or successful validation unless you ran the command or inspected the source.

## 8. Agent output

Caveman is optional: load it only for `/caveman` or an explicit request.

Keep output concise and decision-oriented. Preserve exactly: code, commands, paths, identifiers, API names, architecture boundaries, errors, validation failures, and security or data-integrity details. Prefer evidence from inspected sources over assumptions.
