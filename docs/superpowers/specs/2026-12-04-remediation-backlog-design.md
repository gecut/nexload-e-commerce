# Remediation backlog — unified design

Date: 2026-12-04
Status: proposed. No source change is made by this document.
Input: [docs/product/REMEDIATION-BACKLOG.md](../../product/REMEDIATION-BACKLOG.md) (the backlog). IDs such as `PV-1`, `SEC-3` and `D-15` refer to that file.
Output: one plan file, [docs/superpowers/plans/2026-12-04-remediation-backlog.md](../plans/2026-12-04-remediation-backlog.md), with one section per phase (section 9).

## 1. Intent

The backlog lists about 150 buildable items as separate blocks. Many blocks change the same file, the same entity or the same contract, and several proposed solutions overlap or conflict with the source as it is today.

This design does three things:

1. It checks each backlog claim against the source and records the differences (section 4).
2. It replaces item-by-item fixes with a small set of shared mechanisms, each with one owner module (section 6).
3. It orders all work into 27 phases. Each phase is one section of the plan and produces working, testable software (section 8).

Why: an agent that executes the backlog block by block changes `checkout.operations.ts` six times, `orderDetailSchema` five times and the notification entity four times, and creates four Payload migrations where one is enough. The shared mechanisms remove that repeat work and remove the conflicts.

## 2. Goals, non-goals, anti-goals

Goals:

- Every backlog ID in section 4 of the backlog is placed in exactly one phase, or is listed in section 8.4 with the reason it has no plan.
- Each concern has one owner module. No rule (order status, stock change, refund, SMS send, cache tag) has a second implementation.
- Each phase can be merged and deployed alone. A later phase never needs a half-finished earlier phase.
- Each plan is executable by an agent that has no access to this conversation.

Non-goals:

- Items in backlog section 5 ("Do not build") and section 6 ("Blocked on the owner").
- A design for `W-6` (quote request), `P-PROMO-2` (bundles) and the dedicated search engine of `P-SRCH-2`. The backlog records no design for them, `W-6` shares entities with the blocked `F-1`, and each needs its own specification (section 8.4).
- TypeScript, ESLint or framework major upgrades.

Anti-goals (the work fails if one of these happens, even when all tests pass):

- A payment is captured and no record of it exists, or a customer pays for an order that cannot be fulfilled.
- A login code, provider key, card number or IBAN appears in a log, an audit entry or an API response.
- `apps/api` or `apps/web` reaches PostgreSQL or the Payload runtime.
- A business rule that the owner must be able to change is a constant in code (D-13), or a security limit becomes an admin setting (POL-1).
- The first deployment of an admin-managed page looks different from the page today, except for CT-1 and CT-2.

## 3. Constraints

From `AGENTS.md` and `docs/architecture/`:

- `apps/* → packages/contracts → packages/schema`. No `apps/* → apps/*` import. Payload and PostgreSQL only in `apps/cms`. Payment gateways only in `apps/api`. Every SMS, the login code included, in `apps/cms` (D-6, D-11).
- Stored formats do not change: mobile `+989XXXXXXXXX`, money a non-negative safe integer in Toman, dates ISO strings, postal code 10 Latin digits. The Kavenegar client converts the mobile at its own boundary.
- No `console.*`. Logs through `@repo/observability`, by the Decision flow of the `logger` skill. Unions and `blockType` through `match(...).exhaustive()`.
- SDK owners: `@nexload-sdk/persian`, `payload-revalidate`, `seo`, `payload-hooks`, `payload-preset`, `payload-fields`, `payload-schema`, `payload-operations`. Environment through `@t3-oss/env-*`.
- Generated output is never edited: `apps/cms/src/generated/`, `.next/`, `dist/`, `graphify-out/`, and migrations that the plan did not create.
- A database schema change, a public HTTP/RPC contract change and a session or token change need the user's approval before execution. Section 10 is the full register.
- Tests run with `bun test` inside the workspace. Lint stays at `--max-warnings 0`.

Skills that govern each module (the plan of each phase names the exact subset in its header):

| Workspace or module | Skills to load before work |
| --- | --- |
| `packages/schema` | `payload-schema-use`, `payload-fields-core`, `payload-fields-money`, `payload-fields-jalali-date`, `payload-fields-iranian-fields`, `payload-fields-slug`, `payload-collection-design`, `persian`, `zod`, `nexload-way` |
| `packages/contracts` | `payload-operations-core`, `orpc-guide`, `zod`, `ts-pattern`, `nexload-package`, `nexload-way` |
| `packages/observability` | `logger`, `nexload-package` |
| `apps/cms` collections and globals | `payload`, `payload-collection-design`, `payload-schema-use`, `payload-fields-*`, `payload-preset`, `payload-editor-core`, `payload-editor-presets` |
| `apps/cms` operations | `payload-operations-server`, `payload-operations-core`, `payload-hooks`, `ts-pattern`, `logger`, `tdd` |
| `apps/cms` jobs and SMS | `logger`, `payload-hooks`, `persian`, `tdd` |
| `apps/cms` invalidation | `payload-revalidate`, `payload-hooks` |
| `apps/cms` admin views | `nexload-way` (Payload Admin contracts), `payload`, `payload-fields-core` |
| `apps/cms` health | `healthcheck-core`, `healthcheck-payload`, `healthcheck-nextjs-routes`, `healthcheck-diagnostics-security` |
| `apps/api` | `orpc-guide`, `payload-operations-client`, `logger`, `healthcheck-core`, `healthcheck-diagnostics-security`, `ts-pattern`, `zod`, `tdd` |
| `apps/web` data and routes | `nexload-way`, `payload-operations-client`, `payload-revalidate`, `seo`, `zod`, `logger` |
| `apps/web` visual system | `nexload-design`, and `nexload-design-context` before each new surface |
| `apps/web` components | `nexload-way`, `nexload-design`, `ts-pattern`, `persian` |
| Every phase | `nexload-way`, `tdd`, `systematic-debugging` on a failure, `verification-before-completion` before the phase is reported complete |

