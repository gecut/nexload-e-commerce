# SMS and payment SDK adoption: inventory, gap map and design

Date: 2026-12-15. Status: **approved 2026-12-15**. Owner decisions: D1 = option A (rename legacy collections, keep them read-only); D2 to D5 = the recommendations below.

Goal: replace the hand-written SMS stack and the hand-written payment stack with `@nexload-sdk/seal@0.1.0`, `@nexload-sdk/sms@0.1.0` and `@nexload-sdk/payment@0.1.0`, keep every behavior the shop relies on, and lose no production data.

Sources read: `AGENTS.md`, `docs/architecture/SERVICE-BOUNDARIES.md`, `docs/operations/SMS.md`, `docs/operations/PAYMENTS.md`, `docs/architecture/CURRENCY-AND-PRICING.md`; the SDK `README.md`, `docs/packages/*.md`, `CHANGELOG.md`, `package.json` `exports` and `src/index.ts` of the three packages, plus the SDK source files cited below; the shop source cited below.

Path shorthands. Shop: `A` = `apps/api/src/modules/payments`, `C` = `apps/cms/src/modules/payments`, `CS` = `apps/cms/src/modules/sms`, `S` = `packages/schema/src/modules`, `K` = `packages/contracts/src/modules`. SDK: `sdk:` = `/Users/mm25zamanian/Codes/nexload-sdk/packages/`.

---

## 0. Decisions the owner must make

| # | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| D1 | Historical data and the slug collision (section 3) | A rename legacy collections and keep them read-only; B migrate history into the SDK collections; C archive and drop | **A** |
| D2 | Late and wrong-state payments (section 2.2, gap G-P2) | accept the SDK (verify, capture, refund by hand); or wait for an SDK veto seam | **accept the SDK** |
| D3 | SMS timeouts (gap G-S1) | accept at-least-once (a timed-out message may arrive twice); or `retry.maxTries: 1` (no retry at all) | **accept at-least-once** |
| D4 | OTP send path (section 2.1.3) | O1 CMS returns the code to API over the service channel; O2 API generates the code; O3 OTP through the queue | **O1** |
| D5 | Template names editable in the admin | lost (patterns live in code); or keep a shop override | **lost**, see section 2.1.4 |

Each decision that changes a route, a response shape, an env var name or the database is also listed in section 7 as needing approval before the work starts.

---

## 1. Current behavior inventory

### 1.1 SMS

**Collections and globals**

- `notification-deliveries`: `apps/cms/src/modules/notifications/delivery.collection.ts:11-34`; entity `S/notifications/delivery.entity.ts:20-124`. Fields: `notification`, `channel`, `recipient`, `templateKey` (null = legacy row), `tokens`, `provider`, `status` (`pending|processing|sent|failed|uncertain`, :12), `idempotencyKey` (unique, :73), `attempts`, `claimedAt`, `claimedBy`, `nextAttemptAt`, `providerReference`, `providerStatus`, `lastError`, `sentAt`, `failedAt`. Delete is `nobody`; every SMS ever queued is kept. DDL: `apps/cms/src/migrations/20261209_181453_baseline.ts:569`, indexes :1516-1529.
- `auth-challenges`: `apps/cms/src/modules/auth/challenge.collection.ts:8-19`; entity `S/auth/challenge.entity.ts:5-38` (`token`, `customer`, `phone`, `purpose`, `codeHash`, `attempts`, `expiresAt`, `consumedAt`). Deleted only when a login-code send fails. `phone` has no index (baseline :135-147) although the daily count queries it.
- `sms-settings` global: `CS/settings.global.ts:39-45`; entity `S/settings/sms-settings.entity.ts:40-86`: `enabled` (:43), `apiKey` sealed by secret-box (:51), `adminPhones[]` max 10 (:64), `dailyLimitPerPhone` 1-100 default 10 (:72), `events.<key>.{enabled, templateName}` (:23-38, :81). UI fields `smsTestSend`, `smsCredit` (`settings.global.ts:25-36`).

**Provider client** `CS/kavenegar.adapter.ts`: result kinds `sent|refused|unreachable|uncertain` (:9-13); base URL (:15); timeout 5 s (:17, :156, :193); key in URL path, never logged (:34-36); `verify/lookup` request in order `token, token2, token3, token10, token20` (:19, :38-64); response interpretation (:70-93: 5xx unreachable, `return.status` 200 sent, other refused, unreadable 2xx uncertain); fetch `TypeError` unreachable, else uncertain (:96-100); `fetchCredit` on `account/info` (:182-213).

**Token rules** `CS/tokens.util.ts`: `TOKEN10_MAX_SPACES=4`, `TOKEN20_MAX_SPACES=8` (:8-9); max length 60, cut (:11, :52-63); whitespace in `token|token2|token3` becomes ZWNJ (:12, :52-63); empty value becomes `-` (:13, :66-68); per-key token builders (:18-45, :72-104); token schema `S/notifications/sms-template.schema.ts:55-61`.

**Send plan** `CS/settings.service.ts:127-136` (`resolveSmsSend`): skip reasons `disabled`, `event-off`, `no-template`, `no-key`. Key fallback to `COMMERCE_SMS_API_KEY` (:120); unreadable key logs `sms.settings.key_unseal_failed` (:97-110). Secret-box: `CS/secret-box.util.ts:3-49` (AES-256-GCM, `v1.<iv>.<tag>.<ct>`).

**Queued path**

