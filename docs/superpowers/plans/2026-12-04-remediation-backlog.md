# Remediation Backlog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build every buildable item of `docs/product/REMEDIATION-BACKLOG.md` in 27 phases, each phase deployable alone, on shared mechanisms that have one owner module each.

**Architecture:** Each phase is a vertical slice in the order `packages/schema → packages/contracts → apps/cms → apps/api → apps/web`. Shared mechanisms (settings readers, stock module, order lifecycle, payment verification, refunds, sessions, SMS, cache tags, page kit) are built once in the first phase that needs them and reused after that. Schema and contract changes are grouped into one wave per phase, so each phase needs one approval.

**Tech Stack:** pnpm 10.26, Turborepo, TypeScript 6.0.3, Bun (test runner and API runtime), Payload 3.94.2 on PostgreSQL, Next.js 16.5.0 (`cacheComponents: true`), oRPC 1.17, Zod 4.6, ts-pattern 5.9.2, HeroUI React 3.2.8 on Tailwind CSS 4, `@nexload-sdk/*`.

**Spec:** [docs/superpowers/specs/2026-12-04-remediation-backlog-design.md](../specs/2026-12-04-remediation-backlog-design.md). `U-n`, `M-n` and section numbers refer to that file. Item IDs (`PV-1`, `SEC-3`, `D-15`) refer to [docs/product/REMEDIATION-BACKLOG.md](../../product/REMEDIATION-BACKLOG.md). Read both before a phase.

## Global Constraints

- Work on a branch per phase: `remediation/NN-<name>`. No push and no merge without the user's word. No destructive git command.
- **STOP before a phase starts** and ask the user to approve the "Approvals" line of that phase (database schema, public or service contract, session or token). Do not execute the phase without that approval.
- `apps/* → packages/contracts → packages/schema`. No `apps/* → apps/*` import. Payload and PostgreSQL only in `apps/cms`. Payment gateways only in `apps/api`. Every SMS, the login code included, only in `apps/cms`.
- Stored formats are fixed: mobile `+989XXXXXXXXX`; money a non-negative safe integer in Toman; dates ISO strings; postal code 10 Latin digits.
- Never use `console.*`. Log through `@repo/observability` with the helpers of the workspace (`logApiError`/`logApiTrace`, `writeCmsError`/`writeCmsTrace`, `logWebError`/`logWebTrace`, `logBrowserError`/`logBrowserTrace`). Never log a login code, a provider key, a phone number, a card number, a Sheba, a request body or a provider payload. Load the `logger` skill before any log call, catch block, job or outbound call.
- Branch over unions, statuses and `blockType` with `match(...).exhaustive()` from `ts-pattern`. No `switch`, no `else if` chain over a union.
- Persian digits, text, mobile, bank, money and dates only through `@nexload-sdk/persian`. Environment variables only through `@t3-oss/env-core` (API) and `@t3-oss/env-nextjs` (CMS, Web).
- Never edit generated output: `apps/cms/src/generated/`, `apps/cms/src/app/(payload)/admin/importMap.js` (regenerate it), `.next/`, `dist/`, `graphify-out/`, and migrations that this plan did not create.
- Local API calls in operation handlers pass `{ overrideAccess: false, req }` unless the step says otherwise. A multi-step write uses `initTransaction` / `commitTransaction` / `killTransaction` as the existing handlers do.
- Tests use `node:test` and `node:assert/strict` and run with `bun test <file>` from the workspace directory. One behavior per test; expected values are literals.
- Lint stays at `--max-warnings 0`. No `eslint-disable`. Filenames are kebab-case; private local modules start with `_`.
- New Persian UI copy uses the brand spelling «کلاهت‌باکس».
- Every schema change follows this fixed sequence: edit the entity in `packages/schema` → `pnpm --filter cms payload migrate:create <name>` → inspect the generated SQL → `pnpm --filter cms generate:types` → `pnpm check-payload-schema-coverage`. Every new admin component is followed by `pnpm --filter cms generate:importmap`.
- **Phase gate** (run at the end of every phase; all must pass): `pnpm check-types && pnpm lint && pnpm check-workspace-boundaries && pnpm check-cycles && pnpm check-payload-schema-coverage && pnpm check-nexload-adoption`, then `bun test` in each workspace that the phase changed. Load `verification-before-completion` before the phase is reported complete.
- Each task loads the skills named in its phase header before the first edit. Skills are in `.claude/skills/` (Claude Code) and `.agents/skills/` (other agents).

## Review Focus

1. **A customer reloads the gateway callback URL after a successful payment.** The page must show the success result again, not "order already paid". Pinned by Task P05-T2 (`already-recorded`).
2. **Persian or Arabic digits, spaces and dashes in a Sheba or card number entered for a refund.** The value must be accepted and stored in canonical form. Pinned by Task P06-T3.
3. **An SMS token that contains spaces or a line break** (carrier name «پست پیشتاز», a product name). `token`, `token2` and `token3` must reach the provider without a space. Pinned by Task P08-T3.
4. **An address whose province is typed with Arabic letters or extra spaces** («آذربايجان  شرقي»). A shipping method limited to that province must still be offered. Pinned by Task P09-T2.
5. **A session that was signed out in another tab.** The next request must answer `UNAUTHORIZED`, and the storefront must show the login state, not an empty cart or an empty order list. Pinned by Tasks P07-T2 and P12-T2.

## How to use this plan

- Phases run in number order unless the "Depends on" line allows otherwise. Phases 01 to 17 are the release 1 launch. Phases 18 to 27 build on the schema that phases 01 to 17 create; each of them starts with a task that compares the plan with the source and stops on a difference.
- A task ID is `PNN-Tn`. A task's "Interfaces" block is the only place where names and types shared with other tasks are defined.
- "Unverified" marks a fact about an outside provider that the first task of the phase must check in the provider's documentation.

### Item index

| Items | Phase |
| --- | --- |
| SEC-1, W-D6, SEC-2, SEC-4, SEC-5, OPS-2 | 01 |
| OPS-1, W-D3, W-D5, M-3 | 02 |
| POL-1 to POL-9 (settings), F-7 (settings) | 03 |
| PAY-2, PAY-4, PAY-5, PAY-7, ORD-2, CART-1, M-10, M-13 | 04 |
| PV-1, PAY-1, PAY-3, PAY-6, PAY-8, M-1, M-9 | 05 |
| F-3, A-5, POL-3 (use) | 06 |
| SEC-3, SEC-6, F-10 (name), M-2 | 07 |
| NOT-1, NOT-2, SMS-1 to SMS-4 | 08 |
| SHIP-1 to SHIP-3 (also R-4, R-5, W-9), F-7 (checkout), POL-5 (use), W-D9 | 09 |
| ORD-1, F-6 (release 1), F-5 (core), CAT-1, CAT-2, CAT-3, POL-6 (use) | 10 |
| F-9, POL-9 (use), LND-1 | 11 |
| W-D1, W-D2, W-D4, W-D7, W-D8, F-16, W-D10, CART-2, SPL-2, W-D11, CT-4 | 12 |
| DS-1 to DS-3, W-T1 to W-T23 | 13 |
| W-C1 to W-C11, SPL-1, SPL-3 to SPL-6 | 14 |
| PG-1 to PG-6, CAT-4, CAT-6 | 15 |
| PG-7 to PG-11, F-15, CT-1, CT-2, CT-3 | 16 |
| VIS-1 | 17 |
| LND-2 to LND-5, CAT-7, F-20 | 18 |
| P-ORD-1, P-ORD-2, F-5 / P-ORD-3 (notes), F-6 (release 2), F-10 (release 2) | 19 |
| P-INV-1 (also O-1), POL-7 (use) | 20 |
| CAT-5, P-SRCH-1, P-SRCH-2 (synonyms), F-2, P-SEO-2, P-PROMO-3, F-14 | 21 |
| P-PDP-2 (also R-2) | 22 |
| P-PDP-1 (also R-1), P-PDP-3 (also R-3), P-PDP-4 (also W-4), F-17, W-3 | 23 |
| F-18, F-8, POL-2 (use) | 24 |
| P-CRM-1, CRM-A to CRM-F | 25 |
| F-13, P-RPT-2 | 26 |
| P-INV-2 (also O-4), P-SEO-3, P-ORD-4 (also W-11), P-PDP-5 (also R-11), O-2 | 27 |
| W-6, P-PROMO-2, P-SRCH-2 (engine), F-1, P-INV-3, CO-1, CO-2, W-10 | No plan (spec section 8.4) |

---

## Phase 01 — Security gate

**Items:** SEC-1, W-D6, SEC-2, SEC-4, SEC-5, OPS-2. **Depends on:** nothing. **Approvals:** none.
**Skills:** `nexload-way`, `zod`, `logger`, `healthcheck-core`, `healthcheck-diagnostics-security`, `orpc-guide`, `tdd`.

**Files:**

| Path | Change |
| --- | --- |
| `apps/api/src/lib/env-secret.ts`, `apps/cms/src/lib/env-secret.ts`, `apps/web/src/shared/lib/env-secret.server.ts` | Create. One function each. Three copies are intended: no shared package owns environment code. |
| `apps/api/src/lib/env.ts`, `apps/cms/src/lib/env.ts`, `apps/web/src/shared/lib/env.server.ts` | Use the secret schema. |
| `docker-compose.prod.yml` | Required-variable markers. |
| `apps/api/src/lib/health-routes.ts` | Fail closed; liveness profile. |
| `apps/api/src/middleware/rate-limit.ts`, `apps/api/src/index.ts`, `apps/api/src/rpc.ts` | Eviction; trusted client address. |
| `apps/cms/src/modules/auth/auth.operations.ts` | Atomic attempt counter. |
| `apps/cms/src/test/integration.ts` | Create. Opt-in database harness. |

### Task P01-T1: Reject default and short secrets in production

**Files:**
- Create: `apps/api/src/lib/env-secret.ts`, `apps/api/src/lib/env-secret.test.ts`
- Create: `apps/cms/src/lib/env-secret.ts`, `apps/web/src/shared/lib/env-secret.server.ts` (same body as the API file)
- Modify: `apps/api/src/lib/env.ts:9,12`, `apps/cms/src/lib/env.ts:14,17,19`, `apps/web/src/shared/lib/env.server.ts:30`
- Modify: `docker-compose.prod.yml:14,49,50,54,99,100,149`, plus the `cms-migration` service environment, which loads `payload.config.ts` (and so `cmsEnv`) and needs `CUSTOMER_ASSERTION_SECRET` and `WEB_REVALIDATION_SECRET` too (found in review round 1)

**Interfaces:**
- Produces: `DEVELOPMENT_SECRET = "development-only-change-me"`; `secretSchema(enforce: boolean): z.ZodType<string>`; `enforceSecrets(env: { NODE_ENV?: string; NEXT_PHASE?: string }): boolean`.

- [ ] **Step 1: Write the failing test** in `apps/api/src/lib/env-secret.test.ts`

```ts
import assert from "node:assert/strict";
import test from "node:test";

import { DEVELOPMENT_SECRET, enforceSecrets, secretSchema } from "./env-secret";

const strong = "a".repeat(32);

test("an enforced secret accepts 32 characters", () => {
  assert.equal(secretSchema(true).parse(strong), strong);
});
test("an enforced secret rejects 31 characters", () => {
  assert.equal(secretSchema(true).safeParse("a".repeat(31)).success, false);
});
test("an enforced secret rejects an empty and a missing value", () => {
  assert.equal(secretSchema(true).safeParse("").success, false);
  assert.equal(secretSchema(true).safeParse(undefined).success, false);
});
test("an enforced secret rejects the development default", () => {
  assert.equal(secretSchema(true).safeParse(DEVELOPMENT_SECRET.padEnd(32, "x")).success, true);
  assert.equal(secretSchema(true).safeParse(DEVELOPMENT_SECRET).success, false);
});
test("a relaxed secret falls back to the development default", () => {
  assert.equal(secretSchema(false).parse(undefined), DEVELOPMENT_SECRET);
});
test("secrets are enforced in production but not during the Next.js build", () => {
  assert.equal(enforceSecrets({ NODE_ENV: "production" }), true);
  assert.equal(enforceSecrets({ NODE_ENV: "production", NEXT_PHASE: "phase-production-build" }), false);
  assert.equal(enforceSecrets({ NODE_ENV: "development" }), false);
  assert.equal(enforceSecrets({}), false);
});
```