## 4. Evidence: backlog against the source

Inspected on commit `ae9f91b`. "Stale" means the source already does part of the item. "Missed" means the backlog does not record a fact that changes the solution.

### 4.1 Stale or partly done

| ID | What the source shows | Effect on the design |
| --- | --- | --- |
| POL-4 | `store-settings.paymentTimeoutMinutes` exists (5 to 120, default 15) and `placeOrder` reads it into `order.paymentDeadline`. | No new setting. The field stays in `store-settings`. POL-4 becomes a test only. |
| PAY-1 | `classifySuccessfulVerification` already keeps a late order unfulfilled and writes `payment.late-confirmed`. The payment is still captured and recorded as `paid`. | PV-1 replaces this path. The `late-confirmation` branch becomes an incident branch (U-4). |
| SHIP-2 | `order.shippingMethodSnapshot` exists (`code`, `title`, `price`, `freeAbove`, `deliveryEstimate`). | The snapshot is extended, not created. |
| NOT-2 | `notification-deliveries` already has `idempotencyKey` (unique) and `providerReference`. | No new field for the key. The provider status field is new. |
| POL-6 | `reviews.submit` already requires an order item of a paid order. | "Only buyers may review" defaults to `true`, which is today's behavior. |
| W-C5 | `shared/ui/pagination.tsx` exists. | The primitive is completed and adopted, not created. |
| W-D2 | The header is already inside `Suspense`, but the layout awaits `getLandingData()` before it renders anything. | The await moves into the header and footer subtrees. |
| SEC-2 | `apps/cms` already answers 503 when its health token is empty. | Only `apps/api` is fixed. `apps/web` is checked in the same task. |

### 4.2 Missed facts

| # | Fact | Where | Effect |
| --- | --- | --- | --- |
| M-1 | A second verification entry exists: the public procedure `payments.verify` (`POST /payments/callback/{provider}`). The storefront does not call it. | `apps/api/src/rpc.ts:473` | PV-1 on the callback alone leaves a bypass. The procedure is removed (public contract change). |
| M-2 | The session cookie is host-only on `api.kolahatbox.ir`. The storefront is `kolahatbox.ir`. The Next.js server never receives the cookie. | `rpc.ts:164`, `.env.example:17` | W-D1 (server gating) is impossible without a cookie change (U-6). |
| M-3 | `@nexload-sdk/payload-revalidate` is not installed. Invalidation is a hand-written outbox path with a hand-written HMAC receiver. Decision D4 of the 2026-12-03 specification was still open. | `cache-invalidation.hooks.ts`, `outbox-delivery.task.ts`, `app/api/revalidate/route.ts` | Decided by the user on 2026-12-04: adopt the package (U-9). |
| M-4 | Payment attempts have no `cancelled` status. PAY-2 needs it. | `payment-attempt.entity.ts` | Part of the attempt schema change of phase 04. |
| M-5 | Refunds have `outcome` (`succeeded`, `failed`) only. `recordRefund` records a finished refund. There is no pending state. | `payment-refund.entity.ts` | F-3 needs a lifecycle, not only a list (U-5). |
| M-6 | The customer `cancel` operation accepts `pending-payment` only. `canCancelOrder` in `order-policy.ts` also returns `true` for `paid`, but no code calls it. | `order.operations.ts:82` | A-5 and POL-3 need the lifecycle module (U-3) and the refund path (U-5). |
| M-7 | Notifications need a customer. Admin alerts (SMS-4) have none. | `notification.entity.ts` | Deliveries become self-describing (U-7). |
| M-8 | Notification text and SMS variables use the database id of the order, not the order number. | `notification-projector.ts:116` | Fixed with ORD-1 in U-7. |
| M-9 | `verifyZibalPayment` throws when the gateway answers without `amount`, so a failed verification is never recorded. | `providers/zibal.ts:137` | Part of PAY-6 in phase 05. |
| M-10 | `nextOrderNumber` runs `CREATE SEQUENCE IF NOT EXISTS` inside every order transaction. Migration `20261003_120000_order_sequence` already creates the sequence. | `checkout.operations.ts:88` | The statement is removed in phase 04. |
| M-11 | `address.province` is free text. SHIP-1 filters methods by province. | `address.entity.ts:11` | Province matching resolves the text with `findProvince` from `@nexload-sdk/persian/geo` (U-11). No address data migration. |
| M-12 | The rate limiter runs before the callback is prepared. A limited callback returns `error` and the attempt stays `redirected`. | `apps/api/src/index.ts:85` | Acceptable under D-15 (no verify, the money returns). The result page says so. |
| M-13 | Stock changes are raw SQL in four places (`reserveStock`, customer cancel, expiry job, refund restock). | `checkout`, `orders`, `jobs`, `payments` | One stock module in phase 04, so that the ledger of P-INV-1 is a one-file change (U-2). |
| M-14 | When SMS is off, `apps/api` skips the login code and logs nothing that a developer can use. | `otp-delivery.ts` | The behavior stays. Local login uses the seeded password account. No development code is added. |