- Enqueue: `CS/delivery.service.ts:6-33` (`createSmsDelivery`), called by `ensureDelivery` in `apps/cms/src/modules/notifications/_event-projection.service.ts:172-195` with idempotency keys `outbox:<id>:sms:customer` (:270) and `outbox:<id>:sms:admin:<phone>` (:248); inquiry alerts throttled one per hour per admin phone (:22, :245-249).
- Projector job `projectNotifications`, queue `commerce-notifications`: `apps/cms/src/modules/notifications/projector.job.ts:197-225`, `FOR UPDATE SKIP LOCKED` (:58), 10 attempts, `2^n` s backoff capped 1 h (:14, :100), one transaction per event (:73, :110, :161, :176).
- Event to template map `apps/cms/src/modules/notifications/message-plan.util.ts:89-176`: `order.placed` → `order-placed` (:94), `order.processing` (:95), `order.delivered` (:96), `order.expired` (:97), `payment.rejected` → `payment-not-accepted` (:98), `order.shipped` with carrier and tracking (:99), `payment.verified` succeeded → `payment-confirmed` + `admin-new-order` per admin phone (:109), `order.cancelled` → `order-cancelled` + `admin-order-cancelled` when paid (:118), `refund.opened` → `admin-refund-required` (:126), `refund.settled` → `refund-issued` (:135), `inquiry.submitted` → `admin-new-inquiry` (:144), `custom-order.deposit-paid|balance-ready|shipped` (:148, :156, :165).
- Template keys (19): `S/notifications/sms-template.schema.ts:3-23`. `admin-low-stock` has a key, a token builder and a switch but **no producer**.
- Delivery job `deliverNotificationsSms`, cron every minute, queue `commerce-notifications-sms`: `CS/delivery.job.ts:132-171`, registered `apps/cms/src/payload.config.ts:93, :99`; claim limit 50 (:24).
- Stale claims (`processing` older than 5 min) become `uncertain`: `CS/delivery.job.ts:35-74`.
- Claim CTE with `FOR UPDATE SKIP LOCKED`: `CS/delivery.job.ts:76-114`.
- Per row: `CS/_delivery-send.service.ts:43-134`: legacy row → `SMS_LEGACY_DELIVERY` (:77), bad tokens → `SMS_TOKENS_INVALID` (:80), daily limit, admins exempt → `SMS_DAILY_LIMIT` (:81-86), a throw after the call → `uncertain` (:19-40, :121).
- Outcome map `CS/delivery-outcome.util.ts:14-37`: `refused` → failed `SMS_PROVIDER_REFUSED_<code>`; `unreachable` → retry; `uncertain` → final; `skipped` → failed `SMS_SKIPPED_<REASON>`.
- Retry policy `S/notifications/delivery-retry.service.ts:31-37, :62-110`: first retry 60 s, doubling to 1 h, 5 attempts; stale claim → `uncertain`.

**Shop-only features**

| Feature | Implementation | Admin UI |
| --- | --- | --- |
| Daily limit per phone | `CS/daily-limit.service.ts:14-30`; called by OTP `apps/cms/src/modules/auth/login.operations.ts:143` (no exemption) and the job `CS/_delivery-send.service.ts:81` (admins exempt) | `dailyLimitPerPhone` |
| Per-phone count | `CS/phone-count.service.ts:8-41`: `auth-challenges` by phone + sent `notification-deliveries` | none |
| Failing alert | `CS/_failing-alert.service.ts:11-78`: 5 failed or uncertain in 15 min, excluding itself; key `sms-failing:<bucket>:<phone>` (:47); called `CS/delivery.job.ts:156` | event switch |
| Queue backlog | `CS/_queue-backlog.service.ts:22-71`: pending/failed outbox and deliveries, log `Commerce queue backlog snapshot` (:68), trace `cms.queue.backlog` (`CS/delivery.job.ts:116-130`) | none |
| Credit | `CS/admin.operations.ts:12-16` → `fetchCredit` | `apps/cms/src/admin/sms-settings/credit.comp.tsx:23, :33` |
| Test send | `CS/admin.operations.ts:17-25`: `admin-sms-failing` with count 0, synchronous result | `apps/cms/src/admin/sms-settings/test-send.comp.tsx:40, :54` |

Admin operations: contract `K/sms/cms.contract.ts:8-19` (`sms.getCredit`, `sms.sendTest`), mounted `K/cms/cms.contract.ts:15, :31`, access `apps/cms/src/shared/lib/operation.access.ts:105-108`, admin client `apps/cms/src/admin/sms-settings/_operations.adapter.ts:6-12` (basePath `/commerce`).

**OTP flow**

1. API route `POST /auth/otp/request`: contract `K/auth/api.contract.ts:36-45`, `SMS_DELIVERY_FAILED` = 503 (:25). Handler `apps/api/src/modules/auth/session.router.ts:52-73`: in-memory limits 20 per client and 5 per client+phone per 10 min (:55-61), calls `auth.requestOtp` (:62), throws `SMS_DELIVERY_FAILED` on `failed` (:67). Password reset: :74-95.
2. CMS `auth.requestOtp`: contract `K/auth/cms.contract.ts:27-46` (output `delivery: failed|sent|skipped`, never the code). Handler `apps/cms/src/modules/auth/login.operations.ts:110-187`: outside a transaction (:112), one challenge per phone and purpose per 60 s (:121-138), daily limit → `RATE_LIMITED` (:143), 6-digit code (:146), 5 min expiry (:147), HMAC hash (:149-162).
3. Test OTP mode `CMS_TEST_OTP_ENABLED`: code `111111`, no SMS, `skipped`, warn log (:164-173; `request-otp.util.ts:10`).
4. Send `apps/cms/src/modules/auth/send-login-code.service.ts:18-45`: `skipped` is `failed` in production; on `failed` the challenge is deleted (:9-12, :42).
5. Verify: `apps/cms/src/modules/auth/_verify-otp.operations.ts`, 5 tries (`_challenge.service.ts:8, :77-89`).

**Env**: `COMMERCE_SMS_API_KEY`, `CMS_TEST_OTP_ENABLED`, `SMS_SETTINGS_ENCRYPTION_KEY` (`apps/cms/src/shared/lib/env.constants.ts:14, :17, :21`; `apps/cms/.env.example:19-27`; root `.env.example:50-54`; `docker-compose.prod.yml:17, :59, :60`; `turbo.json:16`). `apps/api` has no SMS variable. No healthcheck references SMS.

### 1.2 Payments

**Collections** (delete `nobody` on all four)

