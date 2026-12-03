# Nexload Ecosystem Big-Bang Rebuild Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every cross-cutting concern in this repository exactly one owner, and make that owner the `@nexload-sdk/*` package where one exists, without a change to stored data formats or public API shapes.

**Architecture:** Workspaces are migrated in dependency order: `packages/schema` → `packages/contracts` → `packages/observability` → `apps/cms` → `apps/api` → `apps/web` → tooling → docs. Local helper names in `packages/schema` stay stable and delegate to the SDK, so entity files do not change. Changes that touch a database schema, a service contract or session semantics are isolated in tasks marked **REQUIRES USER APPROVAL**.

**Tech Stack:** pnpm 10.26, Turborepo, TypeScript 6.0.3, Bun 1.4 (test runner), Payload 3.94.2, Next.js 16.5.0, oRPC 1.17, Zod 4.6, ts-pattern 5.9.2, `@nexload-sdk/*`.

**Spec:** [docs/superpowers/specs/2026-12-03-nexload-ecosystem-bigbang-design.md](../specs/2026-12-03-nexload-ecosystem-bigbang-design.md). Decision identifiers `D1`–`D10` refer to that document.

## Global Constraints

- Work on `main`. No push. No publish. No destructive git command.
- One phase is one or more focused commits. Never mix phases in one commit. Never commit `.enola/`.
- Never edit generated output: `dist/`, `.next/`, `apps/cms/src/generated/`, `graphify-out/`, and Payload migrations that this plan did not create.
- Never use `console.*` in source. Log through `@repo/observability`.
- No `apps/* → apps/*` import. Payload and PostgreSQL only in `apps/cms`. `apps/* → packages/contracts → packages/schema`.
- Stored formats are fixed: mobile `+989XXXXXXXXX`; money a non-negative safe integer in Toman (`"IRT"`); dates ISO strings; postal code 10 Latin digits.
- Stop and ask the user before: deleting a workspace, removing a dependency that source still imports, changing a database schema or migration, changing a public HTTP/RPC contract, or changing session/token semantics.
- Lint stays at `--max-warnings 0`. Do not raise a warning ceiling.
- Tests run with `bun test` from the workspace directory. `node --test` does not run these files.
- Every phase ends with `pnpm check-types && pnpm lint` (expected: `Tasks: 6 successful, 6 total` twice).
- SDK versions to install where a task adds a package: `@nexload-sdk/persian` 1.1.0, `@nexload-sdk/payload-preset` 1.1.0, `@nexload-sdk/payload-revalidate` 1.0.0, `@nexload-sdk/seo` 1.0.0. Pin the exact version in every workspace that uses the package.

## Review Focus

1. **Mobile input in every accepted form** (`09…`, `9…`, `+98…`, `0098…`, `98…`, Persian and Arabic digits, spaces, dashes): the stored value must stay `+989XXXXXXXXX`. Pinned by Task P1-T1.
2. **A postal code of ten equal digits** (`1111111111`): the local validator rejects it. If the SDK accepts it, the wrapper keeps the rejection. Pinned by Task P1-T1.
3. **A money value at `Number.MAX_SAFE_INTEGER / 10` and above** at the Rial conversion: must throw, not overflow. Pinned by Task P5-T2.
4. **A revalidation request with a valid signature and an old timestamp, or a repeated nonce**: must be rejected after the receiver swap. Pinned by Task P6-T3.
5. **A product or article without `seoTitle` and `seoDescription`**: metadata must fall back to the title and excerpt exactly as today. Pinned by Task P6-T4.

---

## 1. Inventory

Evidence: `grep` over `apps/*/src` and `packages/*/src` on commit `d10d2de`; enola snapshot of the same tree (27,806 facts, 180 insights). Dependents come from `impact_analysis`; file counts come from `grep -l`.

### 1.1 `packages/schema`

| Item | Location | Dependents |
| --- | --- | --- |
| `PERSIAN_DIGITS`, `ARABIC_DIGITS`, `latinDigits` | `src/semantic-fields.ts` | private |
| `normalizeIranianMobile` | `src/semantic-fields.ts` | 23 transitive (enola); direct: `apps/cms/src/modules/auth/auth-policy.ts`, `apps/cms/src/modules/auth/staff.collection.ts` |
| `normalizePostalCode` | `src/semantic-fields.ts` | used by `postalCodeField` only |
| `iranianMobileField` | `src/semantic-fields.ts` | 6 entity files |
| `postalCodeField` | `src/semantic-fields.ts` | 1 entity file (`src/customers/address.entity.ts`) |
| `canonicalMoney` | `src/semantic-fields.ts` | 9 entity files |
| `canonicalJalaliDate` | `src/semantic-fields.ts` | 11 entity files |
| `canonicalSlug` | `src/semantic-fields.ts` | 6 entity files |
| `ltrTextField`, `virtualFullNameField`, `inverseJoinField` | `src/semantic-fields.ts` | 8, 2 and 7 entity files |
| `iranianPhoneSchema` (separate phone schema) | `src/inquiries/inquiry.entity.ts` | inquiry input |
| SDK imports today | `@nexload-sdk/payload-schema`, `@nexload-sdk/payload-fields` | — |

### 1.2 `packages/contracts`

| Item | Location |
| --- | --- |
| `canonicalPhone = z.string().regex(/^\+989\d{9}$/u)` | `src/cms/index.ts:49` |
| Six `phone: z.string().trim()…` inputs | `src/api/index.ts:54-110` |
| Three `phone: z.string().trim()…` inputs | `src/cms/index.ts:286-329` |
| `cacheInvalidationEventSchema`, `outboxEventSchema` | `src/cms/index.ts` |
| Root import `defineCMSOperations`, `operation` | `src/cms/index.ts:38` |

### 1.3 `packages/observability`

| Item | Location |
| --- | --- |
| `configureServiceLogger`, `createServiceLogger` | `src/index.ts` |
| Duplicate `service` key: `logger.child({ component, service })` after `configureLogger({ service })` | `src/index.ts:118` |
| Hand-rolled trace id and cookie helpers | `src/trace.ts` (kept; no SDK owner) |

### 1.4 `apps/cms`

| Item | Location |
| --- | --- |
| `buildConfig` without `plugins` | `src/payload.config.ts` |
| Persian admin labels (369 lines) | `src/modules/admin-localization.ts` |
| Outbox enqueue hook | `src/modules/integration/cache-invalidation.hooks.ts` (63 lines); used by `category.collection.ts`, `product.collection.ts`, `page.collection.ts` |
| Article publication hook | `src/modules/content/article-publication.hooks.ts` |
| Outbox delivery job with HMAC signing | `src/jobs/outbox-delivery.task.ts` (252 lines) |
| `console.*` | `src/scripts/seed-production.ts` (38), `src/scripts/kolahat-importer.ts` (11), `src/scripts/reset-db.ts` (5) |
| Digit table | `src/components/payload/percentage-discount-field.tsx` |
| `Intl`/`toLocaleString` | `src/components/payload/percentage-discount-field.tsx`, `src/modules/notifications/notification-projector.ts` |
| `else if` over union `kind` | `src/modules/checkout/discount.collection.ts:20` |
| Ternary chains over order status | `src/seed/commerce.ts` (lines 589-592, 750-761, 810-814) |
| `if` chains over `kind` | `src/jobs/notification-projector.task.ts:176-179`, `src/jobs/outbox-delivery.task.ts:135-149` |
| Health | `src/lib/healthcheck.ts`, `src/lib/health-routes.ts` (healthcheck 5; no change) |
| `payload-hooks` 3.1.0 | declared in `package.json`, no import in source |

### 1.5 `apps/api`

| Item | Location |
| --- | --- |
| `console.log` of the demo OTP code | `src/modules/auth/otp-delivery.ts:59` |
| Toman → Rial `attempt.amount * 10` | `src/rpc.ts:453` |
| Rial → Toman `Math.floor(verification.amount / 10)` | `src/modules/payments/payment-verification.ts:10` |
| Session tokens with `@nexload-sdk/jwt` | `src/lib/session.ts` |
| Hand-written Bun health handlers | `src/lib/health-routes.ts` |

### 1.6 `apps/web`

| Item | Location |
| --- | --- |
| `formatMoney`, `formatToman`, `formatNumber`, `formatDate` | `src/shared/lib/format.ts`; callers: 8, 3, 12 and 4 files |
| Direct `Intl`/`toLocaleString` | 25 other files under `src/app` and `src/modules` (list: `grep -rlE "toLocaleString\|Intl\.(NumberFormat\|DateTimeFormat)" apps/web/src`) |
| Digit tables | `src/modules/auth/_phone-field.tsx`, `src/modules/custom-order/custom-order-demo.tsx:117` |
| Revalidation receiver with HMAC and replay cache | `src/app/api/revalidate/route.ts` (109 lines) |
| `sitemap.ts`, `robots.ts`, `manifest.ts` | `src/app/` |
| `generateMetadata` or `export const metadata` | 18 route files under `src/app` |
| `else if` over `fallbackType` union | `src/shared/ui/cdn-image.tsx:161-167` |

---

## 2. Replacement map

Risk: **L** = pure function swap with tests; **M** = behavior can differ on edge input; **H** = database schema, service contract or runtime wiring.