## 5. Approaches

Three ways to organize the work were considered.

**A. One block, one task (the backlog as written).** Each ID becomes its own task with its own schema, contract and web change. Simple to trace. It repeats migrations and contract changes, and it keeps conflicts: PV-1, PAY-2, PAY-3, PAY-6 and F-3 each change the same two operations.

**B. Layer by layer for the whole backlog.** All schema changes, then all contracts, then all CMS, API and web work. Fewest migrations. Nothing is usable until the last layer, and a schema designed for release 4 is frozen before release 1 is tested.

**C. Capability phases on shared mechanisms (chosen).** Shared mechanisms are built once, at the first phase that needs them. Each phase is a vertical slice in the order `packages/schema → packages/contracts → apps/cms → apps/api → apps/web` and ends in a deployable state. Schema and contract changes are grouped into one wave per phase, so each phase asks for one approval.

C is chosen because it keeps the P0 fixes first, keeps each phase reviewable, and removes the overlap. The user handed the technical choices to the author and chose "all items in full detail" for the plan depth.

## 6. Unified design

Each `U-n` below is one mechanism with one owner. The backlog IDs it covers are in brackets.

### U-1. Settings globals [POL-1 to POL-9, F-7, SMS-2, D-13]

One reader per global, in `apps/cms/src/modules/settings/`. A reader takes `req`, reads the global with `overrideAccess: true`, parses it with a Zod schema that carries the safe defaults, and returns a typed object. Operations never read a global directly.

| Global | State | Holds |
| --- | --- | --- |
| `store-settings` | exists | Identity, order number prefix, payment deadline (POL-4), tax group (F-7, D-4), trust badge codes and legal links (POL-9). |
| `commerce-policy` | new | Groups: returns (POL-2), cancellation (POL-3), shipping (POL-5), reviews (POL-6), inventory (POL-7), cart (POL-8). Later groups: customer segments (CRM-C), order rules (W-3). |
| `sms-settings` | new | SMS-2. Read access: admin only. |
| `legal-pages`, `contact-page`, `about-page`, `landing-page`, `portfolio-page` | new | F-9, LND-2 to LND-5 (U-12). |

Rules: a value that affects an order is copied to the order when the order is placed (`paymentDeadline`, tax rate and amount, shipping snapshot). Ranges and required pairs are validated in the global. Security limits, money rounding and the order status machine are not settings.

### U-2. One stock module [M-13, PAY-4, P-INV-1, POL-7]

`apps/cms/src/modules/catalog/stock.ts` owns every stock change: `adjustStock(req, { variantId, delta, reason, orderId, actor })` and `releaseOrderStock(req, orderId, reason)`. Both must run inside the caller's transaction. The four raw SQL sites call it from phase 04 on. Phase 20 adds the ledger row and the low-stock event inside this one function.

### U-3. One order lifecycle module [ORD-2, PAY-2, SHIP-3, POL-3, A-2, A-5, D-17, F-5, P-ORD-1]

`apps/cms/src/modules/orders/order-lifecycle.ts` owns:

- The transition table: from, to, allowed actors, and preconditions. `shipped` needs a tracking code unless the shipping provider is `pickup` or `courier`.
- The actor rules of A-2: an employee may move an order forward and set the tracking code; only an admin may cancel a paid order or settle a refund.
- `availableActions(order, policy, actor)` for the customer and for staff: `pay`, `cancel`, `submit-refund-destination`, `request-return`.
- The side effects of each transition in the same transaction: order event, outbox event, attempt closing on cancel (PAY-2), stock release (U-2), refund opening on a paid cancel (U-5), timestamps (`shippedAt`, `deliveredAt`).

Callers: customer cancel, staff transition, staff cancel, the expiry job, and payment recording. The collection `update` access of `orders` denies direct status edits, so the admin panel cannot bypass the table. The staff order view (F-5) and the work queue (P-ORD-1) call the operations.

### U-4. Payment verification [PV-1, PAY-1, PAY-3, PAY-6, PAY-8, M-1, M-9, M-12, D-15]

Attempt statuses become `created`, `redirected`, `verifying`, `verified`, `failed`, `expired`, `cancelled`, `rejected`. New attempt fields: `rejectionReason`, `verifyingUntil`.

Sequence (one function `completeGatewayPayment` in `apps/api`, called by the callback route and by the reconciler):

1. `apps/api` calls the CMS operation `payments.prepareVerification` with the provider and the gateway reference.
2. The CMS, in one transaction, locks the order row and then the attempt row and answers one of:
   - `already-recorded` with the earlier result, when the attempt is `verified`, `failed` or `rejected`. A customer who reloads the callback URL sees the same result page.
   - `verify`, when the attempt is `redirected` and not past `expiresAt`, the order is `pending-payment`, the amounts are equal, and no other attempt of the order is `verifying` or `verified`. The attempt becomes `verifying` with `verifyingUntil = now + 2 minutes`. An attempt that is already `verifying` with a live lease answers `in-progress`.
   - `reject` with a reason code (`order-expired`, `order-cancelled`, `order-already-paid`, `amount-mismatch`, `session-expired`). The CMS sets the attempt to `rejected` in the same transaction and writes the `payment.rejected` outbox event. `apps/api` never calls the gateway. This differs from the backlog, where `apps/api` marks the rejection in a second call.