- `payments`: `C/payment.collection.ts:41`; entity `S/payments/payment.entity.ts:19`: `targetType` (:22), `purpose` `full|deposit|balance` (:29), `order` (:37), `customOrder` (:43), `amount`, `paidAmount`, `refundedAmount` in Toman (:49-51), `status` `pending|paid|failed|partially-refunded|refunded` (:52), `paidAt` (:63). Partial unique (target, purpose): `C/payment.collection.ts:56-59`.
- `payment-attempts`: `C/attempt.collection.ts:22`; entity `S/payments/attempt.entity.ts:37`: statuses `created|redirected|verifying|verified|failed|expired|cancelled|rejected` (:12), `rejectionReason` `order-expired|order-cancelled|order-already-paid|amount-mismatch|session-expired` (:25-31), `authority` unique (Zibal `trackId`, :52), `verifyingUntil` (:68), `expiresAt` (:71). Unique (payment, idempotencyKey): `C/attempt.collection.ts:33`.
- `payment-verifications`: `C/verification.collection.ts:8`; immutable (update false); unique (provider, providerReference) (:19).
- `payment-refunds`: `apps/cms/src/modules/refunds/payment-refund.collection.ts:21`; entity `S/payments/refund.entity.ts:20-121`.

**Zibal** `A/_zibal.adapter.ts`: `POST /v1/request` (:3, :79-86, `result !== 100` throws :94), start URL (:97, duplicated `A/payment.router.ts:18`), `POST /v1/verify` (:4, :142), timeout 8 s (:23), merchant from `ZIBAL_MERCHANT_ID`, `"zibal"` outside production (:8-12), captured = 100 or 201 (:117-131), captured without amount → `ZIBAL_CAPTURED_WITHOUT_AMOUNT` (:137). No inquiry. Rial conversion `A/_rial.util.ts:10, :21` (non-multiple of 10 refused). **Divergence from PAYMENTS.md:** no local min 1,000 / max 4,000,000,000 Rial check; Zibal codes 105/113 make the request throw.

**Callback** `GET /rpc/payments/callback/zibal`, raw Bun route before oRPC (`apps/api/src/index.ts:48-52`), handler `A/zibal-callback.endpoint.ts:70`: no `trackId` → `error` (:76-90); rate limit 60/min per client (:134-140, :91-97); `success !== "1"` → `recordGatewayFailure` → `cancelled` (:99-107); otherwise complete (:108-129). 303 to `${PUBLIC_WEB_URL}/payment/result` with `no-store` (:23-44, :143). Query from `A/_gateway-completion.service.ts:95-128`: `outcome`, `reason`, `target=order&orderId` or `target=custom-order&customOrderId&purpose`. `callbackUrl` = `PAYMENT_CALLBACK_URL` (`apps/api/src/shared/lib/env.constants.ts:22, :43`).

**Verification**: `decidePrepare` `C/verification-policy.service.ts:39-90` (rules in PAYMENTS.md section 2, confirmed); lease 120 s (:18, `C/_prepare-verification.operations.ts:160`); rejection writes `rejected` + `payment-rejected` event + `payment.rejected` outbox (`C/_prepare-verification.operations.ts:62-119, :86-99`). `recordVerification` `C/_record-verification.operations.ts:252-340`: duplicate lookup before and after locks (:257, :267-275); uncaptured amount mismatch → `CONFLICT` (:280); captured mismatch → attempt `rejected/amount-mismatch` (:297-306) + incident; `settleCapture` (:197-250) cumulative `paidAmount`, keeps `paidAt` (:215-216), order → `paid` (:84-97), refused → incident refund (:127-147); custom-order lifecycle refusal → `paid`, no refund (:243-247); `payment.verified` outbox for orders only (:150-172, :313). Reconciler every 60 s `apps/api/src/index.ts:86`, `A/verification.job.ts:53, :91-115`; `listStaleVerifications` `C/payment.operations.ts:75-95`.

**createAttempt**: public `POST /payments/attempts` (`K/payments/api.contract.ts:9-33`), output `{amount, attemptId, redirectUrl}`; router `A/payment.router.ts:9-43` (gateway `orderId` = `String(orderId)` or `custom-order-<id>-<purpose>`, :25-28). CMS `C/_create-attempt.operations.ts:155`: idempotent replay only while `created|redirected` (:48-76), earlier open attempts expired (:112-133), payment row created on first attempt (:79-109). `expiresAt`: order `paymentDeadline` (`C/_payable-target.service.ts:73`; set at checkout `apps/cms/src/modules/checkout/_order-snapshot.mapper.ts:52`, `paymentTimeoutMinutes` default 15, 5-120), deposit `depositDeadline` (:148), balance now + `paymentTimeoutMinutes` (:149-154).

**Order and custom-order transitions**: order statuses `S/orders/order.entity.ts:67-75`; `pending-payment → paid` system only (`apps/cms/src/modules/orders/lifecycle.service.ts:65`); a verifying attempt blocks cancel/expire (:123; `apps/cms/src/modules/orders/summary-context.service.ts:21-30`); `closeOpenAttempts` (`apps/cms/src/modules/orders/transition.service.ts:66-86`); expiry job `apps/cms/src/modules/orders/expiry.job.ts:34-120`. Custom orders: `apps/cms/src/modules/custom-orders/lifecycle.service.ts:54, :58, :76, :89, :146`; payment moves `C/_record-verification.operations.ts:104-124`; deposit expiry `apps/cms/src/modules/custom-orders/expiry.job.ts:73`.

**Refunds** (manual bank transfer; detail in section 2.2.6): `apps/cms/src/modules/refunds/opening.service.ts:12-97`, `refund.service.ts:30-222`, `C/_refund.operations.ts:15-136`, `apps/cms/src/modules/orders/order.operations.ts:163-197`, API `POST /orders/{orderId}/refunds/{refundId}/destination` (`apps/api/src/modules/orders/order.router.ts:19-28`).

**Admin**: payments, attempts, verifications are hidden (`C/payment.collection.ts:50`, `C/attempt.collection.ts:31`, `C/verification.collection.ts:17`). Order actions panel `apps/cms/src/admin/order-actions/panel.comp.tsx:23-129`; settle/reject forms `_pending-refund-forms.comp.tsx:33-76`; custom-order money section `apps/cms/src/admin/custom-orders/_money-section.comp.tsx:13-58`.

