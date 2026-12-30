# Nexload Commerce Kit

Neutral Persian/RTL shop template. It is not a shop: a shop is a copy of it with its own remote, made with [NEW-SHOP.md](docs/operations/NEW-SHOP.md). What every shop needs belongs here, what one shop needs in its copy. pnpm 10 + Turborepo workspace, built on the `@nexload-sdk/*` packages.

```text
apps/web -> apps/api -> apps/cms -> PostgreSQL
     \----------------> apps/cms (public server reads)

apps/* -> packages/contracts -> packages/schema
```

## Stack

| Layer | Technology |
| --- | --- |
| Storefront (`apps/web`) | Next.js 16.5 (Cache Components), React 19.3, HeroUI 3.2, Tailwind CSS 4 |
| BFF (`apps/api`) | Bun, oRPC 1.17 |
| CMS (`apps/cms`) | Payload 3.94 on Next.js 16.5, PostgreSQL |
| Shared | TypeScript 6.0, Zod 4, ts-pattern 5.9, `@t3-oss/env-core` / `@t3-oss/env-nextjs` |

## Workspaces

- `apps/cms` is the only Payload/PostgreSQL runtime. It owns access, transactions, snapshots, state transitions, database constraints, and the durable outbox.
- `apps/api` is the public Bun/oRPC BFF. It owns sessions, CORS, abuse protection, SMS sending, and payment providers.
- `apps/web` is the Next.js storefront. It owns Persian RTL presentation, URL state, interaction, and the stored pages: complete on the server, filled by a warm-up, cleared by tags of the CMS ([how](docs/architecture/STOREFRONT-PERFORMANCE.md)).
- `packages/schema` owns canonical project data fields through `defineEntity`.
- `packages/contracts` owns browser/API and service/CMS communication contracts.
- `packages/observability` owns shared logging and tracing primitives.

No app imports another app or CMS-generated document types.

## Nexload SDK packages

| Package | Version | Used in |
| --- | --- | --- |
| `@nexload-sdk/logger` | 5.1.0 | `packages/observability` |
| `@nexload-sdk/payload-schema` | 3.1.0 | `packages/schema`, `apps/cms` |
| `@nexload-sdk/payload-fields` | 4.3.0 | `packages/schema`, `apps/cms` |
| `@nexload-sdk/payload-operations` | 2.1.0 | `packages/contracts`, `apps/cms`, `apps/api`, `apps/web` |
| `@nexload-sdk/payload-editor` | 2.1.0 | `apps/cms` |
| `@nexload-sdk/payload-preset` | 1.2.0 | `apps/cms` |
| `@nexload-sdk/payload-hooks` | 3.2.0 | `apps/cms` (via `@nexload-sdk/payload-preset`) |
| `@nexload-sdk/payload-revalidate` | 1.1.0 | `apps/cms`, `apps/web` |
| `@nexload-sdk/persian` | 1.2.0 | `packages/schema`, `packages/contracts`, `apps/api`, `apps/cms`, `apps/web` |
| `@nexload-sdk/seo` | 1.1.0 | `apps/web` (stage 1) |
| `@nexload-sdk/seal` | 0.1.0 | `apps/cms`, `apps/api` |
| `@nexload-sdk/sms` | 0.1.0 | `packages/contracts`, `apps/cms`, `apps/api` |
| `@nexload-sdk/payment` | 0.1.0 | `packages/contracts`, `apps/cms`, `apps/api` |
| `@nexload-sdk/healthcheck` | ^5.1.0 | `apps/cms`, `apps/api`, `apps/web` |
| `@nexload-sdk/healthcheck-next` | ^3.2.0 | `apps/cms`, `apps/web` |
| `@nexload-sdk/healthcheck-node` | ^3.1.0 | `apps/cms`, `apps/web` |
| `@nexload-sdk/healthcheck-payload` | ^3.1.0 | `apps/cms` |
| `@nexload-sdk/healthcheck-bun` | ^3.1.0 | `apps/api` |
| `@nexload-sdk/jwt` | 1.1.0 | `apps/api` |
| `@nexload-sdk/eslint-config` | ^9.40.0 | all workspaces |
| `@nexload-sdk/typescript-config` | ^5.9.3 | all workspaces |

`@nexload-sdk/seo/payload` (stage 2) is planned. See the [adoption matrix](docs/architecture/NEXLOAD-SDK-ADOPTION.md).

## Quick start

```bash
pnpm install --frozen-lockfile
pnpm migrate:cms
pnpm --filter cms seed
pnpm --filter cms dev
pnpm --filter api dev
pnpm --filter web dev
```

For work on your machine copy the `.env.example` of each app to `.env`; the one in the root is for the server ([new shop](docs/operations/NEW-SHOP.md)). Node 24 and Bun 1.4 are needed. PostgreSQL must start empty: the migrations are one baseline. `seed` fills a demo shop and needs `CMS_SEED_ADMIN_PASSWORD`; the levels `essential` and `catalog` are for a real shop ([release runbook](docs/operations/V2-RELEASE.md)).

## Verification

```bash
pnpm env:check
pnpm env:audit
pnpm lint
pnpm check-types
pnpm check-payload-schema-coverage
pnpm check-nexload-adoption
pnpm check-workspace-boundaries
pnpm check-cycles
pnpm check-doctrine-names
pnpm check-design-tokens
pnpm check-unused
pnpm brand:check
pnpm build:ci
```

Tests: run `bun test` inside `apps/api`, `apps/cms`, `apps/web`, `packages/schema`, `packages/contracts` or `packages/observability`. The CMS integration tests need a disposable PostgreSQL database in both `DATABASE_URL` and `TEST_DATABASE_URL`; without `TEST_DATABASE_URL` they are skipped. CI runs all suites with a database, and the regression tests of the storefront against the whole running shop ([how](docs/architecture/STOREFRONT-PERFORMANCE.md#prove-that-a-change-did-not-slow-the-storefront)).

## Documentation

- Agent contract: [AGENTS.md](AGENTS.md)
- Next work: [roadmap](docs/ROADMAP.md)
- Architecture: [knowledge base](docs/architecture/PROJECT-KNOWLEDGE-BASE.md), [service boundaries](docs/architecture/SERVICE-BOUNDARIES.md), [storefront performance](docs/architecture/STOREFRONT-PERFORMANCE.md), [storefront features and look](docs/architecture/STOREFRONT-FEATURES.md), [SDK adoption](docs/architecture/NEXLOAD-SDK-ADOPTION.md), [coding standards](docs/architecture/CODING-STANDARDS.md), [currency and pricing](docs/architecture/CURRENCY-AND-PRICING.md), [schema exceptions](docs/architecture/PAYLOAD-SCHEMA-EXCEPTIONS.md), [image guidelines](docs/architecture/IMAGE-GUIDELINES.md), [admin panel](docs/architecture/ADMIN-PANEL.md)
- Design: [design system](docs/design/DESIGN-SYSTEM.md), [design skills and owner rules](docs/design/DESIGN-SKILLS.md)
- Operations: [new shop](docs/operations/NEW-SHOP.md), [release](docs/operations/V2-RELEASE.md), [SMS](docs/operations/SMS.md), [payments](docs/operations/PAYMENTS.md), [search](docs/operations/meilisearch.md), [health and invalidation](docs/operations/HEALTH-AND-INVALIDATION.md), [MizbanCloud cache](docs/operations/MIZBANCLOUD-CACHE.md), [statistics](docs/operations/ANALYTICS.md)
- History, not current rules: `docs/superpowers`, `docs/product`, `docs/migration`, `output`