- [ ] **Step 2: Run** `cd apps/api && bun test src/lib/env-secret.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** `env-secret.ts` with the three exports above. `secretSchema(true)` is `z.string().min(32)` refined to differ from `DEVELOPMENT_SECRET`; `secretSchema(false)` is `z.string().default(DEVELOPMENT_SECRET)`. Copy the file to the CMS and Web paths.
- [ ] **Step 4: Run the test.** Expected: PASS (6 tests).
- [ ] **Step 5: Use it in the three env files.** Before `createEnv`, compute `const enforce = enforceSecrets(process.env);`. Replace the schema of `API_SESSION_SECRET`, `CUSTOMER_ASSERTION_SECRET` (API and CMS), `PAYLOAD_SECRET`, and `WEB_REVALIDATION_SECRET` (CMS and Web) with `secretSchema(enforce)`.
- [ ] **Step 6: Mark the variables required in `docker-compose.prod.yml`.** Replace `${NAME}` with `${NAME:?NAME is required}` for `PAYLOAD_SECRET`, `CUSTOMER_ASSERTION_SECRET`, `API_SESSION_SECRET` and `WEB_REVALIDATION_SECRET` on every line that passes them. Leave the health tokens optional (an empty token answers 503).
- [ ] **Step 7: Verify.** `NODE_ENV=production API_SESSION_SECRET= bun -e 'await import("./apps/api/src/lib/env.ts")'` exits non-zero with a Zod error that names `API_SESSION_SECRET`. `pnpm build:ci` passes without the secrets set.
- [ ] **Step 8: Commit.** `fix(security): reject default and short secrets in production`

### Task P01-T2: API diagnostics fail closed; liveness uses its own profile

**Files:**
- Modify: `apps/api/src/lib/health-routes.ts` (`isAuthorized`, `protectedHealthRoute`, `runHealthScope`)
- Create: `apps/api/src/lib/health-routes.test.ts`

**Interfaces:**
- Consumes: `createApiHealthRouteHandlers({ manager, token })` (unchanged signature).

- [ ] **Step 1: Write the failing test.** Use a fake manager `{ run: async (scope, options) => { calls.push({ scope, options }); return report; } }`, where `report` is a minimal `HealthReport` with `status: "ok"`.

```ts
test("diagnostics answers 503 when no token is configured, with and without a header", async () => {
  const routes = createApiHealthRouteHandlers({ manager, token: "" });
  const bare = await routes["/health/diagnostics"].GET(new Request("http://api/health/diagnostics"));
  const withHeader = await routes["/health/diagnostics"].GET(
    new Request("http://api/health/diagnostics", { headers: { authorization: "Bearer " } }),
  );
  assert.equal(bare.status, 503);
  assert.equal(withHeader.status, 503);
  assert.deepEqual(await bare.json(), { code: "HEALTHCHECK_TOKEN_MISSING", message: "Healthcheck token is not configured." });
  assert.equal(calls.length, 0);
});
test("diagnostics answers 401 for a wrong token and 200 for the right one", async () => { /* token "t".repeat(32) */ });
test("liveness does not override the profile of the manager", async () => {
  await routes["/health/liveness"].GET(new Request("http://api/health/liveness"));
  assert.deepEqual(calls.at(-1), { scope: "liveness", options: undefined });
});
```

- [ ] **Step 2: Run** `cd apps/api && bun test src/lib/health-routes.test.ts`. Expected: FAIL (200 instead of 503; a `profile` option is passed).
- [ ] **Step 3: Implement.** In `protectedHealthRoute`, return the 503 body above (GET) or an empty 503 (HEAD) when `token === ""`, before `isAuthorized`. In `runHealthScope`, call `manager.run(scope)` with no options; the manager maps `liveness → probe`, `readiness → summary`, `diagnostics → diagnostics`.
- [ ] **Step 4: Run the test.** Expected: PASS.
- [ ] **Step 5: Commit.** `fix(api): fail closed on an empty health token and honor scope profiles`

### Task P01-T3: Rate limiter evicts and trusts one configured address source

**Files:**
- Modify: `apps/api/src/middleware/rate-limit.ts`, `apps/api/src/lib/env.ts`, `apps/api/src/index.ts`, `apps/api/src/rpc.ts`, `apps/api/.env.example`, `.env.example`, `docker-compose.prod.yml`
- Create: `apps/api/src/middleware/rate-limit.test.ts`

**Interfaces:**
- Produces: `consumeRateLimit(key: string, limit: number, windowMs: number, now?: number): boolean` (unchanged); `rateLimitBucketCount(): number`; `clientIdentity(input: { headers: Headers | undefined; remoteAddress: string | undefined; trustedHeader: TrustedProxyHeader }): string`; `type TrustedProxyHeader = "" | "cf-connecting-ip" | "x-real-ip" | "x-forwarded-for"`.
- Produces: env `API_TRUSTED_PROXY_HEADER` (default `""`), exposed as `apiEnv.trustedProxyHeader`. `BaseContext` in `rpc.ts` gains `clientAddress: string | undefined`.
- `requestIdentity` is removed; every caller uses `clientIdentity`.

- [ ] **Step 1: Write the failing tests.**

```ts
test("expired buckets are removed when a later request arrives", () => {
  for (let index = 0; index < 500; index += 1) consumeRateLimit(`k${index}`, 1, 1_000, 0);
  consumeRateLimit("late", 1, 1_000, 61_000);
  assert.equal(rateLimitBucketCount(), 1);
});
test("the limit holds inside a window and resets after it", () => {
  assert.equal(consumeRateLimit("a", 2, 1_000, 0), true);
  assert.equal(consumeRateLimit("a", 2, 1_000, 10), true);
  assert.equal(consumeRateLimit("a", 2, 1_000, 20), false);
  assert.equal(consumeRateLimit("a", 2, 1_000, 1_001), true);
});
test("a client header is ignored when no proxy header is trusted", () => {
  const headers = new Headers({ "cf-connecting-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2" });
  assert.equal(clientIdentity({ headers, remoteAddress: "10.0.0.5", trustedHeader: "" }), "10.0.0.5");
});
test("only the trusted header is read, and the first forwarded entry is used", () => {
  const headers = new Headers({ "cf-connecting-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2, 3.3.3.3" });
  assert.equal(clientIdentity({ headers, remoteAddress: "10.0.0.5", trustedHeader: "x-forwarded-for" }), "2.2.2.2");
  assert.equal(clientIdentity({ headers: new Headers(), remoteAddress: "10.0.0.5", trustedHeader: "cf-connecting-ip" }), "10.0.0.5");
  assert.equal(clientIdentity({ headers: undefined, remoteAddress: undefined, trustedHeader: "" }), "unknown");
});
```

- [ ] **Step 2: Run.** Expected: FAIL, `rateLimitBucketCount` and `clientIdentity` are not exported.
- [ ] **Step 3: Implement.** Sweep expired buckets at most once per 60,000 ms of `now` (keep a module-level `lastSweepAt`). Add the env variable as `z.enum(["", "cf-connecting-ip", "x-real-ip", "x-forwarded-for"]).default("")`.
- [ ] **Step 4: Pass the socket address.** In `index.ts` change the `fetch` handler to `(request, server)` and pass `context: { clientAddress: server.requestIP(request)?.address }` to `rpcHandler.handle`; use the same value in `handleZibalCallback`. In `rpc.ts` replace every `requestIdentity(context.reqHeaders)` with `clientIdentity({ headers: context.reqHeaders, remoteAddress: context.clientAddress, trustedHeader: apiEnv.trustedProxyHeader })`.
- [ ] **Step 5: Document the variable.** `apps/api/.env.example`: `API_TRUSTED_PROXY_HEADER=`. Root `.env.example` and the compose file: `API_TRUSTED_PROXY_HEADER: ${API_TRUSTED_PROXY_HEADER:-cf-connecting-ip}` with a comment "Set to the header that the edge proxy sets. Empty means: use the socket address." Add one sentence to `docs/operations/HEALTH-AND-INVALIDATION.md` under a new heading "Rate limits": counters live in process memory, so one API replica is assumed.
- [ ] **Step 6: Run** `bun test src/middleware/rate-limit.test.ts` and `pnpm --filter api check-types`. Expected: PASS.
- [ ] **Step 7: Commit.** `fix(api): evict rate-limit buckets and trust one configured address source`

### Task P01-T4: Password reset is rate limited; the code attempt counter is atomic

**Files:**
- Modify: `apps/api/src/rpc.ts` (`auth.resetPassword`)
- Modify: `apps/cms/src/modules/auth/auth.operations.ts:262-279` (`verifyOtp`)
- Create: `apps/cms/src/test/integration.ts`, `apps/cms/src/modules/auth/auth-attempts.integration.test.ts`
- Modify: `apps/cms/.env.example` (`TEST_DATABASE_URL=`)

**Interfaces:**
- Produces: `integrationPayload(): Promise<Payload | null>` in `apps/cms/src/test/integration.ts`. It returns `null` when `TEST_DATABASE_URL` is unset. When set, it copies the value to `process.env.DATABASE_URL` before it imports `../payload.config` dynamically, calls `getPayload({ config })`, and runs `payload.db.migrate()` once. Integration test files end with `.integration.test.ts` and start with `const payload = await integrationPayload(); if (!payload) { test.skip("TEST_DATABASE_URL is not set", () => {}); }`.
- Produces: `consumeChallengeAttempt(req: PayloadRequest, challengeId: number): Promise<boolean>` in `auth.operations.ts` (not exported from the module's public surface; exported for the test).
- `MAX_CHALLENGE_ATTEMPTS = 5` stays a constant in code (POL-1: security limits are not settings).

- [ ] **Step 1: Write the failing integration test.** Create a challenge row with `attempts: 0`. Call `consumeChallengeAttempt` 8 times in parallel, each call in its own transaction (`initTransaction` on a fresh `req` from `createLocalReq`). Assert: exactly 5 calls return `true`, 3 return `false`, and the stored `attempts` is 5.
- [ ] **Step 2: Run** `cd apps/cms && TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/nexload_commerce_test bun test src/modules/auth/auth-attempts.integration.test.ts`. Expected: FAIL, function not defined. Without the variable the file reports one skipped test.
- [ ] **Step 3: Implement `consumeChallengeAttempt`** with one statement through `postgresTransaction(req)`:

```sql
UPDATE auth_challenges SET attempts = attempts + 1, updated_at = now()
WHERE id = ${challengeId} AND attempts < 5 RETURNING id
```

- [ ] **Step 4: Use it in `verifyOtp`.** After the challenge is found and not expired: open the transaction first, call `consumeChallengeAttempt`; when it returns `false`, kill the transaction and throw `errors.RATE_LIMITED()`. Then compare the code. On a wrong code commit the transaction (the attempt must stay counted) and throw `errors.UNAUTHORIZED()`. Remove the read-then-write update at lines 270-277 and the check at line 262.
- [ ] **Step 5: Rate limit `auth.resetPassword` in `rpc.ts`** before the CMS call: `consumeRateLimit(\`password-reset-verify:${identity}:${input.phone}\`, 10, 15 * 60_000)`, else `errors.RATE_LIMITED()`.
- [ ] **Step 6: Run the integration test and** `pnpm --filter cms check-types`. Expected: PASS.
- [ ] **Step 7: Commit.** `fix(auth): rate limit password reset and count code attempts atomically`

### Task P01-T5: Phase gate

- [ ] Run the phase gate from "Global Constraints". Expected: every command exits 0.
- [ ] `rg "development-only-change-me" apps packages --glob '!*.test.ts'` prints only the three `env-secret` files.

---

## Phase 02 — Cache invalidation on `@nexload-sdk/payload-revalidate`

**Items:** OPS-1, W-D3, W-D5, M-3 (spec U-9). **Depends on:** 01.
**Approvals:** service contract (`cacheInvalidationEventSchema` and the `cache.invalidate` outbox type leave `@repo/contracts/cms`); one data migration that deletes the old `cache.invalidate` rows.
**Skills:** `payload-revalidate`, `payload-hooks`, `payload-preset`, `nexload-package`, `logger`, `tdd`.

**Files:**

| Path | Change |
| --- | --- |
| `packages/contracts/src/cache-tags.ts`, `packages/contracts/package.json` | Create the tag map and the `./cache-tags` export. |
| `apps/cms/src/modules/integration/revalidator.ts`, `revalidation-rules.ts` | Create. |
| `apps/cms/src/modules/**/**.collection.ts`, `*.global.ts` | Compose the hooks. |
| `apps/web/src/app/api/revalidate/route.ts` | Replace with the package handler. |
| `apps/web/src/modules/*/**.server.ts` | Tags from the map; named cache profiles. |
| `apps/cms/src/modules/integration/cache-invalidation.hooks.ts`, `apps/cms/src/jobs/outbox-delivery.task.ts` | Delete. |

### Task P02-T1: Shared cache tag map

**Files:**
- Create: `packages/contracts/src/cache-tags.ts`, `packages/contracts/src/cache-tags.test.ts`
- Modify: `packages/contracts/package.json` (`exports["./cache-tags"]`, same shape as `./cms`)

**Interfaces:**
- Produces:

```ts
export const CACHE_TAGS = {
  catalog: "catalog",
  products: "products",
  product: (slug: string) => `product:${slug}`,
  productById: (id: number | string) => `product-id:${id}`,
  categories: "categories",
  category: (slug: string) => `category:${slug}`,
  tags: "tags",
  content: "content",
  page: (slug: string) => `page:${slug}`,
  articles: "articles",
  article: (slug: string) => `article:${slug}`,
  faqs: "faqs",
  navigation: "navigation",
  storeSettings: "store-settings",
  global: (slug: string) => `global:${slug}`,
  reviews: (productId: number | string) => `reviews:${productId}`,
} as const;
```

- [ ] **Step 1: Write the failing test.** Assert `CACHE_TAGS.product("کلاه-نقاب‌دار") === "product:کلاه-نقاب‌دار"`, `CACHE_TAGS.productById(12) === "product-id:12"`, `CACHE_TAGS.global("landing-page") === "global:landing-page"`, and that every value produced above matches `/^[\p{L}\p{M}\p{N}_\-.:/]{1,256}$/u` (the pattern that the receiver enforces).
- [ ] **Step 2: Run** `cd packages/contracts && bun test src/cache-tags.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the file and the export.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit.** `feat(contracts): add the shared cache tag map`

### Task P02-T2: CMS revalidator and rules

**Files:**
- Modify: `apps/cms/package.json` (add `"@nexload-sdk/payload-revalidate": "1.0.0"`), `apps/cms/src/lib/env.ts`, `apps/cms/.env.example`, `.env.example`, `docker-compose.prod.yml`
- Create: `apps/cms/src/modules/integration/revalidator.ts`, `apps/cms/src/modules/integration/revalidation-rules.ts`, `apps/cms/src/modules/integration/revalidation-rules.test.ts`
- Modify: `apps/cms/src/seed/seed-helpers.ts` (seed context)

**Interfaces:**
- Produces: env `WEB_URL` (default `http://localhost:3000`) replaces `WEB_INVALIDATION_URL`; `cmsEnv.webUrl`.
- Produces: `revalidator: Revalidator` (one instance: `createRevalidator({ url: cmsEnv.webUrl, secret: cmsEnv.webRevalidationSecret })`).
- Produces in `revalidation-rules.ts` pure tag functions, each `(doc, previousDoc?) => string[]`: `productTags`, `productVariantTags`, `productLinkTags`, `categoryTags`, `tagTags`, `pageTags`, `articleTags`, `articleCategoryTags`, `faqTags`, `navigationTags`, `storeSettingsTags`, and `globalTags(slug: string): string[]`.
- Produces: seed writes pass `context: { seed: true, skipRevalidate: true }`.

- [ ] **Step 1: Write the failing tests** (pure functions, literal expectations):

```ts
test("a renamed product invalidates the old and the new slug", () => {
  assert.deepEqual(
    productTags({ id: 7, slug: "new", status: "published" }, { id: 7, slug: "old", status: "published" }),
    ["catalog", "products", "product-id:7", "product:new", "product:old"],
  );
});
test("a variant invalidates its product by id", () => {
  assert.deepEqual(productVariantTags({ id: 3, product: 7 }), ["catalog", "products", "product-id:7"]);
  assert.deepEqual(productVariantTags({ id: 3, product: { id: 7 } }), ["catalog", "products", "product-id:7"]);
});
test("a page invalidates content and its own slug", () => {
  assert.deepEqual(pageTags({ slug: "terms" }), ["content", "page:terms"]);
});
test("a global invalidates its own tag and content", () => {
  assert.deepEqual(globalTags("landing-page"), ["content", "global:landing-page"]);
});
```

Also: `categoryTags` → `["catalog", "categories", "category:<slug>"]` (old slug appended when it differs); `tagTags` → `["catalog", "tags"]`; `productLinkTags({ product })` → same as the variant; `articleTags` → `["content", "articles", "article:<slug>"]`; `articleCategoryTags` → `["content", "articles"]`; `faqTags` → `["content", "faqs"]`; `navigationTags` → `["content", "navigation"]`; `storeSettingsTags` → `["catalog", "content", "store-settings"]`.

- [ ] **Step 2: Run** `cd apps/cms && bun test src/modules/integration/revalidation-rules.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the rules with `CACHE_TAGS` from `@repo/contracts/cache-tags`, then `revalidator.ts`. Rename the env variable in the four files.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit.** `feat(cms): add the revalidator and its tag rules`

### Task P02-T3: Compose the hooks on collections and globals

**Files:**
- Modify: `apps/cms/src/modules/catalog/{product,product-variant,category,tag,product-category,product-tag,product-media}.collection.ts`
- Modify: `apps/cms/src/modules/content/{page,article,article-category,faq}.collection.ts`, `apps/cms/src/modules/content/{navigation,store-settings}.global.ts`
- Create: `apps/cms/src/modules/integration/revalidation-hooks.test.ts`

**Interfaces:**
- Consumes: `revalidator`, the rule functions.
- Rule per collection: `revalidator.hooks(slug, { tags: ({ doc, previousDoc }) => rule(doc, previousDoc), isPublic })`.
- `isPublic` values: `products` → `doc.status === "published"`; `product-variants` → `doc.active !== false`; `categories` → `doc.active !== false`; `faqs` → `doc.published === true`; `pages` and `articles` → the package default (drafts); the junction collections, `tags` and `article-categories` → `() => true`.

- [ ] **Step 1: Write the failing test.** For each collection config listed above, assert that `config.hooks.afterChange` and `config.hooks.afterDelete` have at least one function, and that hooks which existed before this task are still present. For `ProductVariants`: `hooks.beforeChange.length === 1` (the pricing validator) and `hooks.afterChange.length >= 1`. For `Navigation` and `StoreSettings`: `hooks.afterChange.length >= 1`.
- [ ] **Step 2: Run.** Expected: FAIL for `product-variants` and the globals.
- [ ] **Step 3: Implement.** Always spread existing hooks first: `afterChange: [...existing, ...r.afterChange]`. In `article.collection.ts` keep the hooks of `article-publication.hooks.ts` in place and in front. Remove every use of `cacheInvalidationHooks`.
- [ ] **Step 4: Run** the test and `pnpm --filter cms check-types`. Expected: PASS.
- [ ] **Step 5: Commit.** `feat(cms): send cache tags from catalog, content and global hooks`

### Task P02-T4: Storefront receiver, tags and cache profiles

**Files:**
- Modify: `apps/web/package.json` (add `"@nexload-sdk/payload-revalidate": "1.0.0"`), `apps/web/src/app/api/revalidate/route.ts`
- Modify: `apps/web/src/modules/content/cms-reads.service.server.ts`, `apps/web/src/modules/catalog/storefront.service.server.ts`, `apps/web/src/modules/articles/server.ts`, and every other file that `rg "cacheTag\(|cacheLife\(" apps/web/src` lists
- Modify: `apps/web/src/modules/catalog/shop.page.server.tsx:34`, `apps/web/src/modules/articles/list.page.server.tsx:21`
- Create: `apps/web/src/app/api/revalidate/route.test.ts`

**Interfaces:**
- Consumes: `CACHE_TAGS`; `createRevalidateHandler` from `@nexload-sdk/payload-revalidate/next`; `signRevalidateRequest` from `@nexload-sdk/payload-revalidate` (test only).
- Cache profile per loader: catalog and product loaders `cacheLife("catalog")`; article, page, FAQ and global loaders `cacheLife("content")`. No inline `cacheLife({ … })` object stays.
- The product page loader tags `CACHE_TAGS.product(slug)` before the fetch and `CACHE_TAGS.productById(product.id)` after it.

- [ ] **Step 1: Write the failing test.** The route module exports `POST`. With the secret `"s".repeat(32)`: a request signed by `signRevalidateRequest` with a timestamp 120 seconds old answers 401; a request with no signature answers 401; a `GET` answers 405. (A valid request needs the Next.js cache runtime and is checked in step 5.)
- [ ] **Step 2: Run** `cd apps/web && bun test src/app/api/revalidate/route.test.ts`. Expected: FAIL (the old route answers 401 with a Persian body for the first two, and has no 405).
- [ ] **Step 3: Implement.** The route file becomes: `const handler = createRevalidateHandler({ secret: webEnv.revalidationSecret }); export const POST = handler; export const GET = handler;` (the handler answers 405 for every method other than `POST`). Replace tag literals and inline cache lives in the loaders. Delete `await connection();` and its import in the two page modules (W-D3).
- [ ] **Step 4: Run the test.** Expected: PASS.
- [ ] **Step 5: Verify in the running apps.** Start `cms` and `web` with the preview tools. Edit the price of one variant in the admin panel. Within 5 seconds `preview_logs` of `web` shows a `revalidate` request with status 200, and the product page shows the new price after a reload.
- [ ] **Step 6: Commit.** `feat(web): receive cache tags through payload-revalidate and use named cache profiles`

### Task P02-T5: Remove the outbox cache path

**Files:**
- Delete: `apps/cms/src/modules/integration/cache-invalidation.hooks.ts`, `apps/cms/src/jobs/outbox-delivery.task.ts`
- Modify: `apps/cms/src/jobs/index.ts` (remove the task and the `commerce-outbox` queue), `apps/cms/src/jobs/commerce-queue-backlog.ts`, `apps/cms/src/modules/notifications/notification-projector.ts:50`
- Modify: `packages/contracts/src/cms/index.ts:854-927`, `packages/contracts/src/index.ts`
- Modify: `scripts/check-nexload-adoption.mjs`, `docs/operations/HEALTH-AND-INVALIDATION.md`, `docs/architecture/NEXLOAD-SDK-ADOPTION.md`
- Create: one Payload migration `remove_cache_invalidate_events`

**Interfaces:**
- `outboxEventSchema` becomes equal to `notificationOutboxEventSchema`; keep both names exported. `cacheInvalidationEventSchema` and `CacheInvalidationEvent` are removed.

- [ ] **Step 1: Change the adoption check first.** Move both `planned` entries to `required` with the new owner files: `["apps/cms/src/modules/integration/revalidator.ts", "@nexload-sdk/payload-revalidate"]` and `["apps/web/src/app/api/revalidate/route.ts", "@nexload-sdk/payload-revalidate/next"]`. Leave `planned` as an empty array.
- [ ] **Step 2: Run** `pnpm check-nexload-adoption`. Expected: `Nexload SDK adoption checks passed.` with no "Pending" block.
- [ ] **Step 3: Delete the two files and remove the contract members.** In `classifyNotificationEvent` remove the `cache.invalidate` branch. `rg "cache\.invalidate|cacheInvalidation|outboxDeliveryTask|commerce-outbox|WEB_INVALIDATION_URL" apps packages scripts docker-compose.prod.yml` must print nothing.
- [ ] **Step 4: Create the migration** with `pnpm --filter cms payload migrate:create remove_cache_invalidate_events` and replace its body: `up` runs `DELETE FROM outbox_events WHERE type = 'cache.invalidate'`; `down` is empty with a comment that the rows are not restored.
- [ ] **Step 5: Update the two documents.** In `HEALTH-AND-INVALIDATION.md` replace the "Cache invalidation" section with the new flow (hooks → batch on commit → signed POST → `revalidateTag(tag, "max")`), the tag map path, and the accepted risk: delivery is not durable; a CMS stop between commit and send leaves the cache stale until the profile expires (300 seconds for `catalog`, 3600 seconds for `content`). In `NEXLOAD-SDK-ADOPTION.md` set both `payload-revalidate` rows to "Adopted (1.0.0)" with the new owner files.
- [ ] **Step 6: Run the phase gate.** Expected: all pass.
- [ ] **Step 7: Commit.** `refactor: remove the outbox cache invalidation path`

---

## Phase 03 — Settings foundation

**Items:** POL-1 to POL-9 (globals, readers, seeds), F-7 (settings only) (spec U-1). **Depends on:** 02.
**Approvals:** database schema (new global `commerce-policy`; new groups `tax` and `trust` in `store-settings`).
**Skills:** `payload-schema-use`, `payload-collection-design`, `payload-fields-money`, `payload`, `payload-revalidate`, `zod`, `tdd`.

This phase creates the settings and their readers only. Each setting is put to use in the phase named in the item index.

**Files:**

| Path | Change |
| --- | --- |
| `packages/schema/src/settings/commerce-policy.entity.ts` | Create. |
| `packages/schema/src/content/store-settings.entity.ts` | Add `tax` and `trust` groups. |
| `apps/cms/src/modules/settings/commerce-policy.global.ts` | Create. |
| `apps/cms/src/modules/settings/commerce-policy.ts`, `store-settings.ts` | Create. Readers. |
| `apps/cms/src/payload.config.ts`, `apps/cms/src/modules/admin-localization.ts`, `apps/cms/src/seed/content.ts` | Register, describe, seed. |

### Task P03-T1: Policy entity and store-settings groups

**Files:**
- Create: `packages/schema/src/settings/commerce-policy.entity.ts`
- Modify: `packages/schema/src/content/store-settings.entity.ts`, `packages/schema/src/index.ts`, `packages/schema/package.json` (subpath export `./settings/commerce-policy`, same shape as the existing entity subpaths)
- Test: `packages/schema/src/settings/commerce-policy.test.ts`

**Interfaces:**
- Produces `commercePolicyEntity` (`name: "CommercePolicy"`). Groups and fields, with defaults:

| Group | Field | Type | Default |
| --- | --- | --- | --- |
| `returns` | `enabled` | boolean | `true` |
| | `windowDays` | integer 0..60 | `7` |
| | `windowStartsAt` | select `delivered`, `shipped` | `delivered` |
| | `conditionText` | textarea, max 1000 | «کالا باید استفاده‌نشده و در بسته‌بندی اولیه باشد.» |
| | `excludedCategories` | relationship to `categories`, many | empty |
| | `excludeCustomMade` | boolean | `true` |
| | `defectShippingPaidBy` | select `shop`, `customer` | `shop` |
| | `changeOfMindShippingPaidBy` | select `shop`, `customer` | `customer` |
| | `acceptedReasons` | select many: `defect`, `wrong-item`, `size`, `change-of-mind` | all four |
| `cancellation` | `customerCancelUntil` | select `pending-payment`, `paid` | `paid` |
| | `reasonRequired` | boolean | `true` |
| `shipping` | `freeShippingThreshold` | `canonicalMoney`, nullable | `null` |
| `reviews` | `buyersOnly` | boolean | `true` |
| | `storeReviewsEnabled` | boolean | `false` |
| | `approvalRequired` | boolean | `true` |
| `inventory` | `lowStockThreshold` | integer 0..100000 | `5` |
| | `hideOutOfStock` | boolean | `false` |
| `cart` | `maxQuantityPerLine` | integer 1..10000 | `1000` |
| | `cartLifetimeDays` | integer 1..365 | `30` |

- Adds to `storeSettingsEntity`: group `tax` (`enabled` boolean default `false`; `rateBasisPoints` integer 0..10000 default `1000`; `pricesIncludeTax` boolean default `true`), and group `trust` (`enamadId`, `enamadCode`, `samandehiId`, `samandehiCode`: `ltrTextField`, nullable, max 64, pattern `^[A-Za-z0-9]+$`). No raw HTML field: the storefront builds the badge markup from these values.
- Every field has a Persian `label`. A label of a setting that carries a legal meaning ends with a description that names the rule, for example `windowDays`: «تعداد روز مهلت مرجوعی از زمان تحویل یا ارسال».

- [ ] **Step 1: Write the failing test.** Parse `{}` through the schema that the entity derives for each group with `optional: "auto"`, and assert that group schemas accept the defaults table above: `commercePolicyEntity.fields.returns.schema.parse({ ...defaults.returns })` succeeds; `windowDays: 61` fails; `windowDays: -1` fails; `rateBasisPoints: 10001` fails on the store-settings entity; `enamadId: "12 34"` fails.
- [ ] **Step 2: Run** `cd packages/schema && bun test src/settings/commerce-policy.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the entity and the two groups.
- [ ] **Step 4: Run.** Expected: PASS. Run `bun test` for the whole package: the existing semantic-field tests still pass.
- [ ] **Step 5: Commit.** `feat(schema): add the commerce policy entity and store tax and trust settings`

### Task P03-T2: Global, migration and readers

**Files:**
- Create: `apps/cms/src/modules/settings/commerce-policy.global.ts`, `apps/cms/src/modules/settings/commerce-policy.ts`, `apps/cms/src/modules/settings/store-settings.ts`
- Test: `apps/cms/src/modules/settings/settings-readers.test.ts`
- Modify: `apps/cms/src/payload.config.ts` (`commerceGlobals`), `apps/cms/src/modules/admin-localization.ts`, `apps/cms/src/modules/content/store-settings.global.ts` (keep its hooks from P02-T3)
- Create: migration `commerce_policy_and_store_settings`

**Interfaces:**
- Produces global `commerce-policy`, label «سیاست‌های فروشگاه», admin group «مدیریت», `access: { read: staffOnly, update: adminOnly }`, hooks `revalidator.globalHooks("commerce-policy", { tags: () => globalTags("commerce-policy") })`.
- Produces:

```ts
export type CommercePolicy = {
  returns: { enabled: boolean; windowDays: number; windowStartsAt: "delivered" | "shipped"; conditionText: string;
    excludedCategoryIds: number[]; excludeCustomMade: boolean; defectShippingPaidBy: "shop" | "customer";
    changeOfMindShippingPaidBy: "shop" | "customer"; acceptedReasons: Array<"defect" | "wrong-item" | "size" | "change-of-mind"> };
  cancellation: { customerCancelUntil: "pending-payment" | "paid"; reasonRequired: boolean };
  shipping: { freeShippingThreshold: number | null };
  reviews: { buyersOnly: boolean; storeReviewsEnabled: boolean; approvalRequired: boolean };
  inventory: { lowStockThreshold: number; hideOutOfStock: boolean };
  cart: { maxQuantityPerLine: number; cartLifetimeDays: number };
};
export function parseCommercePolicy(raw: unknown): CommercePolicy;
export function readCommercePolicy(req: PayloadRequest): Promise<CommercePolicy>;

export type StoreSettingsValues = {
  storeName: string; supportPhone: string | null; supportEmail: string | null;
  orderNumberPrefix: string; paymentTimeoutMinutes: number;
  tax: { enabled: boolean; rateBasisPoints: number; pricesIncludeTax: boolean };
  trust: { enamadId: string | null; enamadCode: string | null; samandehiId: string | null; samandehiCode: string | null };
};
export function parseStoreSettings(raw: unknown): StoreSettingsValues;
export function readStoreSettings(req: PayloadRequest): Promise<StoreSettingsValues>;
```

- The readers call `req.payload.findGlobal({ slug, depth: 0, overrideAccess: true, req })` and pass the result to the parser. The parsers never throw on a missing or `null` group: they fill the defaults of P03-T1.

- [ ] **Step 1: Write the failing tests.**

```ts
test("an empty policy document yields the shipped defaults", () => {
  const policy = parseCommercePolicy({});
  assert.equal(policy.returns.windowDays, 7);
  assert.equal(policy.returns.windowStartsAt, "delivered");
  assert.deepEqual(policy.returns.acceptedReasons, ["defect", "wrong-item", "size", "change-of-mind"]);
  assert.equal(policy.cancellation.customerCancelUntil, "paid");
  assert.equal(policy.shipping.freeShippingThreshold, null);
  assert.equal(policy.reviews.buyersOnly, true);
  assert.equal(policy.inventory.lowStockThreshold, 5);
  assert.equal(policy.cart.maxQuantityPerLine, 1000);
});
test("populated category relations are reduced to ids", () => {
  assert.deepEqual(parseCommercePolicy({ returns: { excludedCategories: [3, { id: 9 }] } }).returns.excludedCategoryIds, [3, 9]);
});
test("store settings keep the payment deadline between 5 and 120 minutes, default 15 (POL-4)", () => {
  assert.equal(parseStoreSettings({ storeName: "x" }).paymentTimeoutMinutes, 15);
  assert.equal(parseStoreSettings({ storeName: "x", paymentTimeoutMinutes: 3 }).paymentTimeoutMinutes, 5);
  assert.equal(parseStoreSettings({ storeName: "x", paymentTimeoutMinutes: 500 }).paymentTimeoutMinutes, 120);
});
test("tax is off by default at 1000 basis points, prices include tax", () => {
  assert.deepEqual(parseStoreSettings({ storeName: "x" }).tax, { enabled: false, rateBasisPoints: 1000, pricesIncludeTax: true });
});
```

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the global, the parsers (Zod with `.catch` or explicit defaults per group) and the readers. Register the global; add its description to `admin-localization.ts`.
- [ ] **Step 4: Create the migration, regenerate types, run the coverage check** (fixed sequence in "Global Constraints").
- [ ] **Step 5: Replace direct reads.** `apps/cms/src/modules/checkout/checkout.operations.ts` (`nextOrderNumber` and `placeOrder`) and `apps/cms/src/modules/content/content.operations.ts` (`getLanding`) use `readStoreSettings(req)`. `rg 'slug: "store-settings"' apps/cms/src --glob '!**/settings/**' --glob '!**/seed/**'` must print nothing.
- [ ] **Step 6: Run** the tests and `pnpm --filter cms check-types`. Expected: PASS.
- [ ] **Step 7: Commit.** `feat(cms): add the commerce policy global and typed settings readers`

### Task P03-T3: Seed and phase gate

**Files:**
- Modify: `apps/cms/src/seed/content.ts`, `apps/cms/src/seed/index.ts` (`verifySeedCoverage` already walks `commerceGlobals`)

- [ ] **Step 1:** In `seedContent`, call `payload.updateGlobal({ slug: "commerce-policy", data: {}, context: { seed: true, skipRevalidate: true }, overrideAccess: true })` so the row exists with field defaults. Do not write tax or trust values.
- [ ] **Step 2: Verify** against a disposable database: `pnpm --filter cms migrate && pnpm --filter cms seed` ends with "finished successfully", and the admin panel shows «سیاست‌های فروشگاه» with the defaults of P03-T1.
- [ ] **Step 3: Run the phase gate.**
- [ ] **Step 4: Commit.** `chore(cms): seed the commerce policy global`

---

## Phase 04 — Checkout and order core

**Items:** PAY-2, PAY-4, PAY-5, PAY-7, ORD-2, CART-1, M-10, M-13 (spec U-2, U-3, U-11). **Depends on:** 03.
**Approvals:** database schema (attempt status `cancelled`; order fields `cancelledAt`, `cancellationReason`, `sourceCart`); service contract (`carts.merge` output, `checkout.placeOrder` output, new `orders.cancelByStaff`); public contract (optional `skippedCartItems` on the three login outputs).
**Skills:** `payload-operations-server`, `payload-operations-core`, `payload-schema-use`, `payload-collection-design`, `payload-hooks`, `ts-pattern`, `logger`, `tdd`, `sql-optimization-patterns`.

**Files:**

| Path | Change |
| --- | --- |
| `apps/cms/src/modules/catalog/stock.ts` | Create. The only place that changes `product_variants.stock_quantity`. |
| `apps/cms/src/modules/orders/order-lifecycle.ts` | Create. Pure transition table and actor rules. |
| `apps/cms/src/modules/orders/order-transitions.ts` | Create. Applies a decision inside a transaction. |
| `apps/cms/src/modules/orders/order.operations.ts`, `apps/cms/src/jobs/order-expiry.task.ts` | Call the two modules. |
| `apps/cms/src/modules/checkout/checkout.operations.ts`, `checkout-errors.ts` | Cart lock, idempotency, typed errors. |
| `apps/cms/src/modules/carts/cart-merge.ts`, `cart.operations.ts` | Transactional merge. |
| `apps/cms/src/lib/postgres-errors.ts`, `postgres-transaction.ts` | Shared helpers. |

### Task P04-T1: Schema wave

**Files:**
- Modify: `packages/schema/src/payments/payment-attempt.entity.ts` (status values), `packages/schema/src/orders/order.entity.ts`
- Modify: `apps/cms/src/modules/orders/order.collection.ts` (field access, index)
- Create: migration `order_core`

**Interfaces:**
- Attempt `status` values become: `created`, `redirected`, `verified`, `failed`, `expired`, `cancelled`.
- Order gains: `cancelledAt` (`canonicalJalaliDate`, nullable, label «زمان لغو»), `cancellationReason` (textarea, max 500, nullable, label «دلیل لغو»), `sourceCart` (relationship to `carts`, nullable, indexed, unique, label «سبد مبدأ»).
- In `order.collection.ts`, set field access `update: () => false` on `status`, `stockReleasedAt`, `subtotal`, `shippingAmount`, `discountAmount`, `finalAmount`, `cancelledAt`, `sourceCart` (same loop pattern as `review.collection.ts`). Order writes that the lifecycle makes use `overrideAccess: true`.

- [ ] **Step 1:** Edit the two entities. Run the fixed schema sequence. Inspect the SQL: it must add one enum value, three columns and one unique index, and must not drop anything.
- [ ] **Step 2:** `pnpm --filter cms check-types`. Expected: PASS.
- [ ] **Step 3: Commit.** `feat(schema): add cancelled attempts and order cancel fields`

### Task P04-T2: One stock module

**Files:**
- Create: `apps/cms/src/modules/catalog/stock.ts`, `apps/cms/src/modules/catalog/stock.integration.test.ts`
- Modify: `apps/cms/src/modules/checkout/checkout.operations.ts:64-79,453`, `apps/cms/src/modules/orders/order.operations.ts:86-105`, `apps/cms/src/jobs/order-expiry.task.ts:42-58`, `apps/cms/src/modules/payments/payment.operations.ts:417-456`

**Interfaces:**
- Produces:

```ts
export type StockReason = "order-placed" | "order-cancelled" | "order-expired" | "refund-restock" | "return" | "manual-count" | "correction";
export type StockActor = { type: "customer" | "staff" | "service" | "system"; id: string | null };
/** Runs in the caller's transaction. Throws Error("INSUFFICIENT_STOCK") when a negative delta cannot be applied. */
export function adjustStock(req: PayloadRequest, input: { variantId: number; delta: number; reason: StockReason; orderId?: number; actor: StockActor }): Promise<void>;
/** Adds every order item quantity back and sets orders.stock_released_at. Throws Error("STOCK_ALREADY_RELEASED") when it is already set. */
export function releaseOrderStock(req: PayloadRequest, input: { orderId: number; reason: "order-cancelled" | "order-expired" | "refund-restock" | "return"; actor: StockActor }): Promise<void>;
```

- A negative delta is one statement: `UPDATE product_variants SET stock_quantity = stock_quantity + ${delta}, updated_at = now() WHERE id = ${variantId} AND active = true AND stock_quantity + ${delta} >= 0 RETURNING id`. A positive delta has no `active` condition. `delta === 0` throws `RangeError("STOCK_DELTA_ZERO")`.

- [ ] **Step 1: Write the failing integration tests** (harness of P01-T4): (a) with stock 1, two parallel `adjustStock(-1)` calls in separate transactions: exactly one resolves, one rejects with `INSUFFICIENT_STOCK`, stored stock is 0; (b) `adjustStock(-1)` on an inactive variant rejects; (c) `releaseOrderStock` on an order with two items restores both quantities and sets `stockReleasedAt`; a second call rejects with `STOCK_ALREADY_RELEASED`.
- [ ] **Step 2: Run** with `TEST_DATABASE_URL`. Expected: FAIL.
- [ ] **Step 3: Implement** `stock.ts`.
- [ ] **Step 4: Replace the four raw SQL sites** with calls to the module. `rg "stock_quantity" apps/cms/src --glob '!**/migrations/**' --glob '!**/catalog/stock.ts'` must print nothing.
- [ ] **Step 5: Run** the integration tests and `pnpm --filter cms check-types`. Expected: PASS.
- [ ] **Step 6: Commit.** `refactor(cms): route every stock change through one module`

### Task P04-T3: Order lifecycle rules (pure)

**Files:**
- Create: `apps/cms/src/modules/orders/order-lifecycle.ts`, `apps/cms/src/modules/orders/order-lifecycle.test.ts`
- Delete from `apps/cms/src/modules/orders/order-policy.ts`: `canCancelOrder` (no caller)

**Interfaces:**
- Produces:

```ts
export type OrderStatus = "pending-payment" | "paid" | "processing" | "shipped" | "delivered" | "cancelled" | "expired";
export type LifecycleActor = { kind: "customer" } | { kind: "staff"; role: "admin" | "employee" } | { kind: "system" };
export type TransitionTarget = "paid" | "processing" | "shipped" | "delivered" | "cancelled" | "expired";
export type TransitionRefusal = "invalid-transition" | "forbidden" | "payment-in-progress" | "policy" | "tracking-required";
export type TransitionDecision =
  | { allowed: true; closesAttempts: boolean; opensRefund: boolean; releasesStock: boolean }
  | { allowed: false; reason: TransitionRefusal };
export type TransitionInput = {
  actor: LifecycleActor; from: OrderStatus; to: TransitionTarget;
  customerCancelUntil: "pending-payment" | "paid"; hasVerifyingAttempt: boolean;
  shippingProvider: string | null; trackingCode: string | null;
};
export function decideTransition(input: TransitionInput): TransitionDecision;
export function customerActions(input: { status: OrderStatus; customerCancelUntil: "pending-payment" | "paid"; hasVerifyingAttempt: boolean }): Array<"cancel" | "pay">;
```

- The table (anything not listed is `invalid-transition`):

| From | To | Allowed actors | Effects |
| --- | --- | --- | --- |
| `pending-payment` | `paid` | system | — |
| `pending-payment` | `cancelled` | customer, staff (both roles) | closes attempts, releases stock |
| `pending-payment` | `expired` | system | closes attempts, releases stock |
| `paid` | `processing` | staff (both roles) | — |
| `paid` | `cancelled` | customer when `customerCancelUntil === "paid"` (else `policy`); staff admin (employee is `forbidden`) | opens refund, releases stock |
| `processing` | `shipped` | staff (both roles) | `tracking-required` when `shippingProvider` is not `null`, not `pickup`, not `courier`, and `trackingCode` is empty |
| `processing` | `cancelled` | staff admin | opens refund, releases stock |
| `shipped` | `delivered` | staff (both roles) | — |

- `hasVerifyingAttempt === true` refuses `cancelled` and `expired` with `payment-in-progress`. An actor that is not in the "Allowed actors" cell gets `forbidden`.
- `customerActions`: `pending-payment` → `["pay", "cancel"]` (only `[]` when an attempt is verifying); `paid` → `["cancel"]` when the policy allows; else `[]`.

- [ ] **Step 1: Write the failing tests.** One test per table row for the allowed case, and these refusals with literal expectations:

```ts
const base = { customerCancelUntil: "paid", hasVerifyingAttempt: false, shippingProvider: null, trackingCode: null } as const;
test("an employee cannot cancel a paid order", () => {
  assert.deepEqual(decideTransition({ ...base, actor: { kind: "staff", role: "employee" }, from: "paid", to: "cancelled" }), { allowed: false, reason: "forbidden" });
});
test("an admin cancel of a paid order opens a refund and releases stock", () => {
  assert.deepEqual(decideTransition({ ...base, actor: { kind: "staff", role: "admin" }, from: "paid", to: "cancelled" }), { allowed: true, closesAttempts: false, opensRefund: true, releasesStock: true });
});
test("a customer cannot cancel a paid order when the policy stops at pending-payment", () => {
  assert.deepEqual(decideTransition({ ...base, customerCancelUntil: "pending-payment", actor: { kind: "customer" }, from: "paid", to: "cancelled" }), { allowed: false, reason: "policy" });
});
test("a customer cannot cancel after preparation started", () => {
  assert.deepEqual(decideTransition({ ...base, actor: { kind: "customer" }, from: "processing", to: "cancelled" }), { allowed: false, reason: "forbidden" });
});
test("an order under verification cannot be cancelled or expired", () => {
  for (const [actor, to] of [[{ kind: "customer" }, "cancelled"], [{ kind: "system" }, "expired"]] as const) {
    assert.deepEqual(decideTransition({ ...base, hasVerifyingAttempt: true, actor, from: "pending-payment", to }), { allowed: false, reason: "payment-in-progress" });
  }
});
test("shipping by post needs a tracking code, pickup does not", () => {
  const ship = { ...base, actor: { kind: "staff", role: "employee" }, from: "processing", to: "shipped" } as const;
  assert.deepEqual(decideTransition({ ...ship, shippingProvider: "post" }), { allowed: false, reason: "tracking-required" });
  assert.equal(decideTransition({ ...ship, shippingProvider: "post", trackingCode: "123" }).allowed, true);
  assert.equal(decideTransition({ ...ship, shippingProvider: "pickup" }).allowed, true);
  assert.equal(decideTransition({ ...ship, shippingProvider: null }).allowed, true);
});
test("delivered, cancelled and expired orders accept no transition", () => { /* every target answers invalid-transition */ });
test("customer actions follow the policy", () => {
  assert.deepEqual(customerActions({ status: "pending-payment", customerCancelUntil: "paid", hasVerifyingAttempt: false }), ["pay", "cancel"]);
  assert.deepEqual(customerActions({ status: "pending-payment", customerCancelUntil: "paid", hasVerifyingAttempt: true }), []);
  assert.deepEqual(customerActions({ status: "paid", customerCancelUntil: "paid", hasVerifyingAttempt: false }), ["cancel"]);
  assert.deepEqual(customerActions({ status: "paid", customerCancelUntil: "pending-payment", hasVerifyingAttempt: false }), []);
  assert.deepEqual(customerActions({ status: "processing", customerCancelUntil: "paid", hasVerifyingAttempt: false }), []);
});
```

- [ ] **Step 2: Run** `cd apps/cms && bun test src/modules/orders/order-lifecycle.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** with `match({ from, to }).with(...).otherwise(() => invalid)` over a typed table; the `.otherwise` carries the comment "every pair that the table does not list is invalid".
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit.** `feat(cms): add the order lifecycle rules`

### Task P04-T4: Apply transitions in one place

**Files:**
- Create: `apps/cms/src/modules/orders/order-transitions.ts`, `apps/cms/src/modules/orders/order-transitions.integration.test.ts`
- Modify: `apps/cms/src/modules/orders/order.operations.ts` (`cancel`, `transition`, new `cancelByStaff`, both `toOrderSummary` copies → one in `order-projection.ts`), `apps/cms/src/modules/checkout/checkout.operations.ts` (import the shared `toOrderSummary`), `apps/cms/src/jobs/order-expiry.task.ts`, `apps/cms/src/modules/operations.access.ts`
- Modify: `packages/contracts/src/cms/index.ts` (`orders`)

**Interfaces:**
- Consumes: `decideTransition`, `customerActions`, `releaseOrderStock`, `readCommercePolicy`.
- Produces:

```ts
export type TransitionRequest = {
  orderId: number; to: TransitionTarget; actor: LifecycleActor;
  actorId: string | null; actorName: string; reason?: string; trackingCode?: string;
};
/** Runs in the caller's transaction. Locks the order, decides, writes the order, the event and the outbox event. */
export function applyOrderTransition(req: PayloadRequest, request: TransitionRequest): Promise<{ order: Order } | { refused: TransitionRefusal }>;
export function staffActor(user: unknown): { actor: LifecycleActor; actorId: string; actorName: string } | null; // null when the user is not active staff
export type SummaryContext = { customerCancelUntil: "pending-payment" | "paid"; hasVerifyingAttempt: boolean };
export function toOrderSummary(order: Order, context: SummaryContext): OrderSummary; // both in order-projection.ts
```

- Effects of an allowed decision, in this order: update the order (`status`; `cancelledAt` and `cancellationReason` for a cancel) with `overrideAccess: true`; when `closesAttempts`, set every attempt of the order's payment that is `created` or `redirected` to `cancelled`; when `releasesStock`, `releaseOrderStock`; create the `order-events` row (`type` equals the target, `metadata: { reason }`); create the outbox row `order.<target>` for `processing`, `shipped`, `delivered`, `cancelled`, `expired`.
- **Until phase 05** no attempt can be `verifying`, so `hasVerifyingAttempt` is the constant `false` here; P05-T3 replaces it with a query.
- **Until phase 06:** when `decision.opensRefund` is `true`, return `{ refused: "policy" }`. P06-T5 replaces this line with the call to `openRefund`.
- Contract: add `orders.cancelByStaff` (`input: { orderId, reason: z.string().trim().min(1).max(500) }`, `output: orderSummarySchema`). `orders.cancel` input `reason` becomes `z.string().trim().max(500).optional()`; the handler requires it when `policy.cancellation.reasonRequired`.
- Access overrides in `operations.access.ts`: `orders: { transition: staffOperationAccess, cancelByStaff: staffOperationAccess }` (ORD-2: an employee reaches the handler; the lifecycle decides).
- Refusal mapping in handlers: `forbidden` → `errors.FORBIDDEN()`; every other refusal → `errors.CONFLICT()`.

- [ ] **Step 1: Write the failing integration tests:** (a) a customer cancel of a `pending-payment` order with one `redirected` attempt sets the order `cancelled`, the attempt `cancelled`, restores stock and writes one `order.cancelled` outbox row; (b) an employee `transition` from `paid` to `processing` succeeds; (c) an employee `cancelByStaff` on a `paid` order answers 403; (d) the expiry path moves an overdue order to `expired` and its `created` attempt to `cancelled`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the module, then rewrite the three handlers and `expireOrder` to call it. `allowedPrevious` in `transition` is deleted.
- [ ] **Step 4: Run** the integration tests, `bun test src/modules/orders`, `pnpm --filter cms check-types`. Expected: PASS.
- [ ] **Step 5: Commit.** `feat(orders): apply every order transition through the lifecycle module`

### Task P04-T5: `placeOrder` locks the cart and is idempotent under concurrency

**Files:**
- Create: `apps/cms/src/lib/postgres-errors.ts`, `apps/cms/src/modules/checkout/checkout-errors.ts`, `apps/cms/src/modules/checkout/checkout-errors.test.ts`, `apps/cms/src/modules/checkout/place-order.integration.test.ts`
- Modify: `apps/cms/src/lib/postgres-transaction.ts`, `apps/cms/src/modules/checkout/checkout.operations.ts:81-101,306-585`, `apps/cms/src/modules/reviews/review.operations.ts:11-29` (use the shared helper), `packages/contracts/src/cms/index.ts` (`checkout.placeOrder` output)

**Interfaces:**
- Produces: `isUniqueViolation(error: unknown): boolean` in `postgres-errors.ts` (walks `cause`, matches PostgreSQL code `23505`).
- Produces: `lockNewestCartForCustomer(req: PayloadRequest, customerId: number): Promise<{ id: number; status: "active" | "converted" | "abandoned" } | null>` in `postgres-transaction.ts` (`SELECT id, status FROM carts WHERE customer_id = … ORDER BY id DESC LIMIT 1 FOR UPDATE`).
- Produces: `classifyCheckoutError(error: unknown): "conflict" | "forbidden" | "not-found" | "unknown"` and `CHECKOUT_CONFLICT_CODES` in `checkout-errors.ts`. Conflict codes: `ACTIVE_CART_NOT_FOUND`, `EMPTY_CART`, `INSUFFICIENT_STOCK`, `SHIPPING_METHOD_INACTIVE`, `CUSTOMER_PROFILE_INCOMPLETE`, `DISCOUNT_USAGE_LIMIT`, `DISCOUNT_CUSTOMER_LIMIT`, `DISCOUNT_REJECTED`, `DISCOUNT_NOT_FOUND`. `ADDRESS_OWNER_MISMATCH` and Payload `Forbidden` → `forbidden`. Payload `NotFound` → `not-found`.
- `checkout.placeOrder` output becomes `orderSummarySchema` (the literal `pending-payment` is removed, so a retry of an already paid order returns it).

- [ ] **Step 1: Write the failing unit test** for `classifyCheckoutError`: `new Error("EMPTY_CART")` → `conflict`; `new Error("ADDRESS_OWNER_MISMATCH")` → `forbidden`; `new NotFound()` from `payload` → `not-found`; `new Error("boom")` → `unknown`.
- [ ] **Step 2: Write the failing integration tests:** (a) two parallel `placeOrder` calls for one customer with **different** idempotency keys create exactly one order, stock is reserved once, and both calls return the same order id; (b) two parallel calls with the **same** key return the same order id and neither answers 500; (c) a repeat call with the same key after the order was cancelled returns the cancelled order, not `CONFLICT`.
- [ ] **Step 3: Run both.** Expected: FAIL.
- [ ] **Step 4: Implement.** New order of work inside `placeOrder`: open the transaction → `lockNewestCartForCustomer` → look up the order by `(customer, idempotencyKey)` and return it when found → when the cart is `converted`, return the order whose `sourceCart` is that cart, else `CONFLICT` → `resolveCheckout` → create the order with `sourceCart: cart.id` → the rest as today. Catch `isUniqueViolation` after `killTransaction`, read the order by `(customer, idempotencyKey)` outside the transaction and return it. Delete the `CREATE SEQUENCE IF NOT EXISTS` statement in `nextOrderNumber` (M-10). Both `placeOrder` and `preview` map errors through `classifyCheckoutError`; `unknown` is re-thrown unchanged (PAY-7).
- [ ] **Step 5: Run** all tests of the module and `pnpm check-types`. Expected: PASS.
- [ ] **Step 6: Commit.** `fix(checkout): lock the cart, keep placeOrder idempotent and type preview errors`

### Task P04-T6: Guest cart merge in one transaction

**Files:**
- Create: `apps/cms/src/modules/carts/cart-merge.ts`, `apps/cms/src/modules/carts/cart-merge.test.ts`
- Modify: `apps/cms/src/modules/carts/cart.operations.ts:217-295`, `packages/contracts/src/cms/index.ts` (`carts.merge` output), `packages/contracts/src/api/index.ts` (three login outputs), `apps/api/src/rpc.ts` (`syncGuestCartOnLogin`)

**Interfaces:**
- Produces:

```ts
export type MergeLine = { itemId: number; quantity: number; variantId: number };
export type MergeVariant = { active: boolean; productPublished: boolean; stockQuantity: number; title: string; variantId: number };
export type SkippedCartItem = { reason: "inactive" | "out-of-stock" | "quantity-reduced" | "unpublished"; title: string; variantId: number };
export type MergePlan = {
  deleteItemIds: number[];                              // guest lines that are dropped or folded into a customer line
  moveItemIds: number[];                                // guest lines that move to the customer cart unchanged
  setQuantities: Array<{ itemId: number; quantity: number }>;
  skipped: SkippedCartItem[];
};
export function planCartMerge(input: { customerItems: MergeLine[]; guestItems: MergeLine[]; maxQuantityPerLine: number; variants: MergeVariant[] }): MergePlan;
```

- Contract: `carts.merge` output is `cartProjectionSchema.extend({ skippedItems: z.array(skippedCartItemSchema) })`; `skippedCartItemSchema` is exported from `@repo/contracts/cms`. The API outputs of `auth.loginWithPassword`, `auth.verifyOtp` and `auth.resetPassword` gain `skippedCartItems: z.array(skippedCartItemSchema).optional()`.

- [ ] **Step 1: Write the failing tests.**

```ts
const variant = (overrides: Partial<MergeVariant>): MergeVariant => ({ active: true, productPublished: true, stockQuantity: 10, title: "کلاه", variantId: 1, ...overrides });
test("a guest line with no stock is dropped and reported, never written with quantity 0", () => {
  const plan = planCartMerge({ customerItems: [], guestItems: [{ itemId: 5, quantity: 2, variantId: 1 }], maxQuantityPerLine: 1000, variants: [variant({ stockQuantity: 0 })] });
  assert.deepEqual(plan, { deleteItemIds: [5], moveItemIds: [], setQuantities: [], skipped: [{ reason: "out-of-stock", title: "کلاه", variantId: 1 }] });
});
test("an inactive variant is dropped; there is no 999 fallback", () => { /* reason "inactive" */ });
test("an unpublished product is dropped", () => { /* reason "unpublished" */ });
test("a line of the same variant is folded and capped at stock", () => {
  const plan = planCartMerge({ customerItems: [{ itemId: 9, quantity: 8, variantId: 1 }], guestItems: [{ itemId: 5, quantity: 5, variantId: 1 }], maxQuantityPerLine: 1000, variants: [variant({})] });
  assert.deepEqual(plan, { deleteItemIds: [5], moveItemIds: [], setQuantities: [{ itemId: 9, quantity: 10 }], skipped: [{ reason: "quantity-reduced", title: "کلاه", variantId: 1 }] });
});
test("a new line moves unchanged", () => { /* moveItemIds: [5], nothing else */ });
test("the per-line maximum of the cart policy caps the quantity", () => { /* max 3, stock 10, 2 + 2 → 3, quantity-reduced */ });
test("a variant that is missing from the lookup is treated as inactive", () => {});
```

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement `planCartMerge`.** Then rewrite `merge`: open a transaction, lock both cart rows in id order, load the items and the variants (`depth: 1`), compute the plan with `readCommercePolicy(req).cart.maxQuantityPerLine`, apply it, set the guest cart `converted`, commit, and return the rendered cart with `skippedItems`.
- [ ] **Step 4: API.** `syncGuestCartOnLogin` returns `SkippedCartItem[]` (empty on an error, as today the error is logged and login continues); the three handlers add `skippedCartItems` to their output when the array is not empty.
- [ ] **Step 5: Run** tests and `pnpm check-types`. Expected: PASS.
- [ ] **Step 6: Commit.** `fix(cart): merge the guest cart in one transaction and report dropped lines`

### Task P04-T7: Phase gate

- [ ] Run the phase gate. Run every `*.integration.test.ts` of `apps/cms` with `TEST_DATABASE_URL` set. Expected: all pass.

---

## Phase 05 — Payment verification

**Items:** PV-1, PAY-1, PAY-3, PAY-6, PAY-8, M-1, M-9, PG-6 (logic) (spec U-4). **Depends on:** 04.
**Approvals:** database schema (attempt statuses `verifying`, `rejected`; attempt fields `rejectionReason`, `verifyingUntil`; order event type `payment-rejected`); service contract (three new CMS operations, changed `recordVerification`); public contract (`POST /payments/callback/{provider}` removed; new query parameters of `/payment/result`).
**Skills:** `payload-operations-server`, `payload-operations-core`, `payload-operations-client`, `orpc-guide`, `ts-pattern`, `zod`, `logger`, `tdd`.

### Task P05-T1: Read the gateway documentation and record the facts

**Files:**
- Create: `docs/operations/PAYMENTS.md`

- [ ] **Step 1:** Read the Zibal documentation for `request`, `verify` and `inquiry` (use the web tools). Record in the new file: the callback query parameters and their meaning; every `result` code of `verify`, with the code that means "already verified"; whether `amount` is present when `result` is not 100; what happens to a paid transaction that is never verified, and after how long.
- [ ] **Step 2:** If the documentation contradicts one of these assumptions, STOP and report: (a) the gateway captures money only after `verify`; (b) `verify` can be called again for a verified transaction and answers with an "already verified" code and the amount; (c) an unverified payment returns to the payer without an action by the shop.
- [ ] **Step 3:** Write the verification sequence of spec U-4 and its invariants into the file. Commit: `docs: record the payment gateway contract and the verification sequence`

### Task P05-T2: Prepare decision (pure)

**Files:**
- Rewrite: `apps/cms/src/modules/payments/payment-verification-policy.ts`
- Create: `apps/cms/src/modules/payments/payment-verification-policy.test.ts`
- Modify: `packages/schema/src/payments/payment-attempt.entity.ts`, `packages/schema/src/orders/order-event.entity.ts`; migration `payment_verification`

**Interfaces:**
- Schema: attempt `status` values become `created`, `redirected`, `verifying`, `verified`, `failed`, `expired`, `cancelled`, `rejected`. New attempt fields: `rejectionReason` (select, nullable: `order-expired`, `order-cancelled`, `order-already-paid`, `amount-mismatch`, `session-expired`), `verifyingUntil` (`canonicalJalaliDate`, nullable, indexed). Order event `type` gains `payment-rejected`. Export `paymentRejectionReasonSchema` and `type PaymentRejectionReason` from `packages/schema`.
- Produces:

```ts
export type AttemptStatus = "created" | "redirected" | "verifying" | "verified" | "failed" | "expired" | "cancelled" | "rejected";
export type PrepareDecision =
  | { kind: "verify" }
  | { kind: "in-progress" }
  | { kind: "already-recorded"; outcome: "succeeded" | "failed" | "rejected"; rejectionReason: PaymentRejectionReason | null }
  | { kind: "reject"; reason: PaymentRejectionReason };
export const VERIFYING_LEASE_MS = 120_000;
export function decidePrepare(input: {
  attempt: { amount: number; expiresAt: string; rejectionReason: PaymentRejectionReason | null; status: AttemptStatus; verifyingUntil: string | null };
  now: number;
  order: { finalAmount: number; status: OrderStatus };
  otherAttemptStatuses: AttemptStatus[];
}): PrepareDecision;
```

- Rules, first match wins: `verified` → already-recorded succeeded; `failed` → already-recorded failed; `rejected` → already-recorded rejected with the stored reason; `verifying` with `verifyingUntil > now` → in-progress; `verifying` with an expired lease → verify; `cancelled` → reject `order-cancelled`; `expired` or `created` → reject `session-expired`; then for `redirected`: order `expired` → `order-expired`; order `cancelled` → `order-cancelled`; order `paid`, `processing`, `shipped` or `delivered` → `order-already-paid`; another attempt `verifying` or `verified` → `order-already-paid`; `attempt.amount !== order.finalAmount` → `amount-mismatch`; `Date.parse(expiresAt) <= now` → `session-expired`; else verify.

- [ ] **Step 1: Write the failing tests.** One test per rule above with literal input and output. Review Focus 1 is pinned here:

```ts
const now = Date.parse("2026-12-04T10:00:00.000Z");
const attempt = { amount: 500_000, expiresAt: "2026-12-04T10:10:00.000Z", rejectionReason: null, status: "redirected", verifyingUntil: null } as const;
const order = { finalAmount: 500_000, status: "pending-payment" } as const;
test("a reloaded callback of a verified attempt reports the earlier success", () => {
  assert.deepEqual(decidePrepare({ attempt: { ...attempt, status: "verified" }, now, order: { ...order, status: "paid" }, otherAttemptStatuses: [] }),
    { kind: "already-recorded", outcome: "succeeded", rejectionReason: null });
});
test("an open attempt of a payable order is verified", () => {
  assert.deepEqual(decidePrepare({ attempt, now, order, otherAttemptStatuses: ["expired"] }), { kind: "verify" });
});
test("a payment for an expired order is refused before the gateway is called", () => {
  assert.deepEqual(decidePrepare({ attempt, now, order: { ...order, status: "expired" }, otherAttemptStatuses: [] }), { kind: "reject", reason: "order-expired" });
});
test("an attempt exactly at its expiry is refused", () => {
  assert.deepEqual(decidePrepare({ attempt: { ...attempt, expiresAt: "2026-12-04T10:00:00.000Z" }, now, order, otherAttemptStatuses: [] }), { kind: "reject", reason: "session-expired" });
});
test("a second callback during the lease waits", () => {
  assert.deepEqual(decidePrepare({ attempt: { ...attempt, status: "verifying", verifyingUntil: "2026-12-04T10:01:00.000Z" }, now, order, otherAttemptStatuses: [] }), { kind: "in-progress" });
});
test("a stale lease is taken over", () => {
  assert.deepEqual(decidePrepare({ attempt: { ...attempt, status: "verifying", verifyingUntil: "2026-12-04T09:59:00.000Z" }, now, order, otherAttemptStatuses: [] }), { kind: "verify" });
});
```

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** `decidePrepare` with `match`. Delete `classifySuccessfulVerification`. Run the fixed schema sequence for the migration.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit.** `feat(payments): decide verification before the gateway is called`

### Task P05-T3: CMS operations

**Files:**
- Modify: `packages/contracts/src/cms/index.ts` (`payments`), `apps/cms/src/modules/payments/payment.operations.ts`, `apps/cms/src/modules/operations.access.ts`, `apps/cms/src/modules/orders/order-transitions.ts` (`hasVerifyingAttempt` query), `apps/cms/src/jobs/order-expiry.task.ts`
- Create: `apps/cms/src/modules/payments/payment-verification.integration.test.ts`

**Interfaces:**
- Contract additions (all with `errors: commerceOperationErrors`, all behind `paymentVerificationOperationAccess`):

```ts
prepareVerification: operation({
  input: z.object({ provider: z.string().trim().min(1), providerReference: z.string().min(1) }),
  output: z.object({
    amount: money.nullable(),                       // attempt amount in Toman when decision is "verify"
    decision: z.enum(["verify", "in-progress", "already-recorded", "reject"]),
    orderId: orderEntity.idSchema,
    outcome: z.enum(["succeeded", "failed", "rejected"]).nullable(),
    reason: paymentRejectionReasonSchema.nullable(),
  }),
}),
recordGatewayFailure: operation({ input: /* same input */, output: z.object({ orderId: orderEntity.idSchema }) }),
listStaleVerifications: operation({
  input: z.object({ limit: z.number().int().min(1).max(50).default(20) }),
  output: z.array(z.object({ provider: z.string(), providerReference: z.string() })),
}),
```

- `recordVerification` input gains nothing; its output `status` stays `failed | succeeded`.
- Handler rules:
  - `prepareVerification`: one transaction; find the attempt by `(provider, authority)` (`NOT_FOUND` when absent); `lockOrderForUpdate`, then lock the attempt row; read the statuses of the other attempts of the payment; `decidePrepare`. On `verify`: set `status: "verifying"`, `verifyingUntil: now + VERIFYING_LEASE_MS`. On `reject`: set `status: "rejected"`, `rejectionReason`, and create an `order-events` row `payment-rejected` with `metadata: { attemptId, reason }` and `actorType: "service"`.
  - `recordGatewayFailure`: a `redirected` attempt becomes `failed`; any other status is left unchanged; never throws for an attempt that is already final.
  - `recordVerification`: idempotent on `(provider, providerReference)` as today. The attempt must be `verifying`; otherwise `CONFLICT`. Success: attempt `verified`, payment `paid` with `paidAmount` and `paidAt`, then `applyOrderTransition({ to: "paid", actor: { kind: "system" } })`. When the transition is refused (defensive branch): keep the payment `paid`, write the outbox row `payment.late-confirmed` and log `error` with `event: "payment.verification.incident"`, `orderId`, `paymentId`. P06-T5 adds the refund to this branch. Failure: attempt `failed`; the payment stays `pending`.
  - `createAttempt`: before it creates a new attempt, set every `created` or `redirected` attempt of the payment to `expired` (PAY-3: one open attempt per order). An attempt in `verifying` makes `createAttempt` answer `CONFLICT`.
  - `listStaleVerifications`: `status = 'verifying' AND verifying_until < now()`, oldest first.
- `hasVerifyingAttempt` in `order-transitions.ts` is a real query now: any attempt of the order's payment with `status = 'verifying'`, lease ignored. The expiry job treats `{ refused: "payment-in-progress" }` as "not expired" and does not log an error.

- [ ] **Step 1: Write the failing integration tests:** (a) prepare on a `redirected` attempt of a `pending-payment` order answers `verify` and stores `verifying`; a second prepare within the lease answers `in-progress`; (b) prepare on an order that the expiry job expired answers `reject / order-expired`, stores `rejected`, and writes one `payment-rejected` order event; (c) an order with a `verifying` attempt is skipped by `expireOrder` and refused by customer `cancel` with 409; (d) `recordVerification` after prepare sets the order `paid` and writes `order-events: paid`; a repeat call returns the same result and writes nothing; (e) `createAttempt` twice with different keys leaves exactly one attempt that is not `expired`; (f) `recordGatewayFailure` moves `redirected` to `failed`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Then `rg "late-confirmation|classifySuccessfulVerification" apps/cms/src` must print nothing.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit.** `feat(payments): prepare, record and reject verifications in the CMS`

### Task P05-T4: Gateway client returns a state, not an exception

**Files:**
- Modify: `apps/api/src/modules/payments/providers/zibal.ts:118-158`
- Create: `apps/api/src/modules/payments/providers/zibal.test.ts`

**Interfaces:**
- Produces: `interpretZibalVerify(data: Record<string, unknown>): { amountInRial: number | null; captured: boolean }` (pure) and `verifyZibalPayment(trackId: string): Promise<{ amountInRial: number | null; captured: boolean; providerData: Record<string, unknown> }>`.
- `captured` is `true` for `result === 100` and for the "already verified" code recorded in `docs/operations/PAYMENTS.md` (P05-T1). `amountInRial` is `null` when the response has no safe-integer `amount`. A captured response without an amount throws `Error("ZIBAL_CAPTURED_WITHOUT_AMOUNT")`.

- [ ] **Step 1: Write the failing tests** for `interpretZibalVerify`: `{ result: 100, amount: 5_000_000 }` → captured with `5_000_000`; the "already verified" code with an amount → captured; `{ result: 202 }` (no amount) → `{ amountInRial: null, captured: false }` and no throw (M-9); `{ result: 100 }` → throws; `{}` → throws `Zibal response is missing result.`
- [ ] **Step 2: Run** `cd apps/api && bun test src/modules/payments/providers/zibal.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Step 4: Run. Expected: PASS.
- [ ] **Step 5: Commit.** `fix(api): report an uncaptured gateway verification as a state`

### Task P05-T5: One completion function, the callback and the reconciler

**Files:**
- Create: `apps/api/src/modules/payments/complete-gateway-payment.ts`, `complete-gateway-payment.test.ts`, `verification-reconciler.ts`, `verification-reconciler.test.ts`
- Delete: `apps/api/src/modules/payments/payment-verification.ts`
- Modify: `apps/api/src/index.ts:41-108`, `apps/api/src/rpc.ts:473-484`, `packages/contracts/src/api/index.ts:368-379`, `packages/contracts/src/api/client.ts`

**Interfaces:**
- Produces:

```ts
export type PaymentResult = {
  orderId: number | null;
  outcome: "succeeded" | "failed" | "rejected" | "pending";
  reason: PaymentRejectionReason | null;
};
export type GatewayPaymentDeps = {
  prepare(reference: string): Promise<{ amount: number | null; decision: "verify" | "in-progress" | "already-recorded" | "reject"; orderId: number; outcome: "succeeded" | "failed" | "rejected" | null; reason: PaymentRejectionReason | null }>;
  record(input: { captured: boolean; providerData: Record<string, unknown>; reference: string; verifiedAmountInToman: number }): Promise<{ orderId: number; status: "failed" | "succeeded" }>;
  verifyAtGateway(reference: string): Promise<{ amountInRial: number | null; captured: boolean; providerData: Record<string, unknown> }>;
};
export function createGatewayPaymentCompleter(deps: GatewayPaymentDeps): (reference: string) => Promise<PaymentResult>;
export const completeZibalPayment: (reference: string) => Promise<PaymentResult>; // deps bound to cms.operations and the Zibal client

export function reconcileOnce(deps: { complete(reference: string): Promise<PaymentResult>; listStale(): Promise<Array<{ provider: string; providerReference: string }>> }): Promise<{ completed: number; failed: number; scanned: number }>;
export function startVerificationReconciler(options: { intervalMs: number }): { stop(): void };
```

- Flow of the completer: `prepare` → `reject` returns `rejected` with the reason and never calls the gateway; `in-progress` returns `pending`; `already-recorded` returns the stored outcome; `verify` calls the gateway. Not captured → `record({ captured: false, verifiedAmountInToman: amount })` → `failed`. Captured → convert with `rialToToman`, `record({ captured: true })` → `succeeded`. If the gateway call or `record` throws after `prepare` answered `verify`, log `error` with `event: "payment.verification.record_failed"` and return `pending` (the reconciler finishes it).
- `handleZibalCallback`: missing `trackId` → redirect `outcome=invalid`. Gateway reports failure (`success !== "1"` or `status !== "2"`): call `cms.operations.payments.recordGatewayFailure`, ignore its error after logging, redirect `outcome=cancelled`. Rate limited → `outcome=error`. Otherwise `completeZibalPayment` → redirect with `outcome`, `orderId` and, when present, `reason`. An exception from `prepare` itself → `outcome=error`.
- `completeZibalPayment` binds `record` to `cms.operations.payments.recordVerification({ provider: "zibal", providerData: { ...providerData, success: captured }, providerReference: reference, verifiedAmount: verifiedAmountInToman })`, `prepare` to `payments.prepareVerification({ provider: "zibal", providerReference: reference })`, and `verifyAtGateway` to `verifyZibalPayment`.
- The `payments.verify` procedure and its route are removed from the API contract, the browser contract and the router (M-1, PAY-8).
- The reconciler starts after `Bun.serve` with `intervalMs: 60_000`, skips a tick while the previous one runs, and `stop()` is called in `shutdown`. One job summary log per tick that scanned at least one attempt: `event: "payment.reconciler.completed"` with `scanned`, `completed`, `failed`.

- [ ] **Step 1: Write the failing tests** with recording fakes:

```ts
test("a refused payment never reaches the gateway", async () => {
  const calls: string[] = [];
  const complete = createGatewayPaymentCompleter({
    prepare: async () => ({ amount: null, decision: "reject", orderId: 7, outcome: null, reason: "order-expired" }),
    record: async () => { calls.push("record"); return { orderId: 7, status: "succeeded" }; },
    verifyAtGateway: async () => { calls.push("verify"); return { amountInRial: 0, captured: false, providerData: {} }; },
  });
  assert.deepEqual(await complete("123"), { orderId: 7, outcome: "rejected", reason: "order-expired" });
  assert.deepEqual(calls, []);
});
test("a captured payment is recorded in Toman", async () => { /* amountInRial 5_000_000 → record called with verifiedAmountInToman 500_000, outcome succeeded */ });
test("an uncaptured payment is recorded as failed", async () => {});
test("a failure after capture reports pending and does not throw", async () => { /* record rejects → { outcome: "pending" } */ });
test("a callback during another verification reports pending", async () => { /* decision in-progress → no gateway call */ });
test("a reloaded callback reports the stored result", async () => { /* already-recorded succeeded → no gateway call */ });
test("the reconciler completes every stale attempt and counts failures", async () => {
  /* listStale → 3 references; complete resolves succeeded, pending, and rejects → { scanned: 3, completed: 1, failed: 2 } */
});
```

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the two modules, rewrite the callback, delete the procedure. `rg "payments.verify|verifyZibalCallback" apps packages` must print nothing.
- [ ] **Step 4: Run** the tests, `pnpm check-types`, `pnpm lint`. Expected: PASS.
- [ ] **Step 5: Commit.** `feat(api): complete gateway payments through one sequence with a reconciler`

### Task P05-T6: Payment result page shows the reason

**Files:**
- Create: `apps/web/src/modules/checkout/_payment-result.ts`, `apps/web/src/modules/checkout/_payment-result.test.ts`
- Modify: `apps/web/src/app/(storefront)/payment/result/page.tsx`

**Interfaces:**
- Produces: `readPaymentResult(query: Record<string, string | string[] | undefined>): { orderId: string | null; outcome: "succeeded" | "failed" | "cancelled" | "rejected" | "pending" | "error"; reason: PaymentRejectionReason | null }` (Zod; an unknown `outcome`, `invalid` included, becomes `error`; `orderId` must match `/^\d{1,12}$/` or it becomes `null`; a `reason` is kept only when `outcome` is `rejected`) and `paymentResultCopy(result): { description: string; title: string; tone: "danger" | "success" | "warning" }`.
- Exact copy. The refund sentence is `R = "مبلغ به‌صورت خودکار به حساب شما برمی‌گردد."`:

| Outcome / reason | Title | Description | Tone |
| --- | --- | --- | --- |
| `succeeded` | پرداخت با موفقیت تأیید شد | سفارش شما ثبت شده و وضعیت پرداخت آن در حساب کاربری به‌روزرسانی شد. | success |
| `cancelled` | پرداخت انجام نشد | پرداخت لغو شد یا در درگاه کامل نشد. از صفحه سفارش می‌توانید دوباره تلاش کنید. | danger |
| `failed` | پرداخت تأیید نشد | درگاه پرداخت این تراکنش را تأیید نکرد. از صفحه سفارش می‌توانید دوباره تلاش کنید. | danger |
| `pending` | پرداخت در حال بررسی است | نتیجه تا چند دقیقه دیگر در صفحه سفارش دیده می‌شود. لطفاً دوباره پرداخت نکنید. | warning |
| `rejected` / `order-expired` | پرداخت ثبت نشد | مهلت پرداخت این سفارش تمام شده بود. + R | danger |
| `rejected` / `order-cancelled` | پرداخت ثبت نشد | این سفارش لغو شده بود. + R | danger |
| `rejected` / `order-already-paid` | پرداخت ثبت نشد | این سفارش قبلاً پرداخت شده است. + R | danger |
| `rejected` / `amount-mismatch` | پرداخت ثبت نشد | مبلغ پرداخت با مبلغ سفارش یکسان نبود. + R | danger |
| `rejected` / `session-expired` or no reason | پرداخت ثبت نشد | نشست پرداخت منقضی شده بود. + R | danger |
| `error` | نتیجه پرداخت مشخص نشد | اگر مبلغی از حساب شما کم شده و سفارش پرداخت‌شده نیست، R | warning |

- No sentence names a duration until `docs/operations/PAYMENTS.md` records one that the documentation confirms.

- [ ] **Step 1: Write the failing tests:** `readPaymentResult({ outcome: "rejected", reason: "order-expired", orderId: "42" })` → the three values; `{ outcome: ["succeeded", "x"] }` → `succeeded`; `{ outcome: "<script>" }` → `error`; `{ outcome: "succeeded", orderId: "4/../x" }` → `orderId: null`; `{ outcome: "succeeded", reason: "order-expired" }` → `reason: null`; and `paymentResultCopy` for `rejected / order-expired` returns exactly `"مهلت پرداخت این سفارش تمام شده بود. مبلغ به‌صورت خودکار به حساب شما برمی‌گردد."`.
- [ ] **Step 2: Run** `cd apps/web && bun test src/modules/checkout/_payment-result.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** with `match` over outcome and reason. The page calls the two functions and keeps its current layout; the icon follows `tone`. Export the two functions through `apps/web/src/modules/checkout/index.ts`.
- [ ] **Step 4: Run** the test; open `/payment/result?outcome=rejected&reason=order-expired&orderId=1` in the preview and read the text with `read_page`. Expected: the table row.
- [ ] **Step 5: Commit.** `feat(web): validate payment result parameters and show the refusal reason`

### Task P05-T7: Phase gate

- [ ] Run the phase gate and every integration test. Update `docs/architecture/SERVICE-BOUNDARIES.md`: `apps/api` owns the gateway calls and the verification reconciler; `apps/cms` owns the decision. Commit: `docs: record the verification ownership`

---

## Phase 06 — Refunds

**Items:** F-3, A-5, POL-3 in use, D-16 (spec U-5). **Depends on:** 05.
**Approvals:** database schema (refund lifecycle fields; `providerReference`, `outcome`, `recordedBy`, `recordedAt` become optional); service contract (`payments.settleRefund`, `payments.rejectRefund`, `orders.submitRefundDestination`; `payments.recordRefund` removed); public contract (order detail `refunds`, new action, new route).
**Skills:** `payload-schema-use`, `payload-fields-iranian-fields`, `payload-collection-design`, `payload-operations-server`, `persian`, `zod`, `ts-pattern`, `logger`, `tdd`.

### Task P06-T1: Refund schema

**Files:**
- Modify: `packages/schema/src/payments/payment-refund.entity.ts`, `packages/schema/src/semantic-fields.ts`, `apps/cms/src/modules/payments/payment-refund.collection.ts`, `apps/cms/src/modules/admin-localization.ts`
- Create: migration `refund_lifecycle`

**Interfaces:**
- New wrappers in `semantic-fields.ts`, built on `shebaField` and `bankCardField` of `@nexload-sdk/payload-fields` in the same way as the existing wrappers: `canonicalSheba(name: string, options?)`, `canonicalCardNumber(name: string, options?)`.
- Refund fields after the change:

| Field | Type | Notes |
| --- | --- | --- |
| `payment` | relationship | unchanged |
| `amount` | money | unchanged |
| `status` | select `pending`, `paid`, `rejected` | default `pending`, indexed, labels «در انتظار», «پرداخت‌شده», «ردشده» |
| `cause` | select `order-cancelled`, `return`, `verification-incident`, `other` | default `other`, indexed |
| `reason` | textarea | unchanged |
| `destination` | group: `sheba` (`canonicalSheba`, nullable), `cardNumber` (`canonicalCardNumber`, nullable), `holderName` (text, max 120, nullable) | field access `read` and `update`: admin only |
| `providerReference` | ltr text | now nullable; label «شناسه انتقال»; unique stays |
| `transferredAt` | `canonicalJalaliDate` | nullable |
| `requestedBy` | relationship to `staff` | nullable (`null` means the system or the customer opened it) |
| `rejectionNote` | textarea, max 500 | nullable |
| `outcome`, `recordedBy`, `recordedAt`, `restock` | — | kept for old rows; made optional; hidden in the admin; no code writes them |

- Collection: `admin.hidden` removed; `defaultColumns: ["payment", "amount", "status", "cause", "createdAt"]`; admin group «فروش و سفارش»; `access: { create: () => false, delete: () => false, read: adminOnly, update: () => false }` (rows change only through operations).
- Export `refundProjectionSchema` (replaces `paymentRefundProjectionSchema`): `{ amount, cause, hasDestination: boolean, id, status, transferReference: string | null, transferredAt: string | null }`.

- [ ] **Step 1:** Edit the files. Run the fixed schema sequence. Append to the migration `up`: `UPDATE payment_refunds SET status = 'paid', transferred_at = recorded_at WHERE outcome = 'succeeded'` and `UPDATE payment_refunds SET status = 'rejected' WHERE outcome = 'failed'`.
- [ ] **Step 2:** `pnpm --filter cms check-types`. Expected: FAIL only in `payment.operations.ts` (`recordRefund`), fixed in P06-T2.
- [ ] **Step 3: Commit** together with P06-T2.

### Task P06-T2: Open and settle refunds

**Files:**
- Create: `apps/cms/src/modules/payments/refunds.ts`, `refunds.test.ts`, `refunds.integration.test.ts`
- Modify: `apps/cms/src/modules/payments/payment.operations.ts` (delete `recordRefund`; add `settleRefund`, `rejectRefund`), `packages/contracts/src/cms/index.ts`, `apps/cms/src/modules/operations.access.ts`

**Interfaces:**
- Produces:

```ts
export type RefundCause = "order-cancelled" | "return" | "verification-incident" | "other";
export function refundableAmount(payment: { paidAmount: number; refundedAmount: number }, pendingAmounts: number[]): number; // pure
export function paymentStatusAfterRefund(paidAmount: number, refundedAmount: number): "paid" | "partially-refunded" | "refunded"; // pure
/** Runs in the caller's transaction. Locks the payment row. Throws Error("REFUND_EXCEEDS_PAID") or Error("REFUND_AMOUNT_INVALID"). */
export function openRefund(req: PayloadRequest, input: { amount: number; cause: RefundCause; orderId: number; paymentId: number; reasonText: string; requestedBy: number | null }): Promise<{ refundId: number }>;
```

- `openRefund` writes the outbox row `refund.opened` with payload `{ amount, orderId, paymentId, refundId }` and an `order-events` row `refunded` with `metadata: { refundId, stage: "opened", cause }`.
- Contract:

```ts
settleRefund: operation({ input: z.object({ refundId: paymentRefundEntity.idSchema, transferReference: z.string().trim().min(1).max(100), transferredAt: z.iso.datetime() }), output: refundProjectionSchema }),
rejectRefund: operation({ input: z.object({ note: z.string().trim().min(1).max(500), refundId: paymentRefundEntity.idSchema }), output: refundProjectionSchema }),
```

- Both are admin only: the access override is `({ req }) => isAdmin(req.user)` and the handler repeats the check. `settleRefund`: lock the payment row, require `status === "pending"`, set `paid`, `providerReference`, `transferredAt`, clear the three `destination` values, add the amount to `payments.refundedAmount`, set the payment status with `paymentStatusAfterRefund`, write `order-events: refunded` with `stage: "settled"` and the outbox row `refund.settled` with `{ amount, orderId, paymentId, refundId }`. `rejectRefund`: `pending → rejected`, clears the destination, changes no totals.
- Outbox types `refund.opened` and `refund.settled` are added to `outboxEventSchema` in `@repo/contracts/cms` as a second union `domainOutboxEventSchema` that is not part of `notificationOutboxEventSchema`; the projector does not claim them until phase 08.

- [ ] **Step 1: Write the failing unit tests.**

```ts
test("the refundable amount is what was paid minus refunded and pending amounts", () => {
  assert.equal(refundableAmount({ paidAmount: 500_000, refundedAmount: 100_000 }, [150_000]), 250_000);
  assert.equal(refundableAmount({ paidAmount: 500_000, refundedAmount: 500_000 }, []), 0);
});
test("the payment status follows the refunded total", () => {
  assert.equal(paymentStatusAfterRefund(500_000, 0), "paid");
  assert.equal(paymentStatusAfterRefund(500_000, 1), "partially-refunded");
  assert.equal(paymentStatusAfterRefund(500_000, 500_000), "refunded");
});
```

- [ ] **Step 2: Write the failing integration tests:** (a) `openRefund` for the full paid amount, then a second `openRefund` of 1 Toman rejects with `REFUND_EXCEEDS_PAID`; (b) two parallel `openRefund` calls of 300,000 on a payment of 500,000: exactly one succeeds; (c) `settleRefund` sets the payment `refunded`, stores the reference, and the stored `destination` values are all `null`; a second `settleRefund` answers 409; (d) an employee call to `settleRefund` answers 403.
- [ ] **Step 3: Run.** Expected: FAIL. **Step 4: Implement.** **Step 5: Run.** Expected: PASS.
- [ ] **Step 6: Commit.** `feat(payments): give refunds a pending and settled lifecycle`

### Task P06-T3: The customer gives a refund destination

**Files:**
- Create: `packages/contracts/src/refund-destination.ts`, `packages/contracts/src/refund-destination.test.ts`
- Modify: `packages/contracts/package.json` (add `"@nexload-sdk/persian": "1.1.0"` if absent; export `./refund-destination`), `packages/contracts/src/cms/index.ts`, `packages/contracts/src/api/index.ts`, `apps/cms/src/modules/orders/order.operations.ts`, `apps/api/src/rpc.ts`

**Interfaces:**
- Produces: `refundDestinationInputSchema`: an object `{ cardNumber?: string; holderName: string (trim, 2..120); sheba?: string }` where exactly one of `sheba` and `cardNumber` is present, parsed with `shebaSchema()` and `cardNumberSchema()` from `@nexload-sdk/persian/zod`. Output type: `{ cardNumber?: string; holderName: string; sheba?: string }` in canonical form.
- CMS operation `orders.submitRefundDestination`: `input: refundDestinationInputSchema.extend({ customerId, orderId, refundId })`, `output: refundProjectionSchema`. It requires the customer assertion, the refund to belong to the payment of that order and customer, and `status === "pending"`; else `FORBIDDEN` or `CONFLICT`. It writes with `overrideAccess: true`.
- API route `orders.submitRefundDestination`: `POST /orders/{orderId}/refunds/{refundId}/destination`, protected, rate limit `refund-destination:${identity}:${userId}` 10 per hour.
- No log line of this path contains the destination values.

- [ ] **Step 1: Write the failing tests** (Review Focus 2):

```ts
test("a Sheba typed with Persian digits and spaces is stored in canonical form", () => {
  const parsed = refundDestinationInputSchema.parse({ holderName: "  مریم رضایی ", sheba: "IR۵۸ ۰۵۴۰ ۱۰۵۱ ۸۰۰۲ ۱۲۷۳ ۱۱۳۰ ۰۷" });
  assert.deepEqual(parsed, { holderName: "مریم رضایی", sheba: "IR580540105180021273113007" });
});
test("a card number typed with Arabic digits and dashes is stored in canonical form", () => {
  assert.equal(refundDestinationInputSchema.parse({ cardNumber: "٦٠٣٧-٩٩٧٥-٠٠٠٠-٠٠٠٦", holderName: "مریم رضایی" }).cardNumber, "6037997500000006");
});
test("a destination needs exactly one of Sheba and card", () => {
  assert.equal(refundDestinationInputSchema.safeParse({ holderName: "مریم رضایی" }).success, false);
  assert.equal(refundDestinationInputSchema.safeParse({ cardNumber: "6037997500000006", holderName: "مریم رضایی", sheba: "IR580540105180021273113007" }).success, false);
});
test("a card number with a wrong check digit is refused", () => {
  assert.equal(refundDestinationInputSchema.safeParse({ cardNumber: "6037997500000007", holderName: "مریم رضایی" }).success, false);
});
```

- [ ] **Step 2: Run** `cd packages/contracts && bun test src/refund-destination.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the schema, the operation, the handler and the route. **Step 4: Run.** Expected: PASS. If the SDK rejects one of the two fixture values, STOP: the fixture is wrong, not the SDK; replace it with a value that `isValidSheba` / `isValidCardNumber` accepts and report the change.
- [ ] **Step 5: Commit.** `feat(orders): let the customer give a refund destination`

### Task P06-T4: Order detail shows refunds

**Files:**
- Modify: `packages/contracts/src/cms/index.ts` (`orderSummarySchema.availableActions`, `orderDetailSchema`), `apps/cms/src/modules/orders/order-projection.ts`, `apps/cms/src/modules/orders/order.operations.ts` (`getForCustomer`)
- Modify: `apps/web/src/modules/orders/order-detail-page.tsx`; create `apps/web/src/modules/orders/_refund-destination-form.tsx`

**Interfaces:**
- `availableActions` enum becomes `["cancel", "pay", "submit-refund-destination"]`. The third value is present when the order has a `pending` refund without a destination. `SummaryContext` gains `needsRefundDestination: boolean`; the list operation computes it for a whole page with one query, not one query per order.
- `orderDetailSchema` gains `refunds: z.array(refundProjectionSchema)`.
- The form is a Client Component: one radio group (شماره شبا / شماره کارت, Sheba first), one value field (`dir="ltr"`), one holder name field, a submit button. It validates with `refundDestinationInputSchema` before the call and shows `readableApiError` on failure. Copy above the form: «برای بازگشت وجه، شماره شبا یا شماره کارت حساب خود را وارد کنید. بازگشت وجه به‌صورت دستی و توسط واحد مالی انجام می‌شود.» Each refund row shows the amount with `formatMoney`, and the status: «در انتظار بازگشت وجه», «بازگشت وجه انجام شد» with the transfer date, or «رد شد».

- [ ] **Step 1:** Extend the contract and the projection. `pnpm check-types` fails in the web page until the page reads the new field.
- [ ] **Step 2:** Build the form and the refund list in the order detail page. Keep the existing layout; phase 16 restyles the page.
- [ ] **Step 3: Verify** in the preview with a seeded paid order that was cancelled by an admin: the form is visible; an invalid card shows the field error from the schema; a valid Sheba hides the form and the row reads «در انتظار بازگشت وجه».
- [ ] **Step 4: Commit.** `feat(web): show refunds and the destination form on the order page`

### Task P06-T5: Paid cancel opens a refund

**Files:**
- Modify: `apps/cms/src/modules/orders/order-transitions.ts` (the guard of P04-T4), `apps/cms/src/modules/payments/payment.operations.ts` (incident branch of P05-T3)
- Modify: `apps/cms/src/modules/orders/order-transitions.integration.test.ts`

**Interfaces:**
- Consumes: `openRefund`.
- When `decision.opensRefund` is `true`: find the payment of the order; when `paidAmount - refundedAmount > 0`, call `openRefund({ amount: refundableAmount(payment, pending), cause: "order-cancelled", reasonText: request.reason ?? "لغو سفارش", requestedBy: staff id or null })`.
- Incident branch of `recordVerification`: `openRefund({ amount: attempt.amount, cause: "verification-incident", reasonText: "پرداخت برای سفارشی ثبت شد که قابل پرداخت نبود." , requestedBy: null })`.

- [ ] **Step 1: Write the failing integration tests:** (a) a customer cancel of a `paid` order (policy default) sets `cancelled`, restores stock and creates one `pending` refund of the full paid amount with cause `order-cancelled`; (b) with `customerCancelUntil: "pending-payment"` the same call answers 409 and creates no refund; (c) an admin `cancelByStaff` of a `processing` order creates the refund; (d) cancelling a `pending-payment` order creates no refund.
- [ ] **Step 2: Run.** Expected: FAIL (the guard answers `policy`). **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Run the phase gate.** Update `docs/operations/PAYMENTS.md` with the refund lifecycle and who may do what (A-2).
- [ ] **Step 6: Commit.** `feat(orders): open a refund when a paid order is cancelled`

---

## Phase 07 — Sessions and account

**Items:** SEC-3, SEC-6, F-10 (name), M-2 (spec U-6). **Depends on:** 01.
**Approvals:** database schema (`customers.sessionVersion`); service contract (assertion header format; auth outputs carry `sessionVersion`; `auth.revokeSessions`; `customers.getSessionProfile`); public contract (`customers.updateProfile` route); **session and token** (session version in the JWT; new cookie names `nexload_sid` and `nexload_gid` with a `Domain` attribute; sign-out ends the sessions on all devices; a password change ends all sessions).
**Skills:** `payload-schema-use`, `payload-operations-server`, `payload-operations-client`, `orpc-guide`, `logger`, `zod`, `tdd`.
**Deploy note:** `apps/api` and `apps/cms` must be deployed together for this phase; the assertion format changes.

### Task P07-T1: Session version on the customer

**Files:**
- Modify: `packages/schema/src/auth/customer.entity.ts`, `apps/cms/src/modules/auth/customer.collection.ts`
- Create: `apps/cms/src/modules/auth/session-version.ts`, `session-version.test.ts`; migration `customer_session_version`

**Interfaces:**
- Field `sessionVersion`: integer, minimum 1, default 1, required, admin hidden, field access `read: () => false`, `update: () => false`.
- Produces: `sessionVersionAfterChange(previous: { sessionVersion: number; status: "active" | "disabled" | "locked" }, next: { status: "active" | "disabled" | "locked" }): number` (pure). It returns `previous.sessionVersion + 1` when the status moves from `active` to another value, else `previous.sessionVersion`.
- Produces: `bumpSessionVersion(req: PayloadRequest, customerId: number): Promise<number>`: one statement `UPDATE customers SET session_version = session_version + 1, updated_at = now() WHERE id = … RETURNING session_version`.
- The collection gets a `beforeChange` hook that applies `sessionVersionAfterChange` on update.

- [ ] **Step 1: Write the failing test:** `active → disabled` from 3 returns 4; `active → locked` returns 4; `active → active` returns 3; `disabled → active` returns 3; `disabled → locked` returns 3.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement** and run the fixed schema sequence. **Step 4: Run.** PASS.
- [ ] **Step 5: Commit.** `feat(auth): add a session version to customers`

### Task P07-T2: The assertion carries the version; every customer operation checks it

**Files:**
- Modify: `apps/api/src/lib/session.ts`, `apps/cms/src/modules/customer-assertion.ts`
- Create: `apps/cms/src/modules/customer-assertion.test.ts`, `apps/cms/src/modules/customer-access.integration.test.ts`
- Modify: every caller that `rg "hasValidCustomerAssertion|hasValidCartOwnerAssertion" apps/cms/src` lists (about 35 call sites in 9 files)

**Interfaces:**
- API `Session` type gains `sessionVersion: number`. `verifySession` reads a token without the field as `sessionVersion: 1`.
- API `customerAssertionHeaders(session: Pick<Session, "sessionVersion" | "userId">)` signs `${userId}:${sessionVersion}:${issuedAt}` and adds the header `x-customer-session-version`. `cartOwnerAssertionHeaders(owner: { anonymousSessionId?: string; customerId?: number | string; sessionVersion?: number })`. The anonymous assertion is unchanged.
- CMS:

```ts
export function readCustomerAssertion(input: { expectedCustomerId: number | string; headers: Headers; now: number; secret: string }): { sessionVersion: number } | null; // pure
/** Throws errors.FORBIDDEN() for a missing or wrong assertion, errors.UNAUTHORIZED() for a customer that is not active or whose version differs. */
export function requireCustomer<E extends { FORBIDDEN(): Error; UNAUTHORIZED(): Error }>(req: PayloadRequest, errors: E, customerId: number | string): Promise<Customer>;
export function requireCartOwner<E extends { FORBIDDEN(): Error; UNAUTHORIZED(): Error }>(req: PayloadRequest, errors: E, owner: CartOwner): Promise<void>;
```

- `requireCustomer` loads the customer with `overrideAccess: true, depth: 0`. `hasValidCustomerAssertion` and `hasValidCartOwnerAssertion` are removed.

- [ ] **Step 1: Write the failing unit tests** for `readCustomerAssertion` with a header set built in the test by the same HMAC: a valid assertion returns `{ sessionVersion: 4 }`; a signature made for version 3 with the header `4` returns `null`; an assertion 61 seconds old returns `null`; a missing version header returns `null`; a customer id that differs from `expectedCustomerId` returns `null`.
- [ ] **Step 2: Write the failing integration tests** (Review Focus 5): (a) `orders.listForCustomer` with a valid assertion for version 1 succeeds; after `bumpSessionVersion` the same assertion answers 401; (b) a customer whose status is `disabled` answers 401 on `carts.get`, `checkout.preview` and `payments.createAttempt`; (c) a guest cart call with an anonymous assertion still succeeds.
- [ ] **Step 3: Run.** FAIL. **Step 4: Implement,** then replace the call sites: `if (!hasValidCustomerAssertion(req, id)) throw errors.FORBIDDEN();` becomes `await requireCustomer(req, errors, id);`. `rg "hasValid(Customer|CartOwner)Assertion" apps` must print nothing.
- [ ] **Step 5: Run** all CMS tests and `pnpm check-types`. PASS.
- [ ] **Step 6: Commit.** `feat(auth): check the customer status and session version on every customer operation`

### Task P07-T3: Login, sign-out and `auth.me`

**Files:**
- Modify: `packages/contracts/src/cms/index.ts` (`auth`, `customers`), `apps/cms/src/modules/auth/auth.operations.ts`, `apps/cms/src/modules/customers/customer.operations.ts`, `apps/api/src/rpc.ts`
- Create: `apps/cms/src/modules/auth/auth-status.integration.test.ts`

**Interfaces:**
- CMS outputs of `authenticatePassword` and `verifyOtp` gain `sessionVersion: z.number().int().positive()`. `setPassword` calls `bumpSessionVersion` and returns `{ sessionVersion, userId }`.
- New CMS operations: `auth.revokeSessions({ customerId }) → { sessionVersion }` (requires `requireCustomer`); `customers.getSessionProfile({ customerId }) → { displayName: string | null; phone: canonicalPhone; profileComplete: boolean; userId }`.
- `authenticatePassword` answers `UNAUTHORIZED` when `customer.status !== "active"` (before the password is compared, with the same error as a wrong password).
- API: every `setCustomerSession` call passes `sessionVersion`. `auth.me` calls `customers.getSessionProfile`; when the CMS answers 401 it clears the session cookie and throws `errors.UNAUTHORIZED()`. `auth.signOut` calls `auth.revokeSessions`, logs and ignores a CMS failure, then clears the cookie.

- [ ] **Step 1: Write the failing integration tests:** (a) a `disabled` customer with a correct password gets 401 from `authenticatePassword`; (b) `revokeSessions` returns `sessionVersion` 2 for a new customer, and a later `getSessionProfile` with a version 1 assertion answers 401; (c) `setPassword` increases the version.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS.
- [ ] **Step 5: Commit.** `feat(auth): revoke sessions on sign-out, disable and password change`

### Task P07-T4: Session cookies that the storefront server can read

**Files:**
- Create: `apps/api/src/lib/session-cookies.ts`, `session-cookies.test.ts`
- Modify: `apps/api/src/lib/env.ts`, `apps/api/src/rpc.ts` (`authenticated`, `cartSession`, `setCustomerSession`, `syncGuestCartOnLogin`, `signOut`), `apps/api/.env.example`, `.env.example`, `docker-compose.prod.yml`
- Create: `docs/architecture/decisions/2026-12-session-cookies.md`; modify `docs/architecture/SERVICE-BOUNDARIES.md`

**Interfaces:**
- Env `SESSION_COOKIE_DOMAIN` (default `""`; production value `kolahatbox.ir`), `apiEnv.sessionCookieDomain`.
- Cookie names: session `nexload_sid`, guest `nexload_gid`. Old names `nexload_session`, `nexload_guest_session` are read as a fallback and never written.
- Produces (pure):

```ts
export const SESSION_COOKIE = "nexload_sid";
export const GUEST_COOKIE = "nexload_gid";
export function readSessionToken(cookieHeader: string | null): { legacy: boolean; token: string } | null; // new name first
export function readGuestId(cookieHeader: string | null): { legacy: boolean; value: string } | null;
export function setCookieHeaders(input: { domain: string; maxAgeSeconds: number; name: string; secure: boolean; value: string }): string[];
export function clearCookieHeaders(input: { domain: string; name: string; secure: boolean }): string[];
```

- Attributes: `HttpOnly; Path=/; SameSite=Lax`, `Secure` in production, `Domain=<domain>` when the domain is not empty. `Max-Age`: session 604800, guest 2592000.
- Migration on read: when a middleware reads a legacy cookie, it appends headers that set the new cookie and clear the legacy one (legacy clear has no `Domain`).

- [ ] **Step 1: Write the failing tests:**

```ts
test("the new cookie wins over the legacy one", () => {
  assert.deepEqual(readSessionToken("nexload_session=old; nexload_sid=new"), { legacy: false, token: "new" });
  assert.deepEqual(readSessionToken("nexload_session=old"), { legacy: true, token: "old" });
  assert.equal(readSessionToken("other=1"), null);
  assert.equal(readSessionToken(null), null);
});
test("a production session cookie carries the domain and Secure", () => {
  assert.deepEqual(setCookieHeaders({ domain: "kolahatbox.ir", maxAgeSeconds: 604_800, name: "nexload_sid", secure: true, value: "t" }),
    ["nexload_sid=t; Max-Age=604800; Path=/; Domain=kolahatbox.ir; HttpOnly; Secure; SameSite=Lax"]);
});
test("a local cookie has no domain and no Secure", () => {
  assert.deepEqual(setCookieHeaders({ domain: "", maxAgeSeconds: 60, name: "nexload_gid", secure: false, value: "g" }),
    ["nexload_gid=g; Max-Age=60; Path=/; HttpOnly; SameSite=Lax"]);
});
test("clearing a cookie sets Max-Age=0 with the same scope", () => {
  assert.deepEqual(clearCookieHeaders({ domain: "kolahatbox.ir", name: "nexload_sid", secure: true }),
    ["nexload_sid=; Max-Age=0; Path=/; Domain=kolahatbox.ir; HttpOnly; Secure; SameSite=Lax"]);
});
```

- [ ] **Step 2: Run.** FAIL. **Step 3: Implement** and use the functions in `rpc.ts` through `context.resHeaders.append("set-cookie", value)`. **Step 4: Run** and `pnpm --filter api check-types`. PASS.
- [ ] **Step 5: Write the decision record:** why the cookie has a domain (M-2, W-D1), the new names, the legacy fallback, and that the storefront server forwards the cookie to `apps/api` and never verifies it itself. Add the edge "Web server → API (personalized reads, the cookie is forwarded)" to `SERVICE-BOUNDARIES.md`.
- [ ] **Step 6: Commit.** `feat(api): issue domain session cookies and migrate the legacy names`

### Task P07-T5: Name editing

**Files:**
- Modify: `packages/contracts/src/api/index.ts` (`customers`), `packages/contracts/src/api/client.ts`, `apps/api/src/rpc.ts`
- Create: `apps/web/src/modules/profile/_profile-name-form.tsx`; modify `apps/web/src/modules/profile/profile-overview.tsx`

**Interfaces:**
- API route `customers.updateProfile`: `PATCH /customers/profile`, same input and output as `customers.completeProfile`. The handler calls the existing CMS operation `customers.completeProfile` and re-issues the session with the new display name. No new CMS operation.
- The form: two fields (نام، نام خانوادگی), each 1 to 100 characters after trim, a submit button, a success message «نام شما به‌روز شد.» in a `role="status"` element.

- [ ] **Step 1:** Add the route and the handler. `pnpm check-types`.
- [ ] **Step 2:** Build the form and place it in the profile overview.
- [ ] **Step 3: Verify** in the preview: change the name, reload, the header shows the new name.
- [ ] **Step 4: Run the phase gate. Commit.** `feat(profile): let the customer edit the name`

---

## Phase 08 — SMS

**Items:** NOT-1, NOT-2, SMS-1 to SMS-4, D-6 to D-11 (spec U-7). **Depends on:** 06.
**Approvals:** database schema (global `sms-settings`; delivery fields `templateKey`, `tokens`, `providerStatus`, optional `notification`, status `uncertain`; notification `routeKey`, type rename `payment-late-confirmed → payment-not-accepted`, new type `refund-issued`); service contract (`auth.requestOtp` output without the code; outbox event types); public contract (error `SMS_DELIVERY_FAILED`; `routeKey` on notifications); environment (`COMMERCE_SMS_*`, `OTP_DELIVERY_*` removed; `SMS_SETTINGS_ENCRYPTION_KEY`, `COMMERCE_SMS_API_KEY` added).
**Skills:** `logger`, `persian`, `payload-schema-use`, `payload-collection-design`, `payload-hooks`, `payload-operations-server`, `nexload-way`, `ts-pattern`, `zod`, `tdd`.

**Refinement of spec U-7 (retry rule):** a send result is one of `sent`, `refused` (the provider answered with an error code; final, no retry: the codes are configuration errors), `unreachable` (no response was received because the connection failed, or the provider answered 5xx; retried by the existing retry policy) and `uncertain` (timeout or stale claim; final, never sent again).

### Task P08-T1: Read the provider documentation

**Files:** Create `docs/operations/SMS.md`.

- [ ] **Step 1:** Read the Kavenegar documentation for `verify/lookup` and `account/info`. Record: the request parameters, the token rules (which tokens may hold spaces, and how many), the response shape and the field that holds the message id, the error codes, whether a client idempotency key (`localid`) exists for `verify/lookup`, and the accepted forms of `receptor`.
- [ ] **Step 2:** Set the constants of P08-T3 from the documentation: `TOKEN10_MAX_SPACES` and `TOKEN20_MAX_SPACES`. The plan's defaults are 4 and 8. If `verify/lookup` accepts an idempotency key, STOP and report: the retry rule can then be relaxed.
- [ ] **Step 3: Commit.** `docs: record the SMS provider contract`

### Task P08-T2: Provider client

**Files:**
- Create: `apps/cms/src/modules/sms/kavenegar-client.ts`, `kavenegar-client.test.ts`

**Interfaces:**
- Produces:

```ts
export type SmsTokens = { token: string; token10?: string; token2?: string; token20?: string; token3?: string };
export type SmsSendResult =
  | { kind: "sent"; messageId: string }
  | { code: number; kind: "refused" }
  | { kind: "unreachable" }
  | { kind: "uncertain" };
export function buildLookupRequest(input: { apiKey: string; baseUrl?: string; receptor: string; template: string; tokens: SmsTokens }): { body: URLSearchParams; url: string }; // pure; baseUrl default "https://api.kavenegar.com"
export function interpretLookupResponse(httpStatus: number, json: unknown): SmsSendResult; // pure
export function sendLookup(input: { apiKey: string; receptor: string; template: string; tokens: SmsTokens }, fetchImplementation?: typeof fetch): Promise<SmsSendResult>;
export function fetchCredit(apiKey: string, fetchImplementation?: typeof fetch): Promise<number | null>;
```

- `sendLookup` and `fetchCredit` read the base URL from the env variable `COMMERCE_SMS_BASE_URL` (default `https://api.kavenegar.com`; added to the CMS env schema in this task). It exists so that a local fake provider can be used in P08-T7.
- `receptor` is converted with `normalizeIranMobile` from `@nexload-sdk/persian/mobile` to `09XXXXXXXXX`; an invalid number throws `Error("SMS_RECEPTOR_INVALID")`. Timeout 5,000 ms. The URL holds the key: it is never logged. Logs: one `info` per send with `event: "sms.provider.responded"`, `provider: "kavenegar"`, `outcome`, `durationMs`, `template`; no receptor, no token.

- [ ] **Step 1: Write the failing tests:** `buildLookupRequest` with receptor `+989123456789`, template `otp-login`, tokens `{ token: "123456" }` → url `https://api.kavenegar.com/v1/KEY/verify/lookup.json`, body `receptor=09123456789&template=otp-login&token=123456`; `interpretLookupResponse(200, { return: { status: 200 }, entries: [{ messageid: 987 }] })` → `{ kind: "sent", messageId: "987" }`; `(418, { return: { status: 418 } })` → `{ code: 418, kind: "refused" }`; `(502, null)` → `unreachable`; `(200, "garbage")` → `uncertain`; `sendLookup` with a fetch that rejects with a `TypeError` → `unreachable`; with a fetch that rejects with a `TimeoutError` → `uncertain`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS.
- [ ] **Step 5: Commit.** `feat(sms): add the Kavenegar lookup client`

### Task P08-T3: Template keys and tokens

**Files:**
- Create: `packages/schema/src/notifications/sms-template.ts`, `apps/cms/src/modules/sms/sms-tokens.ts`, `sms-tokens.test.ts`
- Modify: `packages/schema/src/index.ts`

**Interfaces:**
- Produces in `packages/schema`: `SMS_TEMPLATE_KEYS = ["otp", "order-placed", "payment-confirmed", "order-processing", "order-shipped", "order-delivered", "order-cancelled", "order-expired", "payment-not-accepted", "refund-issued", "admin-new-order", "admin-order-cancelled", "admin-refund-required", "admin-low-stock", "admin-sms-failing", "admin-new-inquiry"] as const`, `type SmsTemplateKey`, `smsTemplateKeySchema`.
- Produces in the CMS:

```ts
export const TOKEN10_MAX_SPACES = 4;
export const TOKEN20_MAX_SPACES = 8;
export function sanitizeToken(value: string, kind: "plain" | "spaced10" | "spaced20"): string;
export type SmsTokenData =
  | { code: string; key: "otp" }
  | { key: "order-placed" | "payment-confirmed" | "order-processing" | "order-delivered" | "order-cancelled" | "order-expired" | "payment-not-accepted" | "admin-order-cancelled"; orderNumber: string }
  | { carrier: string; key: "order-shipped"; orderNumber: string; trackingCode: string | null }
  | { amount: number; key: "refund-issued" | "admin-new-order" | "admin-refund-required"; orderNumber: string }
  | { key: "admin-low-stock"; productName: string; quantity: number }
  | { failedCount: number; key: "admin-sms-failing" }
  | { key: "admin-new-inquiry"; senderName: string };
export function buildSmsTokens(data: SmsTokenData): SmsTokens;
```

- `sanitizeToken`: `plain` replaces every run of whitespace with one zero-width non-joiner (U+200C) and trims; the spaced kinds collapse whitespace to single spaces, trim, and cut the text after the allowed number of spaces; every kind cuts at 60 characters. Token mapping follows backlog SMS-3 and SMS-4: `token` is the order number or the code; `token2` is the tracking code (`-` when `null`) or the amount; `token10` is the carrier, the product name or the sender name. Amounts are formatted with `formatNumber` from `@nexload-sdk/persian/digits` (Persian digits, grouping).

- [ ] **Step 1: Write the failing tests** (Review Focus 3):

```ts
test("a plain token never holds a space or a line break", () => {
  assert.equal(sanitizeToken(" پست  پیشتاز\n", "plain"), "پست‌پیشتاز");
  assert.equal(/\s/u.test(sanitizeToken("NX 0000 1001", "plain")), false);
});
test("token10 keeps at most 4 spaces", () => {
  assert.equal(sanitizeToken("کلاه نقاب دار مشکی سایز بزرگ مردانه", "spaced10"), "کلاه نقاب دار مشکی سایز");
});
test("the shipped message carries number, tracking code and carrier", () => {
  assert.deepEqual(buildSmsTokens({ carrier: "پست پیشتاز", key: "order-shipped", orderNumber: "NX-00001001", trackingCode: "12 34" }),
    { token: "NX-00001001", token10: "پست پیشتاز", token2: "12‌34" });
});
test("a shipped order without a tracking code sends a dash", () => { /* token2 === "-" */ });
test("an amount is sent in Persian digits with grouping and no space", () => {
  assert.deepEqual(buildSmsTokens({ amount: 1_250_000, key: "admin-new-order", orderNumber: "NX-00001001" }), { token: "NX-00001001", token2: "۱٬۲۵۰٬۰۰۰" });
});
test("the login code is the only token of the otp template", () => { /* { token: "123456" } */ });
```

- [ ] **Step 2: Run.** FAIL. **Step 3: Implement** with `match(data).with({ key: … })…exhaustive()`. **Step 4: Run.** PASS.
- [ ] **Step 5: Commit.** `feat(sms): add template keys and token builders`

### Task P08-T4: SMS settings global with an encrypted key

**Files:**
- Create: `packages/schema/src/settings/sms-settings.entity.ts`, `apps/cms/src/modules/sms/secret-box.ts`, `secret-box.test.ts`, `apps/cms/src/modules/sms/sms-settings.global.ts`, `apps/cms/src/modules/sms/sms-settings.ts`, `sms-settings.test.ts`
- Modify: `apps/cms/src/lib/env.ts`, `apps/cms/.env.example`, `.env.example`, `docker-compose.prod.yml`, `apps/cms/src/payload.config.ts`, `apps/cms/src/modules/admin-localization.ts`; migration `sms_settings`

**Interfaces:**
- Env: `SMS_SETTINGS_ENCRYPTION_KEY` (`secretSchema(enforce)`), `COMMERCE_SMS_API_KEY` (default `""`). Removed in P08-T8: `COMMERCE_SMS_ENABLED`, `COMMERCE_SMS_DELIVERY_URL`, `COMMERCE_SMS_DELIVERY_AUTHORIZATION`.
- Entity `smsSettingsEntity` fields: `enabled` (boolean, default `false`, label «ارسال پیامک فعال است»); `apiKey` (text, nullable, label «کلید ارائه‌دهنده (کاوه‌نگار)»); `adminPhones` (array of `{ phone: iranianMobileField({ required: true }) }`, max 10 rows); `dailyLimitPerPhone` (integer 1..100, default `10`); `events` (group with one sub-group per key of `SMS_TEMPLATE_KEYS`, sub-group name is the key in camelCase, each `{ enabled: boolean default false; templateName: ltrTextField nullable max 60 }`).
- Global `sms-settings`: label «تنظیمات پیامک», group «مدیریت», `access: { read: adminOnly, update: adminOnly }`. No revalidation hooks (it is not storefront data).
- Secret box (AES-256-GCM, key = SHA-256 of the key material, random 12-byte IV):

```ts
export function sealSecret(plain: string, keyMaterial: string): string;          // "v1.<iv>.<tag>.<ciphertext>", base64url parts
export function openSecret(sealed: string, keyMaterial: string): string | null;   // null on any failure
export function maskSecret(plain: string): string;                                // "••••" + last 4 characters; "••••" when shorter than 8
export function isMaskedSecret(value: string): boolean;
```

- Field hooks on `apiKey`: `beforeChange` keeps the stored value when the incoming value is empty, `undefined` or `isMaskedSecret`, else stores `sealSecret(value)`; `afterRead` returns the sealed value when `req.context.smsInternal === true`, else `maskSecret(opened)` or `null`.
- Reader:

```ts
export type SmsRuntimeSettings = { adminPhones: string[]; apiKey: string | null; dailyLimitPerPhone: number; enabled: boolean;
  events: Record<SmsTemplateKey, { enabled: boolean; templateName: string | null }> };
export function readSmsSettings(req: PayloadRequest): Promise<SmsRuntimeSettings>; // context smsInternal; falls back to COMMERCE_SMS_API_KEY; logs error "sms.settings.key_unreadable" when a stored key cannot be opened
export type SmsSendPlan = { apiKey: string; send: true; template: string } | { reason: "disabled" | "event-off" | "no-key" | "no-template"; send: false };
export function resolveSmsSend(settings: SmsRuntimeSettings, key: SmsTemplateKey): SmsSendPlan; // pure
```

- [ ] **Step 1: Write the failing tests:** seal then open returns the plain text; two seals of the same text differ; a changed character in the sealed text opens as `null`; a wrong key opens as `null`; `maskSecret("abcdefgh1234") === "••••1234"`; `isMaskedSecret("••••1234") === true`, `isMaskedSecret("abcd") === false`; `resolveSmsSend` returns `disabled`, `event-off`, `no-template`, `no-key` and the success object for five literal settings objects, in that precedence.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement,** register the global, run the fixed schema sequence. **Step 4: Run.** PASS.
- [ ] **Step 5: Verify by hand** in the admin panel: save a key, reload; the field shows `••••` and the last 4 characters; saving the form again without a change keeps the key (`readSmsSettings` in a `pnpm payload run` script returns the same key).
- [ ] **Step 6: Commit.** `feat(sms): add the SMS settings global with a write-only provider key`

### Task P08-T5: The login code is sent by the CMS

**Files:**
- Create: `apps/cms/src/modules/sms/send-sms.ts`
- Modify: `apps/cms/src/modules/auth/auth.operations.ts` (`requestOtp`), `packages/contracts/src/cms/index.ts` (`auth.requestOtp`), `packages/contracts/src/api/index.ts` (errors), `apps/api/src/rpc.ts` (`requestOtp`, `requestPasswordReset`), `apps/api/src/lib/env.ts`
- Delete: `apps/api/src/modules/auth/otp-delivery.ts`, `otp-delivery.test.ts`
- Create: `apps/cms/src/modules/auth/request-otp.test.ts`

**Interfaces:**
- Produces: `sendTemplateSms(req: PayloadRequest, input: { data: SmsTokenData; recipient: string }): Promise<SmsSendResult | { kind: "skipped"; reason: "disabled" | "event-off" | "no-key" | "no-template" }>` (reads the settings, resolves the plan, builds the tokens, calls `sendLookup`).
- Produces (pure): `otpDeliveryOutcome(result: Awaited<ReturnType<typeof sendTemplateSms>>, nodeEnv: string): "sent" | "failed" | "skipped"`: `sent` → `sent`; `skipped` → `skipped` outside production and `failed` in production; everything else → `failed`.
- `auth.requestOtp` output becomes `{ challengeToken: string; delivery: "sent" | "failed" | "skipped"; expiresAt: string }`. `deliveryCode` and `phone` are removed from the contract.
- Handler order: normalize the phone → the 60-second limit → the daily limit (challenges of this phone in the last 24 hours `>= dailyLimitPerPhone` → `RATE_LIMITED`) → create the challenge → `sendTemplateSms({ data: { code, key: "otp" }, recipient: phone })` → on `failed` delete the challenge → answer. The code never leaves this function and is never logged.
- API: on `delivery === "failed"` throw the new contract error `SMS_DELIVERY_FAILED` (message «ارسال پیامک ممکن نشد. کمی بعد دوباره تلاش کنید.»). `OTP_DELIVERY_URL` and `OTP_DELIVERY_AUTHORIZATION` leave the env schema, both `.env.example` files and the compose file.

- [ ] **Step 1: Write the failing tests** for `otpDeliveryOutcome`: `{ kind: "sent", messageId: "1" }` → `sent`; `{ kind: "skipped", reason: "disabled" }` with `development` → `skipped`, with `production` → `failed`; `refused`, `unreachable`, `uncertain` → `failed`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** `rg "deliveryCode|deliverOtp|OTP_DELIVERY" apps packages docker-compose.prod.yml .env.example` must print nothing.
- [ ] **Step 4: Run** tests and `pnpm check-types`. PASS.
- [ ] **Step 5: Commit.** `feat(auth): send the login code from the CMS and stop returning it`

### Task P08-T6: Self-describing deliveries and one event-to-message map

**Files:**
- Modify: `packages/schema/src/notifications/notification.entity.ts`, `notification-delivery.entity.ts`, `notification-delivery-retry.ts`; `packages/contracts/src/cms/index.ts` (outbox schemas, `notificationProjectionSchema`)
- Rewrite: `apps/cms/src/modules/notifications/notification-projector.ts` and its test
- Modify: `apps/cms/src/jobs/notification-projector.task.ts`, `apps/cms/src/modules/payments/payment.operations.ts` (reject and incident branches), `apps/cms/src/modules/inquiries/inquiry.operations.ts`
- Create: migration `sms_deliveries`

**Interfaces:**
- Notification: `type` values rename `payment-late-confirmed` → `payment-not-accepted` and add `refund-issued`; new field `routeKey` (select `order-detail`, nullable). The migration renames the enum value in place: `ALTER TYPE "public"."enum_notifications_type" RENAME VALUE 'payment-late-confirmed' TO 'payment-not-accepted'` (edit the generated SQL; do not drop and recreate the type).
- Delivery: `notification` becomes nullable; new `templateKey` (select of `SMS_TEMPLATE_KEYS`, nullable for old rows), `tokens` (json, `Record<string, string>`), `providerStatus` (text, nullable, max 60); `status` gains `uncertain`; `provider` default `"kavenegar"`.
- Retry policy: `planNotificationDeliveryRetry` returns `{ disposition: "uncertain" }` for `failure: "stale-claim"`.
- Outbox contract: remove `payment.late-confirmed`; add `payment.rejected` (`{ orderId, reason }`), `inquiry.submitted` (`{ inquiryId }`); `refund.opened` and `refund.settled` move into `notificationOutboxEventSchema`.
- Producers: `prepareVerification` writes `payment.rejected` on a refusal; the incident branch stops writing `payment.late-confirmed`; both inquiry handlers write `inquiry.submitted` in the same transaction as the inquiry.
- Projector (pure):

```ts
export type EventContext = {
  adminPhones: string[];
  inquiry?: { fullName: string };
  order?: { carrier: string; customerId: number; customerPhone: string; finalAmount: number; id: number; number: string; trackingCode: string | null; wasPaid: boolean };
  refund?: { amount: number };
};
export type PlannedMessage =
  | { audience: "customer"; customerId: number; notificationType: NotificationType; orderId: number; recipient: string; sms: SmsTokenData }
  | { audience: "admin"; recipient: string; sms: SmsTokenData };
export function planEventMessages(event: NotificationOutboxEvent, context: EventContext): PlannedMessage[];
export function notificationCopy(type: NotificationType, order: { id: number; number: string }): { actionUrl: string; body: string; routeKey: "order-detail"; title: string };
```

- Map:

| Event | Customer message | Admin message (one per admin phone) |
| --- | --- | --- |
| `order.placed` | `order-placed` | — |
| `payment.verified` with `succeeded` | `payment-confirmed` | `admin-new-order` |
| `payment.verified` without `succeeded` | — | — |
| `order.processing`, `order.delivered`, `order.expired` | same key | — |
| `order.shipped` | `order-shipped` | — |
| `order.cancelled` | `order-cancelled` | `admin-order-cancelled` when `wasPaid` |
| `payment.rejected` | `payment-not-accepted` | — |
| `refund.opened` | — | `admin-refund-required` |
| `refund.settled` | `refund-issued` | — |
| `inquiry.submitted` | — | `admin-new-inquiry` |

- `notificationCopy`: `actionUrl` is `/profile/orders/<id>` (NOT-1); the body ends with «شماره سفارش: <number>» and uses the order number (M-8). New copy: `payment-not-accepted` → title «پرداخت ثبت نشد», body «پرداخت این سفارش ثبت نشد. مبلغ به‌صورت خودکار به حساب شما برمی‌گردد.»; `refund-issued` → title «بازگشت وجه انجام شد», body «مبلغ بازگشتی این سفارش به حساب شما واریز شد.»
- The projector task builds the context (order, customer, `readSmsSettings`), then for each planned message: creates the notification for a customer message (as today, `eventKey: outbox:<id>`), and creates a delivery only when `resolveSmsSend(settings, key).send` is `true`. Idempotency keys: `outbox:<id>:sms:customer` and `outbox:<id>:sms:admin:<phone>`.
- `notificationProjectionSchema` gains `routeKey`.

- [ ] **Step 1: Rewrite the projector test** with literal expectations: one test per row of the map; `order.cancelled` with `wasPaid: false` yields only the customer message; two admin phones yield two admin messages; `notificationCopy("order-placed", { id: 42, number: "NX-00001001" })` returns exactly `{ actionUrl: "/profile/orders/42", body: "سفارش شما با موفقیت ثبت شد. شماره سفارش: NX-00001001", routeKey: "order-detail", title: "سفارش ثبت شد" }`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement** and run the fixed schema sequence. **Step 4: Run** all CMS tests. PASS.
- [ ] **Step 5: Commit.** `feat(notifications): map every domain event to its customer and admin messages`

### Task P08-T7: Delivery job, failing alert, admin tools

**Files:**
- Rewrite: `apps/cms/src/jobs/sms-delivery.task.ts`; delete `apps/cms/src/jobs/sms-delivery.ts`
- Create: `apps/cms/src/modules/sms/sms-delivery-outcome.ts`, `sms-delivery-outcome.test.ts`, `apps/cms/src/modules/sms/sms.operations.ts`
- Create: `apps/cms/src/components/payload/sms-settings/sms-test-send.tsx`, `sms-credit.tsx`
- Modify: `packages/contracts/src/cms/index.ts` (`sms`), `apps/cms/src/modules/operations.ts`, `operations.access.ts`, `sms-settings.global.ts`

**Interfaces:**
- Produces (pure): `deliveryOutcome(result: SmsSendResult | { kind: "skipped"; reason: string }): { lastError: string | null; next: "sent" | "failed" | "uncertain" | "retry"; providerStatus: string | null }`. `sent` → `sent`; `refused` → `failed` with `SMS_PROVIDER_REFUSED_<code>`; `unreachable` → `retry` with `SMS_PROVIDER_UNREACHABLE`; `uncertain` → `uncertain` with `SMS_DELIVERY_UNCERTAIN`; `skipped` → `failed` with `SMS_SKIPPED_<REASON>`.
- Job: claim as today; for each delivery read `templateKey`, `tokens`, `recipient`; a row without `templateKey` (created before this phase) is marked `failed` with `SMS_LEGACY_DELIVERY`. Daily limit: when the recipient has `>= dailyLimitPerPhone` `sent` deliveries in the last 24 hours, mark `failed` with `SMS_DAILY_LIMIT`; admin phones are exempt.
- Failing alert: after the loop, count deliveries with `status IN ('failed', 'uncertain')`, `templateKey <> 'admin-sms-failing'` and `updated_at > now() - interval '15 minutes'`. When the count is `>= 5`, create one `admin-sms-failing` delivery per admin phone with the idempotency key `sms-failing:<floor(now / 900000)>:<phone>`. Constants `SMS_FAILING_THRESHOLD = 5` and `SMS_FAILING_WINDOW_MS = 900_000` stay in code.
- Operations (admin only): `sms.sendTest({ phone }) → { result: "sent" | "refused" | "unreachable" | "uncertain" | "skipped" }` sends the `admin-sms-failing` template with `failedCount: 0`; `sms.getCredit() → { credit: number | null }`.
- Admin components (Client Components, loaded through `ui` fields in the global): a phone field with a «ارسال پیامک آزمایشی» button and a status line; a read-only «اعتبار باقی‌مانده» line with a refresh button. Both call the operations with `createOperationsClient` from `@nexload-sdk/payload-operations/client` (`baseURL: window.location.origin + "/api"`, `basePath: "/commerce"`).

- [ ] **Step 1: Write the failing tests** for `deliveryOutcome`, one per kind, literal expectations.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement** the job, the operations and the components; `pnpm --filter cms generate:importmap`. **Step 4: Run** tests, `pnpm check-types`. PASS.
- [ ] **Step 5: Verify** with a fake provider: start a local HTTP server that answers the lookup path with `{ "return": { "status": 200 }, "entries": [{ "messageid": 1 }] }`, set `COMMERCE_SMS_BASE_URL` to it, place an order from the seed data, run the two jobs with `pnpm payload jobs:run`, and read the delivery row: `status: "sent"`, `providerReference: "1"`.
- [ ] **Step 6: Commit.** `feat(sms): deliver queued SMS through the provider client`

### Task P08-T8: Remove the old variables and update the contracts of the repository

**Files:**
- Modify: `apps/cms/src/lib/env.ts`, `apps/cms/.env.example`, `.env.example`, `docker-compose.prod.yml`, `AGENTS.md`, `docs/architecture/SERVICE-BOUNDARIES.md`, `docs/architecture/PROJECT-KNOWLEDGE-BASE.md`, `docs/operations/SMS.md`

- [ ] **Step 1:** Remove `COMMERCE_SMS_ENABLED`, `COMMERCE_SMS_DELIVERY_URL`, `COMMERCE_SMS_DELIVERY_AUTHORIZATION`. `rg "COMMERCE_SMS_(ENABLED|DELIVERY)" .` must print nothing outside this plan and the specification.
- [ ] **Step 2:** In `AGENTS.md` section 4 change the `apps/api` line to: "It owns sessions, public mutation APIs, abuse protection and payment gateways. It sends no SMS." and add to the `apps/cms` line: "It owns every SMS, the login code included." Make the same change in `SERVICE-BOUNDARIES.md` ("Current product boundaries").
- [ ] **Step 3:** Write into `docs/operations/SMS.md`: the two paths (direct login code, queued events), the settings, the retry rule, the template list with tokens (copy the two tables of backlog SMS-3 and SMS-4), and the steps to create the templates at the provider.
- [ ] **Step 4: Run the phase gate. Commit.** `docs: record that the CMS owns every SMS`

---

## Phase 09 — Shipping and tax

**Items:** SHIP-1, SHIP-2, SHIP-3, F-7 in checkout, POL-5 in use, W-D9 (spec U-11). **Depends on:** 04, 08.
**Approvals:** database schema (shipping method fields; order fields `trackingCode`, `shippedAt`, `deliveredAt`, `taxAmount`, `taxSnapshot`; three snapshot fields); service contract (`checkout.preview` input and output, `orders.transition` input, `orders.setTrackingCode`); public contract (`POST /checkout/preview`).
**Skills:** `payload-schema-use`, `payload-fields-money`, `payload-collection-design`, `payload-operations-server`, `persian`, `ts-pattern`, `zod`, `tdd`.

### Task P09-T1: Schema wave

**Files:**
- Modify: `packages/schema/src/checkout/shipping-method.entity.ts`, `packages/schema/src/orders/order.entity.ts`, `apps/cms/src/seed/commerce.ts`; migration `shipping_and_tax`

**Interfaces:**
- Shipping method gains: `provider` (select `post`, `tipax`, `courier`, `freight`, `pickup`, `other`; required; default `other`; labels «پست», «تیپاکس», «پیک», «باربری», «تحویل حضوری», «سایر»); `description` (textarea, max 300, nullable); `paymentMode` (select `prepaid`, `pay-on-delivery`; default `prepaid`); `trackingUrlTemplate` (`ltrTextField`, nullable, max 500; a Zod refinement requires `https://` at the start and the literal `{code}` once); `provinces` (select many; options are the codes and Persian names of `IRAN_PROVINCES` from `@nexload-sdk/persian/geo`; empty means everywhere); `minimumOrderAmount`, `maximumOrderAmount` (`canonicalMoney`, nullable); `minimumItemCount` (integer, minimum 1, nullable).
- `shippingMethodSnapshotFields` gains `provider`, `paymentMode` (both nullable for old orders), `trackingUrlTemplate` (nullable).
- Order gains: `trackingCode` (`ltrTextField`, nullable, max 64, indexed), `shippedAt`, `deliveredAt` (`canonicalJalaliDate`, nullable), `taxAmount` (`canonicalMoney`, default 0), `taxSnapshot` (group, nullable: `rateBasisPoints` integer, `pricesIncludeTax` boolean).
- Seed (only codes that do not exist yet; `active: false`, `price: 0`, so the admin prices and enables them): `post` «پست پیشتاز» provider `post`; `tipax` «تیپاکس» provider `tipax`; `courier` «پیک (داخل شهر)» provider `courier`; `freight` «باربری» provider `freight`, `paymentMode: "pay-on-delivery"`; `pickup` «تحویل حضوری» provider `pickup`. Existing seeded methods get a `provider` that matches their title.

- [ ] **Step 1:** Edit and run the fixed schema sequence. **Step 2:** `pnpm --filter cms check-types`. **Step 3: Commit.** `feat(schema): extend shipping methods and add tracking and tax fields to orders`

### Task P09-T2: Shipping rules (pure)

**Files:**
- Create: `apps/cms/src/modules/checkout/shipping-policy.ts`, `shipping-policy.test.ts`

**Interfaces:**
- Produces:

```ts
export type ShippingRule = { active: boolean; freeAbove: number | null; id: number; maximumOrderAmount: number | null; minimumItemCount: number | null;
  minimumOrderAmount: number | null; paymentMode: "prepaid" | "pay-on-delivery"; price: number; provinces: string[]; sortOrder: number };
export type ShippingContext = { discountedSubtotal: number; globalFreeThreshold: number | null; itemCount: number; provinceCode: string | null };
export function resolveProvinceCode(text: string): string | null;                         // normalizePersianText, then findProvince
export function availableShippingMethods<T extends ShippingRule>(methods: T[], context: ShippingContext): T[]; // active, matching, sorted by sortOrder then id
export function shippingCost(method: ShippingRule, context: ShippingContext): number;
export function freeShippingGap(method: ShippingRule, context: ShippingContext): number | null;
export function trackingUrl(template: string | null, code: string | null): string | null; // replaces {code} with encodeURIComponent(code)
```

- A method matches when: `provinces` is empty or holds `provinceCode`; `discountedSubtotal` is within the optional minimum and maximum (inclusive); `itemCount >= minimumItemCount` when set. `itemCount` is the sum of line quantities. Cost: 0 for `pay-on-delivery`; else 0 when `discountedSubtotal >= (method.freeAbove ?? globalFreeThreshold)` and that threshold is not `null`; else `price`. Gap: `null` for `pay-on-delivery` or no threshold; else `max(0, threshold - discountedSubtotal)`.

- [ ] **Step 1: Write the failing tests** (Review Focus 4):

```ts
test("a province typed with Arabic letters and double spaces resolves to the same code", () => {
  const code = resolveProvinceCode("آذربایجان شرقی");
  assert.notEqual(code, null);
  assert.equal(resolveProvinceCode(" آذربايجان  شرقي "), code);
  assert.equal(resolveProvinceCode("ناکجا"), null);
});
test("a method limited to a province is offered there and nowhere else", () => { /* provinces: [code] */ });
test("an unresolved province keeps only methods without a province list", () => {});
test("amount and item-count limits are inclusive", () => { /* min 100_000, max 500_000, minimumItemCount 12 */ });
test("pay-on-delivery adds nothing to the order", () => { /* price 80_000 → 0 */ });
test("the method threshold overrides the global one", () => {
  const context = { discountedSubtotal: 900_000, globalFreeThreshold: 500_000, itemCount: 1, provinceCode: null };
  assert.equal(shippingCost({ ...rule, freeAbove: 1_000_000, price: 60_000 }, context), 60_000);
  assert.equal(shippingCost({ ...rule, freeAbove: null, price: 60_000 }, context), 0);
  assert.equal(freeShippingGap({ ...rule, freeAbove: 1_000_000 }, context), 100_000);
});
test("a tracking link encodes the code", () => {
  assert.equal(trackingUrl("https://tracking.post.ir/?id={code}", "12 34"), "https://tracking.post.ir/?id=12%2034");
  assert.equal(trackingUrl(null, "1"), null);
  assert.equal(trackingUrl("https://x/{code}", null), null);
});
```

- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS. **Step 5: Commit.** `feat(checkout): add the shipping rules`

### Task P09-T3: Tax rules (pure)

**Files:**
- Create: `apps/cms/src/modules/checkout/tax-policy.ts`, `tax-policy.test.ts`; modify `docs/architecture/CURRENCY-AND-PRICING.md`

**Interfaces:**
- Produces: `computeTax(input: { discountedSubtotal: number; tax: { enabled: boolean; pricesIncludeTax: boolean; rateBasisPoints: number } }): { addedToTotal: number; taxAmount: number }`.
- Exclusive: `taxAmount = roundHalfUp(discountedSubtotal * rate / 10000)`, `addedToTotal = taxAmount`. Inclusive: `taxAmount = roundHalfUp(discountedSubtotal * rate / (10000 + rate))`, `addedToTotal = 0`. Disabled or rate 0: both 0. Integer arithmetic only (`Math.floor((numerator * 2 + denominator) / (denominator * 2))`). Shipping is not taxed.

- [ ] **Step 1: Write the failing tests:** disabled → `{ addedToTotal: 0, taxAmount: 0 }`; exclusive 10% of 1,250,005 → `125_001` added; exclusive 10% of 1,250,004 → `125_000`; inclusive 10% of 1,100,000 → `{ addedToTotal: 0, taxAmount: 100_000 }`; rate 0 enabled → zeros.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS.
- [ ] **Step 5:** Add a section "Tax (VAT)" to `CURRENCY-AND-PRICING.md`: the settings, the two modes, the tax base (discounted goods, no shipping), the rounding rule, and that the order stores `taxAmount` and `taxSnapshot`. **Commit.** `feat(checkout): add the tax rules`

### Task P09-T4: Checkout uses the rules; one preview call

**Files:**
- Modify: `packages/contracts/src/cms/index.ts` (`checkoutPreviewSchema`, `checkout.preview`), `packages/contracts/src/api/index.ts`, `apps/cms/src/modules/checkout/checkout.operations.ts`, `apps/cms/src/modules/checkout/checkout-errors.ts`
- Create: `apps/cms/src/modules/checkout/checkout-shipping.integration.test.ts`

**Interfaces:**
- `checkout.preview` input: `addressId` becomes optional. When absent, the customer's default address is used, else the newest address.
- `checkoutPreviewSchema` becomes:

```ts
z.object({
  addresses: z.array(addressProjectionSchema),
  availableShippingMethods: z.array(z.object({
    deliveryEstimate: z.string(), description: z.string().nullable(), freeShippingGap: money.nullable(), id: shippingMethodEntity.idSchema,
    paymentMode: z.enum(["prepaid", "pay-on-delivery"]), price: money, provider: z.enum(["post", "tipax", "courier", "freight", "pickup", "other"]), title: z.string(),
  })),
  discountAmount: money, discountedSubtotal: money, discountResult: discountEvaluationResultSchema, finalAmount: money,
  selectedAddressId: addressEntity.idSchema.nullable(), selectedShippingMethodId: shippingMethodEntity.idSchema.nullable(),
  shippingAmount: money, subtotal: money, taxAmount: money, taxIncludedInPrices: z.boolean(),
})
```

- With no address: `addresses: []`, both selected ids `null`, no methods, `shippingAmount: 0`, totals from the cart. This is a normal answer, not an error.
- `resolveCheckout` reads `readStoreSettings` and `readCommercePolicy` once, filters with `availableShippingMethods`, and throws `Error("SHIPPING_METHOD_UNAVAILABLE")` (a conflict code) when the requested method is not in the filtered list. `finalAmount = discountedSubtotal + shippingAmount + addedToTotal`.
- `placeOrder` stores `taxAmount`, `taxSnapshot`, and the three new snapshot fields.

- [ ] **Step 1: Write the failing integration tests:** (a) a method limited to another province is not offered and `placeOrder` with its id answers 409; (b) `pay-on-delivery` yields `shippingAmount: 0` on the order and `paymentMode: "pay-on-delivery"` in the snapshot; (c) with tax enabled, exclusive, 10%: the order's `taxAmount` and `finalAmount` equal the literal values computed from the seeded cart; (d) preview without `addressId` selects the default address; (e) preview for a customer without an address answers 200 with empty lists.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS.
- [ ] **Step 5: Commit.** `feat(checkout): compute shipping and tax on the server and answer the first state in one call`

### Task P09-T5: Tracking code and shipment message

**Files:**
- Modify: `packages/contracts/src/cms/index.ts` (`orders.transition`, new `orders.setTrackingCode`), `apps/cms/src/modules/orders/order-transitions.ts`, `order.operations.ts`, `operations.access.ts`, `apps/cms/src/jobs/notification-projector.task.ts`

**Interfaces:**
- `orders.transition` input gains `trackingCode: z.string().trim().min(3).max(64).regex(/^[A-Za-z0-9-]+$/u).optional()`.
- `applyOrderTransition` reads `shippingMethodSnapshot.provider` for `decideTransition`, stores `trackingCode` and `shippedAt` on `shipped`, and `deliveredAt` on `delivered`.
- `orders.setTrackingCode({ orderId, trackingCode }) → orderSummarySchema`: staff (both roles); allowed while the status is `processing` or `shipped`; writes an `order-events` row `shipped` with `metadata: { trackingCode, correction: true }` when the order is already shipped. It sends no second SMS.
- The projector context for `order.shipped` takes `carrier` from `shippingMethodSnapshot.title` and `trackingCode` from the order.

- [ ] **Step 1: Extend the integration test of P04-T4:** `processing → shipped` for a `post` order without a code answers 409; with `trackingCode: "ABC-123"` it succeeds and stores the code and `shippedAt`; a `pickup` order ships without a code.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS.
- [ ] **Step 5: Commit.** `feat(orders): require a tracking code to ship and store shipment times`

### Task P09-T6: Checkout page reads the single preview

**Files:**
- Modify: `apps/web/src/modules/checkout/checkout-panel.tsx:24-42,96-130`

**Interfaces:**
- The panel makes one `api.checkout.preview({})` call for its first state and one call after each change of address, method or discount code. It shows per method: title, description, estimate, and «پرداخت هزینه ارسال هنگام تحویل» for `pay-on-delivery`. It shows a tax line when `taxAmount > 0`: «مالیات بر ارزش افزوده» with the amount, and the note «در قیمت‌ها لحاظ شده است» when `taxIncludedInPrices`. With no address it shows a link to `/profile/addresses`.

- [ ] **Step 1:** Change the panel. **Step 2: Verify** in the preview with a seeded customer: the network list shows one preview call on load (`read_network_requests`), and the totals equal the server values. **Step 3: Run the phase gate. Commit.** `feat(web): load checkout from one preview call and show shipping and tax lines`

---

## Phase 10 — Order contract, staff order view, catalog fixes

**Items:** ORD-1, F-6 (release 1 part), F-5 (core), CAT-1, CAT-2, CAT-3, POL-6 in use (spec U-10, U-14, U-15). **Depends on:** 06, 09.
**Approvals:** database schema (`products.reviewCount`, `products.ratingSum`; `reviews.orderItem` optional); service and public contract (order summary and detail, product card, review list, `orders.getStaffView`).
**Skills:** `payload-operations-core`, `payload-operations-server`, `payload-schema-use`, `payload-revalidate`, `nexload-way`, `ts-pattern`, `persian`, `tdd`.

### Task P10-T1: Order contract wave

**Files:**
- Modify: `packages/contracts/src/cms/index.ts` (`orderSummarySchema`, `orderDetailSchema`), `apps/cms/src/modules/orders/order-projection.ts`, `order.operations.ts`
- Create: `apps/cms/src/modules/orders/order-projection.test.ts`

**Interfaces:**
- `orderSummarySchema` gains `createdAt: z.iso.datetime()` and `number: z.string().min(1)`.
- `orderDetailSchema` gains `discountAmount`, `shippingAmount`, `subtotal`, `taxAmount` (all `money`), `taxIncludedInPrices: z.boolean()`, `shippingMethod: z.object({ deliveryEstimate: z.string(), paymentMode: z.enum(["prepaid", "pay-on-delivery"]).nullable(), provider: z.string().nullable(), title: z.string() })`, `trackingCode: z.string().nullable()`, `trackingUrl: z.url().nullable()`.
- Produces: `toOrderDetail(order: Order, parts: { context: SummaryContext; items: OrderItem[]; refunds: PaymentRefund[] }): OrderDetail` in `order-projection.ts`.

- [ ] **Step 1: Write the failing test:** project a literal `Order` fixture (number `NX-00001001`, subtotal 1,000,000, discount 100,000, shipping 60,000, tax 90,000 exclusive, final 1,050,000, snapshot provider `post` with template `https://tracking.post.ir/?id={code}`, tracking `ABC-1`) and assert each new field, with `trackingUrl: "https://tracking.post.ir/?id=ABC-1"`; an old order with a snapshot that has no provider yields `provider: null`, `paymentMode: null`, `trackingUrl: null`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run** and `pnpm check-types` (the web pages compile; they do not read the new fields yet). PASS.
- [ ] **Step 5: Commit.** `feat(contracts): add number, date, amounts, shipping and tracking to orders`

### Task P10-T2: Storefront order list and detail show the new fields

**Files:**
- Modify: `apps/web/src/modules/orders/orders-page.tsx:37`, `apps/web/src/modules/orders/order-detail-page.tsx`

**Interfaces:**
- List row: order number (`dir="ltr"`), date (`formatJalali` through `@/shared/lib/format`), final amount, status chip.
- Detail: number and date in the heading; a breakdown list «جمع کالاها», «تخفیف» (only when > 0), «هزینه ارسال» (or «پرداخت هنگام تحویل»), «مالیات بر ارزش افزوده» (only when > 0), «مبلغ نهایی»; shipping method title and estimate; tracking code with the link «پیگیری مرسوله» when `trackingUrl` is not `null`. No progress bar and no invoice (release 2, phase 19).

- [ ] **Step 1:** Change the two pages. `rg "order\.id\}" apps/web/src/modules/orders` shows no place where the database id is shown as the order number.
- [ ] **Step 2: Verify** in the preview with a seeded shipped order; read the page text. **Step 3: Commit.** `feat(web): show the order number, breakdown, shipping and tracking`

### Task P10-T3: Review aggregates and review settings

**Files:**
- Modify: `packages/schema/src/catalog/product.entity.ts`, `packages/schema/src/reviews/review.entity.ts`, `packages/contracts/src/cms/index.ts` (`productCardSchema`, `reviews.listForProduct`), `apps/cms/src/modules/reviews/review.operations.ts`, `review.collection.ts`, `apps/cms/src/modules/catalog/catalog.operations.ts`
- Create: `apps/cms/src/modules/reviews/review-aggregates.ts`, `review-aggregates.test.ts`; migration `review_aggregates`
- Modify: `apps/web/src/modules/reviews/product-reviews.tsx:72-77`

**Interfaces:**
- Product gains `reviewCount` and `ratingSum` (integers, default 0, minimum 0, admin read-only, field access `update: () => false`). `reviews.orderItem` becomes nullable.
- Produces (pure): `aggregateDelta(previous: "pending" | "approved" | "rejected" | null, next: "pending" | "approved" | "rejected", rating: number): { count: -1 | 0 | 1; sum: number }` and `ratingSummary(reviewCount: number, ratingSum: number): { average: number; count: number } | null` (`null` for count 0; average rounded to one decimal).
- `productCardSchema` gains `rating: z.object({ average: z.number().min(1).max(5), count: z.number().int().positive() }).nullable()`. `reviews.listForProduct` output gains `rating` of the same shape.
- `moderate` and `submit` run in a transaction, lock the review row, and apply the delta with one statement: `UPDATE products SET review_count = review_count + …, rating_sum = rating_sum + … WHERE id = …`. After commit the reviews collection hook (U-9) sends `CACHE_TAGS.reviews(productId)` and `CACHE_TAGS.productById(productId)`.
- POL-6: `submit` reads `readCommercePolicy`. `buyersOnly: false` allows a review without an order item (`orderItem: null`, `verifiedPurchase: false`). `approvalRequired: false` creates the review as `approved`.
- Migration backfill in `up`: one `UPDATE products … FROM (SELECT product_id, count(*), sum(rating) FROM reviews WHERE status = 'approved' GROUP BY product_id)`.

- [ ] **Step 1: Write the failing tests:** `aggregateDelta("pending", "approved", 4)` → `{ count: 1, sum: 4 }`; `("approved", "rejected", 4)` → `{ count: -1, sum: -4 }`; `("approved", "approved", 4)` → zeros; `(null, "approved", 5)` → `{ count: 1, sum: 5 }`; `("pending", "rejected", 3)` → zeros; `ratingSummary(0, 0)` → `null`; `ratingSummary(3, 13)` → `{ average: 4.3, count: 3 }`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement** and run the fixed schema sequence. In the web component use `rating` from the server; show nothing when it is `null`; show the total count from `totalItems`. **Step 4: Run.** PASS.
- [ ] **Step 5: Commit.** `fix(reviews): keep the rating aggregate on the product and read it from the server`

### Task P10-T4: Wishlist images and product check

**Files:**
- Create: `apps/cms/src/modules/catalog/product-card-projection.ts` (move `toProductCard` here, unchanged, exported)
- Modify: `apps/cms/src/modules/catalog/catalog.operations.ts`, `apps/cms/src/modules/wishlist/wishlist.operations.ts`
- Create: `apps/cms/src/modules/wishlist/wishlist.integration.test.ts`

**Interfaces:**
- `wishlist.list` builds each card with `toProductCard(product, variants, primaryMedia, req.url)`; it loads `product-media` for the product ids as `listStorefrontProducts` does.
- `wishlist.toggle`: when no link exists, load the product; `NOT_FOUND` when it does not exist or is not `published`. Removing an existing link never checks the product.

- [ ] **Step 1: Write the failing integration tests:** a wished product with a primary image returns `image.url`; toggling an unknown id answers 404; toggling a `draft` product answers 404; removing a link of a product that was retired later succeeds.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS. **Step 5: Commit.** `fix(wishlist): return product images and reject invalid products`

### Task P10-T5: Staff order view (core)

**Files:**
- Modify: `packages/contracts/src/cms/index.ts` (`orders.getStaffView`), `apps/cms/src/modules/orders/order-lifecycle.ts`, `order-lifecycle.test.ts`, `order.operations.ts`, `operations.access.ts`, `order.collection.ts`
- Create: `apps/cms/src/components/payload/order-actions/order-actions-panel.tsx`, `_order-events.tsx`, `_refund-list.tsx`, `_operations-client.ts`
- Modify: `docs/architecture/SERVICE-BOUNDARIES.md` (the admin components of `apps/cms` may use `@nexload-sdk/payload-operations/client` against the app's own operations)

**Interfaces:**
- Produces (pure): `staffActions(input: { hasVerifyingAttempt: boolean; role: "admin" | "employee"; shippingProvider: string | null; status: OrderStatus }): { actions: Array<"processing" | "shipped" | "delivered" | "cancel">; trackingRequired: boolean }`, built on `decideTransition`.
- Operation `orders.getStaffView({ orderId })`, staff only:

```ts
z.object({
  actions: z.array(z.enum(["processing", "shipped", "delivered", "cancel"])),
  events: z.array(z.object({ actorName: z.string(), actorType: z.enum(["customer", "staff", "service", "system"]), createdAt: z.iso.datetime(), metadata: z.record(z.string(), z.unknown()), type: z.string() })),
  order: orderSummarySchema.extend({ trackingCode: z.string().nullable() }),
  refunds: z.array(refundProjectionSchema.extend({ destination: z.object({ cardNumber: z.string().nullable(), holderName: z.string().nullable(), sheba: z.string().nullable() }).nullable() })),
  trackingRequired: z.boolean(),
})
```

- `refunds[].destination` is `null` for an employee and for a settled refund.
- The panel is one `ui` field at the top of the order edit form (`admin.components.Field: "@/components/payload/order-actions/order-actions-panel#OrderActionsPanel"`). It shows: one button per action (labels «شروع آماده‌سازی», «ثبت ارسال», «ثبت تحویل», «لغو سفارش»); a tracking code field next to «ثبت ارسال» when `trackingRequired`; a reason field for cancel; the event list in time order (type label, actor, Jalali time); the refund list with a settle form (transfer reference, date) for an admin. Every button calls an operation and then reloads the view. A refusal shows the operation's error message. No status rule exists in the component.

- [ ] **Step 1: Write the failing tests** for `staffActions`: an employee on `paid` → `["processing"]`; an admin on `paid` → `["processing", "cancel"]`; an employee on `processing` with provider `post` → `{ actions: ["shipped"], trackingRequired: true }`; with `pickup` → `trackingRequired: false`; an admin on `processing` → `["shipped", "cancel"]`; `shipped` → `["delivered"]`; `delivered` → `[]`; `pending-payment` for both roles → `["cancel"]`; a verifying attempt removes `cancel`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement** the function, the operation, the panel; `pnpm --filter cms generate:importmap`. **Step 4: Run** tests and `pnpm check-types`. PASS.
- [ ] **Step 5: Verify** in the CMS preview as an employee and as an admin on a seeded `paid` order: move it to `processing`, ship it with a code, read the event list; as an admin cancel a paid order and settle the refund. Take one screenshot of each state.
- [ ] **Step 6: Run the phase gate. Commit.** `feat(cms): add the staff order view with actions, tracking, events and refunds`

---

## Phase 11 — Legal pages and trust

**Items:** F-9, POL-9 in use, LND-1 (kit) (spec U-12). **Depends on:** 02, 03.
**Approvals:** database schema (global `legal-pages`); service contract (`content.getPage` output, `content.getLegalPage`, `content.getSiteChrome`).
**Skills:** `payload-schema-use`, `payload-editor-core`, `payload-editor-presets`, `payload-revalidate`, `seo`, `nexload-way`, `nexload-design-context` (new surfaces: legal page, generic content page), `tdd`.

### Task P11-T1: Page kit

**Files:**
- Create: `packages/schema/src/content/page-kit.ts`, `apps/cms/src/modules/content/global-kit.ts`, `apps/cms/src/modules/content/global-kit.test.ts`

**Interfaces:**
- `page-kit.ts`: `seoFields()` returns `{ seoDescription: field.textarea({ maxLength: 170, nullable: true }), seoTitle: field.text({ maxLength: 70, nullable: true, trim: true }) }` with Persian labels; `limitedText(maxLength: number, options?: { label: string; required?: boolean })`; `limitedTextarea(maxLength, options)`; `imageField(options: { label: string; required?: boolean })` (relationship to `media`; the `media` collection already requires `alt`).
- `global-kit.ts`: `managedGlobal(input: { access?: GlobalConfig["access"]; entity: Entity; group: string; label: string; slug: GlobalSlug }): GlobalConfig` (fields from `payloadFields(entity).all()`, read public, update staff by default, hooks from `revalidator.globalHooks(slug, { tags: () => globalTags(slug) })`); `isEmptyRichText(value: unknown): boolean` (pure: `null`, `undefined`, or a Lexical root whose children hold no text); `seedGlobalOnce(payload, slug, data): Promise<boolean>` (writes only when the global was never saved: `createdAt` is absent).

- [ ] **Step 1: Write the failing test** for `isEmptyRichText`: `null` → `true`; `{ root: { children: [] } }` → `true`; a root with one paragraph whose text is `"  "` → `true`; a root with one paragraph with text `"متن"` → `false`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS. **Step 5: Commit.** `feat(content): add the kit for admin-managed pages`

### Task P11-T2: Legal pages global and content operations

**Files:**
- Create: `packages/schema/src/content/legal-pages.entity.ts`, `apps/cms/src/modules/content/legal-pages.global.ts`; migration `legal_pages`
- Modify: `packages/contracts/src/cms/index.ts` (`content`), `apps/cms/src/modules/content/content.operations.ts`, `operations.access.ts`, `apps/cms/src/modules/content/page.collection.ts`, `apps/cms/src/seed/content.ts`, `apps/cms/src/payload.config.ts`, `admin-localization.ts`
- Create: `apps/cms/src/modules/content/reserved-slugs.ts`, `reserved-slugs.test.ts`

**Interfaces:**
- Entity: three groups `terms`, `privacy`, `returns`, each `{ content: field.richText, title: limitedText(120, required), updatedOn: canonicalJalaliDate nullable, ...seoFields() }`. Global `legal-pages`: label «صفحات حقوقی», group «محتوا», update `adminOnly`.
- Seed titles (`seedGlobalOnce`): «قوانین و مقررات», «حریم خصوصی», «رویه بازگرداندن کالا». No content is seeded (D-14: the owner writes the legal text).
- Operations (public):
  - `content.getLegalPage({ key: z.enum(["terms", "privacy", "returns"]) }) → { content, key, seoDescription, seoTitle, title, updatedOn }`; `NOT_FOUND` when `isEmptyRichText(content)`.
  - `content.getPage` output gains `seoDescription` and `seoTitle`.
  - `content.getSiteChrome({}) → { legalLinks: Array<{ key: "terms" | "privacy" | "returns"; title: string }>; navigation: Array<{ label; newTab; url }>; storeName: string; supportEmail: string | null; supportPhone: string | null; trust: { enamad: { code: string; id: string } | null; samandehi: { code: string; id: string } | null } }`. `legalLinks` holds only pages with content. A badge is `null` unless both of its values are set.
- Produces: `RESERVED_PAGE_SLUGS` and `isReservedPageSlug(slug: string): boolean`. Reserved: `shop`, `blogs`, `cart`, `checkout`, `contact`, `about-us`, `cooperation`, `custom-order`, `payment`, `portfolio`, `profile`, `auth`, `terms`, `privacy`, `returns`, `api`, `media`. The `pages` collection gets a `beforeValidate` hook that throws `APIError("این نشانی برای صفحه‌های ثابت سایت رزرو شده است.", 400)` for a reserved slug. The `preview` URL of the collection uses `cmsEnv.webUrl` instead of `http://localhost:3000`.

- [ ] **Step 1: Write the failing test:** `isReservedPageSlug("terms")`, `("Shop")`, `(" profile ")` → `true`; `("our-story")` → `false`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement** and run the fixed schema sequence. **Step 4: Run** and `pnpm check-types`. PASS.
- [ ] **Step 5: Commit.** `feat(content): add the legal pages global and the site chrome operation`

### Task P11-T3: Storefront routes, footer links and badges

**Files:**
- Create: `apps/web/src/app/(storefront)/terms/page.tsx`, `privacy/page.tsx`, `returns/page.tsx`, `apps/web/src/app/(storefront)/[slug]/page.tsx`
- Create: `apps/web/src/modules/content/legal-page.tsx`, `content-page.tsx`, `_trust-badges.tsx`, `_trust-badges.test.ts`
- Modify: `apps/web/src/modules/content/content.server.ts`, `server.ts`, `index.ts`, `apps/web/src/shared/layout/footer.tsx`, `apps/web/src/modules/checkout/checkout-panel.tsx`, `apps/web/next.config.ts` (`images.remotePatterns`)

**Interfaces:**
- Loaders in `content.server.ts`, each `"use cache"`, `cacheLife("content")`: `getLegalPage(key)` tagged `CACHE_TAGS.global("legal-pages")`; `getSiteChrome()` tagged `CACHE_TAGS.global("legal-pages")`, `CACHE_TAGS.navigation`, `CACHE_TAGS.storeSettings`, with a fallback object built from `fallbackNavigation` and `defaultStoreName` when the CMS call fails. A legal loader returns `null` on `NOT_FOUND`; the route calls `notFound()`.
- Route to key: `/terms` → `terms`, `/privacy` → `privacy`, `/returns` → `returns`. `[slug]` renders `getContentPage(slug)`; `notFound()` on `null`. `generateMetadata` of all four routes uses the metadata helper of `@/shared/lib/seo.server` (the function that the article page uses) with `seoTitle ?? title` and `seoDescription`.
- `LegalPage` and `ContentPage` render: a page heading, «آخرین به‌روزرسانی: <Jalali date>» when `updatedOn` is set, and the body through `CmsRichText` from `@/shared/ui/cms-rich-text`.
- Produces (pure): `trustBadgeLinks(trust): Array<{ alt: string; href: string; image: string; key: "enamad" | "samandehi" }>`. Enamad: `href = https://trustseal.enamad.ir/?id=<id>&Code=<code>`, `image = https://trustseal.enamad.ir/logo.aspx?id=<id>&Code=<code>`, alt «نماد اعتماد الکترونیکی». Samandehi: `href = https://logo.samandehi.ir/Verify.aspx?id=<id>&p=<code>`, `image = https://logo.samandehi.ir/logo.aspx?id=<id>&p=<code>`, alt «نشان ملی ثبت (ساماندهی)». Unverified: compare both URL forms with the snippet that each registry gives the owner; change the constants if they differ. Both values are passed through `encodeURIComponent`.
- Footer: a column «قوانین» with one link per `legalLinks` entry; the badges render with `next/image` (`unoptimized`, `referrerPolicy="origin"`, 80×80) inside `target="_blank" rel="noopener"` links. The footer takes its data from `getSiteChrome()`.
- Checkout consent line above the pay button, only when `legalLinks` holds `terms`: «با ثبت سفارش، <قوانین و مقررات> و <حریم خصوصی> کلاهت‌باکس را می‌پذیرم.» (the privacy link only when it exists).

- [ ] **Step 1: Write the failing test** for `trustBadgeLinks`: both `null` → `[]`; an Enamad pair `{ id: "123", code: "aBc" }` → one entry with the two exact URLs; a code with `&` is encoded.
- [ ] **Step 2: Run.** FAIL. **Step 3: Load `nexload-design-context`** and compile the context for the two new surfaces (legal page, generic content page) before the components are written. **Step 4: Implement.** **Step 5: Run** tests, `pnpm check-types`, `pnpm lint`. PASS.
- [ ] **Step 6: Verify** in the preview: with empty legal content `/terms` answers 404 and the footer has no «قوانین» column; after text is saved in the admin panel the page renders within the revalidation delay and the footer link appears; a page of the `pages` collection renders at `/<slug>`.
- [ ] **Step 7: Run the phase gate. Commit.** `feat(web): render legal pages, CMS pages and trust badges`

---

## Phase 12 — Web data layer

**Items:** W-D1, W-D2, W-D4, W-D7, W-D8, F-16, W-D10, CART-2, SPL-2, W-D11, CT-4 (spec U-13). **Depends on:** 07, 11.
**Approvals:** none for schema or contract. New environment variables: `API_INTERNAL_URL` (web server), `NEXT_PUBLIC_API_URL` moves into a validated client env module.
**Skills:** `nexload-way`, `vercel-react-best-practices`, `payload-operations-client`, `orpc-guide`, `logger`, `zod`, `ts-pattern`, `tdd`.

**Files:**

| Path | Change |
| --- | --- |
| `apps/web/src/shared/lib/env.client.ts`, `logging.browser.ts` | Create. Browser env and browser logging. |
| `apps/web/src/shared/lib/api.server.ts`, `session.server.ts` | Create. Server-side API client and session. |
| `apps/web/src/shared/ui/route-error.tsx`, `route-loading.tsx` | Create. |
| `apps/web/src/modules/cart/_cart-state.ts`, `_cart-sync.ts`, `_cart-drawer-state.tsx`, `cart-seed.tsx` | Create. `cart-provider.tsx` shrinks. |
| `apps/web/src/app/**/error.tsx`, `loading.tsx`, `global-error.tsx` | Create. |

### Task P12-T1: Browser env and browser logging

**Files:**
- Create: `apps/web/src/shared/lib/env.client.ts`, `apps/web/src/shared/lib/logging.browser.ts`, `logging.browser.test.ts`
- Modify: `apps/web/src/shared/lib/api.client.ts`, `apps/web/src/shared/lib/logging.ts` (remove `logBrowserTrace`, `logBrowserError`), every importer of the two functions

**Interfaces:**
- `env.client.ts`: `createEnv` from `@t3-oss/env-nextjs` with `client: { NEXT_PUBLIC_API_URL: z.url().default("http://localhost:3002/rpc") }` and `runtimeEnv: { NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL }`; exports `clientEnv.apiUrl`.
- `logging.browser.ts` (no import from `@repo/observability` server entry and none from `logging.ts`): `logBrowserTrace(fields, message)`, `logBrowserError(fields, error, message)`, and the pure `browserFailureKey(fields: { operation?: string; status?: number }): string` and `shouldReportBrowserFailure(key: string, now: number, seen: Map<string, number>): boolean` (the same key is reported at most once per 30,000 ms). A reported failure is one structured line with `event`, `operation`, `status`, `traceId`, `errorName`; it never prints an error object.

- [ ] **Step 1: Reproduce CT-4.** Start `web` with the API stopped. `read_console_messages` on `/`. Record in the commit message which call prints the error objects.
- [ ] **Step 2: Write the failing test:** the first call of `shouldReportBrowserFailure("cart.get:0", 1_000, seen)` is `true`; the same key at `20_000` is `false`; at `31_001` is `true`; another key at `20_000` is `true`.
- [ ] **Step 3: Run.** FAIL. **Step 4: Implement.** `rg "process\.env" apps/web/src --glob '!**/env.*.ts' --glob '!**/next.config.ts'` must print nothing. **Step 5: Run.** PASS.
- [ ] **Step 6: Verify:** with the API stopped, the console of `/` shows at most one line per failing operation and no error object.
- [ ] **Step 7: Commit.** `fix(web): validate the browser env and split browser logging from server logging`

### Task P12-T2: Session on the server; protected routes redirect

**Files:**
- Create: `apps/web/src/shared/lib/api.server.ts`, `session.server.ts`, `session.server.test.ts`
- Modify: `apps/web/src/shared/lib/env.server.ts` (`API_INTERNAL_URL`, default `http://localhost:3002/rpc`), `apps/web/.env.example`, `.env.example`, `docker-compose.prod.yml`
- Modify: `apps/web/src/app/(storefront)/profile/layout.tsx`, `checkout/page.tsx`, `apps/web/src/shared/lib/api.client.ts`

**Interfaces:**
- Produces (pure): `forwardedCookieHeader(cookies: Array<{ name: string; value: string }>): string | null` (keeps `nexload_sid`, `nexload_gid`, `nexload_session`, `nexload_guest_session`; `null` when none); `loginRedirect(returnTo: string): string` (uses the parameter name of `apps/web/src/modules/auth/_auth-return-url.ts`; a `returnTo` that does not start with a single `/` becomes `/`); `isUnauthorizedError(error: unknown): boolean`.
- Produces: `serverApi(): Promise<ContractRouterClient<ApiContract>>` (an oRPC client bound to `webEnv.apiInternalUrl`, with the forwarded `cookie` header and `x-trace-id`; `cache: "no-store"`); `getSession(): Promise<SessionUser | null>` (no network call when no session cookie exists; `auth.me`; `null` on 401; wrapped in React `cache()`); `requireSession(returnTo: string): Promise<SessionUser>` (redirects to `loginRedirect(returnTo)`; redirects to `/auth/complete-profile` when `requiresProfileCompletion`). `SessionUser` is the output type of `auth.me`.
- Browser: `api.client.ts` dispatches `window.dispatchEvent(new Event("nexload:signed-out"))` when a response has status 401 on any operation except `auth.me`. `StorefrontProviders` listens and calls `router.refresh()`, so the server redirect runs (Review Focus 5).

- [ ] **Step 1: Write the failing tests:** `forwardedCookieHeader([{ name: "x", value: "1" }, { name: "nexload_sid", value: "t" }, { name: "nexload_gid", value: "g" }])` → `"nexload_sid=t; nexload_gid=g"`; no session cookies → `null`; `loginRedirect("/profile/orders?page=2")` → the login path with the encoded value; `loginRedirect("//evil.example")` and `loginRedirect("https://evil.example")` → the login path with `/`; `isUnauthorizedError` is `true` for an `ORPCError` with code `UNAUTHORIZED` and `false` for a `TypeError`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** The profile layout and the checkout page call `await requireSession(pathname)` inside a `Suspense` boundary with the route loading component as fallback. **Step 4: Run** and `pnpm --filter web check-types`. PASS.
- [ ] **Step 5: Verify** in the preview: signed out, `/profile` and `/checkout` answer a redirect to the login page (`read_network_requests`: status 307, no client loading state). Signed in in two tabs: sign out in tab A, press a cart button in tab B; tab B shows the login state after the request.
- [ ] **Step 6: Commit.** `feat(web): read the session on the server and redirect protected routes`

### Task P12-T3: First data in Server Components

**Files:**
- Modify: `apps/web/src/app/(storefront)/profile/page.tsx`, `profile/orders/page.tsx`, `profile/orders/[id]/page.tsx`, `profile/addresses/page.tsx`, `profile/notifications/page.tsx`, `profile/wish-list/page.tsx`, `checkout/page.tsx`, `cart/page.tsx`
- Modify: `apps/web/src/modules/profile/profile-overview.tsx:26`, `modules/orders/orders-page.tsx:31`, `order-detail-page.tsx`, `modules/checkout/checkout-panel.tsx:96`, `modules/cart/cart-page.tsx:40`, `modules/reviews/product-reviews.tsx:50`, `modules/shop/product-page.tsx`
- Create: `apps/web/src/modules/profile/profile.server.ts`, `modules/orders/orders.server.ts`, `modules/checkout/checkout.server.ts`, `modules/reviews/reviews.server.ts`, and a `server.ts` entry in each of these modules

**Interfaces:**
- Each `*.server.ts` exports loaders that call `serverApi()` (personalized data) or `cms.operations` (public data): `loadProfileOverview()`, `loadOrders(page: number)`, `loadOrder(id: number)` (returns `null` on `NOT_FOUND`; the route calls `notFound()`), `loadCheckoutPreview()`, `loadProductReviews(productId, page)` (public, `"use cache"`, `cacheLife("catalog")`, tag `CACHE_TAGS.reviews(productId)`).
- Each page component takes its first data as a prop named `initial` and keeps `useState(initial)`. No component fetches in `useEffect` for its first render. Mutations stay in Client Components and call `router.refresh()` or update local state from the response.
- `loadProfileOverview` runs its five calls with `Promise.all` on the server.

- [ ] **Step 1:** Convert one page at a time in this order: profile overview, orders list, order detail, addresses, notifications, wishlist, checkout, cart page, product reviews. After each: `pnpm --filter web check-types`.
- [ ] **Step 2:** `rg "useEffect\(" apps/web/src/modules/{profile,orders,checkout,reviews} apps/web/src/modules/cart/cart-page.tsx` shows no effect that calls `api.` for first data.
- [ ] **Step 3: Verify** in the preview: `view-source` of `/profile/orders` (signed in) holds the order numbers; `read_network_requests` shows no `orders` call from the browser on load.
- [ ] **Step 4: Commit.** `refactor(web): load the first data of account, checkout and review pages on the server`

### Task P12-T4: The layout does not wait for content; error and loading states

**Files:**
- Modify: `apps/web/src/app/(storefront)/layout.tsx:16`, `apps/web/src/shared/layout/header.tsx`, `footer.tsx`, `_header-client.tsx`, `_mobile-navigation-drawer.tsx`
- Create: `apps/web/src/shared/layout/_navigation-types.ts`, `apps/web/src/shared/ui/route-error.tsx`, `route-loading.tsx`
- Create: `apps/web/src/app/global-error.tsx`; `error.tsx` and `loading.tsx` in `app/(storefront)/`, `(storefront)/cart/`, `(storefront)/checkout/`, `(storefront)/profile/`, `(storefront)/blogs/`, `app/auth/`

**Interfaces:**
- The layout is synchronous. `Header` and `Footer` are async Server Components that call `getSiteChrome()` (P11-T3) themselves; each is wrapped in its own `Suspense` in the layout, with `HeaderFallback` and a static footer fallback built from `fallbackNavigation` and `defaultStoreName`.
- `NavigationItem` moves to `_navigation-types.ts`; the three header files import the type from there (this breaks the import cycle of W-D11).
- `RouteError` (Client Component): props `{ error: Error & { digest?: string }; reset(): void; title?: string }`; title default «مشکلی پیش آمد»; text «صفحه بارگذاری نشد. دوباره تلاش کنید.»; a «تلاش دوباره» button that calls `reset`; it logs once through `logBrowserError` with `event: "web.route.error"` and the digest. `RouteLoading`: a skeleton with `aria-busy="true"` and the visually hidden text «در حال بارگذاری». Every `error.tsx` is `"use client"` and renders `RouteError`. `global-error.tsx` renders its own `<html lang="fa" dir="rtl"><body>` with the same content and no provider.

- [ ] **Step 1:** Make the changes. **Step 2: Verify** with the CMS stopped: `/cart` and `/checkout` render with the fallback navigation (no error page); with the API stopped `/profile` shows the route error with a working retry.
- [ ] **Step 3: Commit.** `fix(web): stop blocking routes on landing data and add route error and loading states`

### Task P12-T5: Cart state that cannot lose or resurrect lines

**Files:**
- Create: `apps/web/src/modules/cart/_cart-state.ts`, `_cart-state.test.ts`, `_cart-sync.ts`, `_cart-sync.test.ts`, `_cart-drawer-state.tsx`, `cart-seed.tsx`
- Rewrite: `apps/web/src/modules/cart/cart-provider.tsx`
- Modify: `apps/web/src/shared/layout/storefront-providers.tsx`, `header.tsx`, `apps/web/src/modules/auth/unified-auth-card.tsx:127-128`, `password-reset-form.tsx`

**Interfaces:**
- `_cart-state.ts` (pure):

```ts
export type CartStatus = "error" | "idle" | "ready";
export type CartState = { cart: CartData | null; error: string | null; pending: Record<string, { quantity: number; sequence: number }>; status: CartStatus };
export type CartAction =
  | { cart: CartData; type: "hydrated" }
  | { message: string; type: "load-failed" }
  | { quantity: number; sequence: number; type: "quantity-requested"; variantId: VariantId }
  | { cart: CartData; sequence: number; type: "server-confirmed"; variantId: VariantId }
  | { message: string; sequence: number; type: "request-failed"; variantId: VariantId }
  | { cart: CartData; type: "replaced" };
export const initialCartState: CartState;
export function cartReducer(state: CartState, action: CartAction): CartState;
export function quantityOf(state: CartState, variantId: VariantId): number;   // pending value, else server value, else 0
export function itemCount(state: CartState): number;                          // sum of quantityOf over all known variants
```

- Rules: `server-confirmed` always replaces `cart`; it removes the pending entry only when its `sequence` equals the entry's sequence. `request-failed` removes the pending entry only for an equal sequence and sets `error`; an older sequence is ignored. `quantity-requested` with quantity 0 is a removal.
- `_cart-sync.ts`: `createLineQueue(send: (variantId: VariantId, quantity: number) => Promise<CartData>): { enqueue(variantId: VariantId, quantity: number, sequence: number): Promise<{ cart: CartData; sequence: number }>; }`. One call per variant runs at a time; a newer request for the same variant that arrives while one is running replaces any waiting request (only the last quantity is sent). The absolute-quantity contract `cart.setItem` stays.
- `CartProvider` props: `{ children: ReactNode }`. It does **not** fetch on mount. `CartSeed` is a Client Component with the prop `cart: CartData | null` that dispatches `hydrated` once; the async Server Component `HeaderCart` (in `header.tsx`, inside the header's `Suspense`) loads the cart with `serverApi().cart.get({})` and renders `<CartSeed cart={…} />`. `useCart()` keeps its current public members (`addItem`, `updateQuantity`, `removeItem`, `clearCart`, `refreshCart`, `openCart`, `closeCart`, `cart`, `error`, `isLoading`) and adds `status`.
- `addItem(variantId, delta)` dispatches `quantity-requested` with `quantityOf(currentState, variantId) + delta`, read from a ref that mirrors the reducer state.
- After a successful login, password login and password reset, the auth components call `refreshCart()` (CART-2) and, when the response holds `skippedCartItems`, show one warning message: «برخی کالاهای سبد قبلی شما موجود نبود و به سبد اضافه نشد.» followed by the titles.

- [ ] **Step 1: Write the failing reducer tests:**

```ts
test("two fast adds accumulate instead of overwriting", () => {
  let state = cartReducer(initialCartState, { cart: cartWith({ 7: 1 }), type: "hydrated" });
  state = cartReducer(state, { quantity: quantityOf(state, 7) + 1, sequence: 1, type: "quantity-requested", variantId: 7 });
  state = cartReducer(state, { quantity: quantityOf(state, 7) + 1, sequence: 2, type: "quantity-requested", variantId: 7 });
  assert.equal(quantityOf(state, 7), 3);
});
test("an older confirmation does not undo a newer request", () => {
  /* requested seq 1 (2), seq 2 (3); server-confirmed seq 1 with cart 2 → quantityOf is still 3 */
});
test("a removed line is not brought back by a late response", () => {
  /* requested seq 1 (2), seq 2 (0); server-confirmed seq 1 with cart 2 → quantityOf is 0; confirmed seq 2 with empty cart → 0 and no pending */
});
test("a failure of the latest request rolls back to the server value", () => {
  /* hydrated 1; requested seq 1 (5); request-failed seq 1 → quantityOf 1, error set */
});
test("a failure of an older request changes nothing", () => {});
test("a failed load is an error state, not an empty cart", () => {
  const state = cartReducer(initialCartState, { message: "x", type: "load-failed" });
  assert.equal(state.status, "error");
  assert.equal(state.cart, null);
});
```

- [ ] **Step 2: Write the failing queue test:** with a `send` that resolves on demand, enqueue quantities 2, 3 and 4 for one variant before the first resolves; `send` is called exactly twice, with 2 and then 4.
- [ ] **Step 3: Run.** FAIL. **Step 4: Implement** the two modules, then the provider on `useReducer`. Move the drawer open state to `_cart-drawer-state.tsx`. **Step 5: Run.** PASS.
- [ ] **Step 6: Verify** in the preview: press «افزودن» five times fast, the count reads 5 and the cart row reads 5 after the network settles; `read_network_requests` on `/about-us` shows no browser `cart` call on load.
- [ ] **Step 7: Commit.** `fix(cart): rebuild cart state as a reducer with ordered, serialized requests`

### Task P12-T6: Carousels in server HTML and small data defects

**Files:**
- Delete: `apps/web/src/modules/landing/_products-carousel-loader.tsx`, `_articles-carousel-loader.tsx`, `apps/web/src/modules/auth/_otp-session.ts`, `_otp-session.test.ts` (first confirm with `rg "_otp-session" apps/web/src` that only the test imports it)
- Modify: `apps/web/src/modules/landing/_products.tsx`, `_articles.tsx`, `_products-carousel.tsx`, `_articles-carousel.tsx`, `apps/web/src/app/(storefront)/shop/c/[slug]/page/[page]/page.tsx:23`

**Interfaces:**
- The product and article sections render every card as server HTML inside a scroll container (`<ul>` with one `<li>` per card); the Client Component adds the carousel behavior to that markup with `embla-carousel-react` and is imported without `next/dynamic`.
- The paged category route decodes the slug with the same helper as the first page route.

- [ ] **Step 1:** Make the changes. **Step 2: Verify:** `curl -s http://localhost:3000/ | grep -c 'href="/shop/'` is at least the number of featured products; `/shop/c/<persian-slug>/page/2` renders the same category as page 1.
- [ ] **Step 3: Run the phase gate. Commit.** `fix(web): render landing carousels on the server and fix small route defects`

---

## Phase 13 — Web design system

**Items:** DS-1, DS-2, DS-3, W-T1 to W-T23 (spec U-13). **Depends on:** 12. **Approvals:** none. This phase changes the look of the storefront on purpose.
**Skills:** `nexload-design` (read its three references first), `nexload-way`, `accessibility`, `web-design-guidelines`.

**Rule for every sweep task of this phase:** change classes only; do not change behavior, markup structure or copy. After each module, compare the route with its baseline screenshot at 375 px and 1280 px, and keep the after-screenshot next to the baseline.

### Task P13-T1: Baseline screenshots

- [ ] **Step 1:** Seed the CMS and start the three apps. For each route, take a screenshot at 375×812 and at 1280×900 with the preview tools and save it under `output/design-baseline/<route>-<width>.png`: `/`, `/shop`, one product page, `/cart` (filled), `/checkout`, `/payment/result?outcome=succeeded`, `/auth`, `/profile`, `/profile/orders`, one order detail, `/profile/addresses`, `/blogs`, one article, `/about-us`, `/contact`, `/portfolio`. `output/` is not committed.

### Task P13-T2: Token groups

**Files:**
- Modify: `apps/web/src/styles/globals.css` (the `@theme inline` block and the `:root` block)

**Interfaces (starting values; phase 17 may tune a value, never a name):**

| Group | Token → utility | Value |
| --- | --- | --- |
| Type | `--text-display` → `text-display` | 2.5rem, line height 1.25, weight 800 |
| | `--text-page-title` → `text-page-title` | 1.75rem, 1.35, 800 |
| | `--text-section-title` → `text-section-title` | 1.25rem, 1.45, 700 |
| | `--text-body` → `text-body` | 0.9375rem, 1.9, 400 |
| | `--text-caption` → `text-caption` | 0.8125rem, 1.7, 400 |
| | `--text-label` → `text-label` | 0.75rem, 1.6, 600 |
| Weight roles | `font-normal`, `font-semibold`, `font-extrabold` | 400, 600, 800. No other weight class is allowed. |
| Space | `--spacing-section` → `py-section`, `gap-section` | 3.5rem below 768 px, 5rem from 768 px |
| | `--spacing-block` → `gap-block`, `p-block` | 2rem |
| | `--spacing-inline` → `gap-inline`, `px-inline` | 0.75rem |
| Radius | `--radius` (HeroUI base) | 0.5rem |
| | `--radius-control` → `rounded-control` | 0.75rem |
| | `--radius-card` → `rounded-card` | 1rem |
| | `--radius-surface` → `rounded-surface` | 1.5rem |
| Elevation | `--shadow-surface` → `shadow-surface` | `var(--surface-shadow)` |
| | `--shadow-overlay` → `shadow-overlay` | `var(--overlay-shadow)` |
| | `--shadow-raised` → `shadow-raised` | `0 12px 40px rgb(20 28 105 / 0.10)` |
| Layer | `z-header`, `z-sticky-bar`, `z-drawer`, `z-modal`, `z-toast` | 30, 40, 50, 60, 70 |
| Control | `--spacing-control-sm` → `h-control-sm`, `size-control-sm` | 2.25rem; 2.75rem when `(pointer: coarse)` |
| | `--spacing-control` → `h-control`, `size-control` | 2.75rem |
| | `--spacing-control-lg` → `h-control-lg` | 3.25rem |
| Motion | `duration-fast`, `duration-base`, `duration-slow` | 120ms, 200ms, 320ms |
| | `ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` |
| Colour (W-T1, W-T5) | `--background-secondary` | `color-mix(in oklab, var(--background) 96%, var(--foreground))`, role: alternate page band |
| | `--field-border` | `#8793a5` (3:1 against `--background`) |
| | `--field-placeholder` | `#6f7a8c` (4.5:1 on white, visibly lighter than `--field-foreground`) |

- Type tokens use the Tailwind 4 form `--text-<name>`, `--text-<name>--line-height`, `--text-<name>--font-weight`. Layer and motion utilities are declared with `@utility` where the theme namespace does not create them.
- A disabled primary button keeps a readable label: background `var(--default)`, text `var(--muted)`, full opacity (contrast at least 3:1).

- [ ] **Step 1:** Add the tokens. **Step 2:** `pnpm --filter web build` passes. In the preview, `javascript_tool`: `getComputedStyle(document.documentElement).getPropertyValue("--radius-card")` returns `1rem`.
- [ ] **Step 3: Commit.** `feat(web): add type, space, radius, elevation, layer, control and motion tokens`

### Task P13-T3: Token check script

**Files:**
- Create: `scripts/check-design-tokens.mjs`, `scripts/check-design-tokens.test.mjs`, `scripts/design-token-allowlist.json`
- Modify: `package.json` (`"check-design-tokens": "node scripts/check-design-tokens.mjs"`), `apps/web/package.json` (`lint` runs the check after ESLint)

**Interfaces:**
- `export function scanSource(path: string, source: string): Array<{ line: number; rule: Rule; text: string }>` where `Rule` is `arbitrary-size | arbitrary-shadow | layer | text-opacity | font-weight | physical-direction | native-control | raw-icon | motion-guard`.
- Rules (applied to `apps/web/src/**/*.tsx` and `*.css`, tests excluded):
  - `arbitrary-size`: a class of the families `text`, `leading`, `w`, `h`, `min-w`, `min-h`, `max-w`, `max-h`, `size`, `p*`, `m*`, `gap*`, `space-*`, `rounded*`, `inset*`, `top`, `bottom`, `start`, `end` with a `-[…]` value. State selectors such as `data-[selected=true]:` and `aria-[…]:` are not classes of these families and pass.
  - `arbitrary-shadow`: `shadow-[`.
  - `layer`: `z-[` or `z-<number>` except `z-0` and `z-10` (local stacking).
  - `text-opacity`: `text-<colour>/<number>`.
  - `font-weight`: `font-black`, `font-bold`, `font-medium`, `font-light`, `font-thin`.
  - `physical-direction`: `pl-`, `pr-`, `ml-`, `mr-`, `left-`, `right-`, `text-left`, `text-right`, `border-l`, `border-r`, `rounded-l`, `rounded-r`, `rounded-tl`, `rounded-tr`, `rounded-bl`, `rounded-br`, and `padding-left`, `padding-right`, `margin-left`, `margin-right`, `left:`, `right:` in CSS.
  - `native-control`: `<button`, `<input`, `<select`, `<textarea` in a file outside `apps/web/src/shared/ui/`.
  - `raw-icon`: one of `✓ ← → ✕ ×` inside JSX text.
  - `motion-guard`: `animate-` without `motion-safe:` in front, except the names declared in `globals.css` that the global reduced-motion rule already covers.
- The allowlist maps `"<file>": { "<rule>": <count> }`. The script fails when a file has more violations of a rule than its allowed count, and prints file, line and rule. `--update` rewrites the list and refuses to raise any count. A count that became too high is reported as "tighten the allowlist".

- [ ] **Step 1: Write the failing tests** for `scanSource`: `className="text-[11px] data-[selected=true]:bg-accent"` → one `arbitrary-size`; `shadow-[0_12px_40px_rgb(0_0_0)]` → one `arbitrary-shadow`; `z-50` → `layer`, `z-10` → none; `text-foreground/60` → `text-opacity`, `bg-foreground/5` → none; `font-black` → `font-weight`; `pl-4 ps-4` → one `physical-direction`; `<button` in `src/modules/cart/x.tsx` → `native-control`, in `src/shared/ui/x.tsx` → none; `<span>✓</span>` → `raw-icon`.
- [ ] **Step 2: Run** `bun test scripts/check-design-tokens.test.mjs`. FAIL. **Step 3: Implement,** then generate the first allowlist with `node scripts/check-design-tokens.mjs --update` and commit it. **Step 4: Run** the tests and `pnpm check-design-tokens`. PASS (the list allows today's state).
- [ ] **Step 5: Commit.** `chore(web): add the design token check with a shrinking allowlist`

### Task P13-T4: One design guideline

**Files:**
- Create: `docs/design/DESIGN-SYSTEM.md`; delete `docs/design/HEROUI-COLOR-GUIDELINES.md`; update every reference (`rg "HEROUI-COLOR-GUIDELINES" .`)

- [ ] **Step 1:** Write the guideline: the colour rules of the old file (keep them, name HeroUI React 3.2.8), the role of `--background-secondary` (W-T1), then one section per token group of P13-T2 with the role of each token, the forbidden patterns of P13-T3 with the allowed replacement, the 44 px touch rule, the RTL rule (logical properties only), the icon rule (one set, `@solar-icons/react-perf`, Linear), the image rule (one preloaded image per page; `sizes` on every `fill` image), and how to run and tighten the check.
- [ ] **Step 2: Commit.** `docs(design): replace the colour guideline with one design system guideline`

### Task P13-T5: Text sweep (W-T2, W-T4, W-T11 to W-T14)

**Files:** every `.tsx` under `apps/web/src` that the check lists for `arbitrary-size` (text and leading families), `text-opacity` and `font-weight`.

**Mapping:**

| From | To |
| --- | --- |
| `text-[10px]`, `text-[11px]`, `text-xs` | `text-label` |
| `text-sm` on running text (`p`, list text, descriptions) | `text-body` |
| `text-sm` on meta text, hints, table cells | `text-caption` |
| `text-base` | `text-body` |
| `text-lg`, `text-xl` | `text-section-title` |
| `text-2xl`, `text-3xl` | `text-page-title` |
| `text-4xl` and larger, responsive pairs such as `text-3xl md:text-5xl` | `text-display` on the main heading of a page, else `text-page-title` |
| every `leading-*` beside a type step | removed (the step carries its line height) |
| `font-black`, `font-bold` on a heading that has a type step | removed |
| `font-black`, `font-bold` elsewhere | `font-semibold` |
| `font-medium` | removed |
| `text-foreground/90`, `/80` | `text-foreground` |
| `text-foreground/70`, `/62`, `/60`, `/58`, `/40`, `/35` | `text-muted` |
| a soft status pill foreground | the matching `*-soft-foreground` token |

- [ ] **Step 1:** Sweep module by module in this order: `shared`, `landing`, `shop`, `cart`, `checkout`, `auth`, `profile`, `orders`, `reviews`, `blog`, `content`, `inquiries`, `custom-order`, `app`. After each module: compare with the baseline, then `node scripts/check-design-tokens.mjs --update`.
- [ ] **Step 2:** The allowlist holds no `text-opacity` and no `font-weight` entry, and no `arbitrary-size` entry that is a text or leading class. **Step 3: Commit** once per module: `style(web): move <module> text to the type scale`

### Task P13-T6: Shape, depth, space and motion sweep (W-T3, W-T8, W-T10, W-T15 to W-T18, W-T21, W-T23)

**Mapping:**

| From | To |
| --- | --- |
| `rounded-md`, `rounded-lg`, `rounded-xl` on a control (button, field, chip, stepper) | `rounded-control` |
| `rounded-xl`, `rounded-2xl` on a card or a list row | `rounded-card` |
| `rounded-3xl`, `rounded-[…]` on a dialog, a drawer, a hero panel, a page section | `rounded-surface` |
| `rounded-full` | kept |
| `shadow-sm`, `shadow`, `shadow-md` on a card | `shadow-surface` |
| `shadow-lg`, `shadow-xl`, `shadow-2xl` on a popover, a drawer, a dialog | `shadow-overlay` |
| every `shadow-[…]` | `shadow-raised` |
| `z-30` on the header | `z-header` |
| `z-40` on a sticky bar | `z-sticky-bar` |
| `z-50` on a drawer | `z-drawer` |
| `z-60` on a dialog | `z-modal` |
| `z-70`, `z-[100]` (skip link, toast) | `z-toast` |
| section padding (`py-16`, `py-20`, `py-24`, `pt-32 pb-20`, …) | `py-section` |
| gaps between blocks of a section (`gap-8`, `gap-10`, `space-y-8`, `mt-10`, …) | `gap-block` on the parent |
| gaps between inline items (`gap-2`, `gap-3`, `gap-4` in a row of controls) | `gap-inline` |
| `duration-75`, `-100`, `-150` | `duration-fast` |
| `duration-200`, `-300` | `duration-base` |
| `duration-500` and longer | `duration-slow` |
| a decorative `animate-*` or a hover `transition-transform` with movement | prefixed with `motion-safe:` |
| another arbitrary size (`w-[…]`, `h-[…]`, `min-h-[72svh]`, …) | the nearest scale value; a value that only one artwork needs moves to a named class in `globals.css` with a comment that says why |

- Spacing ownership follows `nexload-design`: the common parent owns the gap; remove `mt-*` and `mb-*` on siblings that the parent gap replaces.

- [ ] **Step 1:** Sweep in the module order of P13-T5, with the same compare and update steps.
- [ ] **Step 2:** The allowlist holds no `arbitrary-shadow`, `layer` or `motion-guard` entry. **Step 3: Commit** once per module: `style(web): move <module> shape, depth and spacing to tokens`

### Task P13-T7: Control sizes, RTL, icons and images (W-T5 to W-T9, W-T20, W-T22)

**Files:** the files the check lists for `physical-direction` and `raw-icon`; `apps/web/src/styles/globals.css:296`; `apps/web/src/modules/shop/_catalog-price-field.tsx:208`; `apps/web/src/modules/shop/product-details.tsx:136`; `apps/web/src/modules/landing/_hero-artwork.tsx`; `apps/web/src/shared/layout/header.tsx`

**Rules:**
- Every interactive control has a height and a width of at least `control` (44 px) on a touch screen: `h-7`, `h-8`, `h-9`, `size-7`, `size-8`, `size-9` on a control become `h-control-sm` / `size-control-sm`.
- Physical classes become logical ones: `pl→ps`, `pr→pe`, `ml→ms`, `mr→me`, `left→start`, `right→end`, `text-left→text-start`, `text-right→text-end`, `border-l→border-s`, `border-r→border-e`, `rounded-l→rounded-s`, `rounded-r→rounded-e`. A physical position that an artwork truly needs stays, in a named class in `globals.css` with a comment.
- The class `dir-ltr` (which does not exist) becomes the attribute `dir="ltr"`. Number inputs get `dir="ltr"` and `inputMode="numeric"`.
- Raw characters become icons of `@solar-icons/react-perf` (Linear), chosen from `docs/SOLAR_ICONS.md`, with `aria-hidden="true"` when a text label is beside them.
- Exactly one image per page carries `preload`: the largest image above the fold (the hero image on `/`, the main gallery image on a product page). The header logo loses `preload`. Every image with `fill` has a `sizes` value that matches its layout.

- [ ] **Step 1:** Make the changes module by module. **Step 2:** The allowlist holds no `physical-direction` and no `raw-icon` entry. In the preview at 375 px, `javascript_tool` returns an empty list for: every `button, a[role=button], input, select` whose `getBoundingClientRect()` is smaller than 44 px in either dimension (exclude elements inside `[aria-hidden=true]`). `document.querySelectorAll('link[rel=preload][as=image]').length` is 1 on `/` and on a product page.
- [ ] **Step 3: Run the phase gate and `pnpm check-design-tokens`. Commit.** `style(web): fix control sizes, RTL geometry, icons and image preloading`

---

## Phase 14 — Shared primitives and file splits

**Items:** W-C1 to W-C11, SPL-1, SPL-3 to SPL-6, W-T19. **Depends on:** 13. **Approvals:** none.
**Skills:** `nexload-way`, `nexload-design`, `building-components`, `vercel-composition-patterns`, `accessibility`, `ts-pattern`, `persian`, `tdd`.

**Rule for every primitive:** one file in `apps/web/src/shared/ui/`, named export, named props type, built only from the tokens of phase 13 and HeroUI components. After the primitive exists, every inline copy is replaced in the same task and the allowlist is tightened.

### Task P14-T1: Quantity stepper (W-C1)

**Files:**
- Create: `apps/web/src/shared/ui/quantity-stepper.tsx`, `_quantity.ts`, `_quantity.test.ts`
- Modify: `apps/web/src/modules/shop/product-purchase-panel.tsx` (two copies), `modules/cart/cart-drawer.tsx`, `modules/cart/cart-item-row.tsx`

**Interfaces:**
- `clampQuantity(value: number, min: number, max: number | null): number` and `parseQuantityInput(text: string): number | null` (uses `parseNumber` from `@nexload-sdk/persian/digits`; `null` for text that is not a whole number).
- `QuantityStepper` props: `{ isDisabled?: boolean; label: string; max?: number | null; min?: number; onChange(value: number): void; size?: "md" | "lg"; value: number }`. Two HeroUI icon buttons (`aria-label` «کاهش تعداد», «افزایش تعداد») and one numeric field (`dir="ltr"`, `inputMode="numeric"`, `aria-label` = `label`). Each target is at least `control` high and wide. The decrease button is disabled at `min`, the increase button at `max`.

- [ ] **Step 1: Write the failing tests:** `clampQuantity(0, 1, 10) === 1`; `(11, 1, 10) === 10`; `(5, 1, null) === 5`; `parseQuantityInput("۱۲") === 12`; `("١٢") === 12`; `("1.5") === null`; `("") === null`; `("abc") === null`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement** and replace the four copies. **Step 4: Run** tests and the token check. PASS. **Step 5: Verify** in the preview: keyboard `Tab` reaches the three controls; typing `۳` sets 3.
- [ ] **Step 6: Commit.** `feat(web): add the quantity stepper primitive`

### Task P14-T2: Layout primitives (W-C2, W-C3, W-C4, W-C5, W-C6)

**Files:**
- Create: `apps/web/src/shared/ui/empty-state.tsx`, `page-header.tsx`, `section-header.tsx`, `breadcrumbs.tsx`, `link-button.tsx`; complete `pagination.tsx`
- Modify: the inline copies in `modules/shop/product-grid.tsx`, `modules/checkout/checkout-panel.tsx`, `modules/cart/cart-drawer.tsx`, `cart-empty-state.tsx`, `cart-order-summary.tsx`, `modules/reviews/product-reviews.tsx`, `modules/profile/_account-ui.tsx`, `modules/landing/_*.tsx` section titles, `modules/shop/_shop-breadcrumbs.tsx`, `product-breadcrumbs.tsx`, `_catalog-pagination.tsx`, `modules/orders/orders-page.tsx`, `modules/content/about-page.tsx`, `modules/inquiries/contact-page.tsx`

**Interfaces:**
- `EmptyState`: `{ action?: ReactNode; description?: string; icon?: ReactNode; title: string }`.
- `PageHeader`: `{ actions?: ReactNode; description?: string; eyebrow?: string; title: string }` renders one `h1` with `text-page-title` (or `text-display` when `size="display"`). `SectionHeader`: same props, renders `h2` with `text-section-title`.
- `Breadcrumbs`: `{ items: Array<{ href?: string; label: string }> }`; a `nav` with `aria-label="مسیر صفحه"`, an ordered list, the last item with `aria-current="page"` and no link.
- `Pagination`: `{ currentPage: number; hrefFor(page: number): string; totalPages: number }`; a `nav` with `aria-label="صفحه‌بندی"`; renders nothing for one page.
- `LinkButton`: `{ children: ReactNode; href: string; size?: "md" | "lg"; variant?: "primary" | "secondary" | "ghost" }`; renders one `next/link` anchor with the button classes. No `button` inside an `a` stays anywhere: `rg -U "<a[^>]*>\s*<(Button|button)" apps/web/src` and `rg -U "<Link[^>]*>\s*<(Button|button)" apps/web/src` print nothing.

- [ ] **Step 1:** Build the five primitives and complete the pagination. **Step 2:** Replace the copies. **Step 3:** Token check, `pnpm --filter web check-types`, compare the touched routes with their screenshots. **Step 4: Commit.** `feat(web): add empty state, headers, breadcrumbs, pagination and link button primitives`

### Task P14-T3: Status message and form field set (W-C7, W-C8, W-T19)

**Files:**
- Create: `apps/web/src/shared/ui/status-message.tsx`; extend `apps/web/src/shared/ui/form-controls.tsx`
- Modify: `modules/shop/product-purchase-panel.tsx`, `modules/reviews/product-reviews.tsx`, `modules/profile/addresses-page.tsx`, `modules/auth/password-reset-form.tsx`, `modules/inquiries/supplier-form.tsx`, `contact-form.tsx`, `modules/checkout/checkout-panel.tsx` (discount code), and every file the check lists for `native-control`

**Interfaces:**
- `StatusMessage`: `{ children: ReactNode; tone: "danger" | "info" | "success" | "warning" }`. `danger` renders `role="alert"`; the others `role="status"` with `aria-live="polite"`. The tone is always passed by the caller; no code searches a message for a word to choose the tone.
- `form-controls.tsx` gains: `FormField` props `{ description?: string; error?: string; isRequired?: boolean; label: string }` (label, hint, error text bound with `aria-describedby`, required mark «*» with the hidden text «الزامی»); `FormSelect`; `FormCheckbox`; `FormNumberInput` (`dir="ltr"`). All are HeroUI components. The local `.field` class is deleted from the two files that define it.

- [ ] **Step 1:** Build. **Step 2:** Replace: the success text in the addresses page uses `tone="success"`; the password reset form passes the tone from its own state. **Step 3:** The allowlist holds no `native-control` entry. `rg "خطا'\)|includes\(\"خطا\"\)" apps/web/src` prints nothing. **Step 4: Commit.** `feat(web): add the status message and one form field set`

### Task P14-T4: Order status chip and display primitives (W-C9, W-C10, W-C11)

**Files:**
- Create: `apps/web/src/modules/orders/order-status-chip.tsx`, `_order-status.test.ts`; `apps/web/src/shared/ui/ltr.tsx`, `money.tsx`, `code-text.tsx`; `apps/web/src/shared/config/labels.ts`
- Modify: `apps/web/src/modules/orders/order-status.ts`, `orders-page.tsx`, `order-detail-page.tsx`, `modules/profile/profile-overview.tsx`, every file that shows a SKU, an order number, a tracking code, a phone or a price

**Interfaces:**
- `orderStatusTone(status: OrderStatus): "danger" | "neutral" | "success" | "warning"` with `match(status).with("delivered", "paid", …).exhaustive()`: `paid`, `delivered` → `success`; `cancelled`, `expired` → `danger`; `pending-payment` → `warning`; `processing`, `shipped` → `neutral`. `orderStatusClass` and both `statusColor` copies are deleted.
- `OrderStatusChip`: `{ status: OrderStatus }`. Exported through `@/modules/orders`.
- `Ltr`: `{ children: ReactNode }` → `<span dir="ltr" className="ltr-isolate">`; `ltr-isolate` is a named utility in `globals.css` (`display: inline-block; unicode-bidi: isolate;`). `CodeText`: `Ltr` with tabular digits for SKU, order number and tracking code. `Money`: `{ amount: number }` → `formatMoney` from `@/shared/lib/format`.
- `labels.ts`: `BRAND_NAME = "کلاهت‌باکس"` and the labels that more than one module repeats. `rg "کلاه‌ت باکس|کلاهت باکس|کلاه‌ت‌باکس" apps/web/src` prints nothing after the change.

- [ ] **Step 1: Write the failing test** for `orderStatusTone`: one assertion per status (7 statuses). **Step 2: Run.** FAIL. **Step 3: Implement** and replace. **Step 4: Run.** PASS. **Step 5: Commit.** `feat(web): add the order status chip and LTR, code and money display primitives`

### Task P14-T5: Split the purchase panel (SPL-1)

**Files:**
- Create: `apps/web/src/modules/shop/_purchase-state.ts`, `_purchase-state.test.ts`, `_variant-selector.tsx`, `_tier-price-list.tsx`, `_mobile-purchase-bar.tsx`, `_product-actions.tsx`
- Modify: `apps/web/src/modules/shop/product-purchase-panel.tsx` (927 lines → the composition only)

**Interfaces:**
- `_purchase-state.ts` (pure): `selectedVariant(variants, selectedId)`, `isOutOfStock(variants): boolean` (every variant has `stockQuantity === 0`), `maxQuantity(variant, policyMax: number): number`, `activeTier(variant, quantity)`, `lineTotal(variant, quantity): number`. Types come from the product page contract.
- `_variant-selector.tsx`: a radio group. `_tier-price-list.tsx`: each tier row is a `button` inside a group with `aria-pressed`; pressing it sets the quantity to the tier minimum (PG-2: keyboard access). `_product-actions.tsx`: wishlist and share. `_mobile-purchase-bar.tsx`: the sticky bar (`z-sticky-bar`).

- [ ] **Step 1: Characterize first.** Before any move, write tests for the five pure functions with values read from the current component's behavior on one seeded product (two variants, one with three tiers): the tier that applies at each boundary quantity, the line total at 1, at the tier minimum and one below it.
- [ ] **Step 2: Run.** FAIL (module missing). **Step 3: Extract** the pure functions, then the four components. Behavior does not change in this task. **Step 4: Run** tests; compare the product page with its screenshot; the panel file is under 200 lines.
- [ ] **Step 5: Commit.** `refactor(web): split the product purchase panel`

### Task P14-T6: Split reviews, addresses and the auth card; format long lines (SPL-3 to SPL-6)

**Files:**
- `modules/reviews/product-reviews.tsx` → `_review-summary.tsx`, `_review-list.tsx`, `_review-card.tsx`, `_review-form-dialog.tsx`
- `modules/profile/addresses-page.tsx` → `_address-list.tsx`, `_address-form-dialog.tsx`, `_address-delete-dialog.tsx`
- `modules/auth/unified-auth-card.tsx` → `_otp-form.tsx`, `_password-form.tsx`, `_auth-card-shell.tsx`
- Format: `modules/orders/*.tsx`, `modules/checkout/checkout-panel.tsx`, `modules/content/about-page.tsx`, `portfolio-page.tsx`, `modules/inquiries/contact-page.tsx`

- [ ] **Step 1:** Run `pnpm exec prettier --write` on the format list. `awk 'length > 200' <file>` prints nothing for each file.
- [ ] **Step 2:** Split the three files, one commit per file. Each new file holds one component; the public file keeps its export name. No behavior change. Each public file ends under 150 lines.
- [ ] **Step 3:** After each split: `pnpm --filter web check-types`, `pnpm --filter web lint`, compare the route with its screenshot, and exercise the flow in the preview (submit a review; add, edit and delete an address; log in by code and by password).
- [ ] **Step 4: Run the phase gate. Commit** (last): `refactor(web): split reviews, addresses and the auth card`

---

## Phase 15 — Pages on the money path

**Items:** PG-1 to PG-6, CAT-4, CAT-6. **Depends on:** 10, 14. **Approvals:** service contract (`content.getSiteChrome` gains `categories`).
**Skills:** `nexload-design`, `nexload-way`, `accessibility`, `frontend-ui-engineering`, `tdd`.

Every task of this phase ends with: the token check, a screenshot at 375 px and 1280 px, and a keyboard pass (every control reachable, focus visible).

### Task P15-T1: Header and navigation (PG-1)

**Files:**
- Modify: `packages/contracts/src/cms/index.ts` and `apps/cms/src/modules/content/content.operations.ts` (`getSiteChrome` output gains `categories: z.array(categoryProjectionSchema.pick({ id: true, slug: true, title: true }))`, active categories, sorted by title)
- Create: `apps/web/src/shared/layout/_header-search.tsx`, `_header-category-menu.tsx`
- Modify: `apps/web/src/shared/layout/header.tsx`, `_header-client.tsx`, `_mobile-navigation-drawer.tsx`

**Interfaces:**
- Search: a `form` with `role="search"`, `action="/shop"`, `method="get"`, one field named `q` (`aria-label` «جست‌وجوی محصول»). It works without JavaScript.
- Category menu: a HeroUI menu on desktop and a list in the mobile drawer; each entry links to `/shop/c/<slug>`.
- Cart count: `itemCount(state)` of P12-T5, shown as a badge with the hidden text «<n> کالا در سبد»; no browser cart call on load.
- The white artefact beside the logo at mobile width while scrolled: find its cause with the preview (scroll to 400 px at 375 px width, screenshot, inspect the header layers), fix the cause, and record it in the commit message.

- [ ] **Step 1:** Extend the operation. **Step 2:** Build the two components. **Step 3: Verify:** `/shop?q=کلاه` opens from the header form; the screenshot at 375 px scrolled shows no artefact. **Step 4: Commit.** `feat(web): add search and the category menu to the header`

### Task P15-T2: Product page (PG-2, CAT-6)

**Files:**
- Modify: `apps/web/src/modules/shop/product-purchase-panel.tsx`, `_product-actions.tsx`, `_mobile-purchase-bar.tsx`, `product-gallery.tsx`

**Interfaces:**
- When `isOutOfStock(variants)`: the variant selector, the stepper and the add button are replaced by the status message «این کالا در حال حاضر موجود نیست.»; `_product-actions.tsx` (wishlist, share) stays visible.
- Gallery: each thumbnail is a `button` with `aria-label` «نمایش تصویر <n> از <total>» and `aria-current` on the active one; the slide region has `role="group"`, `aria-roledescription="اسلاید"` and the same label form; previous and next buttons have labels.

- [ ] **Step 1:** Make the changes. **Step 2: Verify** with a seeded product whose variants all have stock 0: `find` «افزودن به علاقه‌مندی» returns a match and «افزودن به سبد» returns none; `Tab` moves through the thumbnails. **Step 3: Commit.** `fix(web): keep wishlist and share on out-of-stock products and give the gallery button semantics`

### Task P15-T3: Shop list and filters (PG-3, CAT-4)

**Files:**
- Create: `apps/web/src/shared/ui/_card-price.ts`, `_card-price.test.ts`
- Modify: `apps/web/src/shared/ui/product-card.tsx:28-31`, `apps/web/src/modules/shop/_catalog-filters.tsx`, `_catalog-price-field.tsx`, `_catalog-mobile-filters.tsx`

**Interfaces:**
- `cardPrice(card: { maximumPrice: number; minimumPrice: number; minimumTierPrice: number | null }): { amount: number; prefix: "از" | null }`: `prefix` is «از» when `minimumPrice !== maximumPrice`; `amount` is always `minimumPrice`.
- No component calls a state setter during render. The price field and the filters derive their values from props and the draft provider with `useMemo` or plain expressions; the mobile filter summary is derived, not stored.

- [ ] **Step 1: Write the failing test:** `cardPrice({ maximumPrice: 500_000, minimumPrice: 300_000, minimumTierPrice: null })` → `{ amount: 300_000, prefix: "از" }`; equal prices → `{ amount: 300_000, prefix: null }`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** In the two filter files remove every `set…(` call that is not inside an event handler or an effect. **Step 4: Run** the shop tests (`bun test src/modules/shop`). PASS; the React development console shows no "Cannot update a component while rendering" warning on `/shop`.
- [ ] **Step 5: Commit.** `fix(web): show the entry price on cards and remove state changes during render`

### Task P15-T4: Cart (PG-4)

**Files:**
- Modify: `apps/web/src/modules/cart/cart-drawer.tsx`, `cart-page.tsx`, `cart-empty-state.tsx`

**Interfaces:**
- `status === "error"` renders `StatusMessage tone="danger"` «سبد خرید بارگذاری نشد.» with a «تلاش دوباره» button that calls `refreshCart()`. The empty state renders only for `status === "ready"` with zero lines.
- The category chips of the empty cart come from the `categories` of the site chrome (first 6), each a link to `/shop/c/<slug>`.

- [ ] **Step 1:** Make the changes. **Step 2: Verify** with the API stopped: the cart page shows the error and the retry; with the API running and an empty cart it shows the chips from data. **Step 3: Commit.** `fix(web): show cart load errors and build empty-cart chips from data`

### Task P15-T5: Checkout (PG-5)

**Files:**
- Create: `apps/web/src/shared/lib/single-flight.ts`, `single-flight.test.ts`
- Modify: `apps/web/src/modules/checkout/checkout-panel.tsx`

**Interfaces:**
- `singleFlight<T>(run: () => Promise<T>): () => Promise<T>`: while a call is running, every other call returns the same promise; after it settles, the next call runs again.
- `pay()` is wrapped in `singleFlight`; the button shows the pending state and is disabled while it runs. The idempotency keys of `placeOrder` and `createAttempt` are created once per checkout view (kept in a ref), not per press.
- The discount code uses `FormField` with an inline error; the totals list shows subtotal, discount, shipping, tax and total from the server preview.

- [ ] **Step 1: Write the failing test:** two calls before the first resolves invoke `run` once and resolve to the same value; a third call after it settled invokes `run` again; a rejection is shared and does not block the next call.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS. **Step 5: Verify:** double-click the pay button; `read_network_requests` shows one `checkout/orders` call and one `payments/attempts` call. **Step 6: Commit.** `fix(web): make the pay action single-flight and show server totals`

### Task P15-T6: Payment result (PG-6)

**Files:** Modify `apps/web/src/app/(storefront)/payment/result/page.tsx`.

- [ ] **Step 1:** Rebuild the page from `PageHeader`, `StatusMessage` (tone from `paymentResultCopy`), `LinkButton` and a Solar icon per tone. No arbitrary value stays in the file.
- [ ] **Step 2: Verify** each row of the table of P05-T6 by URL in the preview. **Step 3: Run the phase gate. Commit.** `style(web): rebuild the payment result page from primitives`

---

## Phase 16 — Account and content pages

**Items:** PG-7 to PG-11, F-15, CT-1, CT-2, CT-3. **Depends on:** 11, 15. **Approvals:** service and public contract (`content.listArticles` input gains `query`).
**Skills:** `nexload-design`, `nexload-way`, `accessibility`, `persian`, `zod`, `tdd`.

### Task P16-T1: Auth (PG-7)

**Files:** `apps/web/src/modules/auth/_auth-card-shell.tsx`, `_otp-form.tsx`, `_password-form.tsx`, `_auth-field.tsx`, `_auth-submit-button.tsx`, `_phone-field.tsx`

- [ ] **Step 1:** The card is at most 28rem wide and uses `p-block`. Fields use `FormField`; the phone placeholder uses the placeholder token and shows «۰۹۱۲۳۴۵۶۷۸۹». The submit button uses the disabled style of P13-T2. An `SMS_DELIVERY_FAILED` error renders `StatusMessage tone="danger"` with the server message.
- [ ] **Step 2: Verify** at 375 px: screenshot of the empty, the filled, the invalid and the disabled state. **Step 3: Commit.** `style(web): rebuild the auth card states`

### Task P16-T2: Profile, orders and addresses (PG-8)

**Files:**
- Create: `apps/web/src/modules/profile/_address-schema.ts`, `_address-schema.test.ts`
- Modify: `apps/web/src/modules/profile/_address-form-dialog.tsx`, `profile-overview.tsx`, `modules/orders/orders-page.tsx`, `order-detail-page.tsx`

**Interfaces:**
- `addressFormSchema`: `recipientFirstName`, `recipientLastName` (trim, 1..100), `recipientPhone` (`iranMobileSchema()` from `@nexload-sdk/persian/zod`, then converted to the form that the API contract accepts), `province` (one of the names of `IRAN_PROVINCES`, chosen from a select), `city` (1..100), `postalCode` (`postalCodeSchema()`), `addressLine` (5..500), `plaque` (1..20), `unit` (optional).
- The province field becomes a select of the 31 provinces, so new addresses always resolve (M-11).
- Pages are built from `PageHeader`, `EmptyState`, `OrderStatusChip`, `Money`, `CodeText`, `Pagination`.

- [ ] **Step 1: Write the failing test:** a phone `۰۹۱۲ ۳۴۵ ۶۷۸۹` and a postal code `۱۲۳۴۵-۶۷۸۹۰` parse to canonical values; a 9-digit postal code fails with the Persian message of the SDK; a province that is not in the list fails.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS. **Step 5: Verify** the three flows in the preview. **Step 6: Commit.** `feat(web): validate addresses with the shared helpers and rebuild account pages`

### Task P16-T3: Home, trust content and the custom-order demo (PG-9, CT-1, CT-2, CT-3)

**Files:** `apps/web/src/modules/landing/page.tsx`, `_hero.tsx`, `_brands.tsx`, `_quality.tsx`, `_quality-accordion.tsx`, `apps/web/src/modules/custom-order/custom-order-demo.tsx`, `_submitted.tsx`, `_review.tsx`

- [ ] **Step 1 (PG-9):** Find the block that creates the gap of about 100 px above the title at 375 px (screenshot, then inspect computed margins and paddings of the hero and the header offset); remove the cause. Sections use `py-section` and `SectionHeader`.
- [ ] **Step 2 (CT-1):** Remove the Stetson, Akubra and Borsalino logos and their assets from `_brands.tsx` and from `shared/config/assets-manifest.json` through `pnpm --filter web assets:build`. The section is not rendered while it has no logo. Record in the commit message that the owner did not confirm the partners.
- [ ] **Step 3 (CT-2):** Remove every measured claim (a number with a unit or a count, such as «۲۰۰ بار استفاده») from the quality section; keep qualitative text.
- [ ] **Step 4 (CT-3, D-27):** The demo shows a `StatusMessage tone="info"` at the top: «این صفحه پیش‌نمایش سفارش اختصاصی است. سفارش و پرداختی ثبت نمی‌شود.» The last step's button is «ارسال درخواست» and opens `/contact?subject=<encoded «درخواست سفارش اختصاصی»>`; the contact form reads `subject` from the URL with a Zod schema (max 180) and prefills the field. The demo submits nothing itself.
- [ ] **Step 5: Verify** at 375 px and 1280 px. **Step 6: Commit.** `fix(web): remove unconfirmed logos and claims, fix the hero gap and end the demo in the inquiry form`

### Task P16-T4: Content pages and footer (PG-10)

**Files:** `apps/web/src/modules/content/about-page.tsx`, `apps/web/src/modules/inquiries/contact-page.tsx`, `apps/web/src/shared/layout/footer.tsx`

- [ ] **Step 1:** About and contact use `PageHeader` (their headings get the same size as the other pages). Footer: remove the `/` before the column titles; footer text is `text-caption` at least; column titles are `h2` with `text-label`.
- [ ] **Step 2: Verify** and **commit.** `style(web): unify content page headings and fix the footer`

### Task P16-T5: Blog filter and search (PG-11, F-15)

**Files:**
- Modify: `packages/contracts/src/cms/index.ts`, `packages/contracts/src/api/index.ts` (`listArticles` input gains `query: z.string().trim().max(200).optional()`), `apps/cms/src/modules/content/content.operations.ts`, `apps/web/src/modules/blog/blog-index-page.tsx`, `server.ts`, `apps/web/src/modules/content/content.server.ts`
- Create: `apps/web/src/modules/blog/_blog-filters.tsx`; a CMS operation `content.listArticleCategories({}) → Array<articleCategoryProjectionSchema>` (public, active categories)

**Interfaces:**
- The CMS filters with `{ title: { contains: query } }` when `query` is set.
- The page reads `category` and `q` from `searchParams` (Zod), renders the category list as links (`/blogs?category=<slug>`, the active one with `aria-current="true"`) and a search `form` with `method="get"`. The empty result uses `EmptyState` with a link that clears the filters.

- [ ] **Step 1:** Extend the contract and the operations. **Step 2:** Build the filters. **Step 3: Verify:** `/blogs?category=<slug>&q=<word>` lists the matching articles from server HTML. **Step 4: Run the phase gate. Commit.** `feat(blog): add the category filter and search`

---

## Phase 17 — Visual pass

**Items:** VIS-1. **Depends on:** 16. **Approvals:** none.
**Skills:** `nexload-design`, `accessibility`, `web-design-guidelines`, `core-web-vitals`, `verification-before-completion`.

### Task P17-T1: Data pages at desktop width

- [ ] **Step 1:** With seeded data, open at 1280×900: shop list, one product page, a filled cart, checkout, profile, orders, one order detail, blog. For each page record findings in `output/visual-pass.md` under five headings: hierarchy, spacing rhythm, alignment, states (empty, loading, error, disabled), long content (a 90-character product title, a 12-line address, an order with 20 lines).
- [ ] **Step 2:** Fix each finding with tokens and primitives only. A finding that needs a new token changes `DESIGN-SYSTEM.md` in the same commit.
- [ ] **Step 3: Commit** per page: `style(web): visual pass on <page>`

### Task P17-T2: Whole storefront at 375 px

- [ ] **Step 1:** Open every route of P13-T1 at 375×812. Check: no horizontal scroll (`document.documentElement.scrollWidth <= 375`), every control at least 44 px, no text below 12 px (`javascript_tool` over all text nodes), the sticky purchase bar does not cover the last content, the drawer and dialogs fit the viewport.
- [ ] **Step 2:** Fix and commit per route.

### Task P17-T3: Close the allowlist and the release 1 gate

- [ ] **Step 1:** `node scripts/check-design-tokens.mjs --update`. `scripts/design-token-allowlist.json` must be `{}`. Any remaining entry is fixed or moved to a named class in `globals.css` with its reason.
- [ ] **Step 2:** Load `accessibility` and review the money path (shop → product → cart → checkout → result) with the keyboard only and with the accessibility tree (`read_page`): every control has a name; every form error is announced; focus moves into a dialog and returns.
- [ ] **Step 3: Release 1 gate.** Run the phase gate, `pnpm build:ci`, every integration test, and this end-to-end path in the preview with the provider and gateway fakes: log in by code → add to cart → checkout with a shipping method and tax → pay → success page → the order shows number, breakdown and tracking after staff ship it → admin cancels a second paid order → the customer gives a Sheba → admin settles the refund. Record each step's evidence (screenshot or log line) in `output/release-1-evidence.md`.
- [ ] **Step 4: Commit.** `chore(web): close the design token allowlist`

---

# Releases 2 to 4

Phases 18 to 27 cite schema, operations and modules that phases 01 to 17 create. **Every one of these phases starts with the same task T0:**

### Task PNN-T0 (for NN = 18 … 27): Compare the plan with the source

- [ ] **Step 1:** For each name in the phase's "Consumes" list, confirm with `rg` that it exists with the stated signature. For each file in the phase's "Files" lists, confirm the path.
- [ ] **Step 2:** If a name or path differs, STOP, report the difference to the user, and change the plan text of the phase before any code is written. Do not adapt silently.
- [ ] **Step 3:** Ask the user to approve the "Approvals" line of the phase.

---

## Phase 18 — Admin-managed landing, contact, about and portfolio

**Items:** LND-2 to LND-5, CAT-7, F-20 (spec U-12). **Depends on:** 11, 17.
**Approvals:** database schema (globals `landing-page`, `contact-page`, `about-page`, `portfolio-page`); service contract (`content.getLanding` output; `content.getContactPage`, `getAboutPage`, `getPortfolioPage`).
**Consumes:** `managedGlobal`, `seedGlobalOnce`, `isEmptyRichText`, `seoFields`, `limitedText`, `limitedTextarea`, `imageField` (P11-T1); `CACHE_TAGS.global`; `toProductCard` (P10-T4); `SectionHeader`, `PageHeader`, `LinkButton` (P14-T2).
**Skills:** `payload-schema-use` (`field.blocks`), `payload-collection-design`, `payload-revalidate`, `seo`, `nexload-way`, `nexload-design`, `ts-pattern`, `tdd`.

### Task P18-T1: Landing global with typed sections

**Files:**
- Create: `packages/schema/src/content/landing-page.entity.ts`, `apps/cms/src/modules/content/landing-page.global.ts`, `apps/cms/src/modules/content/landing-sections.ts`, `landing-sections.test.ts`; migration `landing_page`
- Modify: `packages/contracts/src/cms/index.ts` (`content.getLanding`), `apps/cms/src/modules/content/content.operations.ts`, `apps/cms/src/seed/content.ts`

**Interfaces:**
- One field `sections: field.blocks` (max 20 rows) plus `seoFields()`. Every block has `visible` (boolean, default `true`). Block slugs and fields:

| `blockType` | Fields (limits) |
| --- | --- |
| `hero` | `eyebrow` (40), `title` (80, required), `text` (300), `primaryButton` and `secondaryButton` (each `label` 24 and `link`), `images` (1 to 4 `imageField`) |
| `about-video` | `title` (80), `text` (400), `link`, `video` (relation to `media`), `poster` (`imageField`) |
| `quality` | `title` (80), `text` (300), `items` (1 to 6: `title` 40, `text` 160, `icon` select `shield-check`, `medal-ribbon`, `needle`, `leaf`, `ruler`, `box`), `image`, `footnote` (160) |
| `brands` | `title` (80), `text` (300), `logos` (0 to 12: `image`, `name` 40, `link`) |
| `products` | `title` (80), `source` (select `newest`, `category`, `manual`), `category` (relation), `products` (relation, many, max 12), `count` (4..12, default 8) |
| `categories` | `title` (80), `categories` (relation, many, max 12) |
| `portfolio-samples` | `title` (80), `images` (1 to 12: `image`, `caption` 80), `link` |
| `customer-reviews` | `title` (80), `count` (3..12, default 6) |
| `articles` | `title` (80), `count` (3..12, default 6) |
| `faq` | `title` (80), `categories` (text values of the FAQ `category` field, many) |
| `call-to-action` | `title` (80), `text` (300), `button` (`label` 24, `link`) |

- A `link` is an `ltrTextField` (max 300) that must start with `/` or `https://`.
- `content.getLanding` output becomes `{ sections: z.array(landingSectionSchema), seoDescription, seoTitle }`, where `landingSectionSchema` is a `z.discriminatedUnion("blockType", …)` of resolved sections: relations are replaced by projections (`productCardSchema`, `categoryProjectionSchema`, `articleCardProjectionSchema`, `mediaProjectionSchema`, FAQ items). The navigation and store fields are removed from this operation here; the layout reads them from `getSiteChrome` since P12-T4.
- Produces (pure): `visibleSections<T extends { blockType: string; visible?: boolean | null }>(sections: T[], isEmpty: (section: T) => boolean): T[]`. A section is dropped when `visible === false` or `isEmpty` is `true`. Empty means: `brands` with no logo; `products`, `categories`, `articles`, `customer-reviews`, `faq`, `portfolio-samples` that resolve to no item.
- Seed (`seedGlobalOnce`), in today's order and with today's text copied from `apps/web/src/modules/landing/_*.tsx`: `hero`, `about-video`, `quality` (without measured claims, CT-2), `products` (`source: "newest"`), `categories` and `portfolio-samples` with `visible: false` (they are hidden today by `discoveryEnabled = false`), `articles`, `faq`. No `brands` block (CT-1).

- [ ] **Step 1: Write the failing test:** `visibleSections` drops a hidden block, drops a `brands` block with `logos: []`, keeps order, and returns `[]` for an empty input.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement** the entity, the global (`managedGlobal`), the resolver in the operation and the seed; fixed schema sequence. **Step 4: Run.** PASS.
- [ ] **Step 5: Commit.** `feat(content): manage landing sections from an admin global`

### Task P18-T2: Storefront renders the sections

**Files:**
- Modify: `apps/web/src/modules/landing/page.tsx:13-24`, `_types.ts`, every `_*.tsx` section component (each takes its content as props), `apps/web/src/modules/content/content.server.ts` (`getLandingData` tagged `CACHE_TAGS.global("landing-page")`, `CACHE_TAGS.products`, `CACHE_TAGS.articles`, `CACHE_TAGS.faqs`)
- Create: `apps/web/src/modules/landing/_call-to-action.tsx`, `_customer-reviews.tsx`

**Interfaces:**
- `page.tsx` maps `sections` with `match(section).with({ blockType: "hero" }, …)…exhaustive()`. `discoveryEnabled` is deleted (CAT-7). When the CMS call fails, the page renders the fallback sections `hero` and `products` from a static object in `_types.ts`; it never throws.
- `generateMetadata` uses `seoTitle` and `seoDescription` through the helper of `@/shared/lib/seo.server`.

- [ ] **Step 1:** Convert the components to props. **Step 2: Verify:** compare `/` with the baseline screenshot of P13-T1 at both widths (the only allowed differences: no brand logos, no measured claims). In the admin panel reorder two sections and hide one; the page follows within the revalidation delay. **Step 3: Commit.** `feat(web): render the landing page from admin-managed sections`

### Task P18-T3: Contact page with a map (LND-2, F-20)

**Files:**
- Create: `packages/schema/src/content/contact-page.entity.ts`, `apps/cms/src/modules/content/contact-page.global.ts`, `apps/web/src/modules/inquiries/_contact-map.tsx`, `_map-embed.ts`, `_map-embed.test.ts`; migration `contact_page`
- Modify: contract and `content.operations.ts` (`content.getContactPage`), `apps/web/src/modules/inquiries/contact-page.tsx`, `apps/web/next.config.ts` (no change unless a frame policy exists)

**Interfaces:**
- Fields: `title` (80), `text` (400), `phone` (`ltrTextField`, 24), `email`, `address` (300), `mapLatitude` (number −90..90, nullable), `mapLongitude` (number −180..180, nullable), `openingHours` (0 to 7 rows: `label` 40, `hours` 40), `socialLinks` (0 to 8 rows: `platform` select `instagram`, `telegram`, `whatsapp`, `eitaa`, `bale`, `rubika`, `linkedin`, `aparat`; `url` starting with `https://`), `seoFields()`. Both coordinates are required together.
- Produces (pure): `mapEmbed(latitude: number, longitude: number): { directionsHref: string; iframeSrc: string }`. Default implementation: the keyless OpenStreetMap embed (`https://www.openstreetmap.org/export/embed.html?bbox=<lon-0.01>,<lat-0.006>,<lon+0.01>,<lat+0.006>&layer=mapnik&marker=<lat>,<lon>`) and `https://www.openstreetmap.org/?mlat=<lat>&mlon=<lon>#map=16/<lat>/<lon>`. Unverified owner input: the map provider. A provider that needs a key (Neshan) changes this one file and adds one client env variable.
- The map is an `iframe` with `title="نقشه محل فروشگاه"`, `loading="lazy"`, `referrerPolicy="no-referrer"`; it is not rendered when a coordinate is `null`.

- [ ] **Step 1: Write the failing test:** `mapEmbed(35.7, 51.4)` returns the two exact URLs with numbers fixed to 5 decimals.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement,** seed from today's contact page text. **Step 4: Run.** PASS; compare `/contact` with its screenshot. **Step 5: Commit.** `feat(content): manage the contact page and its map from an admin global`

### Task P18-T4: About and portfolio globals (LND-3, LND-5)

**Files:**
- Create: `packages/schema/src/content/about-page.entity.ts`, `portfolio-page.entity.ts`, the two globals, migration `about_and_portfolio_pages`
- Modify: contract and operations (`content.getAboutPage`, `content.getPortfolioPage`), `apps/web/src/modules/content/about-page.tsx`, `portfolio-page.tsx`

**Field rule (the backlog records no field list):** read the page component. Every text that the page renders becomes one text field whose limit is the current length rounded up to the next multiple of 20; every image becomes one `imageField`; every repeated group becomes an array whose row limit is the current count plus 4; every link becomes a `link` field. Add `seoFields()`. Write the resulting field list into the commit message.

- [ ] **Step 1:** Derive the fields and seed each global with the current text and images (`seedGlobalOnce`). **Step 2:** Convert the two pages to read their global, with a static fallback equal to the seed. **Step 3: Verify:** both pages equal their baseline screenshots. **Step 4: Run the phase gate. Commit.** `feat(content): manage the about and portfolio pages from admin globals`

---

## Phase 19 — Staff tools and the release 2 parts of order and profile pages

**Items:** P-ORD-1, P-ORD-2, F-5 (notes), F-6 (progress bar, invoice), F-10 (phone, password). **Depends on:** 10.
**Approvals:** database schema (collection `order-notes`; challenge purpose `change-phone`); service and public contract (queue, bulk transition, packing slips, notes, order timeline, phone and password change); **session** (a phone or password change ends all other sessions).
**Consumes:** `applyOrderTransition`, `staffActions`, `staffActor` (P04, P10); `refundProjectionSchema` (P06); `bumpSessionVersion`, `requireCustomer` (P07); `sendTemplateSms` (P08); `OrderActionsPanel` (P10-T5); `trackingUrl` (P09).
**Skills:** `nexload-way` (Payload Admin), `payload`, `payload-operations-server`, `payload-collection-design`, `ts-pattern`, `logger`, `tdd`.

### Task P19-T1: Order work queue (P-ORD-1)

**Files:**
- Create: `apps/cms/src/modules/orders/order-queue.ts`, `order-queue.test.ts`, `apps/cms/src/components/payload/order-queue/order-queue-view.tsx`, `_queue-row.tsx`, `_queue-nav-link.tsx`
- Modify: contract (`orders.getQueue`, `orders.transitionMany`), `order.operations.ts`, `operations.access.ts`, `apps/cms/src/payload.config.ts` (`admin.components.views.orderQueue = { Component: "@/components/payload/order-queue/order-queue-view#OrderQueueView", path: "/order-queue" }`, `admin.components.afterNavLinks`)

**Interfaces:**
- Buckets and their filters (pure `queueBucketWhere(bucket): Where`): `to-prepare` → `status = paid`; `preparing` → `status = processing`; `shipped-without-tracking` → `status = shipped`, `trackingCode` absent, snapshot provider not `pickup` and not `courier`; `pending-refunds` → orders that have a refund with `status = pending`.
- `orders.getQueue({ bucket, page, pageSize ≤ 50 }) → { counts: Record<bucket, number>; items: Array<orderSummarySchema & { customerName; itemCount; nextAction: "processing" | "shipped" | "delivered" | "settle-refund" | "set-tracking" | null }>; page; totalPages }`. Oldest first.
- `orders.transitionMany({ orderIds: 1..50 ids, status: "processing" }) → { results: Array<{ orderId; outcome: "done" | "refused"; reason: TransitionRefusal | null }> }`. Each order runs in its own transaction through `applyOrderTransition`. Only `processing` can be bulk: shipping needs one tracking code per order.
- The view: four tabs with counts, one row per order with one button for `nextAction` (shipping opens an inline tracking field), a checkbox column and one bulk button «شروع آماده‌سازی انتخاب‌شده‌ها» in the first tab. The view holds no status rule; it shows what the operations answer.

- [ ] **Step 1: Write the failing test** for `queueBucketWhere`: the four literal `Where` objects.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement;** `generate:importmap`. **Step 4: Run** and verify in the CMS preview with seeded orders in each bucket (one screenshot per tab). **Step 5: Commit.** `feat(cms): add the order work queue`

### Task P19-T2: Packing slip and address label (P-ORD-2)

**Files:**
- Create: `apps/cms/src/components/payload/packing-slip/packing-slip-view.tsx`, `packing-slip.css`
- Modify: contract (`orders.getPackingSlips`), `order.operations.ts`, `payload.config.ts` (view path `/orders-print`), the queue view (a «چاپ برگه بسته‌بندی» bulk button and a per-row link)

**Interfaces:**
- `orders.getPackingSlips({ orderIds: 1..50 }) → Array<{ address: { city; fullAddress; phone; postalCode; province; receiverName }; items: Array<{ quantity; sku; title; variantTitle }>; number; shippingMethodTitle }>` (staff only).
- The view reads `ids` from the URL (Zod: 1 to 50 positive integers), renders one A5 slip and one 100 mm × 150 mm label per order, and calls `window.print()` from a button. `@page` sizes are set in `packing-slip.css`; each slip and each label starts on a new page; the admin chrome is hidden in print. The slip shows no price: it is not an invoice.

- [ ] **Step 1:** Implement. **Step 2: Verify** with the browser print preview for two orders: four pages, the right sizes, Persian digits, SKU left-to-right. **Step 3: Commit.** `feat(cms): add printable packing slips and address labels`

### Task P19-T3: Internal staff notes (F-5 release 2)

**Files:**
- Create: `packages/schema/src/orders/order-note.entity.ts`, `apps/cms/src/modules/orders/order-note.collection.ts`, `apps/cms/src/components/payload/order-actions/_order-notes.tsx`; migration `order_notes`
- Modify: contract (`orders.addNote`; `orders.getStaffView` output gains `notes`), `order.operations.ts`, `payload.config.ts`, `admin-localization.ts`

**Interfaces:**
- Collection `order-notes`: `order` (relation, required, indexed), `author` (relation to `staff`, required), `body` (textarea, 1..2000). Access: `read` and `create` staff; `update` and `delete` never. It is excluded from every customer projection. `admin.hidden: true` (the notes are read and written in the order panel).
- `orders.addNote({ body, orderId }) → { author: string; body: string; createdAt: string; id }`; staff only. Notes are never logged.

- [ ] **Step 1:** Implement with the fixed schema sequence. **Step 2: Verify** in the order panel as an employee. `rg "order-notes|orderNotes" apps/web packages/contracts/src/api` prints nothing (no customer path). **Step 3: Commit.** `feat(cms): add internal staff notes to orders`

### Task P19-T4: Customer order progress and printable invoice (F-6 release 2)

**Files:**
- Create: `apps/web/src/modules/orders/_order-progress.ts`, `_order-progress.test.ts`, `order-progress.tsx`, `order-invoice-page.tsx`, `apps/web/src/app/(storefront)/profile/orders/[id]/invoice/page.tsx`
- Modify: contract (`orderDetailSchema.timeline`), `apps/cms/src/modules/orders/order-projection.ts`, `apps/web/src/modules/orders/order-detail-page.tsx`

**Interfaces:**
- `orderDetailSchema` gains `timeline: z.array(z.object({ at: z.iso.datetime(), status: orderEntity.fields.status.schema }))`, built from order events of the types `placed` (as `pending-payment`), `paid`, `processing`, `shipped`, `delivered`, `cancelled`, `expired`. Actor names and metadata are not exposed.
- Produces (pure): `progressSteps(status: OrderStatus, timeline: Array<{ at: string; status: OrderStatus }>): Array<{ at: string | null; label: string; state: "current" | "done" | "upcoming" }>` for the fixed path `pending-payment → paid → processing → shipped → delivered` (D-17: fixed statuses only). A `cancelled` or `expired` order returns the steps that were reached as `done` plus one final step with the terminal label and `state: "current"`.
- The progress bar is an ordered list with `aria-current="step"` on the current step. The invoice page shows seller name and support phone (site chrome), buyer name and address, number, date, lines, the amount breakdown, and the line «این برگه فاکتور رسمی نیست.»; it has a print button and print CSS.

- [ ] **Step 1: Write the failing tests:** a `processing` order → `done, done, current, upcoming, upcoming` with the three dates; a `cancelled` order after `paid` → two `done` steps and «لغوشده» as `current`; an `expired` order → one `done` step and «منقضی‌شده».
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS; verify the print preview. **Step 5: Commit.** `feat(orders): show order progress and a printable invoice`

### Task P19-T5: Phone change and password change (F-10 release 2)

**Files:**
- Modify: `packages/schema/src/auth/auth-challenge.entity.ts` (purpose `change-phone`), contract (`auth.requestPhoneChange`, `auth.confirmPhoneChange`, `auth.changePassword`), `apps/cms/src/modules/auth/auth.operations.ts`, API contract and `rpc.ts`, migration `phone_change`
- Create: `apps/web/src/modules/profile/_phone-change-form.tsx`, `_password-change-form.tsx`, `apps/cms/src/modules/auth/account-security.integration.test.ts`

**Interfaces:**
- `auth.requestPhoneChange({ customerId, newPhone }) → { challengeToken; delivery; expiresAt }`: `requireCustomer`; `CONFLICT` when another customer has the phone; the code goes to the **new** number with the `otp` template; the same limits as `requestOtp`.
- `auth.confirmPhoneChange({ challengeToken, code, customerId }) → { phone; sessionVersion }`: consumes the challenge atomically (`consumeChallengeAttempt`), re-checks uniqueness inside the transaction, writes the phone with `overrideAccess: true`, `bumpSessionVersion`.
- `auth.changePassword({ currentPassword?: string; customerId; newPassword (8..128) }) → { sessionVersion }`: when the customer has a password, `currentPassword` is required and verified (a wrong one counts as a failed password attempt); `bumpSessionVersion`.
- API routes `POST /customers/phone/request`, `POST /customers/phone/confirm`, `POST /customers/password`; each re-issues the session cookie with the new version and phone, so the current device stays signed in and every other session ends. Rate limits: 5 per 10 minutes per identity and customer.

- [ ] **Step 1: Write the failing integration tests:** a phone change to a number of another customer answers 409; a confirmed change stores the new phone and raises the version; an old-version assertion answers 401 afterwards; `changePassword` with a wrong current password answers 401 and does not change the version.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS. **Step 5: Run the phase gate. Commit.** `feat(profile): change the phone number and the password while logged in`

---

## Phase 20 — Inventory ledger and low-stock alert

**Items:** P-INV-1, O-1, POL-7 in use. **Depends on:** 08, 19.
**Approvals:** database schema (collection `stock-movements`; `product-variants.stockQuantity` becomes read-only in the admin); service contract (`inventory.adjust`; outbox type `inventory.low-stock`).
**Consumes:** `adjustStock`, `releaseOrderStock`, `StockReason`, `StockActor` (P04-T2); `readCommercePolicy` (P03); `planEventMessages` (P08-T6); `CACHE_TAGS.productById`.
**Skills:** `payload-collection-design`, `payload-schema-use`, `payload-hooks`, `payload-operations-server`, `sql-optimization-patterns`, `nexload-way`, `tdd`.

### Task P20-T1: Ledger inside the stock module

**Files:**
- Create: `packages/schema/src/catalog/stock-movement.entity.ts`, `apps/cms/src/modules/catalog/stock-movement.collection.ts`, `apps/cms/src/modules/catalog/stock-ledger.integration.test.ts`; migration `stock_movements`
- Modify: `apps/cms/src/modules/catalog/stock.ts`, `product-variant.collection.ts`, `payload.config.ts`, `admin-localization.ts`

**Interfaces:**
- Collection `stock-movements`: `variant` (relation, required, indexed), `delta` (integer, not 0), `reason` (select of `StockReason`), `order` (relation, nullable, indexed), `actorType` (select), `actorId` (text, nullable), `note` (text, max 300, nullable), `balanceAfter` (integer ≥ 0). Access: `read` staff; `create`, `update`, `delete` never (only the stock module writes, with `overrideAccess: true`). Admin list: `defaultColumns: ["variant", "delta", "reason", "balanceAfter", "createdAt"]`, group «فروشگاه», label «گردش موجودی».
- `adjustStock` gains the optional input `note` and now: runs the update with `RETURNING stock_quantity`, then inserts the ledger row with `balanceAfter` in the same transaction. A stock change without a ledger row is impossible.
- `stockQuantity` field access becomes `update: () => false`. A `beforeChange` hook on variant **create** stores the incoming stock, sets the column to 0, and an `afterChange` hook (create only) calls `adjustStock({ delta: initial, reason: "manual-count" })` when the initial value is above 0.
- Migration `up` backfill: one row per variant with `delta = stock_quantity`, `reason = 'correction'`, `actor_type = 'system'`, `note = 'opening balance'`, `balance_after = stock_quantity`, for variants with stock above 0.

- [ ] **Step 1: Write the failing integration tests:** after `placeOrder` for 2 units and a customer cancel, the ledger holds `-2 / order-placed` and `+2 / order-cancelled` for the variant, and `SUM(delta)` equals `stock_quantity`; a failed `adjustStock(-99)` writes no row; a new variant created with stock 7 has one `+7 / manual-count` row.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement** with the fixed schema sequence. **Step 4: Run.** PASS.
- [ ] **Step 5: Commit.** `feat(inventory): record every stock change in a ledger`

### Task P20-T2: Manual count and the ledger check

**Files:**
- Create: `apps/cms/src/modules/catalog/inventory.operations.ts`, `apps/cms/src/components/payload/stock-adjust/stock-adjust-field.tsx`, `apps/cms/src/scripts/check-stock-ledger.ts`
- Modify: contract (`inventory.adjust`), `operations.ts`, `operations.access.ts`, `product-variant.collection.ts` (a `ui` field with the component)

**Interfaces:**
- `inventory.adjust({ countedQuantity: int ≥ 0, note: 1..300, variantId }) → { balanceAfter: number; delta: number }`: staff; locks the variant row, computes `delta = countedQuantity - current`, calls `adjustStock` with reason `manual-count`; a zero delta answers `CONFLICT`.
- The field component: the current stock, a number field «موجودی شمارش‌شده», a note field and a «ثبت شمارش» button.
- The script prints every variant where `SUM(delta) <> stock_quantity` and exits non-zero when one exists. Run: `pnpm --filter cms payload run src/scripts/check-stock-ledger.ts`.

- [ ] **Step 1:** Implement; `generate:importmap`. **Step 2: Verify:** a count in the admin panel changes the stock and adds one row; the script prints nothing after the backfill. **Step 3: Commit.** `feat(inventory): add the manual stock count and the ledger check`

### Task P20-T3: Low-stock alert and out-of-stock visibility (POL-7)

**Files:**
- Create: `apps/cms/src/modules/catalog/low-stock.ts`, `low-stock.test.ts`
- Modify: `stock.ts`, contract (outbox `inventory.low-stock` with `{ quantity; variantId }`), `notification-projector.ts` and its task (context: product title and variant title), `apps/cms/src/modules/catalog/catalog.operations.ts`, `payload.config.ts` (nav link «کالاهای رو به اتمام» to the variant list filtered by `stockQuantity <= threshold`)

**Interfaces:**
- Produces (pure): `crossedLowStock(previous: number, next: number, threshold: number): boolean` → `true` only when `threshold > 0`, `previous > threshold` and `next <= threshold`.
- `adjustStock` writes the outbox row when the change crosses the threshold of `readCommercePolicy(req).inventory.lowStockThreshold`. The projector maps it to `admin-low-stock` with `productName = "<product title> <variant title>"` and `quantity`.
- `listStorefrontProducts`: when `inventory.hideOutOfStock` is `true`, products whose active variants all have stock 0 are left out (same intersection technique as the price filter).

- [ ] **Step 1: Write the failing tests:** `crossedLowStock(6, 5, 5)` → `true`; `(5, 4, 5)` → `false` (already below); `(10, 6, 5)` → `false`; `(6, 0, 5)` → `true`; `(6, 5, 0)` → `false` (disabled); `(4, 9, 5)` → `false`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run** all CMS tests. PASS. **Step 5: Run the phase gate. Commit.** `feat(inventory): alert admins on low stock and hide out-of-stock products by policy`

---

## Phase 21 — Search, SEO fields, free-shipping progress, catalog filters

**Items:** CAT-5, P-SRCH-1, P-SRCH-2 (synonym table only), F-2, P-SEO-2, P-PROMO-3, F-14 (spec U-15). **Depends on:** 15.
**Approvals:** database schema (`searchKey` on products, categories, tags; `pg_trgm` extension and GIN indexes; `products.soldQuantity`; `commerce-policy.search.synonyms`); service and public contract (product and category projections, listing input, cart quote).
**Consumes:** `readCommercePolicy`; `shippingCost`, `ShippingRule` (P09-T2); `applyOrderTransition` (P04-T4); `productCardSchema.rating` (P10-T3); `EmptyState`.
**Skills:** `payload-fields-iranian-fields` (`searchKeyField`), `persian`, `sql-optimization-patterns`, `seo`, `payload-schema-use`, `tdd`.

### Task P21-T1: Normalized Persian search

**Files:**
- Modify: `packages/schema/src/semantic-fields.ts` (`canonicalSearchKey(sources: string[])` on `searchKeyField`), `packages/schema/src/catalog/{product,category,tag}.entity.ts`, `packages/schema/src/settings/commerce-policy.entity.ts` (group `search`: `synonyms`, 0 to 100 rows, each `terms`: text, max 200, comma-separated words)
- Create: `apps/cms/src/modules/catalog/product-search.ts`, `product-search.test.ts`, `apps/cms/src/scripts/backfill-search-keys.ts`; migration `search_keys`
- Modify: `apps/cms/src/modules/catalog/catalog.operations.ts:324`, `apps/cms/src/modules/settings/commerce-policy.ts`

**Interfaces:**
- `searchKey` on the three entities with `sources: ["title"]`.
- Migration `up` adds: `CREATE EXTENSION IF NOT EXISTS pg_trgm;` and one `GIN (search_key gin_trgm_ops)` index per table, plus one on `product_variants (sku gin_trgm_ops)`.
- Produces (pure): `expandQuery(query: string, synonymGroups: string[][]): string[]` (the normalized query, plus one variant per synonym of a word that occurs in it; at most 8 variants; duplicates removed) and `parseSynonymGroups(rows: Array<{ terms: string }>): string[][]` (split on `,` and `،`, normalized with `toSearchKey`, groups with fewer than 2 terms dropped).
- Produces: `searchProductIds(req: PayloadRequest, query: string): Promise<number[] | null>` (`null` for an empty query). It unions: products whose `searchKey` is `like` any expanded query (`toSearchQuery`); products of variants whose `sku` contains the raw trimmed query; products linked to categories or tags whose `searchKey` matches. `listStorefrontProducts` pushes the result into `constrainedProductIds`; the `title contains` filter is deleted.
- The backfill script re-saves products, categories and tags in batches of 100 with `context: { skipRevalidate: true }`, then calls `revalidator.send({ tags: [CACHE_TAGS.catalog] })` once.

- [ ] **Step 1: Write the failing tests:** `parseSynonymGroups([{ terms: "کپ، کلاه نقاب‌دار" }, { terms: "تک" }])` → one group of two normalized terms; `expandQuery("كپ مشكي", groups)` holds the normalized form of «کپ مشکی» and of «کلاه نقاب‌دار مشکی»; a query with Arabic `ي`/`ك` and Persian digits normalizes to the same key as its Persian spelling.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement;** fixed schema sequence; run the backfill on the development database. **Step 4: Run.** PASS. Add an integration test: a product titled «کلاه نقاب‌دار مشکی» is found by «كلاه نقابدار», by its SKU, and by its category title.
- [ ] **Step 5: Web:** the empty search result of `/shop` uses `EmptyState` with the query echoed and the category links of the site chrome. **Step 6: Commit.** `feat(catalog): search products with normalized Persian keys, SKU, categories, tags and synonyms`

### Task P21-T2: Product and category SEO fields (F-2, P-SEO-2)

**Files:**
- Modify: contract (`catalog.getProductPage` output and `categoryProjectionSchema` gain `seoDescription`, `seoTitle`), `catalog.operations.ts` (`toCategory`, product page), `apps/web/src/modules/shop/catalog-metadata.ts`, the product and category routes
- Modify: `apps/web/src/shared/lib/seo.server.test.ts`

**Interfaces:**
- Metadata: `title = seoTitle ?? title`; `description = seoDescription ?? <current fallback>`. Through the existing helper of `seo.server.ts`. No `nexloadSeo` plugin and no redirect table (D-24).

- [ ] **Step 1: Write the failing tests** in `seo.server.test.ts`: a product with `seoTitle: "عنوان سئو"` yields that title; a product with `seoTitle: null` yields exactly the title it yields today (copy the expectation from the existing test).
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS. **Step 5: Commit.** `feat(seo): use product and category SEO fields in metadata`

### Task P21-T3: Free-shipping progress in the cart (P-PROMO-3)

**Files:**
- Create: `apps/cms/src/modules/checkout/free-shipping-progress.ts`, `free-shipping-progress.test.ts`
- Modify: contract (`cartQuoteSchema` gains `freeShipping: z.object({ remaining: money, threshold: money }).nullable()`), `apps/cms/src/modules/carts/cart.operations.ts` (`quote`), `apps/web/src/modules/cart/cart-order-summary.tsx`, `cart-drawer.tsx`

**Interfaces:**
- Produces (pure): `freeShippingProgress(discountedSubtotal: number, thresholds: Array<number | null>): { remaining: number; threshold: number } | null`: the smallest non-null threshold; `remaining = max(0, threshold - discountedSubtotal)`; `null` when no threshold exists. `quote` passes the `freeAbove ?? globalFreeThreshold` of every active `prepaid` method.
- Web copy: remaining above 0 → «برای ارسال رایگان <Money> دیگر خرید کنید.» with a progress bar (`role="progressbar"`, `aria-valuenow`); remaining 0 → «ارسال این سفارش رایگان است.» The number always comes from the server.

- [ ] **Step 1: Write the failing tests:** `(380_000, [500_000, 1_000_000, null])` → `{ remaining: 120_000, threshold: 500_000 }`; `(600_000, [500_000])` → `{ remaining: 0, threshold: 500_000 }`; `(1, [null])` → `null`; `(1, [])` → `null`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS. **Step 5: Commit.** `feat(cart): show the progress to free shipping`

### Task P21-T4: Availability filter and best-selling sort (F-14)

**Files:**
- Modify: `packages/schema/src/catalog/product.entity.ts` (`soldQuantity`: integer, default 0, minimum 0, read-only), `apps/cms/src/modules/orders/order-transitions.ts`, contract (listing input `inStock: z.boolean().optional()`, sort value `best-selling`), `catalog.operations.ts`, API contract, `apps/web/src/modules/shop/_catalog-state.ts` and its test, `_catalog-filters.tsx`, `_catalog-toolbar.tsx`, `apps/web/src/shared/ui/product-card.tsx`; migration `product_sold_quantity`

**Interfaces:**
- `applyOrderTransition` adds each order item quantity to `products.sold_quantity` on `paid`, and subtracts it on a cancel that opens a refund (one SQL statement per product; never below 0).
- Migration backfill: sum of item quantities of orders in `paid`, `processing`, `shipped`, `delivered`.
- `inStock: true` keeps products with at least one active variant with stock above 0. `best-selling` sorts by `-soldQuantity`, then `-createdAt`.
- URL state: `stock=1` and `sort=best-selling`. The card shows the rating (`rating.average` with one decimal in Persian digits and the count) only when `rating` is not `null`.

- [ ] **Step 1: Extend `_catalog-state.test.ts`:** `stock=1&sort=best-selling` round-trips; an unknown sort falls back to `newest`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS. **Step 5: Run the phase gate. Commit.** `feat(catalog): add the availability filter, the best-selling sort and card ratings`

---

## Phase 22 — Structured product attributes

**Items:** P-PDP-2, R-2. **Depends on:** 21.
**Approvals:** database schema (collection `attribute-values`; variant fields `color`, `size`; product fields `materials`, `seasons`, `gender`, `style`); service and public contract (facets, listing input, product page).
**Consumes:** `searchProductIds`, `listStorefrontProducts` intersection pattern, `CACHE_TAGS`, `revalidator.hooks`, `_catalog-state.ts`.
**Skills:** `payload-collection-design`, `payload-schema-use`, `payload-fields-slug`, `seo`, `ts-pattern`, `nexload-way`, `tdd`.

### Task P22-T1: Attribute values

**Files:**
- Create: `packages/schema/src/catalog/attribute-value.entity.ts`, `apps/cms/src/modules/catalog/attribute-value.collection.ts`, `apps/cms/src/modules/catalog/attribute-kind.ts`, `attribute-kind.test.ts`; migration `product_attributes`
- Modify: `product.entity.ts`, `product-variant.entity.ts`, the two collections, `payload.config.ts`, `admin-localization.ts`, `revalidation-rules.ts`

**Interfaces:**
- `ATTRIBUTE_KINDS = ["color", "size", "material", "season", "gender", "style"] as const`. The list is fixed in the schema; the values are admin data.
- Collection `attribute-values`: `attribute` (select of the kinds, required, indexed), `title` (text, 60, required), `slug` (`canonicalSlug` from `title`), `swatch` (`ltrTextField`, `^#[0-9A-Fa-f]{6}$`, nullable; only for `color`), `sortOrder`. Unique index on `(attribute, slug)`. Access: read public, write staff. Label «مقدار ویژگی», group «فروشگاه».
- Variant: `color`, `size` (relations to `attribute-values`, nullable, indexed, `filterOptions` by `attribute`). Product: `materials`, `seasons` (relation, many), `gender`, `style` (relation, single, nullable), each with `filterOptions`.
- Produces (pure): `attributeMismatch(expected: AttributeKind, value: { attribute: AttributeKind } | null): boolean`. A `beforeValidate` hook on products and variants loads the related values and throws `APIError("مقدار انتخاب‌شده با نوع ویژگی سازگار نیست.", 400)` on a mismatch.
- Seed values: colours «مشکی», «سفید», «سرمه‌ای», «طوسی», «کرم»; sizes «S», «M», «L», «XL», «فری‌سایز»; styles «کپ», «باکت», «بینی», «فدورا», «آفتابی»; seasons «بهار و تابستان», «پاییز و زمستان»; genders «مردانه», «زنانه», «مشترک»; materials «کتان», «پشم», «پلی‌استر», «چرم».

- [ ] **Step 1: Write the failing test:** `attributeMismatch("color", { attribute: "size" })` → `true`; `("color", { attribute: "color" })` → `false`; `("color", null)` → `false`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement;** fixed schema sequence. **Step 4: Run.** PASS. **Step 5: Commit.** `feat(catalog): add structured attribute values`

### Task P22-T2: Facets, filters and the product page contract

**Files:**
- Modify: contract (`listStorefrontFacets` output gains `attributes: Record<"color" | "size" | "material" | "season" | "style", Array<{ slug; swatch: string | null; title }>>`; listing input gains `colors`, `sizes`, `materials`, `seasons`, `styles` (each `z.array(z.string()).max(20).default([])`); `productVariantProjectionSchema` gains `color` and `size` (`{ id; slug; swatch; title } | null`); product page gains `attributes: Array<{ kind; values: Array<{ slug; title }> }>`), `catalog.operations.ts`, API contract
- Create: `apps/cms/src/modules/catalog/attribute-filter.ts`, `attribute-filter.integration.test.ts`

**Interfaces:**
- Five filters (the backlog's start set): colour, size, material, season, style. Gender is stored and shown on the product page, and is not a filter.
- Produces: `filterProductIdsByAttributes(req, input): Promise<number[] | null>` (`null` when no attribute filter is set). Values of one kind are joined with OR; kinds are joined with AND. Colour and size match active variants; with `inStock: true` they match variants with stock above 0, so "black in stock" means a black variant in stock.
- Facets list only values that at least one published product uses.

- [ ] **Step 1: Write the failing integration tests:** two colours of one kind return the union; a colour and a style return the intersection; a colour with `inStock` excludes a product whose only variant of that colour has stock 0.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS. **Step 5: Commit.** `feat(catalog): filter products by structured attributes`

### Task P22-T3: Storefront filters, variant selector and JSON-LD

**Files:**
- Modify: `apps/web/src/modules/shop/_catalog-state.ts`, `_catalog-state.test.ts`, `_catalog-draft.ts`, `_catalog-draft.test.ts`, `_catalog-filters.tsx`, `_catalog-mobile-filters.tsx`, `_catalog-active-filters.tsx`, `_variant-selector.tsx`, `product-details.tsx`, `apps/web/src/shared/lib/seo.server.ts`
- Create: `apps/web/src/modules/shop/_catalog-attribute-field.tsx`, `apps/cms/src/scripts/list-products-missing-attributes.ts`

**Interfaces:**
- URL keys: `color`, `size`, `material`, `season`, `style`, each repeated. The draft scope union gains `attributes`; every `match` over the scope stays exhaustive.
- One field component renders a kind as a checkbox group; the colour kind shows the swatch beside the title (the title is the accessible name; colour is never the only signal).
- The variant selector groups by colour and size when the variants carry them; else it keeps the flat list.
- Product JSON-LD gains `color`, `material` and `size` through the product entity of `@nexload-sdk/seo` (`additionalProperty` for season and style).
- The script prints published products that lack `style` or whose variants lack `color` or `size`: the list for the one-time clean-up by the shop.

- [ ] **Step 1: Extend the two state tests:** `color=black&color=white&style=cap` round-trips; clearing the `attributes` scope removes the five keys and keeps price and category.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS; verify in the preview at both widths. **Step 5: Run the phase gate. Commit.** `feat(web): add attribute filters, grouped variants and attribute structured data`

---

## Phase 23 — Product page experience and order rules

**Items:** P-PDP-1, P-PDP-3, P-PDP-4, F-17, W-3. **Depends on:** 22.
**Approvals:** database schema (collection `size-guides`; `product-media.color`; variant fields `minimumOrderQuantity`, `orderMultiple`; `commerce-policy.cart.minimumOrderAmount`); service and public contract (product page, `carts.setItems`, `catalog.copyPricingTiers`).
**Consumes:** `attribute-values` (P22); `planCartMerge` policy input, `requireCartOwner` (P04, P07); `QuantityStepper` (P14-T1); `_purchase-state.ts` (P14-T5); `classifyCheckoutError` (P04-T5).
**Skills:** `payload-collection-design`, `payload-schema-use`, `nexload-way`, `nexload-design`, `accessibility`, `persian`, `tdd`.

### Task P23-T1: Size guide and head-size helper (P-PDP-1)

**Files:**
- Create: `packages/schema/src/catalog/size-guide.entity.ts`, `apps/cms/src/modules/catalog/size-guide.collection.ts`, `apps/web/src/modules/shop/_size-match.ts`, `_size-match.test.ts`, `_size-guide.tsx`; migration `size_guides`
- Modify: contract (product page gains `sizeGuide`), `catalog.operations.ts`, `product-purchase-panel.tsx`

**Interfaces:**
- Collection `size-guides`: `style` (relation to `attribute-values` of kind `style`, required, unique: one guide per product type), `howToMeasure` (textarea, 600), `image` (`imageField`), `rows` (1 to 12: `sizeLabel` 12, `minCm` and `maxCm` numbers 40..75 with one decimal, `minCm <= maxCm`), `freeSizeRange` (group, nullable: `minCm`, `maxCm`).
- Product page: `sizeGuide: { freeSizeRange: { maxCm; minCm } | null; howToMeasure: string | null; image: mediaProjection | null; rows: Array<{ maxCm; minCm; sizeLabel }> } | null`, from the guide of the product's `style`.
- Produces (pure): `matchSize(rows: Array<{ maxCm: number; minCm: number; sizeLabel: string }>, headCm: number): string | null` (the first row with `minCm <= headCm <= maxCm`).
- UI: a «راهنمای سایز» button opens a dialog with the table, the "how to measure" text and picture, and a field «دور سر (سانتی‌متر)» (`FormNumberInput`, accepts Persian digits); the matching row is marked and announced in a `role="status"` line «سایز مناسب شما: <label>» or «سایز مناسبی در این جدول پیدا نشد.» A free-size product shows its range instead of the field.

- [ ] **Step 1: Write the failing tests:** rows `S 54–55.9`, `M 56–57.9`, `L 58–59.9`: `matchSize(rows, 56)` → `"M"`; `55.9` → `"S"`; `57.95` → `null` (a gap is not guessed); `53` → `null`; `[]` → `null`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement;** fixed schema sequence. **Step 4: Run.** PASS. **Step 5: Commit.** `feat(catalog): add the size guide and the head-size helper`

### Task P23-T2: Images per colour (P-PDP-3)

**Files:**
- Modify: `packages/schema/src/catalog/product-media.entity.ts` (`color`: relation to `attribute-values` of kind `color`, nullable), contract (`gallery[].colorId: number | null`), `catalog.operations.ts`, `apps/web/src/modules/shop/product-gallery.tsx`
- Create: `apps/web/src/modules/shop/_gallery-order.ts`, `_gallery-order.test.ts`; migration `product_media_color`

**Interfaces:**
- Produces (pure): `orderGallery<T extends { colorId: number | null }>(images: T[], selectedColorId: number | null): T[]`: images of the selected colour first, then images without a colour, then the others; the relative order inside each group is kept; the result is never empty when the input is not empty.

- [ ] **Step 1: Write the failing tests:** colours `[1, null, 2, 1]` with selection `1` → indexes `[0, 3, 1, 2]`; selection `3` (no image) → `[1, 0, 2, 3]`; selection `null` → the input order.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement;** selecting a colour in the variant selector moves the gallery to the first image. **Step 4: Run.** PASS. **Step 5: Commit.** `feat(catalog): show the images of the selected colour first`

### Task P23-T3: Order rules per variant and per order (W-3)

**Files:**
- Modify: `product-variant.entity.ts` (`minimumOrderQuantity`, `orderMultiple`: integers ≥ 1, default 1), `commerce-policy.entity.ts` and its parser (`cart.minimumOrderAmount`: money, nullable), contract (variant projection gains both fields; cart and checkout errors), `cart.operations.ts`, `checkout.operations.ts`, `checkout-errors.ts`; migration `order_rules`
- Create: `packages/schema/src/catalog/order-rules.ts`, `order-rules.test.ts`
- Modify: `apps/web/src/shared/ui/quantity-stepper.tsx` (prop `step`), `_purchase-state.ts`

**Interfaces:**
- Produces (pure, in `packages/schema`, used by CMS and Web): `lineQuantityIssue(quantity: number, rule: { maximum: number; minimum: number; multiple: number }): "above-maximum" | "below-minimum" | "not-multiple" | null` and `nearestValidQuantity(quantity, rule): number` (rounds up to the next multiple that is at least the minimum, capped at the largest valid value not above the maximum).
- `carts.setItem` answers `CONFLICT` with the message of the issue for an invalid quantity (quantity 0 always removes the line). `resolveCheckout` re-checks every line and throws `Error("LINE_QUANTITY_INVALID")`; it throws `Error("MINIMUM_ORDER_AMOUNT")` when `discountedSubtotal < minimumOrderAmount`. Both are conflict codes. `checkout.preview` adds `minimumOrderAmountGap: money.nullable()`.
- The stepper steps by `orderMultiple` and starts at `minimumOrderQuantity`; the product page shows «حداقل سفارش: <n> عدد» and «فروش در بسته‌های <m> تایی» when the values are above 1.

- [ ] **Step 1: Write the failing tests:** rule `{ minimum: 12, multiple: 12, maximum: 1000 }`: `12` → `null`; `6` → `below-minimum`; `18` → `not-multiple`; `1008` → `above-maximum`; `nearestValidQuantity(13, rule)` → `24`; `(1, rule)` → `12`; `(1005, rule)` → `996`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement;** fixed schema sequence. **Step 4: Run.** PASS. **Step 5: Commit.** `feat(checkout): add minimum quantity, pack multiples and a minimum order amount`

### Task P23-T4: Bulk order matrix (P-PDP-4)

**Files:**
- Modify: contract (`carts.setItems`), `cart.operations.ts`, API contract and `rpc.ts` (`PUT /cart/items`), `apps/web/src/modules/cart/cart-provider.tsx`
- Create: `apps/web/src/modules/shop/_bulk-matrix.ts`, `_bulk-matrix.test.ts`, `_bulk-order-matrix.tsx`

**Interfaces:**
- `carts.setItems({ …owner, items: 1..60 × { quantity: int ≥ 0; variantId } }) → cartProjectionSchema`: one transaction; every line is validated with `lineQuantityIssue`; one invalid line fails the whole call with `CONFLICT`.
- Produces (pure): `matrixModel(variants): { colors: Array<{ id; title; swatch }>; sizes: Array<{ id; title }>; cell(colorId, sizeId): VariantCell | null } | null`: `null` unless at least 6 active variants each have a colour and a size. `matrixTotals(cells: Array<{ quantity; variant }>): { lineTotals: number[]; total: number; units: number }` with the tier price of each cell's own quantity.
- UI: a `table` with colours as row headers and sizes as column headers, one stepper-less numeric field per cell (`aria-label` «تعداد <colour> سایز <size>»), a live total, and one button «افزودن همه به سبد». Below 768 px the same data renders as a list grouped by colour. The matrix is offered beside the normal selector, not instead of it.

- [ ] **Step 1: Write the failing tests:** 6 variants (2 colours × 3 sizes) produce a model; 5 produce `null`; a missing combination gives `cell(...) === null`; totals use each cell's own tier.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS; verify with the keyboard and at 375 px. **Step 5: Commit.** `feat(shop): add the bulk order matrix`

### Task P23-T5: Copy a tier table to sibling variants (F-17)

**Files:**
- Modify: contract (`catalog.copyPricingTiers({ sourceVariantId }) → { updatedVariantIds: number[] }`), `catalog.operations.ts`, `operations.access.ts`, `product-variant.collection.ts`
- Create: `apps/cms/src/components/payload/copy-tiers/copy-tiers-button.tsx`

**Interfaces:**
- Staff only. One transaction. It writes the source's `pricingTiers` to every other variant of the same product through `req.payload.update` (so `validateVariantPricing` and the revalidation hooks run). The button asks for a confirmation that names the number of variants.

- [ ] **Step 1:** Implement; `generate:importmap`. **Step 2: Verify** in the admin panel on a product with three variants. **Step 3: Run the phase gate. Commit.** `feat(catalog): copy a tier table to the sibling variants`

---

## Phase 24 — Store reviews and returns

**Items:** F-18, F-8, POL-2 in use, A-6, A-9. **Depends on:** 18, 20.
**Approvals:** database schema (`reviews.subject`, optional `reviews.product`, a partial unique index; collection `return-requests`); service and public contract (store review operations; return operations; order actions).
**Consumes:** `readCommercePolicy` (P03); `aggregateDelta` (P10-T3); `openRefund` (P06-T2); `adjustStock` with reason `return` (P04-T2, P20-T1); `customerActions`, `staffActions` (P04, P10); landing block `customer-reviews` (P18-T1); `OrderActionsPanel`.
**Skills:** `payload-collection-design`, `payload-schema-use`, `payload-operations-server`, `ts-pattern`, `nexload-way`, `tdd`.

### Task P24-T1: Reviews of the shop (F-18)

**Files:**
- Modify: `packages/schema/src/reviews/review.entity.ts` (`subject`: select `product`, `store`, default `product`, indexed; `product` nullable), `review.collection.ts`, contract (`reviews.submitStoreReview`, `reviews.listStoreReviews`), `review.operations.ts`, `content.operations.ts` (landing resolver), API contract and `rpc.ts`; migration `store_reviews`
- Create: `apps/web/src/modules/reviews/store-review-form.tsx`

**Interfaces:**
- Migration: a partial unique index `reviews (customer_id) WHERE subject = 'store'`; the existing unique index on `(customer, product)` stays. A `beforeValidate` hook requires `product` when `subject === "product"` and forbids it when `subject === "store"`.
- `reviews.submitStoreReview({ body, customer, rating, title? })`: `requireCustomer`; `FORBIDDEN` unless `policy.reviews.storeReviewsEnabled` and the customer has at least one `delivered` order (A-9); status follows `approvalRequired`. `reviews.listStoreReviews({ page, pageSize ≤ 20 })`: approved store reviews, public.
- The `customer-reviews` landing block resolves to the newest approved store reviews (`count`). The form is linked from the detail page of a delivered order: «ثبت نظر درباره فروشگاه».

- [ ] **Step 1: Write the failing integration tests:** a customer without a delivered order gets 403; with one, the review is created `pending`; a second store review by the same customer answers 409; product aggregates do not change for a store review.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS. **Step 5: Commit.** `feat(reviews): add reviews of the shop`

### Task P24-T2: Return eligibility (pure)

**Files:**
- Create: `apps/cms/src/modules/returns/return-policy.ts`, `return-policy.test.ts`

**Interfaces:**
- Produces:

```ts
export type ReturnRefusal = "already-returned" | "excluded-category" | "not-delivered" | "returns-disabled" | "window-closed";
export type ReturnLine = { categoryIds: number[]; orderItemId: number; quantity: number; returnedQuantity: number };
export function returnWindowEnd(order: { deliveredAt: string | null; shippedAt: string | null }, policy: CommercePolicy["returns"]): string | null;
export function returnEligibility(input: { lines: ReturnLine[]; now: number; order: { deliveredAt: string | null; shippedAt: string | null; status: OrderStatus }; policy: CommercePolicy["returns"] }):
  | { eligible: true; lines: Array<{ maxQuantity: number; orderItemId: number }>; windowEndsAt: string }
  | { eligible: false; reason: ReturnRefusal };
```

- Rules: disabled → `returns-disabled`; status not `delivered` → `not-delivered`; the window starts at `deliveredAt` or `shippedAt` by `windowStartsAt` and lasts `windowDays` × 24 hours, inclusive at its end; a line whose categories intersect `excludedCategoryIds` is left out; a line with `returnedQuantity >= quantity` is left out; no line left → `excluded-category` when every line was excluded, else `already-returned`.

- [ ] **Step 1: Write the failing tests:** delivered 6 days ago with a 7-day window → eligible; exactly at the window end → eligible; one millisecond later → `window-closed`; `shipped` status → `not-delivered`; all lines in an excluded category → `excluded-category`; a line returned 1 of 3 → `maxQuantity: 2`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS. **Step 5: Commit.** `feat(returns): add the return eligibility rules`

### Task P24-T3: Return requests end to end (F-8)

**Files:**
- Create: `packages/schema/src/returns/return-request.entity.ts`, `apps/cms/src/modules/returns/return-request.collection.ts`, `return.operations.ts`, `returns.integration.test.ts`, `apps/cms/src/components/payload/order-actions/_return-requests.tsx`, `apps/web/src/modules/orders/_return-request-form.tsx`; migration `return_requests`
- Modify: contract (`returns.*`; `orderSummarySchema.availableActions` gains `request-return`; `orderDetailSchema.returns`), `order-lifecycle.ts` (`customerActions` takes the eligibility result), `order-projection.ts`, `operations.ts`, `operations.access.ts`, API contract and `rpc.ts`, `order-detail-page.tsx`

**Interfaces:**
- Collection `return-requests`: `order`, `customer` (relations, required, indexed), `status` (select `requested`, `approved`, `rejected`, `received`), `reason` (select `defect`, `wrong-item`, `size`, `change-of-mind`), `note` (textarea, 1000), `items` (1 to 100: `orderItem` relation, `quantity` ≥ 1), `shippingPaidBy` (select `shop`, `customer`; copied from the policy by reason at request time), `windowEndsAt`, `decidedBy`, `decidedAt`, `decisionNote` (500), `refund` (relation, nullable). Rows change only through operations. No photos in this version: file upload is blocked on the owner (CO-1).
- Operations: `returns.request` (customer; `returnEligibility` must pass; the reason must be in `acceptedReasons`; one open request per order) → `requested`; `returns.decide({ decision: "approve" | "reject", note?, requestId })` (staff, both roles) → `approved` or `rejected`; `returns.markReceived({ requestId, restock: boolean })` (admin only, because it opens a refund): `adjustStock(+quantity, reason: "return")` per line when `restock`, then `openRefund({ cause: "return", amount })` with `amount` = the sum of `unitPrice × quantity` of the returned lines, capped by `refundableAmount`; stores `refund`; status `received`. Shipping cost is not refunded by this operation.
- Customer UI: per-line quantity fields (`QuantityStepper`, max from eligibility), a reason select (only accepted reasons), a note, the policy's `conditionText`, the window end date, and who pays return shipping for the chosen reason. Staff UI: a list in the order panel with the two decisions and the "received" action.

- [ ] **Step 1: Write the failing integration tests:** a request inside the window succeeds and a second one answers 409; a request after the window answers 409; an employee can approve but gets 403 on `markReceived`; `markReceived` with `restock` adds one `return` ledger row per line and one `pending` refund of the right amount with cause `return`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS. **Step 5: Run the phase gate. Commit.** `feat(returns): add return requests with staff approval, restock and refund`

---

## Phase 25 — Customer management

**Items:** P-CRM-1, CRM-A to CRM-F. **Depends on:** 19.
**Approvals:** database schema (customer figures, type, organization name, tags; collections `customer-tags`, `customer-notes`, `follow-ups`; inquiry status and kind values, `customer`, `assignee`, `outcomeNote`; `commerce-policy.customers`); service and public contract (checkout input; contact inquiry input `origin`; CRM operations).
**Consumes:** `applyOrderTransition`, `settleRefund` (P04, P06); `readCommercePolicy`; `inquiry.submitted` producers (P08-T6); admin view pattern of P19-T1.
**Skills:** `payload-collection-design`, `payload-schema-use`, `payload-fields-iranian-fields`, `persian`, `nexload-way`, `ts-pattern`, `tdd`.

### Task P25-T1: Figures, type and organization (CRM-A, CRM-B)

**Files:**
- Modify: `packages/schema/src/auth/customer.entity.ts`, `customer.collection.ts`, `apps/cms/src/modules/orders/order-transitions.ts`, `apps/cms/src/modules/payments/payment.operations.ts` (`settleRefund`), contract (`checkout.placeOrder` input gains `customerType?`, `organizationName?`), `checkout.operations.ts`, `checkout-panel.tsx`; migration `customer_figures`
- Create: `apps/cms/src/modules/customers/customer-figures.ts`, `customer-figures.test.ts`

**Interfaces:**
- Fields (read-only in the admin, changed only by the module): `paidOrderCount` (int, default 0), `totalPaid` (money, default 0), `firstOrderAt`, `lastOrderAt` (dates, nullable), `lastOrderCity` (text, nullable). `averageOrder` is not stored; the list shows `totalPaid / paidOrderCount`. `customerType` (select `person`, `organization`, `shop`; default `person`), `organizationName` (text, 160, nullable).
- Produces (pure): `figuresDelta(event: { amount: number; kind: "paid" } | { amount: number; kind: "paid-cancelled" } | { amount: number; kind: "refund-settled" }): { paidOrderCount: -1 | 0 | 1; totalPaid: number }` → `paid`: `+1, +amount`; `paid-cancelled`: `-1, 0`; `refund-settled`: `0, -amount`. `applyCustomerFigures(req, customerId, delta, orderInfo?)` applies it with one atomic SQL statement in the caller's transaction and sets the dates and the city on `paid`.
- Migration backfill by SQL from orders and settled refunds.
- Admin list: `defaultColumns` gain `paidOrderCount`, `totalPaid`, `lastOrderAt`, `lastOrderCity`, `customerType`; all are sortable and filterable. Checkout shows an optional choice «خرید برای: شخص / سازمان / فروشگاه» with an organization name field; it changes no price and no permission (D-5).

- [ ] **Step 1: Write the failing tests** for the three kinds. **Step 2: Run.** FAIL. **Step 3: Implement;** fixed schema sequence. **Step 4:** Integration test: pay an order of 500,000, cancel it, settle the refund → count 0, total 0. PASS. **Step 5: Commit.** `feat(crm): keep purchase figures, type and organization on customers`

### Task P25-T2: Notes, follow-ups and the customer page (CRM-D, CRM-E)

**Files:**
- Create: entities and collections `customer-notes` (`customer`, `author`, `body` 2000) and `follow-ups` (`customer`, `text` 500, `dueAt`, `assignee` relation to `staff`, `status` select `open`, `done`, `doneAt`); `apps/cms/src/modules/customers/crm.operations.ts`, `customer-timeline.ts`, `customer-timeline.test.ts`; `apps/cms/src/components/payload/customer-page/customer-page-panel.tsx`, `_timeline.tsx`, `_follow-up-form.tsx`; `apps/cms/src/components/payload/follow-ups/my-follow-ups-view.tsx`; migration `crm_notes_follow_ups`
- Modify: contract (`crm.getCustomerTimeline`, `crm.addNote`, `crm.createFollowUp`, `crm.completeFollowUp`, `crm.listMyFollowUps`), `operations.ts`, `operations.access.ts`, `customer.collection.ts` (a `ui` field), `payload.config.ts` (view path `/my-follow-ups`, nav link «پیگیری‌های امروز من»)

**Interfaces:**
- Produces (pure): `mergeTimeline(sources: { followUps; inquiries; notes; orders; reviews; sms }): Array<{ at: string; id: string; kind: "follow-up" | "inquiry" | "note" | "order" | "review" | "sms"; summary: string }>` sorted newest first, capped at 100, ties broken by `kind` then `id`.
- `crm.getCustomerTimeline({ customerId })`: staff. Sources: orders (number, status, amount), reviews, inquiries with the same normalized phone, SMS deliveries to the phone (`templateKey` and status only, never tokens), notes, follow-ups. `crm.listMyFollowUps({ scope: "today" | "overdue" | "open" })` returns the caller's follow-ups; "today" uses the Tehran day.
- No SMS reminder to staff. One list and one "done" button.

- [ ] **Step 1: Write the failing test** for `mergeTimeline`: mixed sources come back in time order; 150 entries are cut to 100; equal times keep a stable order.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run** and verify the panel and the list in the CMS preview. **Step 5: Commit.** `feat(crm): add the customer page, notes and follow-ups`

### Task P25-T3: Tags, segments and inquiries as leads (CRM-C, CRM-F)

**Files:**
- Create: `customer-tags` entity and collection; `apps/cms/src/modules/customers/customer-segments.ts`, `customer-segments.test.ts`; `apps/cms/src/components/payload/customer-list/customer-list-header.tsx`; migration `crm_segments_leads`
- Modify: `customer.entity.ts` (`tags`: relation to `customer-tags`, many), `commerce-policy.entity.ts` and its parser (group `customers`: `highValueThreshold` money default 10,000,000; `inactiveDays` 30..730 default 180; `newCustomerDays` 7..90 default 30; the labels say that the two first defaults are placeholders for the owner), `packages/schema/src/inquiries/inquiry.entity.ts`, `inquiry.operations.ts`, `inquiry.collection.ts`, contract (`crm.getHeaderFigures`), `customer.collection.ts` (`admin.components.beforeList`)

**Interfaces:**
- Produces (pure): `segmentWhere(segment: "high-value" | "inactive" | "new" | "no-order" | "repeat", thresholds: CommercePolicy["customers"], now: number): Where`: `new` → `firstOrderAt` within `newCustomerDays`; `repeat` → `paidOrderCount >= 2`; `high-value` → `totalPaid >= highValueThreshold`; `inactive` → `paidOrderCount >= 1` and `lastOrderAt` older than `inactiveDays`; `no-order` → `paidOrderCount = 0`. Type and city are plain list filters. No free rule builder.
- The list header shows three figures from `crm.getHeaderFigures`: customers with a first order this Jalali month, repeat rate (`paidOrderCount >= 2` over `>= 1`), average order (`SUM(totalPaid) / SUM(paidOrderCount)`); and one link per segment that opens the list with the segment's `where` in the URL.
- Inquiry `status` values become `new`, `contacted`, `waiting`, `won`, `lost`. Migration renames in place: `in-review → contacted`, `resolved → won`, `rejected → lost`. New fields: `customer` (relation, nullable, indexed), `assignee` (relation to `staff`, nullable), `outcomeNote` (500). On submit the handler normalizes the phone with `@nexload-sdk/persian/mobile` to the stored form and links the customer with that phone when one exists. Inquiry `kind` gains `custom-order` for requests that come from the demo (CT-3): `contactInquiryInputSchema` gains `origin: z.enum(["contact", "custom-order"]).default("contact")`, the demo link of P16-T3 adds `origin=custom-order` to the contact URL, and the handler maps the origin to `kind`.

- [ ] **Step 1: Write the failing tests** for the five segments with a fixed `now` and literal `Where` objects.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement;** fixed schema sequence. **Step 4: Run.** PASS; verify the header and a segment link in the CMS preview. **Step 5: Run the phase gate. Commit.** `feat(crm): add customer tags, fixed segments and inquiry leads`

---

## Phase 26 — Storefront analytics

**Items:** F-13, P-RPT-2. **Depends on:** 15.
**Approvals:** infrastructure (a self-hosted Umami service and its database in the production compose file); service contract (outbox type `analytics.purchase`); environment variables.
**Consumes:** `applyOrderTransition` (the `paid` transition); the outbox claim pattern of `notification-projector.task.ts`; `clientEnv` (P12-T1).
**Skills:** `logger`, `nexload-way`, `payload-hooks`, `zod`, `tdd`.

### Task P26-T1: Read the Umami documentation and add the service

**Files:** Create `docs/operations/ANALYTICS.md`; modify `docker-compose.prod.yml`, `.env.example`.

- [ ] **Step 1:** Read the Umami documentation for self-hosting, the tracker script attributes, `umami.track`, and the server endpoint for events (`POST /api/send`: body shape, required headers). Record them in the document, with the backup and update duties of the new service and database.
- [ ] **Step 2:** Add the `umami` service and its PostgreSQL database to the compose file with pinned image versions, a health check, and required-variable markers for its secrets. It is not exposed through the storefront domain.
- [ ] **Step 3: Commit.** `chore(ops): add the self-hosted analytics service`

### Task P26-T2: Browser events

**Files:**
- Create: `apps/web/src/shared/lib/analytics.ts`, `analytics.test.ts`, `apps/web/src/shared/layout/_analytics-script.tsx`
- Modify: `env.client.ts` (`NEXT_PUBLIC_UMAMI_URL`, `NEXT_PUBLIC_UMAMI_WEBSITE_ID`, both optional), the root layout, `product-page.tsx`, `cart-provider.tsx`, `checkout-panel.tsx`

**Interfaces:**
- Produces: `type AnalyticsEvent = { name: "view_item"; productId: number; value: number } | { name: "add_to_cart"; productId: number; quantity: number; value: number } | { name: "begin_checkout"; itemCount: number; value: number }`; `analyticsPayload(event): { data: Record<string, number>; name: string }` (pure); `track(event): void` (a no-op when the script is absent or the env values are unset).
- No event carries a phone, a name, an address, a customer id or an order id. Values are Toman integers. The script loads with `next/script` (`strategy="afterInteractive"`, `data-website-id`, `data-do-not-track="true"`). Umami sets no cookie, so no consent banner is added.

- [ ] **Step 1: Write the failing test:** `analyticsPayload` for each of the three events returns the literal name and data; the returned `data` has only number values.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS; with the env unset no script tag is rendered. **Step 5: Commit.** `feat(web): send funnel events to the analytics service`

### Task P26-T3: Purchase event from the server

**Files:**
- Create: `apps/cms/src/jobs/analytics-forwarder.task.ts`, `apps/cms/src/modules/integration/analytics-event.ts`, `analytics-event.test.ts`
- Modify: contract (outbox type `analytics.purchase` with `{ orderId }`, outside `notificationOutboxEventSchema`), `order-transitions.ts` (write the row on `paid`), `apps/cms/src/jobs/index.ts` (task, queue `commerce-analytics`), `apps/cms/src/lib/env.ts` (`UMAMI_URL`, `UMAMI_WEBSITE_ID`, `SITE_HOSTNAME`; all default `""`)

**Interfaces:**
- Produces (pure): `purchaseEventBody(input: { hostname: string; order: { finalAmount: number; itemCount: number; number: string }; websiteId: string }): unknown` in the shape recorded in `ANALYTICS.md`, with the event name `purchase` and `data: { itemCount, value }`. The order number is not sent.
- The job claims `analytics.purchase` rows (same `FOR UPDATE SKIP LOCKED` pattern and the same backoff as the projector, at most 10 attempts), posts with a 5-second timeout, and marks the row delivered. With `UMAMI_URL` unset it marks rows delivered without a call and logs one `info` summary per run. A separate row is used so that the notification projector and this job never compete for one outbox row.

- [ ] **Step 1: Write the failing test** for `purchaseEventBody` with literal input and output. **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS; verify against a local Umami: one `purchase` event after a paid order with an ad blocker active in the browser.
- [ ] **Step 5: Run the phase gate. Commit.** `feat(analytics): send the purchase event from the server`

---

## Phase 27 — Later tools

**Items:** P-INV-2, O-4, P-SEO-3, P-ORD-4, W-11 (without a credit limit), P-PDP-5, R-11, O-2. **Depends on:** 20, 23, 25.
**Approvals:** database schema (`pages.sections`; `orders.createdByStaff`); service and public contract (import, staff order, related products, product cards by slug, sales report).
**Consumes:** `adjustStock` (P20); `resolveCheckout`, `classifyCheckoutError` (P04, P09); `applyOrderTransition`; landing block schemas `portfolio-samples` and `call-to-action` (P18-T1); `toProductCard`; `staffActor`; admin view pattern (P19-T1).
**Skills:** `payload-operations-server`, `payload-collection-design`, `nexload-way`, `sql-optimization-patterns`, `zod`, `persian`, `seo`, `tdd`.

### Task P27-T1: Bulk price and stock import (P-INV-2)

**Files:**
- Create: `apps/cms/src/modules/catalog/variant-import.ts`, `variant-import.test.ts`, `apps/cms/src/components/payload/variant-import/variant-import-view.tsx`
- Modify: contract (`inventory.exportVariants`, `inventory.previewImport`, `inventory.applyImport`), `inventory.operations.ts`, `operations.access.ts`, `payload.config.ts` (view path `/variant-import`)

**Interfaces:**
- CSV columns (UTF-8 with BOM, one header row): `variantId`, `sku`, `productTitle`, `variantTitle`, `price`, `stock`, `tiers`. `tiers` is `<minimumQuantity>:<discountBasisPoints>` pairs joined by `|` (empty for none). `variantId`, `sku` and the titles are read-only keys.
- Produces (pure): `parseTierCell(text: string): Array<{ discountBasisPoints: number; minimumQuantity: number }> | { error: string }` (strictly increasing quantities, basis points 1..10000); `diffVariantRow(current, incoming): { errors: string[]; priceChange: { from; to } | null; stockDelta: number; tiersChanged: boolean }`; `importHash(rows): string` (SHA-256 of the canonical JSON).
- `exportVariants()` → rows (admin). `previewImport({ rows: 1..2000 })` → `{ hash; rows: Array<diff & { variantId }>; summary: { errors; priceChanges; stockChanges; tierChanges } }` and writes nothing. `applyImport({ hash, rows })` (admin only): recomputes the preview, requires the same hash and zero errors, then applies each row in its own transaction: price and tiers through `req.payload.update`, stock through `adjustStock` with reason `manual-count` and note `import <hash prefix>`.
- The view parses the file in the browser (no upload is stored), shows the preview table with errors first, and enables «اعمال تغییرات» only for a clean preview.

- [ ] **Step 1: Write the failing tests:** `parseTierCell("12:500|24:1000")` → two tiers; `"24:1000|12:500"` → an error; `"12:0"` → an error; `""` → `[]`; `diffVariantRow` reports a price change, a stock delta of −3 and unchanged tiers for literal inputs; a negative stock is an error.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS; verify a round trip (export, edit two rows, preview, apply) and read the two ledger rows. **Step 5: Commit.** `feat(inventory): add the bulk price and stock import with a preview`

### Task P27-T2: Landing pages for organizations (P-SEO-3)

**Files:**
- Modify: `packages/schema/src/content/page.entity.ts` (`sections`: `field.blocks` with the block definitions `portfolio-samples` and `call-to-action` exported from `landing-page.entity.ts`, max 6), contract (`content.getPage` output gains `sections`), `content.operations.ts`, `apps/web/src/modules/content/content-page.tsx`, `apps/cms/src/seed/content.ts`; migration `page_sections`

**Interfaces:**
- The `[slug]` route renders the rich text, then the sections with the landing section components. The seed adds two **draft** pages (`seedGlobalOnce`-style: only when the slug does not exist): «کلاه با لوگو برای شرکت‌ها» (`corporate-hats`) and «کلاه برای رویدادها» (`event-hats`), each with one `call-to-action` block whose button links to `/contact?subject=…` (the custom-order inquiry). The owner writes the content and publishes.

- [ ] **Step 1:** Implement with the fixed schema sequence. **Step 2: Verify:** publishing a page shows it at its slug with the sections; it is in the sitemap. **Step 3: Commit.** `feat(content): add portfolio and call-to-action sections to CMS pages`

### Task P27-T3: Order created by staff (P-ORD-4)

**Files:**
- Modify: `apps/cms/src/modules/checkout/checkout.operations.ts` (`resolveCheckout` takes its lines from a source), contract (`checkout.placeOrderForCustomer`), `operations.access.ts`, `packages/schema/src/orders/order.entity.ts` (`createdByStaff`: relation, nullable); migration `staff_orders`
- Create: `apps/cms/src/components/payload/staff-order/staff-order-view.tsx`, `apps/cms/src/modules/checkout/staff-order.integration.test.ts`

**Interfaces:**
- `resolveCheckout` input gains `source: { kind: "cart" } | { items: Array<{ quantity: number; variantId: number }>; kind: "items" }`. Pricing, stock, shipping, tax and order rules are the same code for both.
- `checkout.placeOrderForCustomer({ addressId, customerId, discountCode?, idempotencyKey, items: 1..60, paymentDeadlineHours: 1..72 (default 24), shippingMethodId }) → orderSummarySchema`: staff (both roles). No price override. The order event `placed` has `actorType: "staff"`; `createdByStaff` is set; `paymentDeadline = now + hours`. The existing `order.placed` event sends the `order-placed` SMS, which already asks the customer to complete the payment; the customer logs in with the same phone and pays from the order page.
- The view: find a customer by phone (or create one with name and phone through the existing customer collection), pick an address, add lines by SKU search, pick a method, see the server preview, submit.

- [ ] **Step 1: Write the failing integration tests:** a staff order reserves stock, applies tiers and tax like a customer order, does not touch the customer's own cart, and expires at its own deadline; a non-staff caller gets 403.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS. **Step 5: Commit.** `feat(orders): let staff place an order for a customer`

### Task P27-T4: Related and recently viewed products (P-PDP-5)

**Files:**
- Modify: contract (`catalog.listRelatedProducts({ limit: 1..12, productId })`, `catalog.getProductCards({ slugs: 1..12 })`), `catalog.operations.ts`, API contract and `rpc.ts`, `apps/web/src/modules/shop/_related-products.tsx`, `product-page.tsx`
- Create: `apps/web/src/modules/shop/_recently-viewed.ts`, `_recently-viewed.test.ts`, `_recently-viewed.tsx`

**Interfaces:**
- Related: published products that share a category with the product, the product itself excluded, in-stock first, then newest; public, cached with `CACHE_TAGS.products`.
- Produces (pure): `pushRecentlyViewed(list: string[], slug: string): string[]` (newest first, no duplicate, at most 12) and `readRecentlyViewed(raw: string | null): string[]` (Zod: an array of at most 12 strings of at most 200 characters; anything else → `[]`). The list lives in `localStorage` under `nexload_recent`; the component reads it after mount and loads the cards with `getProductCards`. Rule-based only; no recommendation engine.

- [ ] **Step 1: Write the failing tests:** pushing an existing slug moves it to the front; a 13th slug drops the oldest; `readRecentlyViewed("not json")` and `('{"a":1}')` → `[]`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS. **Step 5: Commit.** `feat(shop): add related and recently viewed products`

### Task P27-T5: Sales report (O-2)

**Files:**
- Create: `apps/cms/src/modules/reports/sales-report.ts`, `sales-report.test.ts`, `report.operations.ts`, `apps/cms/src/components/payload/sales-report/sales-report-view.tsx`
- Modify: contract (`reports.sales`), `operations.ts`, `operations.access.ts`, `payload.config.ts` (view path `/sales-report`)

**Interfaces:**
- Produces (pure): `reportRange(input: { from: string; to: string }): { from: string; to: string } | { error: "invalid" | "too-long" }` (ISO dates; `from <= to`; at most 366 days; the range covers whole Tehran days).
- `reports.sales({ from, groupBy: "category" | "day" | "product", to }) → { rows: Array<{ key: string; label: string; orders: number; revenue: number; units: number }>; totals: { orders; refunded; revenue; units } }`: admin only; SQL over orders in `paid`, `processing`, `shipped`, `delivered` by `created_at`; `revenue` is the sum of `final_amount`; `refunded` is the sum of settled refunds in the range.
- The view: two Jalali date fields, a group selector, one table with Persian digits. No chart, no export, no dashboard (P-RPT-1 is rejected).

- [ ] **Step 1: Write the failing tests:** a 30-day range passes; `from > to` → `invalid`; 367 days → `too-long`; a non-date → `invalid`.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS; verify the three groupings in the CMS preview against a hand count of the seeded orders. **Step 5: Run the phase gate. Commit.** `feat(reports): add the plain sales report`

---

## Done definition

| Release | Phases | Done when |
| --- | --- | --- |
| 1 "Safe to sell" | 01 to 17 | Every phase gate passed; every integration test passes against a disposable PostgreSQL; `scripts/design-token-allowlist.json` is `{}`; the end-to-end path of P17-T3 is recorded in `output/release-1-evidence.md`; the provider facts of P05-T1 and P08-T1 are recorded; `pnpm build:ci` passes. |
| After release 1 | 18 | The four pages equal their baseline screenshots on first deployment, except CT-1 and CT-2. |
| 2 "Usable every day" | 19, 20, 21 | Phase gates; `check-stock-ledger` prints nothing on a copy of production data. |
| 3 "Sells hats well" | 22, 23 | Phase gates; the clean-up list of P22-T3 is given to the owner. |
| Lower weight | 24 | Phase gate. |
| 4 "Grows" | 25, 26 | Phase gates. |
| Later | 27 | Phase gate. |

No plan exists for W-6, P-PROMO-2, the dedicated search engine of P-SRCH-2, and the blocked items F-1, P-INV-3, CO-1, CO-2 and W-10 (spec section 8.4). Each needs its own specification.

## Open inputs from the owner

These do not block a phase. Each default is marked where it is used.

| Input | Used in | Default |
| --- | --- | --- |
| Zibal: time until an unverified payment returns | P05-T1, P05-T6 | The text names no duration. |
| Kavenegar: token limits, template names | P08-T1, P08-T3 | 4 and 8 spaces; every event switch off until a template name is entered. |
| Enamad and Samandehi badge URL forms | P11-T3 | The forms in the task; compare with the registry snippets. |
| Tax base and legal basis | P09-T3 | Discounted goods; shipping not taxed. |
| Card number storage for refunds | P06-T1 | Sheba preferred; cleared on settlement. |
| Return policy legal basis | P03-T1, P24-T2 | The A-6 defaults. |
| CT-1 partner logos, CT-2 measured claims | P16-T3, P18-T1 | Removed. |
| Map provider | P18-T3 | Keyless OpenStreetMap embed. |
| "High value" and "inactive" thresholds | P25-T3 | 10,000,000 Toman; 180 days. |
| Brand spelling | Global Constraints | «کلاهت‌باکس». |