**Web**: every pay button calls `createAttempt` then `window.location.assign(redirectUrl)`: checkout `apps/web/src/modules/checkout/_panel-state.hook.client.ts:182-186`, order page `apps/web/src/modules/orders/detail.page.client.tsx:57-61`, custom-order pay trigger `apps/web/src/modules/custom-orders/_pay-trigger.comp.client.tsx:65-72`, wizard `apps/web/src/modules/custom-orders/_submit.hook.client.ts:96-142`. Result page `apps/web/src/app/(storefront)/payment/result/page.tsx:1` → `apps/web/src/modules/checkout/payment-result-route.page.server.tsx`; query parse `apps/web/src/modules/checkout/payment-result.util.ts:13-67` (outcomes `K/payments/result.schema.ts:11`); inline Persian copy per outcome (:43-134).

**Card-to-card**: not present anywhere in the shop.

**Env**: `PAYMENT_CALLBACK_URL`, `PUBLIC_WEB_URL`, `ZIBAL_MERCHANT_ID`, `API_TRUSTED_PROXY_HEADER` (`apps/api/.env.example:7-14`, root `.env.example:86-105`). `scripts/check-env-examples.mjs:5-7` only checks that each app has an `.env.example`.

**Tests**: integration `C/payment.operations.integration.test.ts` (32 tests, needs `TEST_DATABASE_URL`, serial); `apps/cms/src/modules/refunds/refund.service.integration.test.ts`; orders, custom-orders and checkout integration tests; API unit tests in `A/*.test.ts`; web `apps/web/src/modules/checkout/payment-result*.test.ts(x)`.

---

## 2. Behavior map: SDK feature, stays in shop, or SDK gap

### 2.1 SMS

#### 2.1.1 Ownership change

The SDK puts every provider call in `apps/api` and makes CMS call nothing (`sdk:sms/README.md` "Overview", "Runtime constraints"). This reverses the current rule "API sends no SMS, CMS owns every SMS" (`docs/architecture/SERVICE-BOUNDARIES.md:20-21`, `docs/operations/SMS.md` section 8). After adoption: CMS owns SMS **state** (queue, log, providers, settings, decisions); API owns SMS **traffic**. The boundary doc, the SDK table (`SERVICE-BOUNDARIES.md:33-55`) and `scripts/check-boundaries.mjs` change with it.

#### 2.1.2 Map

| Shop behavior | Outcome | Notes |
| --- | --- | --- |
| Kavenegar `verify/lookup` client | SDK `kavenegarAdapter` (README "Providers") | |
| `account/info` credit | **Stays in shop**, SDK gap G-S3 | API-side job: `smsContract.getActiveProvider` → `createOpener({ purpose: SMS_SEAL_PURPOSE })` → Kavenegar `account/info` → new shop CMS operation stores a snapshot on the global. The admin sees the last snapshot and its time, not a live call. |
| Result kinds `refused/unreachable/uncertain` | SDK classes: permanent / transient / held (README "Providers" table) | Behavior change: account codes (401, 403, 418, ...) are **held** until an admin fixes the setup instead of failing; `451` is retried instead of refused. The SDK table is sourced from the official page (checked 2026-12-14); the shop table was unverified (`docs/operations/SMS.md` section 5). Adopt the SDK. |
| `uncertain` never resent | **SDK gap G-S1**, decision D3 | SDK retries a timeout (`sdk:sms/src/server/runtime.ts:78-82`). |
| Retry 60 s doubling to 1 h, 5 attempts | SDK `retry` options (README "CMS setup") | Configure `maxTries: 5, baseDelayMs: 60_000, maxDelayMs: 3_600_000`. |
| Stale claim 5 min, `FOR UPDATE SKIP LOCKED` | SDK lease 60 s + `CLAIM_LIMIT` (README "API setup") | |
| Token sanitizing | SDK adapter (README "Providers") | **Behavior change:** SDK removes spaces from `token|token2|token3` and turns ZWNJ into a space (ZWNJ causes 431 per SDK); `token10` keeps 5 spaces (shop 4); over 100 characters is refused, never cut (shop cuts at 60). Shop token builders (`CS/tokens.util.ts:18-104`) stay to build the values. |
| Empty token `-` | **Stays in shop** | SDK leaves an empty optional token out of the Kavenegar request (README "Templates"), and Kavenegar refuses a template whose placeholder is missing (428). Shop builders keep sending `-` for every token the template text uses (for example `order-shipped` without a tracking code). |
| 19 template keys and token shapes | SDK `defineSmsTemplates` in a shared module (README "Templates") | Module in `packages/contracts` (descriptor imports only). `otp` is `sensitive` (10 min expiry, tokens redacted). Event templates get no `ttlMs`. |
| Event → template mapping, outbox projector | **Stays in shop** | Projector keeps `planEventMessages`; `createSmsDelivery` becomes `enqueueSms(req, …)` on the projector's per-event transaction. |
| Idempotency keys per outbox message | **Stays in shop**, SDK gap G-S2 | `enqueueSms` has no idempotency key. The projector writes the messages and marks the outbox row in one transaction, so a retried event either wrote both or neither. Inquiry throttle and failing-alert dedupe keep a shop marker (section 3.2). |
| Master switch, per-event switch, admin phones | **Stays in shop** (trimmed `sms-settings`) | Checked before `enqueueSms`. |
| Template name per event (admin-editable) | **Lost**, decision D5 | SDK patterns live in code; a template without a mapping blocks provider activation. A name change becomes a code change. |
| Provider key in global (secret-box) | SDK `sms-providers` + seal (`nexload:sms`) | Admin re-enters the key. `secret-box.util.ts` and the fallback env are removed after cut-over. |
| Daily limit per phone | **Stays in shop**, SDK gap G-S4 | Checked at enqueue time and in `auth.requestOtp`, counting `auth-challenges` + `sms-messages` by `receptor` and `createdAt`. The SDK has no pre-send hook, so the check moves from send time to enqueue time. |
| Failing alert | **Stays in shop** | CMS Payload job: count `sms-messages` `failed` in 15 min (excluding `admin-sms-failing`), `enqueueSms` one per admin phone per window. |
| Queue backlog log | **Stays in shop** | Same log, counting `sms-messages` `queued|claimed|failed` instead of deliveries. |
| Test send | **Stays in shop** | Admin operation calls `enqueueSms("admin-sms-failing", …)`. **Behavior change:** the result is asynchronous; the UI shows `queued` and the message link. |
| Retry from admin | SDK `POST /api/sms-messages/:id/retry` | New capability. |
| Non-production `skipped` | SDK `mockSmsAdapter` + a `mock` provider in development | |
| Test OTP mode | **Stays in shop** | CMS returns no code; API skips `sendNow`. |
| Melipayamak | Not used now | Register the descriptor only if the owner wants a fallback provider; default: Kavenegar + mock. |