| Local file / function | SDK package + subpath | Notes | Risk |
| --- | --- | --- | --- |
| `latinDigits`, digit tables (`semantic-fields.ts`, `_phone-field.tsx`, `custom-order-demo.tsx`, `percentage-discount-field.tsx`) | `@nexload-sdk/persian/digits` (`toEnglishDigits`, `toPersianDigits`) | Remove the four pending entries from `check-nexload-adoption` | L |
| `normalizeIranianMobile` | `@nexload-sdk/persian/mobile` (`toE164Mobile`) | Wrapper keeps the name and throws `"شماره همراه معتبر نیست."` when the SDK returns `null` | M |
| `iranianMobileField` | `@nexload-sdk/payload-fields` (`iranMobileField({ storage: "e164" })`) + `@nexload-sdk/persian/zod` (`iranMobileSchema({ format: "e164" })`) | Same column type (`text`); no migration | M |
| `normalizePostalCode`, `postalCodeField` | `@nexload-sdk/persian/identity` (`normalizePostalCode`), `@nexload-sdk/persian/zod` (`postalCodeSchema`), `@nexload-sdk/payload-fields` (`postalCodeField`) | Keep the ten-equal-digits rejection in the wrapper if the SDK lacks it | M |
| `canonicalPhone`, phone inputs in contracts, `iranianPhoneSchema` | `@nexload-sdk/persian/zod` (`iranMobileSchema`) | Output type stays `string`; no contract shape change | M |
| National code, legal id, bank card, Sheba | `@nexload-sdk/persian/identity`, `@nexload-sdk/persian/bank` | No local implementation and no field exists today. Rule only: new fields use these subpaths | L |
| Province data | `@nexload-sdk/persian/geo` | No local implementation today. Rule only | L |
| Persian text search keys | `@nexload-sdk/persian/text` (`toSearchKey`, `normalizePersianText`) | No local implementation today. Rule only | L |
| `canonicalMoney` | `@nexload-sdk/payload-fields/money` (`moneyField`) — already used | Add `payloadFieldsPlugin` through the preset. Currency stays `"IRT"` per `CURRENCY-AND-PRICING.md` | M |
| `attempt.amount * 10`, `Math.floor(amount / 10)` | `@nexload-sdk/persian/money` (`money`, `convertMoney`) | Keep the "not divisible by 10" rejection before conversion | M |
| `formatMoney`, `formatToman` (web) | `@nexload-sdk/persian/money` (`money`, `formatMoney`) | `formatToman` is a duplicate of `formatMoney`; delete it and update its 3 callers | L |
| `formatNumber` (web), direct `Intl.NumberFormat("fa-IR")` | `@nexload-sdk/persian/digits` (`formatNumber`) | 25 files call `Intl` directly | L |
| `canonicalJalaliDate` | `@nexload-sdk/payload-fields/date` (`jalaliDateField`) — already used | No change | L |
| `formatDate` (web), direct `Intl.DateTimeFormat("fa-IR")` | `@nexload-sdk/persian/date` (`formatJalali`), `@nexload-sdk/persian/relative` (`formatRelativeTime`) | `formatJalali` returns `string \| null`; the wrapper returns `""` for `null` | L |
| `canonicalSlug` | `@nexload-sdk/payload-fields/slug` (`slugField`) — already used | v4 makes slugs unique by default; Task P4-T3 checks the migration diff | H |
| Hand-built `field.native` wrappers | `@nexload-sdk/payload-fields/schema` (`schemaFields`) | Replaces `withoutReserved` and the `NativePayload` casts | M |
| Entity definitions | `@nexload-sdk/payload-schema`, `@nexload-sdk/payload-schema/payload` — already used | No change | L |
| `buildConfig` baseline | `@nexload-sdk/payload-preset` (`nexloadPreset`) | Installs `persianPlugin`, `payloadLoggerPlugin`, `afterCommitPlugin`, `payloadFieldsPlugin`, `auditPlugin` | H |
| Outbox enqueue inside the transaction for non-durable side effects | `@nexload-sdk/payload-hooks` (`afterCommitPlugin`, `runAfterCommit`) | Installed by the preset | M |
| `cache-invalidation.hooks.ts`, cache branch of `outbox-delivery.task.ts` | `@nexload-sdk/payload-revalidate` (`createRevalidator`, `hooks()`, `globalHooks()`) | D4 option A. **REQUIRES USER APPROVAL** | H |
| `apps/web/src/app/api/revalidate/route.ts` | `@nexload-sdk/payload-revalidate/next` (`createRevalidateHandler`) | D4 option A. **REQUIRES USER APPROVAL** | H |
| `generateMetadata` bodies, JSON-LD | `@nexload-sdk/seo` (`toSeoDocument`, `toSeoSite`), `@nexload-sdk/seo/next` (`resolveSeo`) | D5 stage 1 | M |
| `sitemap.ts`, `robots.ts` | `@nexload-sdk/seo/next` (`createSitemap`, `createRobots`) | D5 stage 1 | M |
| `seoTitle`, `seoDescription` entity fields | `@nexload-sdk/seo/payload` (`nexloadSeo`) | D5 stage 2. **REQUIRES USER APPROVAL** | H |
| CMS operations | `@nexload-sdk/payload-operations/server`, `/cms`, `/plugins/timeout` — already used; `/contract` and `/errors` for `packages/contracts`; `/client` for a browser-safe client if one is needed | oRPC stays the browser ↔ API transport (D6) | L |
| Rich text | `@nexload-sdk/payload-editor` (`createEditor`, preset `"standard"`) — already used | Task P4-T6 removes the duplicate editor options | L |
| Health | `@nexload-sdk/healthcheck` 5 and adapters — already used | `healthcheck-otel` and `healthcheck-prometheus`: not adopted (D7) | L |
| `console.*` (4 files) | `@nexload-sdk/logger` 5 through `@repo/observability` | D8 | M |
| Environment | `@t3-oss/env-core`, `@t3-oss/env-nextjs` — done | `@nexload-sdk/env` import is an error in `check-nexload-adoption` | L |
| Session tokens | `@nexload-sdk/jwt` — kept | D9: decision record only | L |
| `switch`, `else if` and ternary chains over unions | `ts-pattern` (`match`, `P`) | D10 | L |
| ESLint and TypeScript presets | `@nexload-sdk/eslint-config`, `@nexload-sdk/typescript-config` — already used | Add the `SwitchStatement` restriction in each ESLint config file | L |

---

## 3. Phases and tasks

Each task ends with a commit. Each phase ends with the phase gate:

```bash
pnpm check-types && pnpm lint
```

Expected: `Tasks: 6 successful, 6 total` for each command.

### Phase P1 — `packages/schema`

#### Task P1-T1: Persian normalization through `@nexload-sdk/persian`

**Files:**
- Modify: `packages/schema/package.json`
- Modify: `packages/schema/src/semantic-fields.ts`
- Modify: `packages/schema/src/inquiries/inquiry.entity.ts`
- Create: `packages/schema/src/semantic-fields.test.ts`
- Modify: `scripts/check-nexload-adoption.mjs`

**Interfaces:**
- Consumes: `toE164Mobile(input): string | null` from `@nexload-sdk/persian/mobile`; `normalizePostalCode(input): string | null` from `@nexload-sdk/persian/identity`; `toEnglishDigits` from `@nexload-sdk/persian/digits`.
- Produces (unchanged signatures): `normalizeIranianMobile(input: string): string` and `normalizePostalCode(input: string): string`; both throw `Error` with the current Persian message on invalid input.

- [ ] **Step 1: Write the characterization test before any change**

Create `packages/schema/src/semantic-fields.test.ts`:

```ts
import { expect, test } from "bun:test";

import { normalizeIranianMobile, normalizePostalCode } from "./semantic-fields";

const mobiles: [string, string][] = [
  ["09121234567", "+989121234567"],
  ["9121234567", "9121234567"],
  ["+989121234567", "+989121234567"],
  ["00989121234567", "+989121234567"],
  ["989121234567", "+989121234567"],
  ["۰۹۱۲۱۲۳۴۵۶۷", "+989121234567"],
  ["٠٩١٢١٢٣٤٥٦٧", "+989121234567"],
  ["0912 123-4567", "+989121234567"],
];

test("normalizeIranianMobile returns the E.164 form", () => {
  for (const [input, expected] of mobiles.filter(([input]) => input !== "9121234567")) {
    expect(normalizeIranianMobile(input)).toBe(expected);
  }
});

test("normalizeIranianMobile rejects invalid numbers with the Persian message", () => {
  for (const input of ["9121234567", "0812123456", "0912123456", "abc", ""]) {
    expect(() => normalizeIranianMobile(input)).toThrow("شماره همراه معتبر نیست.");
  }
});

test("normalizePostalCode returns ten Latin digits", () => {
  expect(normalizePostalCode("۱۲۳۴۵-۶۷۸۹۰")).toBe("1234567890");
  expect(normalizePostalCode("12345 67890")).toBe("1234567890");
});

test("normalizePostalCode rejects ten equal digits and wrong lengths", () => {
  for (const input of ["1111111111", "123456789", "12345678901"]) {
    expect(() => normalizePostalCode(input)).toThrow("کدپستی باید ۱۰ رقم معتبر باشد.");
  }
});
```

- [ ] **Step 2: Run the test against the current code**

Run: `cd packages/schema && bun test src/semantic-fields.test.ts`
Expected: `4 pass, 0 fail`. This proves the table describes current behavior.

- [ ] **Step 3: Add the dependency**

Add `"@nexload-sdk/persian": "1.1.0"` to `dependencies` in `packages/schema/package.json`. Run `pnpm install --prefer-offline`. Expected: `Done in`.

- [ ] **Step 4: Replace the bodies**

In `packages/schema/src/semantic-fields.ts`: delete `PERSIAN_DIGITS`, `ARABIC_DIGITS` and `latinDigits`. `normalizeIranianMobile` calls `toE164Mobile(input)` and throws `new Error("شماره همراه معتبر نیست.")` when the result is `null`. `normalizePostalCode` calls the SDK `normalizePostalCode` (import it as `normalizeSdkPostalCode`), throws `new Error("کدپستی باید ۱۰ رقم معتبر باشد.")` on `null`, and keeps the `/^(\d)\1{9}$/u` rejection after the SDK call.

In `packages/schema/src/inquiries/inquiry.entity.ts`: replace the local `iranianPhoneSchema` body with `z.string().trim().transform(normalizeIranianMobile)` imported from `../semantic-fields`, unless the current schema accepts landline numbers; read lines 5-12 first and keep the accepted set equal.

