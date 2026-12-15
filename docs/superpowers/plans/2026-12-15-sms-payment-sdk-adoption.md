# SMS and payment SDK adoption Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the shop's hand-written SMS and Zibal payment stacks with `@nexload-sdk/seal`, `@nexload-sdk/sms` and `@nexload-sdk/payment` 0.1.0 without losing behavior or production data.

**Architecture:** CMS owns state through `smsPlugin` and `paymentPlugin`; API owns every provider call through `createSmsServer` and `createPaymentServer`, each with an explicitly started worker. Shop behaviors the packages lack (daily limit, alerts, credit, refunds, settlement ledger, result mapping) stay in shop code on the packages' public API. Legacy tables are renamed and kept read-only; the legacy pipelines drain and are removed only after the owner confirms the drain.

**Tech Stack:** pnpm/Turborepo, Payload 3.94.2 + Postgres (`apps/cms`), Bun 1.4.4 + oRPC (`apps/api`), Next.js (`apps/web`), zod ^4.6.7, ts-pattern, `@repo/observability` (`@nexload-sdk/logger` 5.1.0), `bun test` with `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-15-sms-payment-sdk-adoption-design.md` (approved 2026-12-15, D1 = option A, D2 to D5 = recommendations). Executors read the spec; section numbers below refer to it.

## Revision 2026-12-15 (owner): no drain, fresh baseline

The owner ruled that the project is not in production. There is no soft migration and no drain. This revision overrides every drain, rename-and-keep and "STOP before migration" rule below:

- The legacy SMS stack (`notification-deliveries`, the delivery job, `send.service.ts`, `kavenegar.adapter.ts`, `secret-box.util.ts`, legacy `sms-settings` fields `apiKey` and `events.*.templateName`) and the legacy payment stack (`legacy-payment-attempts`, `legacy-payment-verifications`, the old Zibal client, callback route `GET /rpc/payments/callback/zibal`, the verification reconciler, the CMS operations that served them) are deleted outright, not drained.
- Every file in `apps/cms/src/migrations/` is deleted and one fresh `baseline` migration is generated from the final schema. Local databases are recreated. Any deployed database must be dropped and recreated by the owner; no data is carried over.
- Daily-limit and health counts read only `sms-messages`; nothing counts legacy rows.
- Obsolete env vars (`ZIBAL_MERCHANT_ID`, `SMS_SETTINGS_ENCRYPTION_KEY`, `COMMERCE_SMS_API_KEY`) are removed with the code that read them.
- Task 16 registers only the new callback route and does not start the legacy reconciler. Task 19 runs without the drain precondition (see its revised text).

## Global Constraints

- Work on `main`. Never push, never publish. Safety tag `pre-sms-payment-sdk` exists (commit `30312db7`). No `reset --hard`, `clean -fd`, `checkout .`.
- One concern per commit, Conventional Commits, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Never edit `dist/`, `.next/`, `apps/cms/src/generated/`, `graphify-out/`, or migrations you did not create. Regenerate `generated/` with `pnpm -C apps/cms generate:types` and `generate:importmap`.
- No `console.*`. Log through `@repo/observability`; load the `logger` skill before every catch block, job or outbound call. Never log a receptor unmasked, a token, a code, a credential, a URL holding a key, or a provider payload.
- Load `nexload-way`, `ts-pattern`, `zod`, `tdd` before code; `payload`, `payload-hooks` for CMS tasks; `persian` for Money and phone rules.
- `match(...).exhaustive()` for status and outcome unions.
- Boundaries: no `apps/* → apps/*` imports; `payload` runtime only in `apps/cms`; `@nexload-sdk/seal/open`, `@nexload-sdk/sms/server*`, `@nexload-sdk/payment/server*` only in `apps/api`; `@nexload-sdk/{sms,payment}/payload*` and `@nexload-sdk/seal/payload*` only in `apps/cms`; shared templates and descriptors in `packages/contracts` import only package roots.
- Money is Toman (`IRT`) everywhere; only the Zibal adapter converts to and from Rial (`docs/architecture/CURRENCY-AND-PRICING.md`).
- **STOP and ask the owner** before applying any migration to a shared database, before deleting legacy code that serves the drain, before removing an env var, and before any public route or response change not listed in spec section 5.
- SDK gaps are not worked around silently: each one has its line in spec section 2.3; a new one found while coding is added there in the same commit.
- Per-task test command: `bun test <file>` inside the app. CMS integration tests need `TEST_DATABASE_URL` and run serially.

## Review Focus

1. A customer pays the same order twice (two tabs): the second capture opens a `verification-incident` refund; `paidAmount` grows once per attempt and the order moves to `paid` once. Test in Task 15.
2. The order expiry job runs between the SDK marking the invoice paid and the `onInvoicePaid` handler: the order is not expired while its invoice is `paid`. Test in Task 14.
3. Zibal answers 100 or 201 without a safe-integer `amount`: the attempt stays retryable, never `paid`, never a mismatch. Test in Task 12.
4. Production with no active SMS provider (admin has not re-entered the key): OTP answers `SMS_DELIVERY_FAILED` and deletes the challenge; event messages stay queued and are not lost. Tests in Tasks 5 and 8.
5. An event handler throws after a partial write (order transition refused or DB error): the payment state is intact, the redispatch job retries, and a replay never adds the amount twice. Test in Task 15.

---

## Group 0: Seal and boundaries

### Task 1: Dependencies, seal keys and env

**Files:**
- Modify: `apps/cms/package.json`, `apps/api/package.json`, `packages/contracts/package.json`
- Modify: `apps/cms/src/shared/lib/env.constants.ts`, `apps/api/src/shared/lib/env.constants.ts`
- Modify: `apps/cms/.env.example`, `apps/api/.env.example`, `.env.example`, `docker-compose.prod.yml`
- Modify: `scripts/check-env-boundaries.mjs`
- Test: `apps/api/src/shared/lib/seal-runtime.test.ts`

**Interfaces:**
- Produces: `cmsEnv.sealPublicKey: string`, `cmsEnv.smsServiceToken: string`, `cmsEnv.paymentServiceToken: string`; `apiEnv.sealPrivateKey: string`, `apiEnv.smsServiceToken: string`, `apiEnv.paymentServiceToken: string`, `apiEnv.paymentResultUrl: string`.