#### 2.1.3 OTP (decision D4)

`sendNow` runs in API (README "API setup"), but the code is generated and hashed in CMS (`login.operations.ts:146-162`). Options:

- **O1 (recommended).** `auth.requestOtp` keeps every check and returns the plain code to API inside the authenticated service response (never to the browser). API calls `sms.sendNow({ template: "otp", … })`; on an `SmsError` it calls a new CMS operation `auth.cancelChallenge` (deletes the challenge, as today) and answers `SMS_DELIVERY_FAILED`. Changes the CMS operation response shape (approval).
- **O2.** API generates the code and sends it to CMS to hash. Same exposure, more change.
- **O3.** CMS `enqueueSms` for the OTP; the worker sends within one interval. Loses the synchronous `SMS_DELIVERY_FAILED` answer and adds up to 10 s.

The public route `POST /auth/otp/request` and its errors do not change in any option.

#### 2.1.4 Template names (decision D5)

Recommendation: accept the loss. The SDK validates mappings at startup and refuses to activate a provider with an unmapped template, which removes the current failure where a cleared name silently stops an event. The per-event switch remains for "stop this event".

### 2.2 Payments

#### 2.2.1 Map

| Shop behavior | Outcome | Notes |
| --- | --- | --- |
| `payments` row per target | **Stays in shop** as the settlement ledger | Gains an `invoice` relationship. `paidAmount`, `refundedAmount`, `status` stay shop-owned because refunds are shop-owned. |
| Attempts, verifications | SDK `payment-attempts`, `payment-verifications` | Slug collision, section 3. |
| Zibal request/start/verify | Shop adapter `defineAdapter` in `apps/api`, descriptor in `packages/contracts` (README "Custom adapter") | Section 2.2.2. |
| Zibal inquiry | Shop adapter `inquiry` (new) | Not used today. |
| Rial min/max | Shop adapter | Adds the missing local check. |
| `createAttempt` route `POST /payments/attempts` | **Stays in shop**, body built on SDK `listMethods` + `start` | Same input and output shape: API resolves the invoice for the target (shop CMS operation, creates it when missing), picks the active Zibal method, returns `redirect.url` as `redirectUrl`. No web change. |
| Idempotency key | SDK `start({ idempotencyKey })` | |
| One open attempt per order | SDK: several attempts may exist per invoice | A second paid attempt arrives late (invoice already paid) and opens an incident refund, same result as today's defensive branch. |
| Attempt `expiresAt` per target | SDK invoice `expiresAt` + global `attemptTtlMs` | Order invoice expires at `paymentDeadline`, deposit invoice at `depositDeadline`. Balance has no invoice expiry; its attempts use `attemptTtlMs` (30 min, global, SDK gap G-P5) instead of `paymentTimeoutMinutes`. |
| `decidePrepare` rejections | **SDK gap G-P2**, decision D2 | Section 2.2.3. |
| Lease 2 min, reconciler 60 s | SDK worker (`reconcileAfterMs`, task lease) | |
| 100/201 captured, missing amount stays verifying | SDK rule "success without `verifiedAmount` is retryable" (README "Custom adapter") | |
| Wrong amount | SDK `AMOUNT_MISMATCH` + shop handler | Section 2.2.4. |
| Order `pending-payment → paid` | Shop `onInvoicePaid` handler → `applyOrderTransition` (README "Events") | Not in the verification transaction any more; section 2.2.5. |
| Custom order deposit/balance moves | Shop `onInvoicePaid` handler → `applyCustomOrderTransition` | Invoice `ref.type` `custom-order-deposit` / `custom-order-balance`. |
| Outbox `payment.verified`, `payment.rejected` | **Stays in shop**, written by event handlers | SMS mapping unchanged. |
| Verifying attempt blocks cancel/expire | **Stays in shop** | `hasVerifyingAttempt` queries SDK attempts of the target's invoice. |
| Close open attempts on cancel/expire | Shop calls `cancelInvoice` | `cancelInvoice` does not touch attempts (`sdk:payment/src/payload/invoices/invoice-api.ts:145-151`); a payment that still lands is late and refunded. |
| Callback route, rate limit | Shop route wrapper → `payment.handleCallback` | Section 5. |
| Result page query | Shop API mapping redirect | Section 5. |
| Refunds | **Stays in shop**, renamed slug | Section 2.2.6. |
| Card-to-card | Not adopted | `cardToCard` stays disabled. |
| `markDelivered` / delivery events | Not applicable | Zibal has no `deliver` capability; `markDelivered` throws `DELIVERY_NOT_PENDING` for such invoices (README "Delivery"). |
| Event redispatch | SDK task `payment-redispatch-events` | Host schedules it every minute (README "Scheduling jobs") next to `apps/cms/src/payload.config.ts:93`. |

#### 2.2.2 Zibal adapter (facts from `docs/operations/PAYMENTS.md` section 1)

- Descriptor: `type: "zibal"`, `unit: "IRR"`, `credentials: z.object({ merchant: z.string().min(1) })`, `capabilities: { inquiry: true }`, `timing.reconcileAfterMs: 60_000`, `requiresItems: false`. `mode: "sandbox"` uses merchant `"zibal"`.
- `request`: `POST https://gateway.zibal.ir/v1/request` with `merchant`, `amount` (Rial, integer, 1,000 to 4,000,000,000), `callbackUrl: ctx.callbackUrl`, `orderId: ctx.attempt.id`. `result` 100 → `authority: String(trackId)`, `redirect: { method: "GET", url: "https://gateway.zibal.ir/start/<trackId>" }`; other results throw a short code (`ZIBAL_REQUEST_<result>`).
- `verify`: `POST /v1/verify`. `result` 100 → `paid`, 201 → `already-verified`, both only with a safe-integer `amount` (`verifiedAmount: money(amount, "IRR")`); without one → `retryable` (current `ZIBAL_CAPTURED_WITHOUT_AMOUNT`, ruling R-1). `result` 202 → `status` 3 `cancelled`, -1 `pending`, else `failed`. 102-104, 115, 203 throw a code.
- `inquiry`: `POST /v1/inquiry`. `status` 1 → `already-verified` with amount; `status` 2 (paid, not verified) → run `verify` and return its result, because only `verify` settles the payment; -1 → `pending`; 3 → `cancelled`; other → `failed`.
- `parseCallback`: `trackId` → `authority`; `success=1` → `success`; `status=3` → `cancelled`; otherwise `failed`. Accept GET and POST.
- `redact`: keeps `result`, `status`, `refNumber`, masked `cardNumber`; never the merchant.
- Gate: `runAdapterContract` with recorded fixtures for request 100 and refusal, verify 100/201/201-without-amount/202, inquiry 1/2/-1, callback success/cancel.
- Zibal's `orderId` becomes the attempt id instead of the order id: the adapter context has no invoice reference (SDK gap G-P6).

