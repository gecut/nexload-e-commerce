# Nexload ecosystem big-bang rebuild — design

Date: 2026-12-03
Status: proposed. No source change is made by this document.
Plan: [2026-12-03-nexload-ecosystem-bigbang.md](../plans/2026-12-03-nexload-ecosystem-bigbang.md)

## 1. Problem

The repository builds on `@nexload-sdk/*`, but several concerns that an SDK package owns are still implemented by hand:

- Persian digit tables, mobile and postal-code normalization (`packages/schema/src/semantic-fields.ts`, three files in apps).
- Number, money and date formatting (`apps/web/src/shared/lib/format.ts` and 25 other files in `apps/web` plus 2 in `apps/cms` that call `Intl` or `toLocaleString` directly).
- Cache invalidation (an outbox record, a delivery job and a hand-written HMAC receiver).
- Metadata, sitemap and robots (hand-written in `apps/web/src/app`).
- The Payload config baseline (`buildConfig` with hand-written Persian translations and no plugins).
- `console.*` calls in four files, and `else if`/ternary chains over status unions.

Each local copy is a second implementation of a rule that the SDK tests and documents. The goal is one owner per concern.

## 2. Goals

1. Every concern in the replacement map of the plan has exactly one owner, and the owner is the SDK package where one exists.
2. No stored data changes format. No public API route changes shape.
3. `pnpm check-nexload-adoption` reports zero warnings, and its pending lists are empty.
4. Every step is verifiable by a command with a stated expected output.

## 3. Non-goals

- Custom Order production domain.
- TypeScript 7, ESLint 10, `@types/node` 26 and the Solar Icons package change (deferred; see plan section 6).
- Prometheus and OpenTelemetry health export.
- Replacement of `@nexload-sdk/jwt`.
- Removal of Graphify (specified, but executed only after user approval).

## 4. Evidence base

Evidence order: runtime observation > code/config > SDK source and docs > project docs > inference.

- Inventory facts come from `grep` over `apps/*/src` and `packages/*/src` on commit `d10d2de`, and from an enola snapshot of the same tree (27,806 facts).
- SDK facts come from the SDK repository at `/Users/mm25zamanian/Codes/nexload-sdk` (`package.json` `exports` and `src` of each package).
- Statements that are not verified are tagged `[ASSUMPTION]` or `[UNKNOWN]` in the plan.

Limit: enola 0.5.3 does not extract oRPC routes (`endpoint_impact "POST /auth/otp/request"` returns "No server route matches"). Contract impact is therefore traced with `grep` on the contract keys.

## 5. Design decisions

### D1. Canonical values do not change

- Mobile numbers stay `+989XXXXXXXXX`. `@nexload-sdk/persian/mobile` `normalizeIranMobile` returns the national form (`09XXXXXXXXX`); the code uses `toE164Mobile`, and `iranMobileField({ storage: "e164" })` from `@nexload-sdk/payload-fields`.
- Money stays a non-negative safe integer in Toman (`"IRT"` in `@nexload-sdk/persian/money`). The Toman/Rial conversion stays at the payment boundary in `apps/api`; only its implementation moves to `convertMoney`.
- Dates stay ISO strings. Jalali is a presentation format.

Consequence: no data migration for these concerns.

### D2. `packages/schema` keeps its public function names

`normalizeIranianMobile`, `normalizePostalCode`, `iranianMobileField`, `postalCodeField`, `canonicalMoney`, `canonicalJalaliDate` and `canonicalSlug` keep their names and signatures. Their bodies delegate to `@nexload-sdk/persian` and `@nexload-sdk/payload-fields`. 39 entity files and 3 CMS files then need no edit.

Alternative rejected: rename to SDK names everywhere. It adds a 40-file diff with no behavior gain.

### D3. Payload config baseline through `nexloadPreset`

`apps/cms/src/payload.config.ts` adds `plugins: nexloadPreset({ ... })` from `@nexload-sdk/payload-preset`. The preset installs, in order: `persianPlugin`, `payloadLoggerPlugin`, `afterCommitPlugin`, `payloadFieldsPlugin`, `auditPlugin`.

- The hand-written `i18n.translations.fa` overrides for the phone-as-username login stay, because they are product copy.
- `[UNKNOWN]` whether `persianPlugin` and `localizeCollection`/`localizeGlobal` in `apps/cms/src/modules/admin-localization.ts` overlap. The plan has a task that compares them before any removal.

### D4. Cache invalidation: two options, user decides

Current: durable. A hook writes an `outbox-events` record in the transaction; a job delivers it with up to 10 attempts; Web maps the semantic event to tags.

`@nexload-sdk/payload-revalidate` 1.0.0: `createRevalidator({ url, secret, retries, timeoutMs })` with `hooks(slug, rules)` and `globalHooks(slug, rules)`; batches are sent after commit when `afterCommitPlugin` is installed. The SDK guide states "No durable delivery or multi-target fan-out". The wire format carries tags and paths, so tag knowledge moves from Web to CMS.