- [ ] **Step 5: Run the test again**

Run: `cd packages/schema && bun test src/semantic-fields.test.ts`
Expected: `4 pass, 0 fail`. A failure means the SDK differs on that input: keep the local rule for that input in the wrapper and record the input in the commit message.

- [ ] **Step 6: Flip the adoption check**

In `scripts/check-nexload-adoption.mjs`: remove `packages/schema/src/semantic-fields.ts` from the digit-table `pending` set, and move `["packages/schema/src/semantic-fields.ts", "@nexload-sdk/persian"]` from `planned` to `required`.

Run: `pnpm check-nexload-adoption`
Expected: last line `Nexload SDK adoption checks passed.`; warning count 14.

- [ ] **Step 7: Commit**

```bash
git add packages/schema scripts/check-nexload-adoption.mjs pnpm-lock.yaml
git commit -m "refactor(schema): normalize mobile and postal code through @nexload-sdk/persian"
```

#### Task P1-T2: Field factories through `@nexload-sdk/payload-fields`

**Files:**
- Modify: `packages/schema/src/semantic-fields.ts`
- Create: `packages/schema/src/semantic-fields.payload.test.ts`

**Interfaces:**
- Consumes: `schemaFields` from `@nexload-sdk/payload-fields/schema`; `iranMobileField`, `postalCodeField` from `@nexload-sdk/payload-fields`.
- Produces (unchanged signatures): `iranianMobileField(options)`, `postalCodeField(options)`, `canonicalMoney(name, options)`, `canonicalJalaliDate(name, options)`, `canonicalSlug(options)`.

- [ ] **Step 1: Write the snapshot test before any change**

Create `packages/schema/src/semantic-fields.payload.test.ts`. For each of the five factories, call it with the options that `packages/schema/src/auth/customer.entity.ts`, `packages/schema/src/customers/address.entity.ts` and `packages/schema/src/catalog/product-variant.entity.ts` pass, and assert on the Payload config: `type`, `required`, `unique`, `index`, and `admin.className`. Assert that the Zod schema parses `"09121234567"` to `"+989121234567"` for the mobile field and `1000` to `1000` for the money field, and rejects `-1` and `1.5` for money.

- [ ] **Step 2: Run it against the current code**

Run: `cd packages/schema && bun test src/semantic-fields.payload.test.ts`
Expected: all pass.

- [ ] **Step 3: Rebuild the factories on `schemaFields`**

Replace `withoutReserved`, the `NativePayload` type and the `as NativePayload<…>` casts with the `schemaFields` adapter. `iranianMobileField` uses `iranMobileField({ storage: "e164" })`. Keep `ltrTextField`, `virtualFullNameField` and `inverseJoinField` on `field.native`: the SDK has no equivalent for the virtual full name and the join wrapper.

- [ ] **Step 4: Run both test files**

Run: `cd packages/schema && bun test src`
Expected: all pass. A difference in `unique` or `index` is a database schema difference: stop and apply section 7.

- [ ] **Step 5: Verify the Payload schema did not change**

Run: `pnpm --filter cms payload migrate:create --dry-run 2>&1 | tail -5` with a development database.
Expected: no new migration statements. `[UNKNOWN]` whether this Payload version supports `--dry-run`; if it does not, run `pnpm --filter cms payload migrate:create phase1-check`, inspect the generated file, and delete it when it is empty of DDL. If it contains DDL, stop and apply section 7.

- [ ] **Step 6: Commit**

```bash
git add packages/schema
git commit -m "refactor(schema): build semantic fields on payload-fields schema adapter"
```

**Phase gate P1:** `pnpm check-types && pnpm lint && pnpm check-payload-schema-coverage`. Expected: 6/6 twice and `Payload schema coverage is complete (39 resources).`

### Phase P2 — `packages/contracts`

#### Task P2-T1: Phone schemas and contract entry points

**Files:**
- Modify: `packages/contracts/package.json`
- Modify: `packages/contracts/src/cms/index.ts`
- Modify: `packages/contracts/src/api/index.ts`
- Create: `packages/contracts/src/phone.test.ts`

**Interfaces:**
- Consumes: `iranMobileSchema({ format: "e164" })` from `@nexload-sdk/persian/zod`; `defineCMSOperations`, `operation` from `@nexload-sdk/payload-operations/contract`.
- Produces: the exported contract objects with unchanged keys and unchanged `z.input`/`z.output` types.

- [ ] **Step 1: Write the type and value test**

Create `packages/contracts/src/phone.test.ts`: import the OTP request input schema from `./api/index`; assert `parse({ phone: "۰۹۱۲۱۲۳۴۵۶۷" }).phone === "+989121234567"` if the current schema normalizes, or equals the trimmed input if it does not. Read `src/api/index.ts:54-60` first and write the assertion that matches current behavior.

- [ ] **Step 2: Run it against the current code**

Run: `cd packages/contracts && bun test src/phone.test.ts`
Expected: pass.

- [ ] **Step 3: Swap the schemas**

Add `"@nexload-sdk/persian": "1.1.0"`. Replace `canonicalPhone` in `src/cms/index.ts:49` with `iranMobileSchema({ format: "e164" })`. Replace the six phone inputs in `src/api/index.ts` and the three in `src/cms/index.ts` only when their current body is a mobile normalization; leave a schema that accepts another format unchanged. Change the import in `src/cms/index.ts:38` to `@nexload-sdk/payload-operations/contract`.

- [ ] **Step 4: Verify the contract shape did not change**

Run: `cd packages/contracts && bun test src/phone.test.ts && cd ../.. && pnpm check-types`
Expected: pass; `Tasks: 6 successful, 6 total`. A type error in `apps/api` or `apps/web` means an input or output type changed: revert that schema.

- [ ] **Step 5: Commit**

```bash
git add packages/contracts pnpm-lock.yaml
git commit -m "refactor(contracts): use persian zod schemas and the operations contract entry"
```

**Phase gate P2:** `pnpm check-types && pnpm lint && pnpm check-workspace-boundaries`.

### Phase P3 — `packages/observability`

#### Task P3-T1: Remove the duplicate `service` field

**Files:**
- Modify: `packages/observability/src/index.ts:115-119`
- Create: `packages/observability/src/index.test.ts`

**Interfaces:**
- Consumes: `createTestLogger` or the equivalent capture helper from `@nexload-sdk/logger/testing`. Read the type declarations of the `@nexload-sdk/logger/testing` entry in `node_modules` for the exact name before writing the test.
- Produces: `createServiceLogger(service: string, component: string): Logger` (unchanged signature). `service` stays a parameter so callers do not change; the child logger receives `{ component }` only.

- [ ] **Step 1: Write the failing test**

In `packages/observability/src/index.test.ts`: call `configureServiceLogger("web")`, create `createServiceLogger("web", "cms-client")`, write one `info` record, and assert that the serialized record contains the key `"service"` exactly once and that its value is `"web"`.

- [ ] **Step 2: Run it**

Run: `cd packages/observability && bun test src/index.test.ts`
Expected: FAIL — two `service` keys.

- [ ] **Step 3: Change `logger.child({ component, service })` to `logger.child({ component })`**