- [ ] **Step 1:** Add exact `0.1.0` of `@nexload-sdk/seal`, `@nexload-sdk/sms`, `@nexload-sdk/payment` to `apps/cms` and `apps/api`; `@nexload-sdk/sms` and `@nexload-sdk/payment` to `packages/contracts`. Run `pnpm install`. Expected: lockfile updated, one copy of `@nexload-sdk/logger` (`pnpm why @nexload-sdk/logger` shows 5.1.0 only) and of `@nexload-sdk/payload-operations` (2.1.0 only). If either has two copies, stop and report.
- [ ] **Step 2: Write the failing test** `seal-runtime.test.ts`: `test("seal from the public key opens under Bun with the private key")` generates an X25519 pair with `node:crypto` `generateKeyPairSync("x25519")` exported as SPKI/PKCS#8 PEM, seals `{ apiKey: "k-123456789" }` with `createSealer({ purpose: "nexload:sms" })`, opens with `createOpener({ privateKeys: [pem], purpose: "nexload:sms" })`, asserts deep equality; second test asserts `open` of that token with purpose `nexload:payment` rejects with `code === "SEAL_PURPOSE_MISMATCH"`.
- [ ] **Step 3:** `cd apps/api && bun test src/shared/lib/seal-runtime.test.ts`. Expected: PASS if Bun's WebCrypto supports X25519. If it fails with an algorithm error, stop: the API cannot open seals under Bun; report as a blocker (SDK requires Node `>=20.9.0` WebCrypto X25519).
- [ ] **Step 4:** Env schemas (`@t3-oss/env-core`): CMS `NEXLOAD_SEAL_PUBLIC_KEY` (required string), `SMS_SERVICE_TOKEN`, `PAYMENT_SERVICE_TOKEN` (via the existing `secretSchema(enforce)`, min 32). API `NEXLOAD_SEAL_PRIVATE_KEY` (required), `SMS_SERVICE_TOKEN`, `PAYMENT_SERVICE_TOKEN` (`secretSchema`), `PAYMENT_RESULT_URL` (default `http://localhost:3002/rpc/payments/result`). Map them in `cmsEnv`/`apiEnv` with the names above.
- [ ] **Step 5:** `.env.example` files and `docker-compose.prod.yml`: add the variables with the `openssl genpkey -algorithm X25519` / `openssl pkey -pubout` commands as comments and the note "one line with literal \n is accepted". The private key appears only in the API section.
- [ ] **Step 6:** `scripts/check-env-boundaries.mjs`: add `SMS_SERVICE_TOKEN` and `PAYMENT_SERVICE_TOKEN` to `explicitlyShared`; add a check that `NEXLOAD_SEAL_PRIVATE_KEY` appears only in `apps/api/.env.example` (error text `NEXLOAD_SEAL_PRIVATE_KEY must belong to apps/api only`).
- [ ] **Step 7:** Run `pnpm env:check && pnpm env:audit && pnpm check-types`. Expected: exit 0.
- [ ] **Step 8:** Commit `build(deps): add seal, sms and payment SDK packages with seal env`.

### Task 2: Boundary rules and docs for the new packages

**Files:**
- Modify: `scripts/check-boundaries.mjs`
- Modify: `docs/architecture/SERVICE-BOUNDARIES.md:17-55`, `docs/architecture/NEXLOAD-SDK-ADOPTION.md`

- [ ] **Step 1:** In `inspect`, add a rule table: `@nexload-sdk/seal/open`, `@nexload-sdk/sms/server`, `@nexload-sdk/payment/server` (and their subpaths) allowed only under `apps/api/`; `@nexload-sdk/seal/payload`, `@nexload-sdk/sms/payload`, `@nexload-sdk/payment/payload` (and subpaths) only under `apps/cms/`; `@nexload-sdk/sms/testing`, `@nexload-sdk/payment/testing` only in `*.test.ts`. Violation text: `<file>: <specifier> outside <allowed>`.
- [ ] **Step 2:** Prove the rule: create `apps/cms/src/__boundary_probe.ts` with `import "@nexload-sdk/seal/open";`, run `pnpm check-boundaries`, expect exit 1 naming the probe; delete the probe; run again, expect `Workspace boundaries are valid.`.
- [ ] **Step 3:** `SERVICE-BOUNDARIES.md`: replace "API sends no SMS / CMS owns every SMS" with "CMS owns SMS state (queue, log, providers, settings); API owns SMS provider traffic and payment provider traffic"; add rows for `seal`, `seal/open`, `seal/payload*`, `sms`, `sms/payload*`, `sms/server*`, `payment`, `payment/payload*`, `payment/server*`, `*/testing`. `NEXLOAD-SDK-ADOPTION.md`: add the three packages with status "adopting (plan 2026-12-15)".
- [ ] **Step 4:** `pnpm check-boundaries && pnpm check-nexload-adoption`. Expected: exit 0.
- [ ] **Step 5:** Commit `chore(boundaries): allow the seal, sms and payment SDK entries per app`.

---

## Group SMS

### Task 3: Shared SMS templates module

**Files:**
- Create: `packages/contracts/src/modules/sms/sms-templates.ts`
- Modify: `packages/contracts/package.json` (`exports`: `"./sms-templates"`)
- Test: `packages/contracts/src/modules/sms/sms-templates.test.ts`

**Interfaces:**
- Produces: `smsTemplates` (result of `defineSmsTemplates([kavenegarDescriptor, mockSmsDescriptor], …)`), the `declare module "@nexload-sdk/sms" { interface SmsRegister { templates: typeof smsTemplates } }` augmentation, import path `@repo/contracts/sms-templates`.