#### 2.2.3 Late and wrong-state payments (decision D2)

Today `decidePrepare` refuses to call `verify` when the order is expired, cancelled or already paid, or the session expired; the money stays unverified at Zibal and is assumed to return by itself (an assumption the docs do not confirm for the standard method, PAYMENTS.md "Capture and unverified payments"). The SDK always verifies, including after the invoice ended, "so a success is never dropped" (`sdk:payment/src/payload/operations/begin-verify.ts:52-89`), then writes `onInvoicePaidLate` (`sdk:payment/src/payload/settle/settle.ts:163`).

Recommendation: accept. The shop's `onInvoicePaidLate` handler adds the captured amount to `payments.paidAmount`, opens a `verification-incident` refund (orders) and writes `payment.rejected` so the customer gets `payment-not-accepted`. Cost: every late payment becomes a manual refund instead of a provider auto-return. Benefit: no customer money depends on an undocumented auto-return.

#### 2.2.4 Wrong amount

SDK fails the attempt with `AMOUNT_MISMATCH` and writes `onAttemptFailed { attemptId, failureCode }` (`sdk:payment/src/payload/operations/record-verification.ts:77, :104`). The captured amount is not in the event payload (SDK gap G-P4); the shop handler reads it from the SDK `payment-verifications` row for that attempt, adds it to `paidAmount` and opens the incident refund, as today (`C/_record-verification.operations.ts:127-147`). Custom orders keep today's rule: no refund row, handled outside the site.

#### 2.2.5 Order transition timing

Events run after commit, at least once, and a failing handler is retried by the redispatch job (README "Events"). Between the invoice becoming `paid` and the handler running, the order is still `pending-payment`. Guards:

- The order expiry job skips an order whose invoice is `paid` or has a `verifying` attempt.
- The handler is idempotent: an order already `paid` is a no-op; an order the lifecycle refuses (expired, cancelled) takes the incident path, like `onInvoicePaidLate`.

#### 2.2.6 Refunds

