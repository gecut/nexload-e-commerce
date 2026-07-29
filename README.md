# Nexload Commerce Kit

Production-oriented Persian commerce reference kit built as five workspace units:

```text
apps/web -> apps/api -> apps/cms -> PostgreSQL
     \----------------> apps/cms (public server reads)

packages/contracts
packages/schema
```

## Ownership

- `apps/cms` is the only Payload/PostgreSQL runtime. It owns access, transactions, snapshots, state transitions, database constraints, and the durable outbox.
- `apps/api` is the public Bun/oRPC BFF. It owns sessions, CORS, abuse protection, OTP delivery, and payment providers.
- `apps/web` is the Next.js storefront. It owns Persian RTL presentation, URL state, interaction, and Cache Components policy.
- `packages/schema` owns canonical project data fields through `defineEntity`.
- `packages/contracts` owns browser/API and service/CMS communication contracts.

No app imports another app or CMS-generated document types.

## Local development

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
pnpm test
pnpm check-payload-schema-coverage
pnpm check-nexload-adoption
pnpm check-workspace-boundaries
pnpm check-cycles
pnpm check-unused
pnpm build:ci
```

See [service boundaries](docs/architecture/SERVICE-BOUNDARIES.md), [schema exceptions](docs/architecture/PAYLOAD-SCHEMA-EXCEPTIONS.md), and [reference-kit cutover](docs/migration/REFERENCE-KIT-CUTOVER.md).
# nexload-e-commerce