- [ ] **Step 1: Write the failing test:** `test("defines exactly the 19 shop template keys")` asserts the template key set equals `SMS_TEMPLATE_KEYS` from `packages/schema/src/modules/notifications/sms-template.schema.ts:3-23`; `test("otp is sensitive and has no other sensitive template")`; `test("every kavenegar pattern equals its key")` (spec §2.1.2, `docs/operations/SMS.md` §12 step 2); `test("tokens match the shop token shapes")` asserts each template's `tokens` equals the keys `buildSmsTokens` produces for that key (`apps/cms/src/modules/sms/tokens.util.ts:18-45`), copied as a literal table in the test.
- [ ] **Step 2:** `cd packages/contracts && bun test src/modules/sms/sms-templates.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement. Mapping per template: `kavenegar: { pattern: <key> }`, `mock: { template: <key> }`. `otp`: `sensitive: true`, no `ttlMs` (10 min default). No `ttlMs` on event templates. Tokens that `buildSmsTokens` may leave out are still listed as required, because the shop always sends `-` for them (spec §2.1.2 "Empty token").
- [ ] **Step 4:** Run the test. Expected: PASS. `pnpm -C packages/contracts check-types` exit 0.
- [ ] **Step 5:** Commit `feat(contracts): shared SMS templates for the sms SDK`.

### Task 4: CMS `smsPlugin`, dispatch keys and migration

**Files:**
- Create: `apps/cms/src/modules/sms/sms-plugin.config.ts`
- Create: `apps/cms/src/modules/sms/dispatch-key.collection.ts`, `apps/cms/src/modules/sms/dispatch-key.service.ts`
- Modify: `apps/cms/src/payload.config.ts:192-262` (plugins, collections, audit exclude `sms-messages`, `sms-dispatch-keys`)
- Create: `apps/cms/src/migrations/<timestamp>_sms_sdk.ts` (generated)
- Test: `apps/cms/src/modules/sms/sms-plugin.integration.test.ts`

**Interfaces:**
- Produces: `createShopSmsPlugin(): Plugin`; collection `sms-dispatch-keys` `{ key: text unique required, message: relationship sms-messages }`; `claimDispatchKey(req: PayloadRequest, key: string): Promise<boolean>` (true = first claim on this transaction; false = key exists).

- [ ] **Step 1: Write the failing tests** (TEST_DATABASE_URL): `enqueueSms(req, { template: "order-placed", to: "09121234567", tokens: { token: "1042" } })` inside a transaction returns `{ queued: true }` and one `sms-messages` row with `expiresAt: null`; the same call in a transaction that is killed leaves no row; `otp` enqueue stores `expiresAt` within 600000 ± 5000 ms of now; `claimDispatchKey(req, "k1")` returns true then false.
- [ ] **Step 2:** Run: `cd apps/cms && bun test src/modules/sms/sms-plugin.integration.test.ts`. Expected: FAIL.
- [ ] **Step 3:** `createShopSmsPlugin` returns `smsPlugin({ sealPublicKey: cmsEnv.sealPublicKey, serviceToken: cmsEnv.smsServiceToken, isAdmin: (req) => isAdmin(req.user), providerTypes: [kavenegarDescriptor, mockSmsDescriptor], templates: smsTemplates, retry: { maxTries: 5, baseDelayMs: 60_000, maxDelayMs: 3_600_000 }, logger: createServiceLogger(...) child "sms" })` (`isAdmin` from `apps/cms/src/shared/lib/principal.access.ts:18`). `claimDispatchKey` inserts the key on `req` and maps a unique violation to `false`.
- [ ] **Step 4:** `pnpm -C apps/cms generate:importmap && pnpm -C apps/cms generate:types`, then `pnpm -C apps/cms payload migrate:create sms_sdk`. Read the generated SQL: it must only create tables, enums and indexes; no `DROP`, no `ALTER` on existing tables. **STOP: show the migration to the owner before it is applied anywhere but the test database.**
- [ ] **Step 5:** Run the test against the test DB (migrated). Expected: PASS.
- [ ] **Step 6:** Commit `feat(cms): install the sms plugin with dispatch keys`.

### Task 5: API SMS server, worker and adapter contracts

**Files:**
- Create: `apps/api/src/modules/sms/sms-cms.client.ts`, `apps/api/src/modules/sms/sms.server.ts`
- Modify: `apps/api/src/index.ts:86-110` (start and stop the worker)
- Test: `apps/api/src/modules/sms/kavenegar.contract.test.ts`, `apps/api/src/modules/sms/sms-worker.test.ts`

**Interfaces:**
- Produces: `smsCmsClient` (`createOperationsClient({ baseURL: new URL("/api", apiEnv.cmsUrl), basePath: "/operations", operations: smsContract, baseInit: { headers: { Authorization: \`Bearer ${apiEnv.smsServiceToken}\` } } })`); `smsServer: SmsServer<typeof smsTemplates>`; `createShopSmsServer(deps: { cms; fetch?: typeof fetch }): SmsServer` (factory so tests inject a fake CMS).

- [ ] **Step 1: Write the failing contract test:** `runSmsAdapterContract(test, { adapter: kavenegarAdapter, credentials: { apiKey: "k-0123456789" }, mapping: { pattern: "order-placed" }, fixtures })` with fixtures for: `return.status` 200 with `entries` object → `{ status: "sent", messageId: "8792343" }`; 200 with `entries` array → sent; `return.status` 424 → failed with the template-unknown code the adapter uses; 418 → `expectError: "PROVIDER_ACCOUNT"`; a token of 101 characters → `expectError: "INVALID_TOKENS"` with no HTTP call. URL `https://api.kavenegar.com/v1/k-0123456789/verify/lookup.json`, method POST. Same runner for `mockSmsAdapter()`.
- [ ] **Step 2: Write the failing worker test:** `createShopSmsServer` with a fake CMS whose `claimMessages` returns one `order-placed` message and `getActiveProvider` a `mock` provider (credentials sealed in the test with a generated pair); `worker().tick()` calls `reportMessage` once with outcome `sent`. Second test: `getActiveProvider` throws `NO_ACTIVE_PROVIDER` → no report with `failed` (message stays for retry).
- [ ] **Step 3:** Run both. Expected: FAIL.
- [ ] **Step 4:** Implement the client, factory and `smsServer` (`sealPrivateKeys: [apiEnv.sealPrivateKey]`, `adapters: [kavenegarAdapter, mockSmsAdapter()]`, logger from `@repo/observability`). In `index.ts`: `const smsWorker = smsServer.worker({ intervalMs: 10_000 }); smsWorker.start();` and `await smsWorker.stop()` in `shutdown` before `server.stop()`.
- [ ] **Step 5:** Run both tests. Expected: PASS. `pnpm check-boundaries` exit 0.
- [ ] **Step 6:** Commit `feat(api): sms server with a started queue worker`.

### Task 6: Daily limit and per-phone count on the new log

**Files:**
- Modify: `apps/cms/src/modules/sms/phone-count.service.ts:8-41`, `apps/cms/src/modules/sms/daily-limit.service.ts:14-30`
- Test: `apps/cms/src/modules/sms/phone-count.integration.test.ts`

**Interfaces:**
- Produces: `countPhoneMessages(req, phone: string, since: Date): Promise<number>` = `auth-challenges` by `phone` + `sms-messages` by `receptor` with `createdAt >= since` and `status != "failed"`; `isWithinDailyLimit(req, settings, phone, { exemptAdmins: boolean }): Promise<boolean>` (same name if it exists; keep its call sites).

- [ ] **Step 1: Write the failing test:** with `dailyLimitPerPhone: 2`, two queued `sms-messages` for `09121234567` → `false`; a `failed` one is not counted; a row older than 24 h is not counted; an admin phone with `exemptAdmins: true` → `true`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement; legacy `notification-deliveries` `sent` rows of the last 24 h still count during the drain.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `refactor(cms): count the SMS daily limit on sms-messages`.

### Task 7: Projector queues through `enqueueSms`

**Files:**
- Modify: `apps/cms/src/modules/notifications/_event-projection.service.ts:172-270`
- Modify: `apps/cms/src/modules/sms/settings.service.ts:127-136` (send plan reasons: `disabled`, `event-off` only)
- Test: `apps/cms/src/modules/notifications/projector.job.integration.test.ts`

**Interfaces:**
- Consumes: `claimDispatchKey` (Task 4), `isWithinDailyLimit` (Task 6), `smsTemplates` (Task 3).
- Produces: `ensureSmsMessage(req, dispatchKey: string, message: PlannedMessage): Promise<"queued" | "duplicate" | "skipped">`.

- [ ] **Step 1: Update the failing tests:** `order.placed` event → one `sms-messages` row `template: "order-placed"`, no new `notification-deliveries` row; projecting the same outbox event again → still one row; event switch off → no row; recipient over the daily limit → no row and a `sms.daily_limit.reached` warn log; `payment.verified` → customer row + one row per admin phone; inquiry alert twice in the same hour → one row per admin phone.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Replace `ensureDelivery` with `ensureSmsMessage`: `claimDispatchKey(req, key)` (same keys as today: `outbox:<id>:sms:customer`, `outbox:<id>:sms:admin:<phone>`, `inquiry-alert:<hourBucket>:<phone>`) → daily limit (admins exempt) → `enqueueSms(req, { template, to, tokens: buildSmsTokens(...) })` on the projector's per-event transaction. `invalid-receptor` → warn log with masked receptor, `"skipped"`.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(cms): queue event SMS through the sms plugin`.

### Task 8: OTP sent by the API with `sendNow`

**Files:**
- Modify: `packages/contracts/src/modules/auth/cms.contract.ts:27-46` (`requestOtp` output, new `cancelChallenge`)
- Modify: `apps/cms/src/modules/auth/login.operations.ts:110-187`; delete the send call to `send-login-code.service.ts`
- Modify: `apps/cms/src/shared/lib/operation.access.ts` (`auth.cancelChallenge`: service access)
- Modify: `apps/api/src/modules/auth/session.router.ts:52-95`
- Test: `apps/cms/src/modules/auth/login.operations.integration.test.ts`, `apps/api/src/routes/rpc.test.ts`

**Interfaces:**
- Produces: CMS `auth.requestOtp` output `{ challengeToken: string; expiresAt: string; send: { code: string } | null }` (`code` matches `/^\d{6}$/`; `null` in test OTP mode); CMS `auth.cancelChallenge({ challengeToken: string }): { cancelled: boolean }`; API `sendLoginCode(phone: string, code: string): Promise<"sent" | "skipped" | "failed">` in `apps/api/src/modules/auth/_login-code.service.ts`.

- [ ] **Step 1: Write the failing CMS tests:** `requestOtp` returns `send.code` that `verifyOtp` accepts; with `CMS_TEST_OTP_ENABLED` it returns `send: null` and code `111111` verifies; `cancelChallenge` deletes the challenge so a new `requestOtp` within 60 s is allowed; the daily limit still answers `RATE_LIMITED`.
- [ ] **Step 2: Write the failing API tests** (stub `../modules/sms/sms.server` with `mock.module`, as `rpc.test.ts:31` stubs the CMS adapter): `sendNow` resolves → 200; `sendNow` throws `SmsError("PROVIDER_ERROR")` → `cancelChallenge` called once and the answer is 503 `SMS_DELIVERY_FAILED`; `send: null` → `sendNow` never called, 200; non-production and `NO_ACTIVE_PROVIDER` → 200 with a warn log (`skipped`), production and `NO_ACTIVE_PROVIDER` → 503 (Review Focus 4). Same cases for `requestPasswordReset`.
- [ ] **Step 3:** Run both. Expected: FAIL.
- [ ] **Step 4:** Implement. `sendLoginCode` calls `smsServer.sendNow({ template: "otp", to: phone, tokens: { token: code } })`; `match` on the `SmsError` code for the production/non-production rule; log `auth.login_code.send_failed` with `err` and the code name only. The public route and its errors do not change.
- [ ] **Step 5:** Run both. Expected: PASS. `pnpm -C packages/contracts bun test` for `api.contract.integration.test.ts` exit 0.
- [ ] **Step 6:** Commit `feat(auth): send the login code from the API through sms sendNow`.

### Task 9: Failing alert and backlog job on the new log

**Files:**
- Create: `apps/cms/src/modules/sms/sms-health.job.ts`
- Modify: `apps/cms/src/modules/sms/_failing-alert.service.ts:11-78`, `apps/cms/src/modules/sms/_queue-backlog.service.ts:22-71`
- Modify: `apps/cms/src/payload.config.ts:88-101` (task + queue)
- Test: `apps/cms/src/modules/sms/sms-health.job.integration.test.ts`

**Interfaces:**
- Produces: task slug `smsHealth`, schedule `* * * * *`, queue `commerce-notifications-sms`.

- [ ] **Step 1: Write the failing tests:** 5 `sms-messages` `failed` within 15 min (not `admin-sms-failing`) → one `admin-sms-failing` row per admin phone with token `5`; running again in the same window → no new rows (dispatch key `sms-failing:<bucket>:<phone>`); 4 failed → none; the backlog log `Commerce queue backlog snapshot` carries counts `smsQueued`, `smsClaimed`, `smsFailed`, `outboxPending`, `legacyDeliveriesPending`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement; threshold 5, window 15 min (`_failing-alert.service.ts:11-12`).
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(cms): SMS failing alert and backlog on sms-messages`.

### Task 10: Credit snapshot and test send

**Files:**
- Modify: `packages/schema/src/modules/settings/sms-settings.entity.ts:40-86` (add `credit { value: number | null, readAt: date | null }`, read-only; mark `apiKey` and `events.*.templateName` hidden)
- Modify: `packages/contracts/src/modules/sms/cms.contract.ts:8-19`
- Modify: `apps/cms/src/modules/sms/admin.operations.ts:12-25`, `apps/cms/src/shared/lib/operation.access.ts:105-108`
- Modify: `apps/cms/src/admin/sms-settings/credit.comp.tsx`, `test-send.comp.tsx`
- Create: `apps/api/src/modules/sms/credit.job.ts`; modify `apps/api/src/index.ts`
- Create: `apps/cms/src/migrations/<timestamp>_sms_settings_credit.ts` (generated)
- Test: `apps/api/src/modules/sms/credit.job.test.ts`, `apps/cms/src/modules/sms/admin.operations.integration.test.ts`

**Interfaces:**
- Produces: CMS `sms.getCredit → { credit: number | null; readAt: string | null }` (admin); `sms.recordCredit({ credit: number | null; readAt: string }) → { ok: true }` (service); `sms.sendTest({ phone }) → { result: "queued" | "invalid-receptor" }` (admin). API `startCreditJob({ intervalMs: number }): { stop(): Promise<void> }` and `readKavenegarCredit(deps: { cms; opener; fetch }): Promise<number | null>`.

- [ ] **Step 1: Write the failing API tests:** active provider `kavenegar` with sealed `{ apiKey }` and fetch answering `{ return: { status: 200 }, entries: { remaincredit: 51200 } }` → `recordCredit({ credit: 51200 })`; fetch answering status 403 → `recordCredit({ credit: null })`; provider type `mock` → no fetch, no record; the job logs never contain the API key or the URL (assert on captured log fields).
- [ ] **Step 2: Write the failing CMS tests:** `recordCredit` then `getCredit` returns the value and time; `sendTest("09121234567")` → `queued` and one `admin-sms-failing` row with token `0`; `sendTest("123")` → `invalid-receptor`; an employee gets 403.
- [ ] **Step 3:** Run both. Expected: FAIL.
- [ ] **Step 4:** Implement. API job every 15 min: `smsCmsClient.sms.getActiveProvider` → `createOpener({ privateKeys: [apiEnv.sealPrivateKey], purpose: SMS_SEAL_PURPOSE })` → `z.object({ apiKey: z.string() })` → `POST https://api.kavenegar.com/v1/<key>/account/info.json`, 5 s timeout → `remaincredit`. Admin components show "آخرین به‌روزرسانی" with the Jalali time (`persian` skill) and `queued` for test send. Generate types and the migration; **STOP: show the migration before applying it outside the test DB.**
- [ ] **Step 5:** Run both. Expected: PASS.
- [ ] **Step 6:** Commit `feat(sms): credit snapshot from the API and queued test send`.

### Task 11: Legacy SMS send paths into drain mode

**Files:**
- Modify: `apps/cms/src/modules/sms/index.ts:1-8` (export only what the drain job and settings need)
- Delete: `apps/cms/src/modules/sms/send.service.ts`, `apps/cms/src/modules/auth/send-login-code.service.ts`, `apps/cms/src/modules/sms/delivery.service.ts` (no caller after Tasks 7 to 10)
- Modify: `apps/cms/src/modules/sms/delivery.job.ts:132-171` (comment: drain only; no row is created any more)
- Test: existing `apps/cms/src/modules/sms/delivery.job.integration.test.ts`

- [ ] **Step 1:** `rg -n "sendPreparedSms|sendTemplateSms|createSmsDelivery|sendLoginCode" apps packages` lists only the files above and their tests. Expected: no other caller.
- [ ] **Step 2:** Delete them and their tests; keep `kavenegar.adapter.ts`, `secret-box.util.ts`, `delivery.job.ts`, `_delivery-*` for the drain.
- [ ] **Step 3:** `cd apps/cms && bun test src/modules/sms src/modules/notifications src/modules/auth`. Expected: PASS.
- [ ] **Step 4:** Commit `refactor(cms): legacy SMS stack serves the drain only`.

### SMS gate (end of group, no new code)

- [ ] Run `pnpm build && pnpm lint && pnpm check-types && pnpm check-boundaries && pnpm env:check && pnpm env:audit`, then `bun test` in `apps/api`, `apps/cms`, `packages/contracts`, `packages/schema`. Expected: every command exits 0. Record the output summary for the final report. Any failure: fix in the owning task's files, new commit, rerun.

---

## Group Payments

### Task 12: Zibal descriptor, adapter and contract test

**Files:**
- Create: `packages/contracts/src/modules/payments/zibal.descriptor.ts` (export path `@repo/contracts/payment-descriptors`)
- Create: `apps/api/src/modules/payments/zibal/zibal.adapter.ts`, `apps/api/src/modules/payments/zibal/_zibal-result.util.ts`
- Test: `apps/api/src/modules/payments/zibal/zibal.contract.test.ts`, `apps/api/src/modules/payments/zibal/_zibal-result.util.test.ts`

**Interfaces:**
- Produces: `zibalDescriptor` (`type: "zibal"`, `unit: "IRR"`, `credentials: z.object({ merchant: z.string().min(1) })`, `capabilities: { inquiry: true }`, `timing: { verifyDeadlineMs: 1_200_000, reconcileAfterMs: 60_000 }`, `requiresItems: false`); `zibalAdapter`; `interpretZibalVerify(body: unknown): VerifyResult`; `interpretZibalInquiryStatus(body: unknown): VerifyResult | "verify"`; `assertZibalAmount(rial: number): void` (throws code `ZIBAL_AMOUNT_OUT_OF_RANGE` outside 1,000 to 4,000,000,000).

- [ ] **Step 1: Write the failing util tests** (spec §2.2.2): verify `{ result: 100, amount: 120000 }` → `paid` with `money(120000, "IRR")`; `{ result: 201, amount: 120000 }` → `already-verified`; `{ result: 201 }` → `retryable` (Review Focus 3); `{ result: 100, amount: 1.5 }` → `retryable`; `{ result: 202, status: 3 }` → `cancelled`; `{ result: 202, status: -1 }` → `pending`; `{ result: 202, status: 5 }` → `failed`; `{ result: 203 }` throws code `ZIBAL_VERIFY_203`. Inquiry status 1 with amount → `already-verified`; status 2 → `"verify"`. `assertZibalAmount(999)` and `(4_000_000_001)` throw.
- [ ] **Step 2: Write the failing contract test:** `runAdapterContract(test, { adapter: zibalAdapter, credentials: { merchant: "zibal" }, fixtures })` covering request 100 (`POST https://gateway.zibal.ir/v1/request`, body has `amount` in Rial = Toman × 10 and `orderId` = attempt id) → redirect `GET https://gateway.zibal.ir/start/<trackId>`; request result 105 → throws; verify 100, 201, 201 without amount; inquiry status 2 (two recorded calls: `/v1/inquiry` then `/v1/verify`); `parseCallback` for `?trackId=9900&success=1&status=2` → `{ authority: "9900", outcomeHint: "success" }` and `success=0&status=3` → `cancelled`; `redact` drops `merchant`.
- [ ] **Step 3:** Run both. Expected: FAIL.
- [ ] **Step 4:** Implement. `mode: "sandbox"` sends `merchant: "zibal"`. Request and verify honour `ctx.signal`. Errors are thrown with short upper-case codes only.
- [ ] **Step 5:** Run both. Expected: PASS.
- [ ] **Step 6:** Commit `feat(payments): Zibal adapter for the payment SDK with contract tests`.

### Task 13: Rename legacy payment collections (option A)

**Files:**
- Modify: `apps/cms/src/modules/payments/attempt.collection.ts:23` → slug `legacy-payment-attempts`, access create/update `false`
- Modify: `apps/cms/src/modules/payments/verification.collection.ts:9` → slug `legacy-payment-verifications`
- Modify: `apps/cms/src/modules/refunds/payment-refund.collection.ts:22` → slug `order-refunds`
- Modify: every reference: `rg -n '"payment-attempts"|"payment-verifications"|"payment-refunds"|payment_attempts|payment_verifications|payment_refunds' apps packages` (raw SQL in `apps/cms/src/modules/refunds/opening.service.ts:25-36`, `refund.service.ts:44-222`, join fields in `payment.collection.ts:66-69`, tests, seed)
- Create: `apps/cms/src/migrations/<timestamp>_rename_legacy_payment_collections.ts` (hand-written)

- [ ] **Step 1:** Change slugs and references. During the drain the legacy attempt collection stays writable by the legacy operations: set `create`/`update` to the existing service access, not `false`, and leave a comment `drain only, see plan Task 19`.
- [ ] **Step 2:** `pnpm -C apps/cms generate:types`, then `payload migrate:create rename_legacy_payment_collections`. Replace the generated body with `ALTER TABLE ... RENAME TO ...` for the three tables, their `_rels` tables if any, every enum type (`enum_payment_attempts_status` and the rest, as listed in `baseline.ts`), every index and foreign-key constraint named after the old table; `down` reverses each statement. No `DROP`, no `CREATE TABLE`.
- [ ] **Step 3:** Prove it: on the test DB run `pnpm -C apps/cms migrate`, then `payload migrate:create probe` → the probe must be empty (no schema diff); delete the probe file. Then `migrate:down` and `migrate` again: exit 0. Row counts of the three tables before and after equal (seed data).
- [ ] **Step 4:** `cd apps/cms && bun test src/modules/payments src/modules/refunds src/modules/orders src/modules/custom-orders src/modules/checkout`. Expected: PASS (all 32 payment integration tests).
- [ ] **Step 5: STOP:** show the migration SQL and the step 3 output to the owner. Apply to any shared database only after the owner says so.
- [ ] **Step 6:** Commit `refactor(cms)!: rename legacy payment collections to free the SDK slugs`.

### Task 14: CMS `paymentPlugin`, invoices for targets, settlement ledger

**Files:**
- Create: `apps/cms/src/modules/payments/payment-plugin.config.ts`
- Create: `apps/cms/src/modules/payments/_target-invoice.service.ts`, `apps/cms/src/modules/payments/settlement.collection.ts`
- Modify: `packages/schema/src/modules/payments/payment.entity.ts` (add `invoice` relationship, nullable, unique)
- Modify: `packages/contracts/src/modules/payments/cms.contract.ts` (new `resolveInvoice`, `describeAttempt`)
- Modify: `apps/cms/src/modules/payments/payment.operations.ts`, `apps/cms/src/shared/lib/operation.access.ts`
- Modify: `apps/cms/src/modules/checkout/*` placement (eager invoice), `apps/cms/src/modules/custom-orders/*` create and `awaiting-balance` entry
- Modify: `apps/cms/src/modules/orders/transition.service.ts:66-90`, `apps/cms/src/modules/custom-orders/transition.service.ts:84-100` (`cancelInvoice` on close)
- Modify: `apps/cms/src/modules/orders/summary-context.service.ts:21-30`, `apps/cms/src/modules/custom-orders/_payment-state.service.ts:12`, `apps/cms/src/modules/orders/expiry.job.ts:34-77`
- Modify: `apps/cms/src/payload.config.ts` (plugin, queue `commerce-payments`, schedule of `payment-redispatch-events`)
- Create: `apps/cms/src/migrations/<timestamp>_payment_sdk.ts` (generated)
- Test: `apps/cms/src/modules/payments/target-invoice.integration.test.ts`

**Interfaces:**
- Produces: `createShopPaymentPlugin(): Plugin` (`ownerCollection: "customers"`, `methodTypes: [zibalDescriptor, mockDescriptor]`, `isAdmin` from `principal.access.ts:18`, `events` from Task 15); `ensureTargetInvoice(req, target: PaymentTarget): Promise<{ invoiceId: string; paymentId: number }>`; CMS op `payments.resolveInvoice({ target: PaymentTarget; customerId: number }) → { invoiceId: string; amount: number }` (errors: today's `CONFLICT` reasons `not-payable | nothing-to-pay | payment-in-progress`, `K/payments/cms.contract.ts:20`); CMS op `payments.describeAttempt({ attemptId: string }) → { target: PaymentTarget | null; attemptStatus: AttemptStatus; settlement: "paid" | "late" | "mismatch" | null; rejectionReason: RejectionReason | null }`; collection `payment-settlements` `{ attempt: text unique, invoice: relationship payment-invoices, payment: relationship payments, kind: "paid" | "late" | "mismatch", amount: Toman }`; `hasVerifyingAttempt` counts SDK attempts with `status: "verifying"` on the target's invoice plus legacy verifying attempts.

- [ ] **Step 1: Write the failing tests:** `ensureTargetInvoice` for an order returns the same invoice twice, `amount` = `finalAmount` IRT, `expiresAt` = `paymentDeadline`, `ref` `{ type: "order", id }`; deposit `ref.type` `custom-order-deposit`, `expiresAt` = `depositDeadline`; balance `custom-order-balance`, no expiry, amount = remaining balance, and a changed balance cancels the open invoice and creates a new one; `resolveInvoice` for an expired order → `CONFLICT not-payable`; cancelling an order cancels its open invoice; the expiry job does not expire an order whose invoice is `paid` (Review Focus 2) or has a `verifying` SDK attempt; a legacy `verifying` attempt still blocks expiry; `describeAttempt` of an unknown id → `NOT_FOUND`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Payload tasks: add queue `commerce-payments` to `jobs.autoRun` and set `schedule: [{ cron: "* * * * *", queue: "commerce-payments" }]` on the plugin's `payment-redispatch-events` task through a small `withPaymentTaskSchedule(config: Config): Config` in `payment-plugin.config.ts`. `cardToCard` stays off. Hide the SDK refund admin action from non-admin staff (it answers `REFUND_NOT_SUPPORTED` for Zibal anyway).
- [ ] **Step 4:** Generate import map, types and the migration (`payment_sdk`): only new tables/enums/indexes and the new `payments.invoice_id` column. **STOP: show it to the owner before applying outside the test DB.**
- [ ] **Step 5:** Run. Expected: PASS.
- [ ] **Step 6:** Commit `feat(cms): payment plugin with invoices per payment target`.

### Task 15: Payment event handlers

**Files:**
- Create: `apps/cms/src/modules/payments/payment-events.handlers.ts`, `apps/cms/src/modules/payments/_settlement.service.ts`
- Modify: `apps/cms/src/modules/refunds/opening.service.ts` (caller for `verification-incident` moves here)
- Test: `apps/cms/src/modules/payments/payment-events.integration.test.ts`

**Interfaces:**
- Consumes: `payment-settlements`, `ensureTargetInvoice` (Task 14), `openRefund`, `applyOrderTransition`, `applyCustomOrderTransition`.
- Produces: `paymentEventHandlers: { onInvoicePaid; onInvoicePaidLate; onAttemptFailed }` (signature `({ name, invoiceId, payload }, req) => Promise<void>`); `recordSettlement(req, input: { attemptId: string; invoiceId: string; kind: "paid" | "late" | "mismatch" }): Promise<"recorded" | "duplicate">`.

- [ ] **Step 1: Write the failing tests** (spec §2.2.3 to §2.2.5, today's behavior `C/_record-verification.operations.ts:84-340`):
  - `onInvoicePaid` for an order → order `paid` through `applyOrderTransition` (system actor), `payments.paidAmount` += captured, `paidAt` set once, outbox `payment.verified { succeeded: true }`, one settlement row.
  - Same event delivered twice → one settlement, `paidAmount` added once (Review Focus 5).
  - Handler made to throw after `recordSettlement` (stub `applyOrderTransition` to throw) → transaction rolls back, no settlement row, payment unchanged; a second delivery succeeds (Review Focus 5).
  - `onInvoicePaidLate` on an expired order → `paidAmount` += captured, refund `cause: "verification-incident"` for the captured amount with reason «پرداخت برای سفارشی ثبت شد که قابل پرداخت نبود.», outbox `payment.rejected { reason: "order-expired" }`, order stays `expired`.
  - Second paid attempt on an already-paid order (late) → incident refund, order unchanged (Review Focus 1).
  - `onAttemptFailed` with `failureCode: "AMOUNT_MISMATCH"` → captured amount read from the SDK `payment-verifications` row of the attempt, incident refund of that amount; other codes → outbox `payment.verified { succeeded: false }` for order targets, no money change.
  - Custom order deposit → `deposit-paid`; balance → `ready-to-ship`; custom-order mismatch or lifecycle refusal → `paidAmount` recorded, no refund row (`C/_record-verification.operations.ts:243-247`).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Every handler runs in one transaction on `req`: `recordSettlement` first (unique `attempt`) → `duplicate` returns. Lock order target → payment → refund. Verified Money is converted to IRT with `convertMoney` from `@nexload-sdk/persian`; a non-integer Toman amount is a mismatch. `match(...).exhaustive()` on target type and settlement kind. Error log `payment.verification.incident` after commit (`runAfterCommit`).
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(cms): settle SDK payment events into orders, ledger and refunds`.

### Task 16: API payment server, routes and `createAttempt`

**Files:**
- Create: `apps/api/src/modules/payments/payment-cms.client.ts`, `apps/api/src/modules/payments/payment.server.ts`
- Create: `apps/api/src/modules/payments/sdk-callback.endpoint.ts`, `apps/api/src/modules/payments/payment-result.endpoint.ts`, `apps/api/src/modules/payments/_result-mapping.util.ts`
- Modify: `apps/api/src/modules/payments/payment.router.ts:9-43`, `apps/api/src/modules/payments/_gateway-completion.service.ts:95-128` (move `paymentResultQuery` into `_result-mapping.util.ts`)
- Modify: `apps/api/src/index.ts:48-110`
- Test: `apps/api/src/modules/payments/_result-mapping.util.test.ts`, `sdk-callback.endpoint.test.ts`, `payment-result.endpoint.test.ts`, `payment.router.test.ts`

**Interfaces:**
- Consumes: `zibalAdapter` (Task 12), CMS `payments.resolveInvoice`, `payments.describeAttempt` (Task 14).
- Produces: `paymentServer` (`callbackUrl: apiEnv.paymentCallbackUrl`, `resultUrl: apiEnv.paymentResultUrl`, `adapters: [zibalAdapter, mockAdapter()]`); `mapAttemptResult(input: { status: "paid" | "failed" | "cancelled" | "pending" | "error"; description: DescribeAttemptOutput | null }): URLSearchParams`.

- [ ] **Step 1: Write the failing mapping tests** (table): `paid` + settlement `paid` → `outcome=succeeded` + target params; `paid` + settlement `late` with order expired → `outcome=rejected&reason=order-expired`; cancelled → `order-cancelled`; already paid → `order-already-paid`; settlement `mismatch` → `rejected&reason=amount-mismatch`; `paid` + settlement `null` (handler not run yet) → `outcome=pending`; `failed` → `failed`; `cancelled` → `cancelled`; `pending` → `pending`; `error` or `description: null` → `outcome=error`. Target params exactly as today: `target=order&orderId=<id>` or `target=custom-order&customOrderId=<id>&purpose=<deposit|balance>`.
- [ ] **Step 2: Write the failing endpoint tests:** callback `GET` and `POST /rpc/payments/callback/zibal/42?trackId=9900&success=1&status=2` reaches `paymentServer.handleCallback("42", request)` (stubbed with `mock.module`); a non-numeric attempt id → 303 to `${PUBLIC_WEB_URL}/payment/result?outcome=error`, no CMS call; the 61st call in a minute from one client → `outcome=error`, no CMS call (key `payment-callback:<clientIdentity>`, 60/60 000 ms as today). Result endpoint `GET /rpc/payments/result?attemptId=42&status=paid` → 303 with `Cache-Control: no-store` to the mapped web URL; a malformed query → `outcome=error`. The legacy exact path `GET /rpc/payments/callback/zibal` still reaches `handleZibalCallback`.
- [ ] **Step 3: Update the failing router tests:** `createAttempt({ orderId, idempotencyKey })` → `resolveInvoice` → `listMethods({ invoiceId, ownerId: String(customerId) })` → `start({ methodId: <first method of type "zibal">, idempotencyKey, expectedPayable })` → output `{ amount, attemptId, redirectUrl }` with `redirectUrl` = `redirect.url`; no `zibal` method → `CONFLICT not-payable`; `PRICE_CHANGED` → `CONFLICT not-payable`; custom-order input works with `purpose`. Output shape unchanged (`K/payments/api.contract.ts:9-33`).
- [ ] **Step 4:** Run all. Expected: FAIL.
- [ ] **Step 5:** Implement. In `index.ts`: match `/^\/rpc\/payments\/callback\/zibal\/(\d{1,12})$/` for `GET` and `POST`; `/rpc/payments/result` for `GET`; keep the legacy exact path. `const paymentWorker = paymentServer.worker(); paymentWorker.start();` and `await paymentWorker.stop()` in `shutdown`. Revised 2026-12-15: remove the legacy exact path and stop starting the legacy reconciler (Task 19 deletes their code); drop the endpoint-test line that expects the legacy path.
- [ ] **Step 6:** Run all. Expected: PASS.
- [ ] **Step 7:** Commit `feat(api): payment server routes, worker and createAttempt on the SDK`.

### Task 17: Web check (no code change expected)

**Files:**
- Test: `apps/web/src/modules/checkout/payment-result*.test.ts(x)`

- [ ] **Step 1:** `cd apps/web && bun test src/modules/checkout`. Expected: PASS without change: the result query and `redirectUrl` keep their shapes. Zibal redirects with `GET`, so `window.location.assign(redirectUrl)` is the same as the SDK's `GET` branch; `buildRedirectForm` returns `""` for `GET` and is not needed until a `POST` gateway is added. If a test fails, the mapping in Task 16 is wrong: fix it there.

### Task 18: Payment gate and Zibal sandbox run

- [ ] **Step 1:** Run `pnpm build && pnpm lint && pnpm check-types && pnpm check-boundaries && pnpm env:check && pnpm env:audit`, then `bun test` in `apps/api`, `apps/cms` (with `TEST_DATABASE_URL`, including `payment.operations.integration.test.ts`, `refund.service.integration.test.ts`, `payment-events.integration.test.ts`), `apps/web`, `packages/contracts`, `packages/schema`. Expected: every command exits 0.
- [ ] **Step 2:** Sandbox run, local stack. The owner provides a public HTTPS tunnel to the API (Zibal calls the callback from the internet; its test merchant accepts any domain). Admin creates a `zibal` payment method, `mode: sandbox`, merchant `zibal`. Record for each case the attempt status, the result page URL and the order status:
  1. start → pay on the Zibal test page → callback → verify → `succeeded`, order `paid`.
  2. start → cancel on the Zibal page → `cancelled`, order `pending-payment`.
  3. replay the callback URL of case 1 → same `succeeded` page, no second settlement.
  4. late: let the order expire, then pay an open attempt → `rejected/order-expired`, incident refund opened.
  5. wrong amount: Zibal's test merchant cannot return another amount; run it with the `mock` method (scenario `mismatch`) and say so in the report → `rejected/amount-mismatch`, incident refund.
- [ ] **Step 3:** Write the results into the final report; any failure goes back to its task.

---

## Group cleanup (gated on the owner)

### Task 19: Remove the legacy pipelines and rebuild the migrations

**Revised 2026-12-15:** no drain precondition. Also delete the legacy collections `legacy-payment-attempts`, `legacy-payment-verifications`, `notification-deliveries` with their schema entities, the legacy `sms-settings` fields and every code path that reads them; then delete every file in `apps/cms/src/migrations/`, regenerate types and one fresh `baseline` migration, recreate the test DB from it and run the full gate. The "Modify: legacy collections to `create: false`" and "separate approved migration" lines below no longer apply.

**Files:**
- Delete: `apps/api/src/modules/payments/_zibal.adapter.ts`, `zibal-callback.endpoint.ts`, `_gateway-completion.service.ts` (keep `_result-mapping.util.ts`), `verification.job.ts`, `_rial.util.ts` (if unused) and their tests; the legacy route in `apps/api/src/index.ts`
- Delete: CMS legacy operations `createAttempt`, `attachGatewayToken`, `prepareVerification`, `recordVerification`, `recordGatewayFailure`, `listStaleVerifications` and their services and contracts; `apps/cms/src/modules/sms/kavenegar.adapter.ts`, `secret-box.util.ts`, `delivery.job.ts`, `_delivery-*.ts`
- Modify: legacy collections to `create: false, update: false`
- Env (separate commit, owner approval): `ZIBAL_MERCHANT_ID`, `SMS_SETTINGS_ENCRYPTION_KEY`, `COMMERCE_SMS_API_KEY`

- [ ] **Step 1:** `rg` each deleted symbol: no caller left.
- [ ] **Step 2:** Delete; run the full gate of Task 18 step 1. Expected: exit 0.
- [ ] **Step 3:** Commit `refactor!: remove the drained legacy SMS and payment pipelines`; env removal in its own commit after approval. Columns `sms_settings.api_key` and `events_*_template_name` are dropped only with a separate approved migration.

### Task 20: Operations docs

**Files:**
- Modify: `docs/operations/SMS.md`, `docs/operations/PAYMENTS.md`, `docs/architecture/NEXLOAD-SDK-ADOPTION.md`

- [ ] **Step 1:** Rewrite to the implemented setup only: provider facts sections kept (Kavenegar §1 to §7, Zibal §1); replace the send paths, retry rule, settings, verification sequence and refunds sections with what Tasks 3 to 18 built; operator steps: generate the seal pair, set the new env, create and activate the Kavenegar provider (key re-entered), create the Zibal method (merchant re-entered), callback URL unchanged.
- [ ] **Step 2:** Check every statement against source (`rg` the names it cites). Commit `docs(operations): SMS and payments on the SDK packages`.