| Option | Durability | Change size | Contract change |
| --- | --- | --- | --- |
| A. Adopt `payload-revalidate` end to end; remove the `cache.invalidate` outbox path | In-memory retries only. A CMS crash between commit and send loses the invalidation; the cache then stays stale until its profile expires. | Removes about 250 lines in CMS and 110 in Web | `cacheInvalidationEventSchema` leaves `@repo/contracts/cms`; service-to-service only |
| B. Keep the outbox as it is | Durable | None | None |

Recommendation: A. The cache profiles in `apps/web/next.config.ts` bound staleness, the storefront has one replica, and the SDK owns signing, replay protection and batching. The outbox collection stays for non-cache events.

Option A changes a service contract and a documented invariant ("CMS invalidation events contain no Next.js cache tags"). It **requires user approval** before execution. Without approval the plan executes option B and the two `payload-revalidate` warnings stay.

### D5. SEO in two stages

- Stage 1 (no database change): `apps/web` builds `SeoDocument` and `SeoSite` with `toSeoDocument` and `toSeoSite` from the existing projections (`seoTitle`, `seoDescription`, store settings), and uses `resolveSeo`, `createSitemap` and `createRobots` from `@nexload-sdk/seo/next`.
- Stage 2 (database change, **requires user approval**): `nexloadSeo` from `@nexload-sdk/seo/payload` adds SEO fields and settings to Payload. It needs `@payloadcms/plugin-seo`, a Payload migration and a data-copy step for `seoTitle`/`seoDescription`.

`[ASSUMPTION]` The existing projections carry enough fields for `SeoSourceDoc`. The first SEO task verifies this with a type-level test before any route is converted.

### D6. Operations and oRPC coexist

- Browser ↔ `apps/api`: oRPC contract in `packages/contracts/src/api/index.ts`. Unchanged.
- `apps/api` and `apps/web` (server) ↔ `apps/cms`: `@nexload-sdk/payload-operations` v2. Already adopted. The only change: contracts import from `/contract` and `/errors` instead of the root entry, so the contract package does not load server code.

### D7. Health

`@nexload-sdk/healthcheck` 5 is adopted in all three apps. No structural change. `healthcheck-otel` and `healthcheck-prometheus` are not adopted: the repository has no metrics backend or scrape configuration. Recorded as an open decision.

### D8. Logging

- `createServiceLogger` stops passing `service` to `logger.child`, because `configureLogger({ service })` already sets it. This removes the duplicate `service` key.
- CLI scripts (`seed-production.ts`, `reset-db.ts`, `kolahat-importer.ts`) call `configureServiceLogger("cms-cli")` and log through `createServiceLogger`.
- The demo OTP `console.log` in `apps/api/src/modules/auth/otp-delivery.ts` becomes a logger call. It must not log the OTP code: the `logger` skill forbids secrets in logs. The demo code is returned through the existing development path only. `[UNKNOWN]` whether a developer workflow depends on the printed code; listed as an open question.

### D9. JWT decision record

`apps/api/src/lib/session.ts` uses `createJwt<Session>` from `@nexload-sdk/jwt` 1.1.0 (synchronous sign/verify). `jose` is asynchronous, so a swap changes every session call site and the token verification path. Decision: keep `@nexload-sdk/jwt`. The plan adds an ADR and no code change. Any change to session or token semantics needs user approval.

### D10. Branching

Every `switch`, `else if` chain and nested ternary over a closed union becomes `match().exhaustive()`. Chains over open input (regular-expression tests in the importer, string prefixes in the phone field, boolean conditions in logging) stay as they are. An ESLint `no-restricted-syntax` rule forbids `SwitchStatement`.

## 6. Failure paths

| Failure | Effect | Handling |
| --- | --- | --- |
| SDK validator rejects a value that the local validator accepted | Existing rows fail validation on the next save | Task P1-T1 runs both validators over a fixed table of inputs before the swap; any difference stops the task |
| `payloadFieldsPlugin` changes stored money values | Wrong prices | Task P4-T2 compares one saved product variant before and after in a disposable database |
| `payload migrate:create` reports a schema difference after a plugin is added | Unplanned DDL | Stop. Section 8 of the plan applies: backup, data-copy migration, rollback |
| Revalidation request lost (option A) | Stale storefront cache until the profile expires | Accepted risk under D4; `revalidate.batch.dropped` and transport errors are logged at `error` level |
| Web metadata differs after the SEO swap | Ranking and sharing regressions | Task P6-T4 snapshots `generateMetadata` output for fixed fixtures before the swap and compares after |

## 7. Order

`packages/schema` → `packages/contracts` → `packages/observability` → `apps/cms` → `apps/api` → `apps/web` → tooling → docs. Each phase ends with `pnpm check-types && pnpm lint` and its own commit, so a failure is isolated to one workspace.

## 8. Approvals required before execution

1. D4 option A (service contract and invariant change).
2. D5 stage 2 (database schema change).
3. Graphify removal and enola adoption (plan section 5).
4. Any session or token change (none is planned).