Refunds stay a shop feature: the SDK refunds only through provider `cancel`/`update` tasks, and Zibal has neither, so an SDK refund answers `REFUND_NOT_SUPPORTED` (README "Refunds"). The shop module keeps its lifecycle, lock order (order → payment → refund; the attempt lock moves to the SDK's conditional updates) and outbox events. It reads only `payments.paid_amount`, `refunded_amount`, `paid_at`, `id`, `order_id` (`refund.service.ts:44-64`, `opening.service.ts:25-36`) and writes `refundedAmount` and `status` (`C/_refund.operations.ts:90-98`). Because `payments` stays the ledger (section 2.2.1), only two things change: the collection slug (section 3) and the incident callers, which move into the event handlers. The SDK `payment-refunds` collection exists but is unused; its admin refund action must be hidden from staff so nobody tries a provider refund.

### 2.3 SDK gaps (report to the SDK, no workaround hidden)

| ID | Gap | Location | Shop handling |
| --- | --- | --- | --- |
| G-P1 | Collection slugs are hard-coded; no prefix or override option. `payment-attempts`, `payment-verifications`, `payment-refunds` collide with shop collections. | `sdk:payment/src/payload/collections/attempts.ts:9`, `verifications.ts:7`, `refunds.ts:7` | Rename the shop collections (D1). An SDK `slugs` option would avoid the rename. |
| G-P2 | No host seam to refuse a verify (order no longer payable). | `sdk:payment/src/payload/operations/begin-verify.ts:52-89` | D2: verify, then refund by hand. |
| G-P3 | Callback redirect carries only `attemptId` and `status`. | `sdk:payment/src/server/callback.ts:47-48` | API mapping redirect (section 5). |
| G-P4 | `onAttemptFailed` payload lacks the verified amount on `AMOUNT_MISMATCH`. | `sdk:payment/src/payload/operations/record-verification.ts:77` | Handler reads `payment-verifications`. |
| G-P5 | `attemptTtlMs` is one plugin-wide value; no per-invoice attempt TTL. | `sdk:payment/src/payload/options.ts:35, :87` | Balance attempts use 30 min. |
| G-P6 | Adapter context has no invoice reference, so the provider `orderId` cannot be the shop order. | `sdk:payment/src/adapter/types.ts:77-89` | Send the attempt id. |
| G-P7 | `runAdapterContract` `expectError` accepts only a `PaymentError`, whose `code` is a closed union; a provider code such as `ZIBAL_REQUEST_105` cannot be a `PaymentError`, so the contract fixtures cannot assert it. The API wraps any other adapter error as `GATEWAY_ERROR`. | `sdk:payment/src/testing/index.ts:128-141`, `sdk:payment/src/core/errors.ts:1-22` | Adapter throws `ZibalError` (message = code, `code` property); the refusal is asserted in `zibal.contract.test.ts` with `assert.rejects`. |
| G-P8 | `createInvoice` writes `owner` as the given string; Payload refuses a string id for a numeric-id owner collection (Postgres serial ids), so the call fails validation. `start` converts its ids with `storedId`; `createInvoice` does not. | `sdk:payment/src/payload/invoices/invoice-api.ts:131` (vs `sdk:payment/src/payload/operations/start-attempt.ts:77-79`) | `ensureTargetInvoice` passes the numeric customer id through the string-typed `owner` (visible cast, comment names G-P8) in `apps/cms/src/shared/lib/target-invoice.service.ts`. |
| G-P9 | A wrong-amount success for an attempt that had already ended (failed, cancelled, expired) writes only a failed verification row; no event reaches the host, so the captured money is never booked or refunded by the shop. The `payment.verification.amount_mismatched` error log is the only signal. | `sdk:payment/src/payload/operations/record-verification.ts:103-113` (no `writeEvent` on the `:110` branch) | None in code: the admin follows the SDK error log and opens the refund by hand. An SDK `onAttemptFailed` (or a dedicated event) for this branch would let the shop handler book it. |
| G-P10 | A pending inquiry past `verifyDeadlineMs` never ends the attempt. Zibal `inquiry` answers status -1 (`pending`) for a trackId nobody paid, so the worker moves an abandoned `redirected` attempt to `verifying` and records `retryable` on every pass, for good; only the `payment.attempt.unresolved` error log (24 h past the deadline) marks it. | `sdk:payment/src/server/worker.ts:128` (the window check applies only without inquiry), `:162` (`pending` → `leaveUnresolved`); shop mapping `apps/api/src/modules/payments/zibal/_zibal-result.util.ts:68` | The shop counts a `verifying` attempt as a payment in progress only for its method's `verifyDeadlineMs` plus 5 min from `createdAt` (`apps/cms/src/shared/lib/target-invoice-state.service.ts`); after that the target can expire, be cancelled or be paid through a new attempt. A late success on the old attempt still settles through `onInvoicePaidLate`. An SDK rule that ends such an attempt (for example `expired` past the deadline when inquiry still says pending) would remove the shop bound. |
| G-S1 | A timeout is always retried; no option to make it final. | `sdk:sms/src/server/runtime.ts:78-82` | D3. |
| G-S2 | `enqueueSms` has no idempotency key. | `sdk:sms/src/payload/messages/enqueue.ts:16` | Projector transaction + shop markers. |
| G-S3 | Adapters have no account or credit call. | `sdk:sms/src/adapter/types.ts:48-52` | Shop credit job on `getActiveProvider` + seal. |
| G-S4 | No pre-send hook (for example a daily limit at send time). | `sdk:sms/src/server/worker.ts:64` | Limit checked at enqueue. |
| G-S5 | Withdrawn: not a gap. The README entry table lists `defineSmsAdapter` under the root `@nexload-sdk/sms` row too. | `sdk:sms/README.md:62` | None. |
| G-S6 | README says Kavenegar leaves empty tokens out of the request, but not that Kavenegar then answers 428 for a template that uses that placeholder. | `sdk:sms/README.md:105` | Shop sends `-`. |
| G-S7 | Kavenegar adapter reads the message id from `entries[0]` only; `verify/lookup` answers `entries` as one object (docs/operations/SMS.md), so a 200 is `sent` without `messageId`. | `sdk:sms/src/server/adapters/kavenegar.ts:96` (`data.entries?.[0]?.messageid`; `KavenegarBody` at `:55-58`) | None: the id is not stored for object answers; delivery is unaffected. |

---

## 3. Data mapping

### 3.1 Payment collections

| Current | After | Field mapping |
| --- | --- | --- |
| `payments` | kept, live, + `invoice` relationship (`payment-invoices`) | unchanged |
| `payment-attempts` (shop) | legacy, read-only | SDK `payment-attempts`: `status` (`verified` → `paid`, `rejected` → `failed`/late), `authority`, `idempotencyKey`, `amount` → `payableAmount` (Money), `expiresAt` → invoice `expiresAt` |
| `payment-verifications` (shop) | legacy, read-only | SDK `payment-verifications` (unique `successKey`) |
| `payment-refunds` (shop) | live, renamed (proposed `order-refunds`) | unchanged fields; `payment` relationship unchanged |
| none | SDK `payment-methods`, `payment-invoices`, `payment-tasks`, `payment-events`, SDK `payment-refunds` (unused) | new |

### 3.2 SMS collections

| Current | After |
| --- | --- |
| `notification-deliveries` | legacy, read-only after drain; new messages in SDK `sms-messages` (`recipient` → `receptor`, `templateKey` → `template`, `attempts` → `tries`, `providerReference` → `providerMessageId`, `status` `pending|processing|sent|failed|uncertain` → `queued|claimed|sent|failed`) |
| `sms-settings` | kept, trimmed: `enabled`, `events.<key>.enabled`, `adminPhones`, `dailyLimitPerPhone`, credit snapshot. `apiKey` and `events.<key>.templateName` hidden first, dropped only after approval. |
| none | SDK `sms-providers`, `sms-messages`; a small shop marker collection or field for idempotent alerts (inquiry throttle, failing alert) |
| `auth-challenges` | unchanged; add an index on `phone` (optional, same migration) |

### 3.3 In-flight work at cut-over

- **Attempts** `created`, `redirected`, `verifying` under the legacy stack: the legacy callback route, completer, reconciler and CMS operations stay in **drain mode** after cut-over, serving only existing attempts, for at least the longest `paymentDeadline` (120 min) plus the verify window; the owner picks 48 h. New attempts go only to the SDK. Orders placed before cut-over get their invoice lazily at the first SDK `createAttempt`.
- **Queued SMS** (`notification-deliveries` `pending`): the projector switches to `enqueueSms`; the legacy delivery job keeps running until no `pending` row remains, then it is removed. During the drain the legacy key (secret-box) must stay configured.
- **OTP**: no queue; switches with the deploy.

### 3.4 Options for history (decision D1)

| Option | What | Pros | Cons |
| --- | --- | --- | --- |
| **A. Rename legacy and keep read-only (recommended)** | Migration renames the shop tables `payment_attempts` → `legacy_payment_attempts`, `payment_verifications` → `legacy_payment_verifications`, `payment_refunds` → `order_refunds` (plus their `_rels`/enum names), collections set read-only; SDK collections take the freed slugs. `notification-deliveries` kept read-only as is. | No row is transformed or deleted; reversible `down`; refunds and order pages keep working on old orders; smallest risk. | Two attempt shapes in admin history; shop code that reads old attempts must use the legacy slug. |
| B. Migrate history into SDK collections | Rename as in A, then transform rows into `payment-invoices`/`payment-attempts`/`payment-verifications` (and deliveries into `sms-messages`). | One shape for reports. | Status vocabularies differ (`rejected` + reasons, `uncertain`), SDK invariants (`successKey`, `methodSnapshot`, Money JSON) must be faked; high risk for no runtime gain; still needs A's rename. |
| C. Archive and drop | Export legacy tables, drop them. | Clean schema. | Old orders lose their payment and refund trail in the app; violates "no production data loss" in spirit; irreversible. |

Option A with an SDK `slugs` option (G-P1) would avoid the rename, but needs an SDK release; the rename is in-repo and reversible.

---

## 4. Env and secrets

| Variable | App | New/changed | Notes |
| --- | --- | --- | --- |
| `NEXLOAD_SEAL_PUBLIC_KEY` | cms | new | SPKI PEM; shared by sms and payment. |
| `NEXLOAD_SEAL_PRIVATE_KEY` | api only | new | PKCS#8 PEM; `env:audit` must fail if CMS or web reads it. |
| `SMS_SERVICE_TOKEN` | cms, api | new | ≥ 32 characters. |
| `PAYMENT_SERVICE_TOKEN` | cms, api | new | ≥ 32 characters. |
| `PAYMENT_RESULT_URL` | api | new | Absolute URL of the API mapping endpoint (section 5). |
| `PAYMENT_CALLBACK_URL` | api | same name, same value | SDK appends `/<attemptId>`. |
| `PUBLIC_WEB_URL` | api | unchanged | Target of the mapping redirect. |
| `ZIBAL_MERCHANT_ID` | api | kept during drain, removal needs approval | Merchant moves into the sealed method credentials. |
| `SMS_SETTINGS_ENCRYPTION_KEY`, `COMMERCE_SMS_API_KEY` | cms | kept during drain, removal needs approval | |
| `CMS_TEST_OTP_ENABLED` | cms | unchanged | |

Files: `apps/cms/.env.example`, `apps/api/.env.example`, root `.env.example`, `docker-compose.prod.yml`, `apps/cms/src/shared/lib/env.constants.ts`, `apps/api/src/shared/lib/env.constants.ts` (both `@t3-oss/env-*`). `scripts/check-env-examples.mjs` checks file presence only; `scripts/check-env-boundaries.mjs` gets the rule that `NEXLOAD_SEAL_PRIVATE_KEY` appears only in `apps/api`. Key generation: `openssl genpkey -algorithm X25519` (`sdk:seal/README.md` "Keys and environment"); the private key never enters the repository.

---

## 5. Routes

| Purpose | Old | New |
| --- | --- | --- |
| Gateway callback | `GET /rpc/payments/callback/zibal` (`apps/api/src/index.ts:48-52`) | `GET|POST /rpc/payments/callback/zibal/:attemptId` → rate limit → `payment.handleCallback`. Old route stays during drain. Same API host, so Zibal's registered domain still matches; no panel change. |
| Result mapping | none | `GET /rpc/payments/result?attemptId&status` (the SDK `resultUrl`): reads the attempt's invoice `ref` and status through a shop CMS operation and 303s to the existing web `/payment/result` with today's query (`outcome`, `reason`, `target`, ids). `paid` with a non-paid order maps to `rejected` + reason from the order status. |
| Web result page | `/payment/result?outcome&reason&target…` | unchanged |
| `POST /payments/attempts` | `{amount, attemptId, redirectUrl}` | unchanged shape |
| SDK operations | none | CMS `/api/operations/sms.*`, `/api/operations/payment.*` (service tokens); shop operations stay on `/api/commerce`. |
| SDK admin actions | none | `POST /api/sms-messages/:id/retry`; payment admin endpoints on the SDK collections. |
| OTP | `POST /auth/otp/request` | unchanged; CMS `auth.requestOtp` response gains the code (O1) and a new `auth.cancelChallenge`. |
| SMS admin | `sms.getCredit`, `sms.sendTest` | same names; `getCredit` returns the stored snapshot, `sendTest` returns `queued`. |

New public routes (callback with `:attemptId`, result mapping) and changed CMS operation shapes need approval (section 7).

---

## 6. Cut-over and rollback

**Order**

1. Tag `pre-sms-payment-sdk`.
2. Seal: keys, env, boundary rules.
3. SMS: shared templates, `smsPlugin`, migration (approved), API server + worker `.start()`, projector on `enqueueSms`, OTP on `sendNow`, shop features. Admin creates a Kavenegar provider with the re-entered key and activates it. Legacy delivery job drains, then is removed.
4. Payments: rename migration (approved), `paymentPlugin`, Zibal adapter + contract test, API routes + worker `.start()`, event handlers, `createAttempt` on the SDK. Admin creates the Zibal method (merchant in the sealed field). Legacy pipeline drains 48 h, then is removed.
5. Docs.

**Rollback**

- Each step is its own commits; migrations are additive or renames with a working `down`.
- SMS: reactivating the legacy job needs the secret-box key, which stays configured until the drain ends. Messages already in `sms-messages` are sent by the SDK worker before rollback, or stay unsent.
- Payments: during the drain both pipelines run, so rollback only switches `createAttempt` back. SDK attempts already started must finish on the SDK worker before its code is removed. After the legacy pipeline is deleted, rollback means reverting to the tag and the rename `down` migration.

---

## 7. Needs owner approval before the work

- D1 to D5.
- Migrations: SDK `sms-providers`/`sms-messages`; SDK `payment-*`; renames of `payment_attempts`, `payment_verifications`, `payment_refunds`; new `payments.invoice`; trimmed `sms-settings` (drop `api_key`, `events_*_template_name` later); shop alert marker; optional `auth_challenges.phone` index.
- Routes: new callback path with `:attemptId`, new result mapping route; CMS `auth.requestOtp` response shape, new `auth.cancelChallenge`; `sms.sendTest` result `queued`.
- Env: removal of `ZIBAL_MERCHANT_ID`, `SMS_SETTINGS_ENCRYPTION_KEY`, `COMMERCE_SMS_API_KEY` after drain.
- Boundary doc: SMS traffic moves from CMS to API.