3. On `verify`, `apps/api` calls the gateway. Zibal result 100 and the "already verified" result both count as captured (the exact code of the second result is unverified; phase 05 starts with a task that reads the Zibal documentation).
4. `apps/api` calls `payments.recordVerification`. It is idempotent on the gateway reference.
5. A gateway callback that reports failure calls `payments.recordGatewayFailure`, and the attempt becomes `failed` (PAY-6).

Invariants that replace the "late confirmation" case:

- An order that has a `verifying` attempt is never expired and never cancelled. The expiry job skips it; cancel answers `CONFLICT`.
- `createAttempt` expires the earlier open attempts of the order. One order has at most one open attempt.
- A reconciler in `apps/api` runs every 60 seconds. It asks the CMS for attempts that are `verifying` past their lease (`payments.listStaleVerifications`), and runs steps 3 and 4 for each. The gateway verify call is idempotent, so a crash between step 3 and step 4 is repaired. The gateway stays in `apps/api`. The reconciler is a plain interval in the API process, guarded by the CMS lease, so two API replicas do not work on the same attempt.
- A defensive branch stays in `recordVerification`: if the order is not payable in spite of the invariants, the capture is recorded, a refund is opened with reason `verification-incident` (U-5), and an `error` log with event `payment.verification.incident` is written.

`duplicate` is not added as an attempt status. Step 2 makes a second verified capture unreachable, and the defensive branch covers the remainder.

The public procedure `payments.verify` is removed (M-1). An unsupported provider on any remaining path throws the typed `BAD_REQUEST` (PAY-8). The result page validates its parameters with Zod and shows each reason code in plain words (PG-6). The text says that the money returns automatically and names no duration until the Zibal documentation confirms one (D-15).

### U-5. Refund obligations [F-3, D-16, PAY-3, A-5, POL-3, F-8]

`payment-refunds` gets a lifecycle: `status` (`pending`, `paid`, `rejected`), `cause` (`order-cancelled`, `return`, `verification-incident`, `other`), a destination group (`sheba`, `cardNumber`, `holderName`), `transferReference`, `transferredAt`, `requestedBy`. Existing rows become `paid`.

- One function `openRefund(req, { paymentId, amount, cause, reasonText, restock })` in `apps/cms/src/modules/payments/refunds.ts`. It runs inside the caller's transaction and writes the `refund.opened` outbox event. Callers: a paid cancel (U-3), an accepted return (F-8), the incident branch (U-4), and an admin.
- The customer enters a Sheba or a card number on the order page (`orders.submitRefundDestination`). Validation uses `shebaSchema` and `cardNumberSchema` from `@nexload-sdk/persian/zod`. Sheba is preferred; the form says so.
- An admin settles the refund (`payments.settleRefund`): transfer reference and date. The status becomes `paid`, the payment totals change, and `refund.settled` is written. `recordRefund` is replaced by these operations.
- The destination is financial data: read access is admin only, it is excluded from logs, and it is cleared when the refund is settled. Storing a card number is a compliance decision; this retention rule is the author's proposal.

### U-6. Sessions [SEC-3, SEC-6, A-4, F-10, W-D1, M-2]

- `customers.sessionVersion` (integer, default 1). The session JWT carries it. The customer assertion from `apps/api` to `apps/cms` carries it inside the signed value.
- `hasValidCustomerAssertion` becomes `requireCustomer(req, customerId)`: it checks the signature and age, then loads the customer by id and requires `status === "active"` and an equal version. Every customer operation in the CMS uses it, so a disabled account and a signed-out session lose access on the next request, not only at login, checkout and payment (A-4 asked for those three).
- The version increases on sign-out, on disable or lock in the admin panel, and on a password change. Sign-out therefore ends the sessions on all devices.
- `auth.me` calls the CMS (`customers.getSessionProfile`) instead of reading the JWT only. A revoked session is then signed out in the header too, and the display name is current.
- `authenticatePassword` requires `status === "active"`.
- The session cookie gets a `Domain` attribute from a new variable `SESSION_COOKIE_DOMAIN` (`kolahatbox.ir` in production, unset on localhost). The Next.js server can then read the cookie and call `apps/api` on the server with the cookie forwarded. The storefront never holds the session secret. On login the API also deletes the old host-only cookie. `SERVICE-BOUNDARIES.md` gets the edge "Web server → API, personalized reads".
- F-10 release 1: `customers.updateProfile` (first and last name). Release 2: phone change with a login code on the new number, and password change while logged in; both increase the version.

### U-7. SMS [NOT-1, NOT-2, SMS-1 to SMS-4, D-6 to D-11, M-7, M-8]

All in `apps/cms/src/modules/sms/`:

- `kavenegar-client.ts`: one function for `verify/lookup`, one for the account credit. The mobile is converted to the national form here. Timeout 5 seconds. No token value is logged.
- `sms-settings` global (SMS-2). The provider key is encrypted with AES-256-GCM. The key material comes from the new variable `SMS_SETTINGS_ENCRYPTION_KEY`. The field is write-only: reads return a mask with the last 4 characters; an empty write keeps the stored value. `COMMERCE_SMS_API_KEY` is the fallback when the field is empty.
- A template registry: one entry per key of SMS-3 and SMS-4 with its token builder. The template name at the provider and the per-event switch come from the settings.
- Login code (SMS-1): `auth.requestOtp` creates the challenge, then calls the client directly, then answers `{ challengeToken, expiresAt, delivery }` with `delivery` one of `sent`, `failed`, `skipped`. It no longer returns the code. On `failed` the challenge is deleted, so the 60-second limit per phone does not block a retry. `skipped` is allowed only outside production. `apps/api` keeps the rate limits and loses `deliverOtp`, `OTP_DELIVERY_URL` and `OTP_DELIVERY_AUTHORIZATION`.
- Event SMS keep the durable queue. A delivery row becomes self-describing: `templateKey`, `tokens`, `recipient`, and an optional `notification`. The delivery job no longer rebuilds the message, and admin alerts need no customer notification (M-7).
- The outbox projector is the one place that maps a domain event to its messages: customer notification, customer SMS, admin SMS. New outbox events: `payment.rejected`, `refund.opened`, `refund.settled`, `inventory.low-stock`, `inquiry.submitted`. `payment.late-confirmed` is removed and the notification type is renamed to `payment-not-accepted`.
- Retry rule: no idempotency key is known for `verify/lookup` (unverified; phase 08 starts with a task that reads the provider documentation). A delivery is retried only when the request did not reach the provider (connection failure or a 5xx answer). An error code from the provider is final. A timeout or a stale claim is recorded as `uncertain` and is not sent again. `admin-sms-failing` is raised when 5 deliveries fail or are uncertain within 15 minutes; the number is a constant, because it is an operations limit.
- The daily limit per phone counts sent deliveries and login codes of the last 24 hours.
- Order numbers, not database ids, are used in every text and token (M-8). A notification stores a route key and the order id; the storefront builds the URL (NOT-1).
- `COMMERCE_SMS_ENABLED`, `COMMERCE_SMS_DELIVERY_URL` and `COMMERCE_SMS_DELIVERY_AUTHORIZATION` are removed. `AGENTS.md` and `SERVICE-BOUNDARIES.md` record that SMS belongs to `apps/cms`.

### U-8. The outbox is the only integration seam [F-13, SMS-4, P-INV-1]

Domain code writes an outbox event in its transaction and nothing else. Consumers are jobs: the notification projector (U-7) and, in phase 26, the analytics forwarder that sends the purchase event to Umami. `outbox-delivery.task.ts` handled cache events only and is deleted with them (U-9).

### U-9. Cache invalidation [OPS-1, W-D5, LND-1, M-3]

- `packages/contracts/src/cache-tags.ts` exports one `CACHE_TAGS` object of tag builders. Both the CMS rules and the storefront loaders import it. This is the "one table" of W-D5.
- `apps/cms`: one `createRevalidator` instance. `hooks()` on products, product variants (OPS-1), categories, tags, the product junction collections, pages, articles, article categories, FAQs, shipping methods and reviews. `globalHooks()` on every global. `afterCommitPlugin` is already installed by `nexloadPreset`, so batches are sent exactly on commit.
- Stock changes are raw SQL and fire no hook. The stock module (U-2) registers one `runAfterCommit` callback per transaction that sends the product tags of the changed variants.
- `apps/web`: `createRevalidateHandler({ secret })` replaces the hand-written receiver. Loaders use the named `cacheLife` profiles of `next.config.ts`.
- Removed: the `cache.invalidate` outbox type, `cacheInvalidationEventSchema`, `cache-invalidation.hooks.ts`, `outbox-delivery.task.ts`, and the `commerce-outbox` queue. The two entries move from `planned` to `required` in `scripts/check-nexload-adoption.mjs`.
- Accepted risk, from the earlier specification: delivery is not durable. A CMS crash between commit and send leaves the cache stale until its profile expires (300 seconds for the catalog).

### U-10. One contract wave per phase [ORD-1, F-6, SHIP-2, SHIP-3, F-7, F-3, W-D9, CART-1]

`orderSummarySchema` gains `number` and `createdAt`. `orderDetailSchema` gains `subtotal`, `discountAmount`, `shippingAmount`, `taxAmount`, `shippingMethod`, `trackingCode`, `trackingUrl` and `refunds`. Each phase adds its fields in one commit across `packages/schema`, `packages/contracts`, the CMS projection and the API route. A field is added as optional in the output schema first only when the storefront of the same phase does not read it yet.

### U-11. Checkout pipeline [PAY-4, PAY-5, PAY-7, SHIP-1, SHIP-2, F-7, POL-5, W-D9, P-PROMO-3, M-10, M-11]

`resolveCheckout` stays the one calculator for preview and for placing the order. Changes:

- `placeOrder` locks the cart row first (`FOR UPDATE`), looks up the idempotency key inside the transaction, and maps a unique violation to the existing order. A converted cart returns the order that it produced.
- Shipping methods are filtered on the server by province, order amount and item count. The cost is 0 for `pay-on-delivery` and above the free threshold (the method's `freeAbove`, else the global threshold).
- Tax is computed on the server from the snapshot of the settings. The tax base is the discounted goods subtotal; shipping is not taxed. With "prices include VAT" the tax line is informational and the total does not change. Rounding is half up to a whole Toman and stays in code. The rules go into `CURRENCY-AND-PRICING.md`.
- `preview` answers with the default address, the available methods, the tax line and the amount that is still missing for free shipping. It re-throws typed errors and maps only unknown errors.

### U-12. Admin-managed pages [LND-1 to LND-5, F-9, F-20, CAT-7, CT-1, CT-2, D-18]

A small kit in `packages/schema/src/content/page-kit.ts` and `apps/cms/src/modules/content/`: an SEO group (title, description), an image relation with required alt text, text fields with a length limit, the shared editor for rich text, `globalHooks()` from U-9, and a seed helper that fills each global from the text of the page as it is in code today. The landing global is one `blocks` field; the storefront renders it with `match(block.blockType).exhaustive()` and skips an empty block. The seeds do not carry the CT-1 logos or the CT-2 claims.

The storefront keeps one renderer per section type and one `[slug]` route for the `pages` collection. Metadata goes through `@nexload-sdk/seo`. The field lists of the about and portfolio globals are derived from what the two pages render today.

### U-13. Storefront foundations [W-D1 to W-D11, CART-2, DS-1 to DS-3, W-T*, W-C*, SPL-*]

- Data: the session is read on the server (U-6). Protected routes redirect on the server. First data loads in Server Components; Client Components mutate. Each route group has an error boundary and a loading state, and the root has `global-error.tsx`.
- Cart: a reducer with a request sequence per line and serialized calls. The absolute-quantity contract stays; no quantity-delta contract is added. The provider is split into state, server sync and drawer state, and is mounted only where the cart is used.
- Tokens: one `@theme` block in `globals.css` with the groups of DS-1. One guideline `docs/design/DESIGN-SYSTEM.md` replaces `HEROUI-COLOR-GUIDELINES.md`.
- Enforcement: `scripts/check-design-tokens.mjs`, in the style of the existing check scripts. It fails on arbitrary size, shadow and z-index values, on opacity on text color, on physical direction classes, and on native `button`, `input`, `select` and `textarea` outside `shared/ui`. It starts with an allowlist of today's violations; each web phase shrinks the list, and phase 17 requires it to be empty.
- Primitives are built once in `shared/ui` from tokens, then the inline copies are replaced. The oversized files are split after the primitives exist.
- Browser logging is split from server logging; the browser client reads its URL through `@t3-oss/env-nextjs`.

### U-14. Admin views [F-5, P-ORD-1, P-ORD-2, CRM-D, SMS-2]

Custom Payload admin views and field components live in `apps/cms/src/components/payload/` behind the admin import map. Each view reads through the Local API with `overrideAccess: false` and changes data only by calling an operation. No view contains a status rule.

### U-15. Reviews and search [CAT-1, F-14, F-18, POL-6, CAT-5, P-SRCH-1]

- Products get `reviewCount` and `ratingSum`. Moderation changes them with one atomic SQL update in the moderation transaction. The storefront shows no rating when the count is 0.
- F-18: `reviews.subject` (`product`, `store`); `product` and `orderItem` become optional; a partial unique index allows one store review per customer.
- Search uses `searchKeyField` from `@nexload-sdk/payload-fields` on products, categories and tags, `toSearchQuery` from `@nexload-sdk/persian/text`, a `pg_trgm` GIN index in a migration, and a backfill script. SKU is matched on the variant. No hand-written normalization.

### U-16. Tests and proof

Seams (proposed here, confirmed with this document):

1. Pure decision modules in `apps/cms` (`*-policy.ts`, `order-lifecycle.ts`, tax, shipping, SMS template registry): `bun test`.
2. Contract schemas: parse tests in `packages/contracts`.
3. `apps/api` modules with injected dependencies (rate limit, `completeGatewayPayment`, reconciler).
4. Storefront pure modules (cart reducer, URL state) and the token check script.
5. One opt-in integration suite in `apps/cms` that runs against a disposable PostgreSQL when `TEST_DATABASE_URL` is set. It proves the invariants that pure tests cannot: the cart lock, the idempotency race, the attempt lease, the atomic attempt counter and the refund totals.
6. Storefront pages: the preview workflow in a browser, with a screenshot at 375 px and at desktop width.

Each phase ends with `pnpm check-types`, `pnpm lint`, `pnpm check-workspace-boundaries`, `pnpm check-cycles`, the checks that its scope touches, and its tests.

## 7. Failure paths

| Failure | Effect | Handling |
| --- | --- | --- |
| `apps/api` stops between gateway verify and record | Captured money, attempt `verifying` | The reconciler finishes the record. The order cannot expire meanwhile. |
| The CMS is down during record | Same | The reconciler retries each minute and logs `payment.verification.record_failed` at `error`. |
| A callback is rate limited | No verify | The money returns. The result page says the payment was not registered. |
| The provider accepts an SMS and the job stops | Delivery `uncertain` | No second send. Counted for `admin-sms-failing`. |
| The login code is not sent | The customer cannot log in | The challenge is deleted, the API answers a typed error, and the customer can ask again at once. |
| The encryption key variable changes | Stored provider key unreadable | The reader logs `sms.settings.key_unreadable` at `error` and uses the environment fallback. |
| A revalidation request is lost | Stale storefront cache | Bounded by the cache profile. Logged by the package. |
| An address province cannot be resolved | Province-limited methods are not offered | Methods with no province list stay available. |
| A global is empty after deployment | A page without content | The seed runs in the migration step; an empty section is skipped; the page never fails. |
| The old host-only cookie and the new domain cookie both exist | Two session cookies | Login deletes the host-only cookie; the API reads the domain cookie first. |

## 8. Phases

One plan section per phase (the user chose one plan file on 2026-12-04). A phase lists its own approvals in its header (section 10).

### 8.1 Release 1 "Safe to sell"

| # | Plan file | Items | Depends on |
| --- | --- | --- | --- |
| 01 | `01-security-gate.md` | SEC-1, W-D6, SEC-2, SEC-4, SEC-5, OPS-2 | — |
| 02 | `02-cache-invalidation.md` | M-3, OPS-1, W-D5, W-D3 | 01 |
| 03 | `03-settings-foundation.md` | POL-1 to POL-9 (globals, readers, seeds), F-7 settings | 02 |
| 04 | `04-checkout-order-core.md` | U-2, U-3, PAY-2, PAY-4, PAY-5, PAY-7, ORD-2, CART-1, M-10, integration suite | 03 |
| 05 | `05-payment-verification.md` | PV-1, PAY-1, PAY-3, PAY-6, PAY-8, M-1, M-9, PG-6 (logic) | 04 |
| 06 | `06-refunds.md` | F-3, A-5, POL-3 in use | 05 |
| 07 | `07-sessions-account.md` | SEC-3, SEC-6, F-10 (name), cookie domain | 01 |
| 08 | `08-sms.md` | NOT-1, NOT-2, SMS-1 to SMS-4 | 06 |
| 09 | `09-shipping-tax.md` | SHIP-1 to SHIP-3, F-7 in checkout, POL-5 in use, W-D9 | 04, 08 |
| 10 | `10-orders-catalog-contract.md` | ORD-1, F-6 (release 1 part), F-5 (core view), CAT-1, CAT-2, CAT-3, POL-6 in use | 06, 09 |
| 11 | `11-legal-trust.md` | F-9, POL-9 in use, page kit of U-12 | 02, 03 |

### 8.2 Web track (needed for the release 1 launch)

| # | Plan file | Items | Depends on |
| --- | --- | --- | --- |
| 12 | `12-web-data-layer.md` | W-D1, W-D2, W-D4, W-D7, W-D8, F-16, W-D10, CART-2, SPL-2, W-D11, CT-4 | 07, 11 |
| 13 | `13-web-design-system.md` | DS-1 to DS-3, W-T1 to W-T23 | 12 |
| 14 | `14-web-primitives-splits.md` | W-C1 to W-C11, SPL-1, SPL-3 to SPL-6 | 13 |
| 15 | `15-web-pages-money-path.md` | PG-1 to PG-6, CAT-4, CAT-6 | 10, 14 |
| 16 | `16-web-pages-account-content.md` | PG-7 to PG-11, F-15, CT-1, CT-2, CT-3 | 11, 15 |
| 17 | `17-web-visual-pass.md` | VIS-1, empty allowlist of the token check | 16 |

### 8.3 Releases 2 to 4 and later

| # | Plan file | Items | Depends on |
| --- | --- | --- | --- |
| 18 | `18-admin-global-pages.md` | LND-2 to LND-5, CAT-7, F-20 | 11, 17 |
| 19 | `19-staff-tools.md` | P-ORD-1, P-ORD-2, F-5 (notes), F-6 (progress, invoice), F-10 (phone, password) | 10 |
| 20 | `20-inventory-ledger.md` | P-INV-1, POL-7 in use, `admin-low-stock` | 08, 19 |
| 21 | `21-search-seo-promo.md` | CAT-5, P-SRCH-1, synonyms of P-SRCH-2, F-2, P-SEO-2, P-PROMO-3, F-14 | 15 |
| 22 | `22-product-attributes.md` | P-PDP-2 | 21 |
| 23 | `23-product-page.md` | P-PDP-1, P-PDP-3, P-PDP-4, F-17, W-3 | 22 |
| 24 | `24-store-reviews-returns.md` | F-18, F-8, POL-2 in use | 18, 20 |
| 25 | `25-crm.md` | P-CRM-1, CRM-A to CRM-F | 19 |
| 26 | `26-analytics.md` | F-13, P-RPT-2 | 15 |
| 27 | `27-later-tools.md` | P-INV-2, P-SEO-3, P-ORD-4, P-PDP-5, O-2 | 20, 23, 25 |

Decisions for items that the backlog left without a design:

- F-14 best-selling sort: `products.soldQuantity`, changed in the transaction that marks an order paid, cancelled or returned.
- W-3: `minimumOrderQuantity` and `orderMultiple` on the variant, and a minimum order amount in the cart group of `commerce-policy`. Checked in `resolveCheckout` and in the cart operations.
- P-PDP-4: the matrix appears from 6 active variants up, and uses a new operation `carts.setItems` (several lines in one call).
- F-20: the map is a keyless OpenStreetMap embed with the coordinates from the contact global. The provider is an owner input (section 11); a provider that needs a key changes one file.
- O-2: one admin view with a table by period, product and category, computed by SQL on paid orders. No chart, no export.
- P-ORD-4: staff create an order for a customer through `resolveCheckout`; the customer gets the payment link by SMS. No price override.

### 8.4 Items with no plan

| Item | Reason |
| --- | --- |
| W-6 quote request | No design in the backlog; shares entities with the blocked F-1. Needs its own specification after the F-1 documents. |
| P-PROMO-2 bundles | No design in the backlog; stock, returns and partial refunds of a set are open. Needs its own specification. |
| P-SRCH-2 dedicated search engine | A new service. The synonym table of phase 21 covers the stated gain. |
| F-1, P-INV-3, CO-1, CO-2, W-10 | Blocked on the owner (backlog section 6). |
| Backlog section 5 | Do not build. |

## 9. Plan set

One file: `docs/superpowers/plans/2026-12-04-remediation-backlog.md`, in the `writing-plans` format. It holds the global constraints, the ID-to-phase index, one section per phase (01 to 27) with its tasks, the done definition of each release, and the open owner inputs. The file names in the tables of section 8 are the phase names; they are sections, not files.

The plan is self-contained: it repeats the constraints it needs, names the skills of each phase, cites files by path, and gives the interfaces, the tests and the commands of every task.

Phases 18 to 27 build on the schema that phases 01 to 17 create. Each of them starts with a task that compares the plan with the source and stops on a difference.

## 10. Approval register

Nothing below is executed without the user's approval of the phase.

| Phase | Database schema | Contract | Session or token |
| --- | --- | --- | --- |
| 02 | — | `cacheInvalidationEventSchema` and the `cache.invalidate` event leave `@repo/contracts/cms` (service contract) | — |
| 03 | Globals `commerce-policy`; new groups in `store-settings` | — | — |
| 04 | Attempt status `cancelled`; order `cancelledAt`, `cancellationReason` | `carts.merge` answers skipped lines; `orders.transition` and staff cancel inputs | — |
| 05 | Attempt statuses `verifying`, `rejected`; `rejectionReason`, `verifyingUntil` | New CMS operations `prepareVerification`, `recordGatewayFailure`, `listStaleVerifications`; public `payments.verify` removed | — |
| 06 | Refund lifecycle fields | `submitRefundDestination`, `settleRefund`; `recordRefund` removed; order detail shows refunds | — |
| 07 | `customers.sessionVersion` | `auth.me` output; `customers.updateProfile`; `customers.getSessionProfile` | Version in the JWT and the assertion; cookie `Domain`; sign-out ends all sessions |
| 08 | Global `sms-settings`; delivery fields `templateKey`, `tokens`, `providerStatus`, optional `notification`; notification `routeKey`; type rename and new types | `auth.requestOtp` output without the code; outbox event types | — |
| 09 | Shipping method fields; order shipping snapshot fields, `trackingCode`, `shippedAt`, `deliveredAt`, tax fields | Checkout preview, place order, order detail | — |
| 10 | Product `reviewCount`, `ratingSum` | Order summary and detail; review list; wishlist; product card | — |
| 11 | Global `legal-pages`; SEO fields on `pages` output | `content.getPage`, `content.getLegalPage`, `content.getSiteChrome` | — |
| 15, 16 | — | `content.getSiteChrome` gains `categories`; `content.listArticles` gains `query`; `content.listArticleCategories` | — |
| 18 to 27 | As listed in each plan | As listed in each plan | Phase 19: phone and password change |

## 11. Owner inputs that do not block the plans

Each has a default that the plan uses and marks.

| Input | Default in the plan |
| --- | --- |
| Zibal return time for an unverified payment | The text names no duration. |
| Kavenegar token limits and the approved template names | The limits of SMS-3; template names equal the keys; all switches off until the owner enters the names. |
| Line break form in the SMS drafts | A real line break. |
| Brand spelling (W-C11) | «کلاهت‌باکس», as in the SMS drafts. |
| CT-1 partner logos, CT-2 measured claims | Removed from the seeds. |
| Map provider (F-20) | Keyless OpenStreetMap embed. |
| Tax base and VAT legal basis (F-7) | Goods only, shipping not taxed. |
| Return policy legal basis (A-6) | The A-6 defaults. |
| Card number storage for refunds | Sheba preferred, card allowed, cleared on settlement. |
| "High value" and "inactive" thresholds (CRM-C) | 10,000,000 Toman and 180 days, marked as placeholders. |

## 12. Left to the builder

- Persian UI copy that this document does not quote, within the brand spelling above.
- Exact token values of DS-1 (sizes, radii, shadows, durations), within the group counts that DS-1 fixes. The plan gives starting values; the visual pass may tune them.
- The field lists of the about and portfolio globals, derived from the two pages as they render today.
- Names of private helper files.

## 13. Calls made by the author

These are the author's decisions, not owner decisions. The user approves or changes them with this document.

1. Capability phases on shared mechanisms (approach C).
2. The CMS marks a refused verification in the prepare transaction; `apps/api` makes no second call.
3. A reconciler in `apps/api` instead of a retry loop inside the callback request.
4. No `duplicate` attempt status.
5. The session version is checked on every customer operation, and `auth.me` calls the CMS.
6. The session cookie gets a `Domain` attribute so that the storefront server can gate routes.
7. Deliveries are self-describing; an uncertain SMS is not sent again.
8. `paymentTimeoutMinutes` stays in `store-settings`.
9. Tax base excludes shipping.
10. The token rules are enforced by a check script with a shrinking allowlist, not by ESLint.
11. The cart keeps the absolute-quantity contract.
12. One opt-in integration suite against a disposable PostgreSQL.
13. `W-6`, `P-PROMO-2` and the search engine of `P-SRCH-2` get no plan.
