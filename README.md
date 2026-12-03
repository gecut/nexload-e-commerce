# Nexload Commerce Kit

Production-oriented Persian/RTL commerce reference kit. pnpm 10 + Turborepo workspace, built on the `@nexload-sdk/*` packages.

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
- `apps/api` is the public Bun/oRPC BFF. It owns sessions, CORS, abuse protection, OTP delivery, and payment providers.
- `apps/web` is the Next.js storefront. It owns Persian RTL presentation, URL state, interaction, and Cache Components policy.
- `packages/schema` owns canonical project data fields through `defineEntity`.
- `packages/contracts` owns browser/API and service/CMS communication contracts.
- `packages/observability` owns shared logging and tracing primitives.

No app imports another app or CMS-generated document types.

## Nexload SDK packages

| Package | Version | Used in |
| --- | --- | --- |
| `@nexload-sdk/logger` | 5.0.1 | `packages/observability` |
| `@nexload-sdk/payload-schema` | 3.0.0 | `packages/schema`, `apps/cms` |
| `@nexload-sdk/payload-fields` | 4.1.0 | `packages/schema`, `apps/cms` |
| `@nexload-sdk/payload-operations` | 2.0.1 | `packages/contracts`, `apps/cms`, `apps/api`, `apps/web` |
| `@nexload-sdk/payload-editor` | 2.0.0 | `apps/cms` |
| `@nexload-sdk/payload-preset` | 1.1.0 | `apps/cms` |
| `@nexload-sdk/payload-hooks` | 3.1.0 | `apps/cms` (via `@nexload-sdk/payload-preset`) |
| `@nexload-sdk/persian` | 1.1.0 | `packages/schema`, `apps/api`, `apps/cms`, `apps/web` |
| `@nexload-sdk/seo` | 1.0.0 | `apps/web` (stage 1) |
| `@nexload-sdk/healthcheck` | ^5.0.0 | `apps/cms`, `apps/api`, `apps/web` |
| `@nexload-sdk/healthcheck-next` | ^3.1.0 | `apps/cms`, `apps/web` |
| `@nexload-sdk/healthcheck-node` | ^3.0.1 | `apps/cms`, `apps/web` |
| `@nexload-sdk/healthcheck-payload` | ^3.0.1 | `apps/cms` |
| `@nexload-sdk/healthcheck-bun` | ^3.0.1 | `apps/api` |
| `@nexload-sdk/jwt` | 1.1.0 | `apps/api` |
| `@nexload-sdk/eslint-config` | ^9.39.3 | all workspaces |
| `@nexload-sdk/typescript-config` | ^5.9.3 | all workspaces |

`@nexload-sdk/payload-revalidate` and `@nexload-sdk/seo/payload` (stage 2) are planned. See the [adoption matrix](docs/architecture/NEXLOAD-SDK-ADOPTION.md).

## Quick start

```bash
pnpm install --frozen-lockfile
pnpm --filter cms dev
pnpm --filter api dev
pnpm --filter web dev
```

Copy each app’s `.env.example` into the deployment environment. PostgreSQL must start from the generated fresh baseline; legacy production ETL is not part of this reference kit.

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
pnpm check-unused
pnpm build:ci
```

Tests: run `bun test` inside `apps/api`, `apps/cms`, `apps/web`, `packages/schema`, `packages/contracts` or `packages/observability`.

## Documentation

- Agent contract: [AGENTS.md](AGENTS.md)
- Architecture: [knowledge base](docs/architecture/PROJECT-KNOWLEDGE-BASE.md), [service boundaries](docs/architecture/SERVICE-BOUNDARIES.md), [SDK adoption](docs/architecture/NEXLOAD-SDK-ADOPTION.md), [coding standards](docs/architecture/CODING-STANDARDS.md), [currency and pricing](docs/architecture/CURRENCY-AND-PRICING.md), [schema exceptions](docs/architecture/PAYLOAD-SCHEMA-EXCEPTIONS.md), [image guidelines](docs/architecture/IMAGE-GUIDELINES.md)
- Operations: [health and invalidation](docs/operations/HEALTH-AND-INVALIDATION.md), [MizbanCloud cache](docs/operations/MIZBANCLOUD-CACHE.md)
- Migration: [reference-kit cutover](docs/migration/REFERENCE-KIT-CUTOVER.md)
- Plans and specs: `docs/superpowers/plans/`, `docs/superpowers/specs/`