- [ ] **Step 4: Run it again**

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/observability
git commit -m "fix(observability): emit one service field per log record"
```

**Phase gate P3:** `pnpm check-types && pnpm lint`.

### Phase P4 — `apps/cms`

#### Task P4-T1: CLI scripts log through the logger

**Files:**
- Modify: `apps/cms/src/scripts/seed-production.ts`
- Modify: `apps/cms/src/scripts/reset-db.ts`
- Modify: `apps/cms/src/scripts/kolahat-importer.ts`
- Modify: `scripts/check-nexload-adoption.mjs`

**Interfaces:**
- Consumes: `configureServiceLogger`, `createServiceLogger` from `@repo/observability`.
- Produces: no export change.

- [ ] **Step 1: Load the `logger` skill** and apply its Decision flow to each of the 54 `console.*` calls. Progress lines become `info` with an `event` name of the form `cms.seed.<step>`, `cms.reset.<step>` or `cms.import.<step>`. Failures become `error` with the error object. Never log a connection string, a password or a phone number.
- [ ] **Step 2: Each script calls `configureServiceLogger("cms-cli")` once before the first log.**
- [ ] **Step 3: Remove the three script paths from the console `pending` set in `scripts/check-nexload-adoption.mjs`.**
- [ ] **Step 4: Verify**

Run: `grep -c "console\." apps/cms/src/scripts/*.ts; pnpm check-nexload-adoption | tail -1; pnpm --filter cms lint`
Expected: `0` for each file; `Nexload SDK adoption checks passed.`; lint passes.

- [ ] **Step 5: Commit**

```bash
git add apps/cms/src/scripts scripts/check-nexload-adoption.mjs
git commit -m "refactor(cms): log from cli scripts through the service logger"
```

#### Task P4-T2: Payload preset

**Files:**
- Modify: `apps/cms/package.json`
- Modify: `apps/cms/src/payload.config.ts`
- Modify: `apps/cms/src/app/(payload)/admin/importMap.js` (regenerated by the command in Step 4, not edited by hand)
- Modify: `scripts/check-nexload-adoption.mjs`
- Test: `apps/cms/src/payload-config.test.ts` (create)

**Interfaces:**
- Consumes: `nexloadPreset(options): Plugin[]` from `@nexload-sdk/payload-preset`.
- Produces: `isAfterCommitInstalled(payload) === true` after init; later tasks rely on `runAfterCommit(req, key, fn)` from `@nexload-sdk/payload-hooks`.

- [ ] **Step 1: Load the `payload-preset` and `payload-hooks` skills.**
- [ ] **Step 2: Write the failing test**

`apps/cms/src/payload-config.test.ts`: import the default config promise from `./payload.config`, await it, and assert `config.plugins` is an array of length 5. If importing the config needs environment variables, set the same defaults that `apps/cms/src/lib/env.ts` declares.

Run: `cd apps/cms && bun test src/payload-config.test.ts`
Expected: FAIL — `plugins` is undefined or empty.

- [ ] **Step 3: Add the preset**

Add `"@nexload-sdk/payload-preset": "1.1.0"` to `apps/cms/package.json`; `pnpm install --prefer-offline`. In `payload.config.ts` add `plugins: nexloadPreset()` to `buildConfig`. Keep the `i18n.translations.fa` block.

- [ ] **Step 4: Regenerate the import map and types**

Run: `pnpm --filter cms generate:importmap && pnpm --filter cms generate:types`
Expected: both exit 0. `generate:types` output goes to `apps/cms/src/generated/payload-types.ts` by the generator only.

- [ ] **Step 5: Check for a schema difference**

Run the migration check from Task P1-T2 Step 5.
Expected: no DDL. If DDL appears (for example an audit table), stop: section 7 applies and the user must approve.

- [ ] **Step 6: Compare stored money**

In a disposable database: read one `product-variants` row with `psql -c "select id, price from product_variants limit 1"`, save the same variant unchanged through the Admin UI, read the row again.
Expected: the same integer `price`.

- [ ] **Step 7: Run the test, flip the adoption check**

Run: `cd apps/cms && bun test src/payload-config.test.ts` — expected PASS. Move the two `apps/cms/src/payload.config.ts` entries (`payload-preset`, `payload-hooks`) in `scripts/check-nexload-adoption.mjs`: `payload-preset` goes to `required`; delete the `payload-hooks` entry from `planned` because the preset installs the plugin, and remove `@nexload-sdk/payload-hooks` from `apps/cms/package.json` only if no source file imports it after Task P4-T4.

- [ ] **Step 8: Commit**

```bash
git add apps/cms scripts/check-nexload-adoption.mjs pnpm-lock.yaml
git commit -m "feat(cms): build the payload config on nexloadPreset"
```

#### Task P4-T3: Admin localization overlap and slug uniqueness

**Files:**
- Modify: `apps/cms/src/modules/admin-localization.ts`
- Create: `docs/architecture/decisions/2026-12-admin-localization.md`

- [ ] **Step 1: Compare.** Start the CMS (`pnpm --filter cms dev`), open `/admin`, and list which labels `persianPlugin` now supplies. Record the list in the decision file.
- [ ] **Step 2: Remove from `admin-localization.ts` only the generic labels that the plugin supplies with the same text.** Keep every collection-specific and field-specific label.
- [ ] **Step 3: Slug check.** Run: `psql -c "select indexname from pg_indexes where indexname like '%slug%'"`. Record in the decision file which slug columns are unique. A slug column without a unique index, on a collection that uses `canonicalSlug`, is a pending schema change: list it in the decision file and stop; section 7 applies.
- [ ] **Step 4: Verify.** Run: `pnpm --filter cms check-types && pnpm --filter cms lint`. Expected: pass.
- [ ] **Step 5: Commit**

```bash
git add apps/cms/src/modules/admin-localization.ts docs/architecture/decisions/2026-12-admin-localization.md
git commit -m "refactor(cms): drop admin labels supplied by persianPlugin"
```

#### Task P4-T4: Cache invalidation through `payload-revalidate` — **REQUIRES USER APPROVAL (D4 option A)**

Skip this task and Task P6-T3 when approval is not given.

**Files:**
- Modify: `apps/cms/package.json`
- Create: `apps/cms/src/modules/integration/revalidator.ts`
- Create: `apps/cms/src/modules/integration/revalidator.test.ts`
- Delete: `apps/cms/src/modules/integration/cache-invalidation.hooks.ts`
- Modify: `apps/cms/src/modules/catalog/category.collection.ts`
- Modify: `apps/cms/src/modules/catalog/product.collection.ts`
- Modify: `apps/cms/src/modules/content/page.collection.ts`
- Modify: `apps/cms/src/modules/content/article-publication.hooks.ts`
- Modify: `apps/cms/src/jobs/outbox-delivery.task.ts`
- Modify: `apps/cms/src/jobs/index.ts`
- Modify: `packages/contracts/src/cms/index.ts`
- Modify: `scripts/check-nexload-adoption.mjs`

**Interfaces:**
- Consumes: `createRevalidator({ url, secret, retries, timeoutMs })` from `@nexload-sdk/payload-revalidate`; test doubles from `@nexload-sdk/payload-revalidate/testing`.
- Produces: `revalidator` (module singleton) and `tagsFor(entity, doc)` in `revalidator.ts`. The tag set is the one the Web receiver computes today: always `"catalog"`; `"products"` when the entity is `product`; `` `${entity}:${slug}` `` when the document has a slug. Task P6-T3 relies on these exact tags.

- [ ] **Step 1: Load the `payload-revalidate` skill.**
- [ ] **Step 2: Write the failing test** `revalidator.test.ts`: `tagsFor("product", { id: 1, slug: "red-hat" })` returns `["catalog", "products", "product:red-hat"]`; `tagsFor("category", { id: 2, slug: "caps" })` returns `["catalog", "category:caps"]`; `tagsFor("page", { id: 3 })` returns `["catalog"]`.

Run: `cd apps/cms && bun test src/modules/integration/revalidator.test.ts` — expected FAIL, module not found.

- [ ] **Step 3: Implement `revalidator.ts`.** `url` is `cmsEnv.webInvalidationUrl` (the variable `WEB_INVALIDATION_URL` that the outbox job posts to today); `secret` is `cmsEnv.webRevalidationSecret`; `retries: 3`; `timeoutMs: 5000`.
- [ ] **Step 4: Replace `...cacheInvalidationHooks(entity)` in the three collections with `revalidator.hooks(slug, rules)`.** Seed writes set `context.skipRevalidate = true` where they set `context.seed = true` today (`apps/cms/src/seed/*.ts`).
- [ ] **Step 5: Remove the `cache.invalidate` branch** from `outbox-delivery.task.ts` (`createInvalidationHeaders`, `classifyOutboxDelivery` cache kind, the claim query filter on `type = 'cache.invalidate'`). If no other outbox type is delivered by this job after the removal, delete the file and its registration in `apps/cms/src/jobs/index.ts`; keep `notification-projector.task.ts` unchanged.
- [ ] **Step 6: Remove `cacheInvalidationEventSchema` and the `cache.invalidate` member of `outboxEventSchema` from `packages/contracts/src/cms/index.ts`.** Run `grep -rn "cacheInvalidationEventSchema\|CacheInvalidationEvent" apps packages --include='*.ts'` — expected after Task P6-T3: no result.
- [ ] **Step 7: Existing outbox rows.** No column is dropped. Rows of type `cache.invalidate` with status `pending` are stale after the cutover; mark them with a new Payload migration `apps/cms/src/migrations/<timestamp>_retire_cache_outbox.ts` whose `up` runs `UPDATE outbox_events SET status = 'failed' WHERE type = 'cache.invalidate' AND status IN ('pending','processing')` and whose `down` is empty. Section 7 lists the backup and rollback commands.
- [ ] **Step 8: Verify.** Run: `cd apps/cms && bun test && cd ../.. && pnpm check-types`. Expected: all pass. Move the `cache-invalidation.hooks.ts` entry in `scripts/check-nexload-adoption.mjs` to `required` with the file `apps/cms/src/modules/integration/revalidator.ts`.
- [ ] **Step 9: Commit**

```bash
git add apps/cms packages/contracts scripts/check-nexload-adoption.mjs pnpm-lock.yaml
git commit -m "feat(cms): send cache invalidation through payload-revalidate"
```

#### Task P4-T5: Exhaustive branching in CMS

**Files:**
- Modify: `apps/cms/src/modules/checkout/discount.collection.ts:14-30`
- Modify: `apps/cms/src/seed/commerce.ts:585-600,745-765,805-845`
- Modify: `apps/cms/src/jobs/notification-projector.task.ts:170-185`
- Modify: `apps/cms/src/jobs/outbox-delivery.task.ts:130-155` (only if the file still exists after Task P4-T4)

- [ ] **Step 1: Load the `ts-pattern` skill.**
- [ ] **Step 2: Convert each chain to `match(value)…exhaustive()`.** In `seed/commerce.ts` the status type is the order status union (`pending-payment`, `paid`, `processing`, `shipped`, `delivered`, `cancelled`, `expired`); handlers that return the same value are grouped with `P.union`. Do not convert `apps/cms/src/lib/logging.ts:95` (boolean option) or the regular-expression chains in `apps/cms/src/scripts/kolahat-importer.ts` (open input).
- [ ] **Step 3: Verify.** Run: `cd apps/cms && bun test && pnpm check-types && pnpm lint`. Expected: `7 pass` or more, `0 fail`; no type error.
- [ ] **Step 4: Commit**

```bash
git add apps/cms/src
git commit -m "refactor(cms): match status and kind unions exhaustively"
```

#### Task P4-T6: Editor options and Persian helpers in CMS

**Files:**
- Modify: `apps/cms/src/payload.config.ts`
- Modify: `apps/cms/src/modules/content/rich-text-editor.ts`
- Modify: `apps/cms/src/components/payload/percentage-discount-field.tsx`
- Modify: `apps/cms/src/modules/notifications/notification-projector.ts`
- Modify: `apps/cms/package.json`
- Modify: `scripts/check-nexload-adoption.mjs`

- [ ] **Step 1: Load the `payload-editor-presets` and `persian` skills.**
- [ ] **Step 2: One editor definition.** `payload.config.ts` and `rich-text-editor.ts` both call `createEditor`. Export the root editor options from `rich-text-editor.ts` and import them in `payload.config.ts`, so the `relationship` and `upload` collection lists exist once.
- [ ] **Step 3: Persian helpers.** Add `"@nexload-sdk/persian": "1.1.0"`. In `percentage-discount-field.tsx` replace the digit table with `toEnglishDigits`/`toPersianDigits` from `@nexload-sdk/persian/digits`. In `notification-projector.ts` replace `Intl`/`toLocaleString` with `formatNumber` from `@nexload-sdk/persian/digits` and `formatMoney(money(amount, "IRT"))` from `@nexload-sdk/persian/money`.
- [ ] **Step 4: Characterize before the swap.** Before Step 3, add assertions to `apps/cms/src/modules/notifications/notification-projector.test.ts` (create it if it does not exist) that pin the exact Persian text of one order notification for amount `1250000`. After Step 3 the same assertions must pass; a difference in digit grouping or the currency label is a regression.
- [ ] **Step 5: Verify.** Remove `apps/cms/src/components/payload/percentage-discount-field.tsx` from the digit-table `pending` set. Run: `cd apps/cms && bun test && cd ../.. && pnpm check-nexload-adoption | tail -1`. Expected: pass; `Nexload SDK adoption checks passed.`
- [ ] **Step 6: Commit**

```bash
git add apps/cms scripts/check-nexload-adoption.mjs pnpm-lock.yaml
git commit -m "refactor(cms): share editor options and use persian helpers"
```

**Phase gate P4:** `pnpm check-types && pnpm lint && pnpm check-payload-schema-coverage && pnpm --filter cms build`.

### Phase P5 — `apps/api`

#### Task P5-T1: Remove the OTP `console.log`

**Files:**
- Modify: `apps/api/src/modules/auth/otp-delivery.ts:50-64`
- Create: `apps/api/src/modules/auth/otp-delivery.test.ts`
- Modify: `scripts/check-nexload-adoption.mjs`

- [ ] **Step 1: Load the `logger` skill.**
- [ ] **Step 2: Write the failing test.** With SMS disabled, call the delivery function with phone `+989121234567` and code `123456`; capture logger output with the helper from `@nexload-sdk/logger/testing`; assert one record with `event: "api.otp.delivery.skipped"`, and assert that the serialized output contains neither `123456` nor `9121234567`.

Run: `cd apps/api && bun test src/modules/auth/otp-delivery.test.ts` — expected FAIL.

- [ ] **Step 3: Replace the `console.log` and its `eslint-disable` comment** with one `info` log through the module logger. The record carries `event` and `reason: "sms-disabled"` only.
- [ ] **Step 4: Run the test** — expected PASS. Remove `apps/api/src/modules/auth/otp-delivery.ts` from the console `pending` set.
- [ ] **Step 5: Commit**

```bash
git add apps/api/src/modules/auth scripts/check-nexload-adoption.mjs
git commit -m "fix(api): stop printing the demo otp code"
```

Open question 3 in section 10 covers how a developer reads the demo code after this change.

#### Task P5-T2: Rial conversion through `@nexload-sdk/persian/money`

**Files:**
- Modify: `apps/api/package.json`
- Create: `apps/api/src/modules/payments/rial.ts`
- Create: `apps/api/src/modules/payments/rial.test.ts`
- Modify: `apps/api/src/rpc.ts:453`
- Modify: `apps/api/src/modules/payments/payment-verification.ts:5-10`

**Interfaces:**
- Consumes: `money(amount, unit)`, `convertMoney(value, to)` from `@nexload-sdk/persian/money`.
- Produces: `tomanToRial(toman: number): number` and `rialToToman(rial: number): number` in `rial.ts`. `rialToToman` throws `Error("Invalid payment amount returned by gateway: not divisible by 10 Rials.")` when `rial % 10 !== 0`.

- [ ] **Step 1: Write the failing test** `rial.test.ts`:

```ts
import { expect, test } from "bun:test";

import { rialToToman, tomanToRial } from "./rial";

test("converts toman to rial", () => {
  expect(tomanToRial(0)).toBe(0);
  expect(tomanToRial(125_000)).toBe(1_250_000);
});

test("converts rial to toman", () => {
  expect(rialToToman(1_250_000)).toBe(125_000);
});

test("rejects rial amounts that are not divisible by 10", () => {
  expect(() => rialToToman(1_250_005)).toThrow("not divisible by 10 Rials");
});

test("rejects values outside the safe integer range", () => {
  expect(() => tomanToRial(Number.MAX_SAFE_INTEGER)).toThrow();
  expect(() => tomanToRial(-1)).toThrow();
  expect(() => tomanToRial(1.5)).toThrow();
});
```

Run: `cd apps/api && bun test src/modules/payments/rial.test.ts` — expected FAIL, module not found.

- [ ] **Step 2: Implement `rial.ts`** with `convertMoney(money(value, "IRT"), "IRR").amount` and the reverse. If `convertMoney` does not throw for the three inputs of the last test, add an explicit `Number.isSafeInteger` and `>= 0` guard in `rial.ts`.
- [ ] **Step 3: Use both functions** at `rpc.ts:453` and in `payment-verification.ts`.
- [ ] **Step 4: Verify.** Run: `cd apps/api && bun test`. Expected: all pass.
- [ ] **Step 5: Commit**

```bash
git add apps/api pnpm-lock.yaml
git commit -m "refactor(api): convert toman and rial through persian money"
```

#### Task P5-T3: JWT decision record

**Files:**
- Create: `docs/architecture/decisions/2026-12-jwt.md`

- [ ] **Step 1: Write the record**: context (`apps/api/src/lib/session.ts` uses `createJwt<Session>` from `@nexload-sdk/jwt` 1.1.0, synchronous sign and verify); decision (keep); reason (`jose` is asynchronous, so a swap changes every session call site and the verification path, and the user must approve any session or token change); consequence (the adoption matrix lists `jwt` as adopted with no open decision); revisit trigger (the SDK deprecates `@nexload-sdk/jwt`, or the API needs asymmetric keys or key rotation).
- [ ] **Step 2: Commit**

```bash
git add docs/architecture/decisions/2026-12-jwt.md
git commit -m "docs(adr): record the decision to keep @nexload-sdk/jwt"
```

**Phase gate P5:** `pnpm check-types && pnpm lint && (cd apps/api && bun test)`.

### Phase P6 — `apps/web`

#### Task P6-T1: Formatters on `@nexload-sdk/persian`

**Files:**
- Modify: `apps/web/package.json`
- Modify: `apps/web/src/shared/lib/format.ts`
- Create: `apps/web/src/shared/lib/format.test.ts`
- Modify: the 3 files that import `formatToman` (list: `grep -rl "formatToman" apps/web/src`)
- Modify: `scripts/check-nexload-adoption.mjs`

**Interfaces:**
- Produces: `formatMoney(value: number): string`, `formatNumber(value: number): string`, `formatDate(value: string | null | undefined): string`, and new `formatRelative(value: string | null | undefined): string`. `formatToman` is deleted.

- [ ] **Step 1: Write the characterization test** against the current code:

```ts
import { expect, test } from "bun:test";

import { formatDate, formatMoney, formatNumber } from "./format";

test("formatMoney groups Persian digits and appends the Toman label", () => {
  expect(formatMoney(1_250_000)).toBe("۱٬۲۵۰٬۰۰۰ تومان");
  expect(formatMoney(0)).toBe("۰ تومان");
});

test("formatNumber uses Persian digits without fraction", () => {
  expect(formatNumber(1234.6)).toBe("۱٬۲۳۵");
});

test("formatDate returns a Jalali long date or an empty string", () => {
  expect(formatDate("2026-03-21T00:00:00.000Z")).toBe("۱ فروردین ۱۴۰۵");
  expect(formatDate(null)).toBe("");
  expect(formatDate("not-a-date")).toBe("");
});
```

Run: `cd apps/web && bun test src/shared/lib/format.test.ts`
Expected: PASS. If an expected string differs from the current output, correct the expected string to the current output; the test pins current behavior.

- [ ] **Step 2: Add `"@nexload-sdk/persian": "1.1.0"` and replace the bodies.** `formatMoney` → `formatMoney(money(value, "IRT"))` from `@nexload-sdk/persian/money` (import it as `formatPersianMoney`), `?? ""`. `formatNumber` → `formatNumber` from `@nexload-sdk/persian/digits` with zero fraction digits. `formatDate` → `formatJalali` from `@nexload-sdk/persian/date`, `?? ""`. `formatRelative` → `formatRelativeTime` from `@nexload-sdk/persian/relative`, `""` for invalid input.
- [ ] **Step 3: Run the test.** Expected: PASS with the same strings. If the SDK output differs (separator character, label), pass the SDK option that restores the current string; do not change the expected strings.
- [ ] **Step 4: Replace `formatToman` with `formatMoney` in its 3 callers and delete `formatToman`.**
- [ ] **Step 5: Move `["apps/web/src/shared/lib/format.ts", "@nexload-sdk/persian"]` to `required`. Commit.**

```bash
git add apps/web scripts/check-nexload-adoption.mjs pnpm-lock.yaml
git commit -m "refactor(web): format money, numbers and dates through persian"
```

#### Task P6-T2: Remove direct `Intl` calls and digit tables

**Files:**
- Modify: every file that `grep -rlE "toLocaleString|Intl\.(NumberFormat|DateTimeFormat)" apps/web/src` lists, except `apps/web/src/shared/lib/format.ts` (25 files at commit `d10d2de`; the list in section 1.6 names the directories)
- Modify: `apps/web/src/modules/auth/_phone-field.tsx`
- Modify: `apps/web/src/modules/custom-order/custom-order-demo.tsx:117`
- Modify: `apps/web/eslint.config.js`
- Modify: `scripts/check-nexload-adoption.mjs`

- [ ] **Step 1: In each listed file replace the direct call with `formatNumber`, `formatMoney` or `formatDate` from `@/shared/lib/format`.** A call with options that the shared formatters do not cover (for example a compact notation) gets a named function in `format.ts` with a test in `format.test.ts`; do not keep an inline `Intl` call.
- [ ] **Step 2: Phone field.** In `_phone-field.tsx` and `custom-order-demo.tsx` replace the digit tables with `toEnglishDigits` from `@nexload-sdk/persian/digits`, and the display formatting with `formatIranMobile` from `@nexload-sdk/persian/mobile`. `apps/web/src/modules/auth/_phone-field.tsx` has an existing behavior for partial input while the user types; keep it and cover it with a test `apps/web/src/modules/auth/_phone-field.test.ts` that pins the output for `"0"`, `"0912"`, `"۰۹۱۲۱۲۳"`, `"+98912"` and `"989121234567"` before the change.
- [ ] **Step 3: Guard.** In `apps/web/eslint.config.js` add a `no-restricted-syntax` entry for `NewExpression[callee.object.name='Intl']` and for `CallExpression[callee.property.name='toLocaleString']` with the message `Use @/shared/lib/format.`, with an override that allows them in `src/shared/lib/format.ts`.
- [ ] **Step 4: Verify.** Remove the two web paths from the digit-table `pending` set. Run: `grep -rlE "toLocaleString|Intl\.(NumberFormat|DateTimeFormat)" apps/web/src | grep -v shared/lib/format.ts | wc -l` — expected `0`. Run: `cd apps/web && bun test && pnpm lint`. Expected: `22 pass` or more, `0 fail`; lint passes.
- [ ] **Step 5: Commit**

```bash
git add apps/web scripts/check-nexload-adoption.mjs
git commit -m "refactor(web): route all number and date formatting through shared formatters"
```

#### Task P6-T3: Revalidation receiver — **REQUIRES USER APPROVAL (D4 option A)**

Execute only together with Task P4-T4.

**Files:**
- Modify: `apps/web/package.json`
- Modify: `apps/web/src/app/api/revalidate/route.ts`
- Create: `apps/web/src/app/api/revalidate/route.test.ts`
- Modify: `scripts/check-nexload-adoption.mjs`

**Interfaces:**
- Consumes: `createRevalidateHandler({ secret, logger })` from `@nexload-sdk/payload-revalidate/next`; the tag set that Task P4-T4 produces.
- Produces: `export const POST` in `route.ts`.

- [ ] **Step 1: Load the `payload-revalidate` skill.**
- [ ] **Step 2: Write the failing test** with the helpers from `@nexload-sdk/payload-revalidate/testing`: a correctly signed request with tags `["catalog", "product:red-hat"]` returns status 200; a request without a signature returns 401; a request with a wrong signature returns 401; a signed request whose timestamp is older than the receiver window is rejected; the same signed request sent twice is rejected the second time. Read the testing entry for the exact helper names and for the status codes the handler returns on replay and expiry, and assert those codes.

Run: `cd apps/web && bun test src/app/api/revalidate/route.test.ts` — expected FAIL (the current route expects the old headers).

- [ ] **Step 3: Replace the route body** with `export const POST = createRevalidateHandler({ secret: webEnv.revalidationSecret, logger })`. Remove the import of `cacheInvalidationEventSchema`.
- [ ] **Step 4: Verify.** Run the test — expected PASS. Run `grep -rn "revalidateTag" apps/web/src` — expected: no result outside the SDK. Move the `route.ts` entry to `required`.
- [ ] **Step 5: End-to-end check.** Start CMS and Web locally. Change a product title in the Admin UI. Expected in the Web log: one record with the event name that the SDK handler emits for an accepted batch; the product page shows the new title on the next request.
- [ ] **Step 6: Commit**

```bash
git add apps/web scripts/check-nexload-adoption.mjs pnpm-lock.yaml
git commit -m "feat(web): receive cache invalidation through payload-revalidate"
```

#### Task P6-T4: SEO stage 1

**Files:**
- Modify: `apps/web/package.json`
- Create: `apps/web/src/shared/lib/seo.server.ts`
- Create: `apps/web/src/shared/lib/seo.server.test.ts`
- Modify: `apps/web/src/app/sitemap.ts`
- Modify: `apps/web/src/app/robots.ts`
- Modify: `apps/web/src/app/(storefront)/shop/[slug]/page.tsx`
- Modify: `apps/web/src/app/(storefront)/blogs/[slug]/page.tsx`
- Modify: `apps/web/src/modules/shop/catalog-metadata.ts`
- Modify: `scripts/check-nexload-adoption.mjs`

**Interfaces:**
- Consumes: `toSeoDocument(doc, { path, entity, breadcrumbs })`, `toSeoSite(settings, { url })` from `@nexload-sdk/seo`; `resolveSeo(doc, site): { metadata, jsonLd }`, `createSitemap({ site, sources })`, `createRobots({ site, disallow })` from `@nexload-sdk/seo/next`.
- Produces in `seo.server.ts`: `getSeoSite(): Promise<SeoSite>`; `productSeo(product): { metadata: Metadata; jsonLd: string | null }`; `articleSeo(article): { metadata: Metadata; jsonLd: string | null }`.

- [ ] **Step 1: Load the `seo` skill.** Read the `SeoSourceDoc` and `SeoSettingsDoc` types in the type declarations of the `@nexload-sdk/seo` root entry after install.
- [ ] **Step 2: Snapshot current metadata before any change.** In `seo.server.test.ts`, build two fixtures (a product with `seoTitle` and `seoDescription`; a product with both `null`) and record the current `generateMetadata` output for `title`, `description`, `alternates.canonical`, `openGraph.title` and `robots` as literal expected values.
- [ ] **Step 3: Write the failing tests**: `productSeo(fixtureWithSeo).metadata` and `productSeo(fixtureWithoutSeo).metadata` equal the recorded values for those five keys.

Run: `cd apps/web && bun test src/shared/lib/seo.server.test.ts` — expected FAIL, module not found.

- [ ] **Step 4: Implement `seo.server.ts`.** Map the existing projection fields to `SeoSourceDoc`. If `SeoSourceDoc` requires a field that the projections do not carry, stop: record the field in section 10 as a blocker for stage 1 and leave the SEO entries as warnings.
- [ ] **Step 5: Convert the two detail routes and `catalog-metadata.ts`** to `productSeo`/`articleSeo`, and render `jsonLd` in a `<script type="application/ld+json">` element when it is not `null`.
- [ ] **Step 6: Convert `sitemap.ts` to `createSitemap`** with sources `static` (the 7 public routes in the current file), `products`, `categories` and `articles` (the current `collectPages` loaders become the source loaders). Convert `robots.ts` to `createRobots` with the current six `disallow` entries.
- [ ] **Step 7: Verify.** Run the test — expected PASS. Run `pnpm --filter web build` with a running CMS and compare `curl -s localhost:3000/robots.txt` and the URL count of `curl -s localhost:3000/sitemap.xml | grep -c "<loc>"` with the values recorded before the change. Expected: equal `Disallow` lines; equal URL count.
- [ ] **Step 8: Move the `sitemap.ts` and `robots.ts` entries to `required`. Commit.**

```bash
git add apps/web scripts/check-nexload-adoption.mjs pnpm-lock.yaml
git commit -m "feat(web): resolve metadata, sitemap and robots through @nexload-sdk/seo"
```

The remaining 16 route files with static `export const metadata` keep their literals: they carry no document data.

#### Task P6-T5: SEO stage 2 — **REQUIRES USER APPROVAL (database schema change)**

**Files:**
- Modify: `apps/cms/package.json`
- Modify: `apps/cms/src/payload.config.ts`
- Modify: `packages/schema/src/catalog/product.entity.ts`
- Modify: `packages/schema/src/content/article.entity.ts`
- Create: `apps/cms/src/migrations/<timestamp>_seo_fields.ts` (generated by `pnpm --filter cms payload migrate:create seo_fields`, then extended with the data copy)
- Modify: `packages/contracts/src/cms/index.ts`

- [ ] **Step 1: Load the `seo` and `payload-collection-design` skills.** Add `"@nexload-sdk/seo": "1.0.0"` and the `@payloadcms/plugin-seo` version that matches Payload 3.94.2. Add `nexloadSeo({ … })` from `@nexload-sdk/seo/payload` to `plugins` for the collections `products`, `articles`, `pages` and `categories`.
- [ ] **Step 2: Generate the migration.** Run: `pnpm --filter cms payload migrate:create seo_fields`. The generated `up` adds the new columns.
- [ ] **Step 3: Add the data copy to the same migration `up`, after the column creation**: copy `seo_title` and `seo_description` of `products` and `articles` into the new columns. Do not drop `seo_title` or `seo_description` in this migration.
- [ ] **Step 4: Apply section 7** (backup, apply, verify row counts, rollback command).
- [ ] **Step 5: Switch the projections** in `packages/contracts/src/cms/index.ts` to read the new fields. The projection keys `seoTitle` and `seoDescription` keep their names, so `apps/web` does not change.
- [ ] **Step 6: A second migration, in a later release, drops the old columns** after the row-count check of section 7 passes in production. It is not part of this plan's execution.
- [ ] **Step 7: Commit**

```bash
git add apps/cms packages/schema packages/contracts pnpm-lock.yaml
git commit -m "feat(cms): manage seo fields through nexloadSeo"
```

#### Task P6-T6: Exhaustive branching in Web

**Files:**
- Modify: `apps/web/src/shared/ui/cdn-image.tsx:158-172`
- Modify: `apps/web/src/modules/shop/_catalog-draft.ts` (`emptyDraft`)

- [ ] **Step 1: Convert the `fallbackType` chain to `match(fallbackType)…exhaustive()`** over `ImageFallbackType`, and `emptyDraft` to one `match(scope)` that returns the whole draft object per scope. Do not convert `cdn-image.tsx:146` (boolean conditions).
- [ ] **Step 2: Verify.** Run: `cd apps/web && bun test && pnpm check-types`. Expected: all pass (`_catalog-draft.test.ts` covers `emptyDraft`).
- [ ] **Step 3: Commit**

```bash
git add apps/web/src
git commit -m "refactor(web): match fallback and draft scope unions exhaustively"
```

**Phase gate P6:** `pnpm check-types && pnpm lint && (cd apps/web && bun test) && pnpm build:ci`.

### Phase P7 — Tooling

#### Task P7-T1: Lint guards

**Files:**
- Modify: `apps/api/eslint.config.mjs`
- Modify: `apps/cms/eslint.config.js`
- Modify: `apps/web/eslint.config.js`
- Modify: `packages/schema/eslint.config.mjs`
- Modify: `packages/contracts/eslint.config.mjs`
- Modify: `packages/observability/eslint.config.mjs`

- [ ] **Step 1: Add to each config** a `no-restricted-syntax` entry for `SwitchStatement` with the message `Use ts-pattern match().exhaustive(). See docs/architecture/CODING-STANDARDS.md.`, and `"no-console": "error"` if `@nexload-sdk/eslint-config` does not already set it to `error` (check with `pnpm --filter web exec eslint --print-config src/app/layout.tsx | grep -A1 '"no-console"'`).
- [ ] **Step 2: Verify.** Run: `pnpm lint`. Expected: `Tasks: 6 successful, 6 total`.
- [ ] **Step 3: Commit**

```bash
git add apps/*/eslint.config.* packages/*/eslint.config.*
git commit -m "chore(lint): forbid switch statements and console calls"
```

#### Task P7-T2: Adoption check without pending entries

**Files:**
- Modify: `scripts/check-nexload-adoption.mjs`

- [ ] **Step 1: Delete the `pending` property from each rule and the `planned` array** when both are empty. If D4 option A or D5 stage 2 was not approved, the matching entries stay in `planned`; record them in section 10.
- [ ] **Step 2: Verify.** Run: `pnpm check-nexload-adoption`. Expected with all approvals: exactly one line, `Nexload SDK adoption checks passed.`
- [ ] **Step 3: Commit**

```bash
git add scripts/check-nexload-adoption.mjs
git commit -m "chore(checks): make every nexload adoption rule a hard error"
```

### Phase P8 — Docs

#### Task P8-T1: Align documentation with the new state

**Files:**
- Modify: `docs/architecture/NEXLOAD-SDK-ADOPTION.md`
- Modify: `docs/architecture/PROJECT-KNOWLEDGE-BASE.md`
- Modify: `docs/architecture/CODING-STANDARDS.md`
- Modify: `docs/architecture/SERVICE-BOUNDARIES.md`
- Modify: `docs/operations/HEALTH-AND-INVALIDATION.md`
- Modify: `README.md`
- Modify: `AGENTS.md`

- [ ] **Step 1: For each row that this plan executed, change `Planned` to `Adopted`** and set the owner file. Remove the "Planned flow" paragraph in `HEALTH-AND-INVALIDATION.md` and describe the flow that runs. Do not describe a task that was skipped.
- [ ] **Step 2: Verify.** For each SDK package named in a changed doc as adopted, run `grep -rl "<package>" apps/*/src packages/*/src | head -1`. Expected: one path per package. Check every relative link: each target path exists.
- [ ] **Step 3: Commit**

```bash
git add README.md AGENTS.md docs
git commit -m "docs: record the completed nexload ecosystem adoption"
```

---

## 4. Graphify → enola migration — **REQUIRES USER APPROVAL**

Current state: `graphify-out/` has 4 tracked files; `.graphifyignore` is tracked; `package.json` has `graphify:build`, `graphify:query`, `graphify:check`; the `graphify` CLI is not installed on the development machine (`which graphify`: not found); the `graphify` skill was removed in commit `084e083` because it no longer exists upstream. enola 0.5.3 is installed (`enola doctor` passes; a newer 0.5.6 is available); `.enola/` is untracked; there is no `mcp-arch.yaml`.

#### Task G-T1: Replace Graphify with enola

**Files:**
- Delete: `graphify-out/` (4 tracked files)
- Delete: `.graphifyignore`
- Modify: `package.json` (remove the three `graphify:*` scripts)
- Modify: `.gitignore` (remove the six `graphify-out/…` lines; add `.enola/`)
- Create: `mcp-arch.yaml`
- Modify: `AGENTS.md` (section 5)
- Modify: `README.md`

- [ ] **Step 1: Confirm approval** for the deletion of `graphify-out/` and for the choice to ignore `.enola/` in git.
- [ ] **Step 2: Create `mcp-arch.yaml`** with the layer rules of `docs/architecture/SERVICE-BOUNDARIES.md`: `apps/web`, `apps/api` and `apps/cms` must not import each other; `packages/schema` imports no workspace; `packages/contracts` imports `packages/schema` only. Read `enola --help` and the `enola` skill for the exact schema of the file.
- [ ] **Step 3: Delete the Graphify files and scripts; update `.gitignore`.**
- [ ] **Step 4: Verify.** Run: `enola doctor` — expected: no `no mcp-arch.yaml` line, `Baseline` section reports `comparable`. Run: `grep -rn "graphify" AGENTS.md README.md package.json .gitignore docs/architecture` — expected: no result.
- [ ] **Step 5: Commit**

```bash
git add -A graphify-out .graphifyignore package.json .gitignore mcp-arch.yaml AGENTS.md README.md
git commit -m "chore(tooling): replace graphify with enola"
```

---

## 5. Deferred non-SDK majors

Not executed by this plan. Each needs its own plan.

| Item | Current | Target | Blocker |
| --- | --- | --- | --- |
| TypeScript | 6.0.3 | 7.0.2 | `typescript-eslint` peer range is `<6.1.0` |
| ESLint | ^9.39.5 (npm marks the 9 line deprecated) | 10 | `@nexload-sdk/eslint-config` 9.39.3 peer is `eslint ^9.39.2` |
| `@types/node` | ^25.9.12 | 26 | Docker runtime is Node 24.16 |
| `@solar-icons/react-perf` | deprecated | `@solar-icons/react` | 52 files import it |
| `monaco-editor` | 0.54 | remove or upgrade | no import in `src`; removal needs a dependency check of `@payloadcms/ui` |
| `@esbuild-kit/core-utils`, `@esbuild-kit/esm-loader` | deprecated subdependencies | removed upstream | pulled in transitively; no direct control |

---

## 6. Old plan `2026-09-24-bigbang-cleanup-and-data-migration.md`

Evidence is file presence on commit `d10d2de`; no task was re-run.

| Old task | Status | Evidence / follow-up |
| --- | --- | --- |
| Task 1: Media upload pipeline | Done | `apps/cms/src/modules/catalog/media.collection.ts:62-84` has `formatOptions` and `imageSizes` |
| Task 2: Media contracts with variant URLs | Done | `packages/contracts/src/cms/index.ts:80,90` (`cardUrl`, `thumbnailUrl`) |
| Task 3: `cdn-image.tsx` and image guidelines | Done | `apps/web/src/shared/ui/cdn-image.tsx`, `docs/architecture/IMAGE-GUIDELINES.md` |
| Task 4: `reset-db.ts` and legacy migration purge | Done | `apps/cms/src/scripts/reset-db.ts`; `apps/cms/src/migrations/` holds the baseline and `20261003_120000_order_sequence.ts` only. Still needed: its `console.*` calls (Task P4-T1) |
| Task 5: Fresh baseline migration | Done | `apps/cms/src/migrations/20260924_085351_baseline.ts` |
| Task 6: Kolahat importer | Done | `apps/cms/src/scripts/kolahat-importer.ts`, `apps/cms/src/seed/data/products.json`, `blog.json`. Still needed: its `console.*` calls (Task P4-T1) |
| Task 7: Zod validation of normalized data | Superseded | Entity schemas changed with `payload-schema` 3; re-validate the seed data in Task P4-T1 Step 4 by running the seed against a disposable database |
| Task 8: Seed logic for categories, tags, variants, articles | Done | `apps/cms/src/seed/catalog.ts`, `content.ts` |
| Task 9: Full seed and monorepo verification | Still needed | Run after phase P4: `pnpm --filter cms seed` against a disposable database, then the phase gate |

After this plan lands, the old plan file carries no open task; add a line at its top that points to this plan (part of Task P8-T1).

---

## 7. Data safety

Rules for every task that produces DDL or changes stored rows:

1. No column is dropped in the migration that introduces its replacement. A drop happens in a later migration, after a data-copy migration ran and the row counts match.
2. Before `payload migrate`:

```bash
pg_dump --format=custom --file "backup-$(date +%Y%m%d-%H%M%S).dump" "$DATABASE_URL"
```

Expected: exit 0 and a non-empty file.

3. Apply: `pnpm migrate:cms`. Expected: the new migration name in the output, exit 0.
4. Verify with the row-count query of the task.
5. Rollback: `pg_restore --clean --if-exists --dbname "$DATABASE_URL" backup-<timestamp>.dump`, then check out the previous commit and redeploy the previous images, in the order of `docs/migration/REFERENCE-KIT-CUTOVER.md`.

Schema changes in this plan:

| Task | Change | Migration | Verification query | Rollback |
| --- | --- | --- | --- | --- |
| P1-T2, P4-T2 | None expected. Any DDL found by the migration check stops the task | — | — | — |
| P4-T3 | Possible unique index on a slug column (`payload-fields` 4 default) | `<timestamp>_slug_unique.ts`, created only after `select slug, count(*) from <table> group by slug having count(*) > 1` returns no row for each table | the same query returns no row | restore the backup |
| P4-T4 | Data only: retire pending `cache.invalidate` outbox rows | `<timestamp>_retire_cache_outbox.ts` | `select count(*) from outbox_events where type = 'cache.invalidate' and status in ('pending','processing')` returns `0` | restore the backup; redeploy the previous CMS image, which delivers the rows again |
| P6-T5 | New SEO columns on `products`, `articles`, `pages`, `categories`; copy of `seo_title`, `seo_description` | `<timestamp>_seo_fields.ts` | `select count(*) from products where seo_title is not null` equals the count of non-null values in the new column; the same for `articles` | restore the backup. The old columns still exist, so the previous image runs without a restore |

---

## 8. Contract safety

Public browser routes (oRPC, `packages/contracts/src/api/index.ts`, 39 routes): **no route changes shape in this plan.** Task P2-T1 changes the implementation of phone input schemas only; `pnpm check-types` over `apps/api` and `apps/web` is the proof that input and output types are unchanged.

enola 0.5.3 does not resolve oRPC routes (`endpoint_impact "POST /auth/otp/request"`: "No server route matches"), so client call sites are found with `grep`:

| Contract element | Change | Server | Client call sites |
| --- | --- | --- | --- |
| Phone inputs of `POST /auth/otp/request`, `/auth/otp/verify`, `/auth/password/login`, `/auth/password/reset/request`, `/auth/password/reset`, `POST /inquiries/contact`, `/inquiries/supplier` | Implementation of the schema; same input and output type | `apps/api/src/rpc.ts` | `grep -rn "auth\.\(otp\|password\)\|inquiries\." apps/web/src --include='*.ts' --include='*.tsx'` |
| `cacheInvalidationEventSchema`, `cache.invalidate` member of `outboxEventSchema` (`@repo/contracts/cms`) — service-to-service, D4 option A | Removed | `apps/cms/src/modules/integration/cache-invalidation.hooks.ts`, `apps/cms/src/jobs/outbox-delivery.task.ts` | `apps/web/src/app/api/revalidate/route.ts` |
| `POST /api/revalidate` on Web — service-to-service, D4 option A | Headers and body follow the `payload-revalidate` wire format | `apps/web/src/app/api/revalidate/route.ts` | `apps/cms/src/modules/integration/revalidator.ts` |
| Product and article projections (`seoTitle`, `seoDescription`) — D5 stage 2 | Source column changes; keys and types stay | `apps/cms/src/modules/catalog/catalog.operations.ts`, `apps/cms/src/modules/content/content.operations.ts` | `apps/web/src/shared/lib/seo.server.ts` |

CMS and Web must deploy together for D4 option A: an old CMS cannot call the new receiver and a new CMS cannot call the old one. Deployment order: Web first with `secret` unchanged, then CMS; invalidations sent by the old CMS between the two deployments are rejected, and the cache profiles bound the staleness.

---

## 9. Done definition

All of the following hold, each proven by its command:

| Claim | Command | Expected |
| --- | --- | --- |
| Types | `pnpm check-types` | `Tasks: 6 successful, 6 total` |
| Lint, no warnings | `pnpm lint` | `Tasks: 6 successful, 6 total` |
| Build | `pnpm build:ci` | exit 0 |
| Tests | `bun test` in `apps/api`, `apps/cms`, `apps/web`, `packages/schema`, `packages/contracts`, `packages/observability` | `0 fail` in each |
| Boundaries | `pnpm check-workspace-boundaries && pnpm check-cycles` | exit 0 |
| Schema coverage | `pnpm check-payload-schema-coverage` | `Payload schema coverage is complete (39 resources).` |
| Adoption | `pnpm check-nexload-adoption` | one line: `Nexload SDK adoption checks passed.` (warnings remain only for tasks without approval) |
| No console | `grep -rnE "console\.(log\|error\|warn\|info\|debug)" apps/*/src packages/*/src` | no result |
| No switch | `grep -rnE "^\s*switch\s*\(" apps/*/src packages/*/src` | no result outside `generated/` and `migrations/` |
| No digit table | `grep -rlE "۰۱۲۳۴۵۶۷۸۹\|٠١٢٣٤٥٦٧٨٩" apps/*/src packages/*/src` | no result |
| No stored-format change | the queries of section 7 | as listed |
| Docs match source | Task P8-T1 Step 2 | one path per adopted package |

---

## 10. Risks and open questions

### Risks

| Risk | Likelihood | Effect | Mitigation |
| --- | --- | --- | --- |
| SDK validators differ from local ones on edge input | Medium | Rejected input that was accepted before | Characterization tests run before each swap (P1-T1, P2-T1, P6-T1, P6-T2) |
| `nexloadPreset` plugins change the database schema or stored values | Medium | Unplanned DDL | Migration check and stored-value comparison (P4-T2 Steps 5-6); stop on any DDL |
| `payload-schema` 3 derives different optionality for non-required group children | Low | Contract type drift | `pnpm check-types` passes today with unchanged contract types; P1-T2 pins field configs |
| Lost invalidation under D4 option A | Low | Stale cache until the profile expires | User decision; error logs on dropped batches |
| `SeoSourceDoc` needs fields that projections lack | Medium | SEO stage 1 blocked | P6-T4 Step 4 stops and records the field |
| `persianPlugin` and `admin-localization.ts` produce conflicting labels | Medium | Mixed Admin copy | P4-T3 compares before removal |
| Slug uniqueness default in `payload-fields` 4 | Medium | Migration fails on duplicate slugs | Duplicate query before the migration (section 7) |
| Logger not configured in a CLI or build context | Low | Records carry `service: "unknown"` | P4-T1 configures CLI scripts; build-time records are accepted |

### Open questions for the user

1. **D4:** approve option A (adopt `@nexload-sdk/payload-revalidate`, lose durable delivery for cache invalidation), or keep the outbox (option B)?
2. **D5 stage 2:** approve the SEO schema change and its two-step migration?
3. **Demo OTP:** after Task P5-T1 the demo code is no longer printed. Is a development-only response field or a fixed development code acceptable, or must the code stay available some other way? No option is implemented until answered.
4. **Graphify:** approve the deletion of `graphify-out/`, `.graphifyignore` and the `graphify:*` scripts, and the choice to ignore `.enola/` in git?
5. **enola upgrade:** 0.5.3 is installed; 0.5.6 is available with changed extractors. Upgrade before Task G-T1?
6. **`healthcheck-otel` / `healthcheck-prometheus`:** is there a metrics backend planned? Without one, neither package is adopted.
7. **`vercel-labs/next-skills`:** the three Next.js skills were removed because the source repository lists no skills now. Install the replacements published under `vercel/next.js` (`next-cache-components-adoption`, `next-cache-components-optimizer`)?
8. **Deferred majors (section 5):** which one gets the next plan?

### Deviations from plan

- **P4-T4 and P6-T3 (`@nexload-sdk/payload-revalidate`):** D4 option A was not approved. The outbox invalidation flow (`apps/cms/src/modules/integration/cache-invalidation.hooks.ts`, `apps/cms/src/jobs/outbox-delivery.task.ts`, `apps/web/src/app/api/revalidate/route.ts`) is unchanged, and `payload-revalidate` stays `planned` in `scripts/check-nexload-adoption.mjs`.
- **P6-T5 (SEO stage 2):** `@nexload-sdk/seo/payload` (`nexloadSeo` Payload plugin and DB schema migration) was not approved and stays `planned`.
- **G-T1 (Graphify removal):** Removal of `graphify-out/`, `.graphifyignore`, and `graphify:*` scripts was not approved; `AGENTS.md` section 5 is unchanged.
- **P5-T1 (demo OTP `console.log`):** Executed after user approval. `apps/api/src/modules/auth/otp-delivery.ts` logs `api.otp.delivery.skipped` without the code or the phone number, so a developer reads the demo code only through a local HTTP sink set as `OTP_DELIVERY_URL`. The `console.*` rule has no pending entry.
- **P1-T2 (`packages/schema` field factories):** Field factories in `packages/schema/src/semantic-fields.ts` stay on `field.native` (`schemaFields` derives `required = !nullable`, which changes behavior). Only tests were added (`packages/schema/src/semantic-fields.payload.test.ts`).
- **P6-T4 (partial):** `apps/web/src/modules/shop/catalog-metadata.ts` is not converted; `productSeo` and `articleSeo` in `apps/web/src/shared/lib/seo.server.ts` take `(doc, site)`; recorded metadata keys keep pre-SDK values through `legacyMetadataOverrides`; JSON-LD omits `Offer` because Toman-to-Rial conversion belongs to the `apps/api` payment boundary; `SITE_URL` must be an `https` origin or a `localhost` origin; sitemap sources in `apps/web/src/app/sitemap.ts` are fetched serially by the SDK; the live build + `curl` check was not run.
- **P4-T2, P4-T3, P4-T6, P6-T1:** `nexloadPreset` in `apps/cms/src/payload.config.ts` excludes `outbox-events`, `auth-challenges`, and `notification-deliveries` from `audit`; the root editor stays `createEditor({ preset: "standard", features: editorFeatures })`; `admin-localization.ts` was kept intact because `persianPlugin` does not overlap ([2026-12-admin-localization.md](../../architecture/decisions/2026-12-admin-localization.md)); `formatNumber` in `apps/web/src/shared/lib/format.ts` keeps `Intl.NumberFormat` for negative sign formatting.
- **P2-T1, P3-T1, P4-T1:** `packages/schema/src/inquiries/inquiry.entity.ts` `iranianPhoneSchema` is unchanged; `createServiceLogger` in `packages/observability/src/index.ts` binds `service` per call only when the root logger does not already emit it; `captureLogs` is exported from `@repo/observability/testing`; CMS CLI scripts log as service `cms-cli`.
- **P7-T1 and `check-boundaries.mjs`:** ESLint forbids `SwitchStatement` and `console.*` in all six workspaces, and in `apps/web` allows `Intl` and `toLocale*` only in `src/shared/lib/format.ts`. `scripts/check-boundaries.mjs` matches `getPayload` as a whole word.
- **Found, not fixed:** baseline DDL from the Payload 3.94 upgrade is pending (`staff.reset_password_requested_at`); `createCMSLoggingPlugin` records carry `service` twice; `auditPlugin` records lack `traceId` and `component`; packages and apps have no `test` script (tests run with `bun test` in the workspace).
