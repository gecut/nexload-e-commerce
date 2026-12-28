# Remediation backlog

> History. This file was written while the repository was the shop Kolahatbox. Its custom orders, its portfolio and its hat texts were removed on 2026-12-28, when the repository became a neutral template; the blocks about them no longer apply.

Date: 2026-12-04
Status: a **Status** line in a block says what is built. A block without one may be built or open: check the code first. This file changes no source.
Sources merged here: `docs/product/STOREFRONT-GAPS.md`, `docs/product/FEATURE-PROPOSALS.md`, `docs/product/WEB-REBUILD.md` (dated 2026-12-03 and 2026-12-04).

## 1. Purpose and how to use this file

- This file is the only record. It was merged on 2026-12-04 from three working documents (`STOREFRONT-GAPS.md`, `FEATURE-PROPOSALS.md`, `WEB-REBUILD.md`) that were then removed from the repository. Where a block names one of them or "the sources", it names the origin of the text only; nothing more exists to open. Each block holds the problem, the need, the binding decisions and the proposed design.
- Line numbers come from the sources and move. Re-read the cited file before you change it.
- Paths that start with `modules/`, `shared/`, `app/` or `styles/` are relative to `apps/web/src/`, as in `WEB-REBUILD.md`.
- Labels kept from the sources: **[checked]** means the source author re-read the code. "Author estimate" means effort sizes (S up to 3 days, M about 1 to 2 weeks, L more than 2 weeks) are not measured. "Unverified" marks facts the sources did not confirm.
- Standing rules from `AGENTS.md`:
  - `apps/cms` owns Payload, PostgreSQL, transactions and SMS state; it queues every SMS, the login code included. `apps/api` sends every SMS through `@nexload-sdk/sms` and never accesses the database. Payment gateways stay in `apps/api`. (D-6, D-7 and D-11 are superseded by the SDK adoption of 2026-12-15.)
  - No `console.*` in app or package source. Use `@nexload-sdk/logger` through `@repo/observability`; load the `logger` skill for any log, catch block, job or outbound call.
  - Branch over unions, statuses and `blockType` with `ts-pattern` `match(...).exhaustive()`.
  - SDK ownership: Persian text, digits, mobile, money and dates through `@nexload-sdk/persian`; SEO through `@nexload-sdk/seo`; cache invalidation through `@nexload-sdk/payload-revalidate`; post-commit side effects through `@nexload-sdk/payload-hooks`; env through `@t3-oss/env-*`.
  - Ask the user before any database schema change, migration, public HTTP/RPC contract change or session/token change. Blocks that need this carry the line "**Needs approval before work:**".
  - No `apps/* → apps/*` source imports. Load the matching skill from `.claude/skills/` before work.

## 2. Owner decisions that bind all work

Owner decisions, 2026-12-04:

| ID | Decision |
| --- | --- |
| D-1 | Price tiers are set per variant. The admin sets the tiers of each variant freely. |
| D-2 | Custom order (F-1) — **Implemented.** Spec and owner decisions (2026-12-06, 2026-12-07) supplied the design and the real custom-order flow is now built. |
| D-3 | Superseded by D-15. |
| D-4 | VAT settings live in the store-settings admin global. |
| D-5 | No wholesale accounts and no price list per customer group. Quantity pricing per variant is enough. |
| D-6 | Superseded 2026-12-15 (SDK adoption): `apps/cms` owns SMS state and queues every SMS; `apps/api` sends them through `@nexload-sdk/sms`. Original: `apps/api` sends no SMS; `apps/cms` owns every SMS. |
| D-7 | Superseded 2026-12-15: the provider key is stored in `sms-providers`, sealed with `NEXLOAD_SEAL_PUBLIC_KEY` and opened only in `apps/api`; there is no environment-variable fallback. Original: encrypted in an admin global with an env fallback. |
| D-8 | The SMS template list is recorded now (SMS-3, SMS-4). The templates are created at the provider later. |
| D-9 | No voice-call fallback for the login code. |
| D-10 | The SMS provider is Kavenegar. |
| D-11 | Superseded 2026-12-15: delivery, the login code included, runs in `apps/api` (`sendNow`); CMS still never returns the code to the browser. Original: SMS delivery, the login code included, moves to `apps/cms`; the login-code operation stops returning the code; `AGENTS.md` and `SERVICE-BOUNDARIES.md` get the exception. |
| D-12 | Shipping follows the pattern of the choobinooo.ir project, extended (SHIP-1 to SHIP-3). |
| D-13 | A business rule that can change over time is a setting in an admin global, not a constant in code. The return policy is the first case. |
| D-14 | The seller's legal form and trust-badge status are outside this backlog. Badge codes and legal texts are plain admin settings; the owner fills them. |
| D-15 | A payment for an order that is expired, cancelled or otherwise not payable is never verified. The callback checks first, skips the gateway verify call, tells the customer the reason and that the money returns. The owner states Zibal returns an unverified payment after 20 minutes (owner statement, unverified: confirm in the Zibal documentation before the customer text is written). |
| D-16 | Refunds are manual, by the finance manager. No gateway refund, no wallet. |
| D-17 | No per-order progress steps. The fixed order statuses are enough. This overrides the BRD line about steps per order. |
| D-18 | Every landing section and every fixed page (about, contact, terms, privacy and the like) is built and managed from admin globals. For the home page, superseded by the owner on 2026-12-27: it is closed. The admin sets the order, variant and visibility of the sections and the banner photo; texts and look are code (LND-4). |
| D-19 | Release of the staff order view (F-5) | Owner, 2026-12-04: the core is in release 1 (status actions, tracking code, event history, record of a manual refund). Internal staff notes and the order queue (P-ORD-1) are in release 2. |
| D-20 | Release of the customer order detail (F-6) | Owner, 2026-12-04: release 1 shows order number, date, amount breakdown, shipping method and tracking code. The progress bar and the printable invoice are in release 2. |
| D-21 | Release of profile editing (F-10) | Owner, 2026-12-04: release 1 has name editing only. Phone change (OTP on the new number) and password change while logged in are in release 2. |
| D-22 | Abandoned cart reminder (P-RET-3, R-10) | Owner, 2026-12-04: not built. It is marketing SMS, which the owner rejected. |
| D-23 | Map on the contact page (F-20) | Author decision that follows D-18: the coordinates live in the contact global (LND-2) and the map is built with it, after release 1. |
| D-24 | SEO plugin | Author decision that follows P-SEO-2: no `nexloadSeo` plugin step. Only the projection fields of F-2 / P-SEO-2 are built. |
| D-25 | Product reviews | Owner, 2026-12-04: reviews under a product are a formality of low importance. Keep the smallest form: rating and text from a logged-in customer, staff approval, a plain list. No photos, no verified-buyer mark, no questions and answers, no voting, no replies. Do not add review features. |
| D-26 | Ideas kept for later | Owner, 2026-12-04: W-3 (minimum order and pack rules), W-6 (quote request) and O-2 (plain sales report) stay as later work. W-7, W-8, R-6, R-8, R-12, R-13, O-5, O-6, O-7, F-4 and F-11 are not built. |
| D-27 | Public custom-order demo (CT-3) | **Closed (replaced by real flow).** Superseded by F-1: `/custom-order/demo` is deleted (404) and replaced by `/custom-order` and the home-page custom-order band. |
| D-28 | Review request SMS (P-RET-2) and shop reviews (F-18) | Owner, 2026-12-04: P-RET-2 is withdrawn (it was approved earlier). F-18 stays in its smallest form: the product review form without a product, with manager approval; it feeds the landing review section. |

Author defaults where the business requirements document (BRD) is silent. A plan may apply each unless the owner objects. There is no A-3 in the sources.

| ID | Topic | Default |
| --- | --- | --- |
| A-1 | Password login | Keep it. SEC-3 and SEC-4 must be fixed. |
| A-2 | Staff roles (ORD-2) | Keep `admin` and `employee`. An employee may move an order forward and add a tracking code. Only an admin may cancel a paid order or record a refund. |
| A-4 | Session revocation (SEC-3) | A session version on the customer, checked on login, on checkout and on payment. Changes session semantics: needs approval. |
| A-5 | Customer cancellation | Allowed while unpaid, and after payment until staff start preparation. After that the customer uses a return request. |
| A-6 | Returns (F-8) | Admin sets them in the policy global. Shipped defaults: 7 days from delivery, unused goods only, custom-made goods excluded, the shop pays return shipping only for a defect or a wrong item. Author proposal; the owner's adviser must confirm the legal basis. |
| A-7 | Shipping cost | See SHIP-1 to SHIP-3. |
| A-8 | Refund target | Replaced by D-16. |
| A-9 | Shop reviews (F-18) | Only a customer with at least one delivered order may review the shop. |
| A-10 | Progress steps (F-19) | Dropped (D-17). |
| A-11 | First release scope | Superseded in part by D-19 to D-23. Section 2 defects (P0 and P1), F-3, F-7, F-9, the core of F-5 (D-19), the first part of F-6 (D-20), name editing of F-10 (D-21). F-20 is after release 1 (D-23). Custom order and all ideas are later. |

## 3. Suggested order of work

Release 1 "Safe to sell" was approved by the owner as proposed in `FEATURE-PROPOSALS.md`: P0 and P1 defects, payment verification, SMS, shipping, policy globals, legal pages.

1. **Release 1, P0:** SEC-1 (with W-D6), SEC-2, SEC-3 (with SEC-6), PV-1 with PAY-1, PAY-2, PAY-3, PAY-4.
2. **Release 1, P1 and refund path:** PAY-5, ORD-1, ORD-2, CART-1, SEC-4, SEC-5, NOT-1, CAT-1, CAT-2, and F-3 (PAY-1 and PAY-3 depend on a refund path).
3. **Release 1, designs:** NOT-2 and SMS-1 to SMS-4; SHIP-1 to SHIP-3; POL-1 to POL-9 with F-7 (tax group); F-9 legal pages and `[slug]` route.
4. **Release 1, staff and customer order pages (D-19, D-20, D-21):** the core of F-5 (status actions, tracking code, event history, manual refund record), the first part of F-6 (number, date, breakdown, shipping method, tracking code), and name editing of F-10. Build them after step 2, because F-5 carries the refund record of F-3 and F-6 shares the contract change of ORD-1.
5. **Release 2 "Usable every day":** P-ORD-1, P-ORD-2, F-5 / P-ORD-3, P-INV-1, CAT-5 / P-SRCH-1, P-PROMO-3, F-2 / P-SEO-2.
6. **Release 3 "Sells hats well":** P-PDP-1, P-PDP-2, P-PDP-3, then P-PDP-4. Releases 2 and 3 can swap if the catalog is ready before the staff tools.
7. **Lower BRD weight:** F-18, F-20, CAT-7 (solved through LND-4).
8. **Release 4 "Grows":** P-CRM-1 (CRM-A and CRM-B, then CRM-D and CRM-E, then CRM-C and CRM-F), F-13 / P-RPT-2. Later, kept by D-26: W-3, W-6, O-2.
9. **Next, outside the numbered releases:** P-INV-2, P-SEO-3.
10. **Later:** P-ORD-4, P-PDP-5, P-PROMO-2, P-SRCH-2.
11. **Separate track:** custom order (F-1), when its documents arrive.

Web track (`apps/web`). The sources do not place it in a release. PG-6 (payment result reasons) is needed by PV-1. F-9 legal pages are needed before launch.

1. W-D1, W-D2, W-D6, W-D8, W-D10: correctness and safety.
2. All design-token items: DS-1 to DS-3 and W-T1 to W-T23.
3. Shared primitives W-C1 to W-C11, then the splits SPL-1 to SPL-6.
4. Pages PG-1 to PG-11 in order.
5. VIS-1: visual pass on the data pages, then a mobile-width pass on the whole storefront.
6. Admin-global pages, in this order: F-9 (legal pages and `[slug]`), LND-2 and LND-3 (contact, about), LND-4 (landing, hero first), LND-5 (portfolio).

## 4. Items

## 4.1 Payments and refunds

### PV-1 — Payment verification sequence: check before gateway verify
- **Status:** **Superseded.** Verification now runs on `@nexload-sdk/payment` (callback route, payment worker, settlement events). The steps below are the original design record; the system as built is in `docs/operations/PAYMENTS.md`.
- **Priority / release:** P0 (it is the fix for PAY-1). Release 1.
- **Area:** `apps/api` payment callback (`apps/api/src/index.ts`); `apps/cms/src/modules/payments/payment.operations.ts`; `apps/cms/src/jobs/order-expiry.task.ts`; storefront `payment/result/page.tsx`.
- **Problem:** Today the API verifies every callback with the gateway, then the CMS records the result. A payment for an expired or cancelled order is captured and recorded as `paid` (PAY-1). The gateway captures money only when the shop calls verify. Without verify the gateway returns the money to the payer.
- **Need:** D-15: never verify a payment that cannot become an order. Tell the customer the reason and that the money returns automatically. The owner states Zibal returns it after 20 minutes (owner statement, unverified; confirm in the Zibal documentation before writing customer text).
- **Proposed solution:**
  1. The callback reaches `apps/api` with the gateway reference.
  2. `apps/api` calls a new CMS operation "prepare verification". In one transaction, with the order row and the attempt row locked, the CMS checks: the attempt exists, is open and is not past its own expiry; the order is `pending-payment` (not expired, not cancelled, not already paid); the attempt amount equals the order amount; no other attempt of the order is `verifying` or `paid`. On success the attempt becomes `verifying` with a short lease. The order-expiry job must skip an order that has a `verifying` attempt with a live lease.
  3. On refusal the CMS returns a reason code. `apps/api` does **not** call verify. It marks the attempt `rejected` with the reason and redirects to the result page. The page states the reason in plain words and that the money returns automatically. The customer gets the `payment-not-accepted` SMS (SMS-3).
  4. On success `apps/api` calls the gateway verify.
  5. `apps/api` calls a new CMS operation "record verification". The order becomes paid. It is idempotent on the gateway reference and is retried until it succeeds, because the money is captured from step 4 on. A permanent failure here after step 4 is an incident: alert it and open a refund (F-3).
  - Reason codes shown to the customer: order expired, order cancelled, order already paid, amount mismatch, payment session expired.
  - Stock is reserved at order creation and released at expiry. Because the expiry job skips orders under verification, an accepted payment always has its stock.
  - Effect: PAY-1 cannot happen. PAY-2 is covered by the check (cancel still closes attempts). PAY-3 is covered by "already paid" and "another attempt is verifying". PAY-6 is covered by the `rejected` status.
- **Needs approval before work:** schema change (attempt statuses `verifying` and `rejected`, lease and reason fields); service contract change (two new CMS operations between `apps/api` and `apps/cms`).

### PAY-1 — Payment confirmed after expiry or cancel is recorded as paid
- **Priority / release:** P0. Release 1.
- **Area:** `apps/cms/src/modules/payments/payment.operations.ts:271-356`, `apps/api/src/index.ts:91-95`, `apps/web` `payment/result/page.tsx`.
- **Problem:** A payment confirmed after the order expired or was cancelled is recorded as `paid`. The order stays expired and its stock is already released. The customer sees the success page.
- **Need:** D-15 (see PV-1): such a payment is never verified.
- **Proposed solution:** Build PV-1. The result page change is PG-6.
- **Needs approval before work:** see PV-1.

### PAY-2 — Cancelling an order leaves payment attempts open
- **Priority / release:** P0. Release 1.
- **Area:** `apps/cms/src/modules/orders/order.operations.ts:71-154`.
- **Problem:** Cancel does not close the order's payment attempts. The customer can still pay and reach PAY-1.
- **Need:** D-15.
- **Proposed solution:** In the cancel transaction, set every `created` or `redirected` attempt of the order to `cancelled`. Reject verification of a cancelled attempt before the gateway verify call (PV-1 step 2 does this).

### PAY-3 — Second capture overwrites `paidAmount`
- **Priority / release:** P0. Release 1.
- **Area:** `apps/cms/src/modules/payments/payment.operations.ts:300-309`, `apps/web/src/modules/orders/order-detail-page.tsx:46`.
- **Problem:** An order can have several open attempts. A second successful verification on a paid order overwrites `paidAmount`. The first capture is no longer recorded.
- **Need:** No captured money may go unrecorded. D-15, D-16.
- **Proposed solution:** Allow one open attempt per order: starting a new attempt expires the previous one. Never overwrite a recorded capture. Record a second capture as its own row with status `duplicate` and open a refund for it (F-3). PV-1 blocks most cases through "already paid" and "another attempt is verifying".
- **Needs approval before work:** schema change if the `duplicate` status does not exist yet (the sources do not say).

### PAY-4 — Concurrent `placeOrder` creates two orders from one cart
- **Priority / release:** P0. Release 1.
- **Area:** `apps/cms/src/modules/checkout/checkout.operations.ts:124-136`.
- **Problem:** Two concurrent `placeOrder` calls with different idempotency keys create two orders from one cart and reserve stock twice.
- **Need:** One cart produces at most one order.
- **Proposed solution:** Lock the cart row (`SELECT … FOR UPDATE`) at the start of the transaction. Mark the cart `converted` in the same transaction. The second call then finds a converted cart and returns the first order.

### PAY-5 — Idempotency lookup outside the transaction returns HTTP 500
- **Priority / release:** P1. Release 1.
- **Area:** `apps/cms/src/modules/checkout/checkout.operations.ts:310-330`.
- **Problem:** The idempotency lookup runs outside the transaction. A concurrent duplicate hits the unique index and returns HTTP 500. No duplicate order is created.
- **Need:** A retried request returns the same order.
- **Proposed solution:** Catch the unique violation and return the existing order. Also return the existing order when it is no longer `pending-payment`, instead of `CONFLICT`.

### PAY-6 — Failed gateway callback leaves the attempt `redirected`
- **Priority / release:** P2.
- **Area:** `apps/api/src/index.ts:82-84`, `apps/cms/src/jobs/order-expiry.task.ts`.
- **Problem:** A failed or cancelled gateway callback does not update the attempt; it stays `redirected`. The expiry job still releases the stock.
- **Need:** Attempt status must reflect reality.
- **Proposed solution:** Record the failure through the CMS operation so the attempt becomes `failed`. Let the expiry job also close attempts past `expiresAt`. PV-1 adds the `rejected` status for refused verifications.

### PAY-7 — `checkout.preview` maps every error to `CONFLICT`
- **Priority / release:** P2.
- **Area:** `apps/cms/src/modules/checkout/checkout.operations.ts:581-583`.
- **Problem:** `checkout.preview` converts every error to `CONFLICT`.
- **Need:** Callers must see the real error kind.
- **Proposed solution:** Re-throw typed errors (`FORBIDDEN`, `NOT_FOUND`). Map only unknown errors.

### PAY-8 — Unsupported payment provider throws an untyped error
- **Priority / release:** P2.
- **Area:** `apps/api/src/rpc.ts:481`.
- **Problem:** An unsupported payment provider throws an untyped `Error` (HTTP 500).
- **Need:** Typed errors at the API boundary.
- **Proposed solution:** Throw the typed `BAD_REQUEST` error.

### F-3 — Manual refund flow (pending refunds)
- **Priority / release:** Release 1 (needed by PAY-1 and PAY-3).
- **Area:** `apps/cms`: existing `payment-refund` entity and manual `recordRefund` operation; order page in `apps/web`; admin panel.
- **Problem:** A refund entity and a manual record operation exist. There is no list of pending refunds and no alert.
- **Need:** D-16: refunds are manual, by the finance manager. No gateway call, no wallet. After D-15, money is owed back only when it was captured: a paid order is cancelled by staff or customer; a return is accepted (F-8); PV-1 step 5 fails for good after step 4 succeeded (an incident, alerted).
- **Proposed solution:**
  1. The system opens a refund record: order, amount, reason, status `pending`.
  2. Admins get the `admin-refund-required` SMS (SMS-4) and see pending refunds in the panel (the work queue P-ORD-1 lists them).
  3. The customer enters a card or IBAN number on the order page, or staff ask by phone.
  4. The finance manager transfers the money outside the system and records the transfer reference and date. Status becomes `paid`.
  5. The customer gets the `refund-issued` SMS (SMS-3). The order page shows the refund.
  - Access: only the admin role, or a finance role if one is added, may mark a refund as paid (A-2).
  - Card and IBAN input must use `@nexload-sdk/persian` bank validation.
- **Needs approval before work:** schema change (refund status, reason, transfer reference and date, customer card/IBAN fields if absent); contract change (customer enters card or IBAN on the order page; order detail shows the refund).

## 4.2 Orders and cart

### ORD-1 — Order number missing from the storefront contract
- **Priority / release:** P1. Release 1.
- **Area:** `packages/contracts/src/cms/index.ts:231-252`, `apps/web/src/modules/orders/orders-page.tsx:37`.
- **Problem:** The order number (`NX-…`) is generated but is not in the storefront contract. The storefront shows the database id.
- **Need:** Customers and SMS texts use the order number.
- **Proposed solution:** Add `number` to `orderSummarySchema` and `orderDetailSchema` and show it.
- **Needs approval before work:** contract change.

### ORD-2 — Only an admin can change an order status
- **Priority / release:** P1. Release 1.
- **Area:** `apps/cms/src/modules/operations.access.ts:22-43`, `apps/cms/src/modules/orders/order.collection.ts`.
- **Problem:** Only an admin can change an order status. An employee cannot, although the knowledge base says staff move paid orders.
- **Need:** Staff run daily orders. A-2: keep `admin` and `employee`; an employee may move an order forward and add a tracking code; only an admin may cancel a paid order or record a refund.
- **Proposed solution:** Add an access override for `orders.transition` that admits staff roles per A-2. Align the collection `update` access with it.

### CART-1 — Guest-cart merge is not transactional
- **Priority / release:** P1. Release 1.
- **Area:** `apps/cms/src/modules/carts/cart.operations.ts:217-290`, `apps/api/src/rpc.ts:151`.
- **Problem:** The guest-cart merge has no transaction. With zero stock it writes quantity 0, the update throws, and the cart is left half merged. An inactive variant falls back to stock 999. Checkout re-checks, so no oversell follows.
- **Need:** A consistent cart after login, and the customer is told about dropped lines.
- **Proposed solution:** Run the merge in one transaction. Skip a line whose variant is inactive, unpublished or out of stock. Return the skipped lines so the storefront can tell the customer. Remove the 999 fallback.
- **Needs approval before work:** contract change (merge returns skipped lines).

### CART-2 / W-D10 — Stale cart state and cart provider on every page
- **Priority / release:** CART-2 P2. W-D10 is in the first step of the web order of work.
- **Area:** `apps/web/src/modules/auth/unified-auth-card.tsx:127-128`; `apps/web/src/modules/cart/cart-provider.tsx:107-129, 221-241, 222-229, 304`.
- **Problem:** The cart UI is not refreshed after login. `addItem` reads a stale cart, so fast clicks overwrite quantities. The cart provider is mounted on every storefront page and calls the cart API on every load. Its rollback reads a stale cart, so fast actions can undo newer state or bring back a removed item.
- **Need:** The cart never loses or resurrects lines.
- **Proposed solution:** Call `refreshCart()` after login. Hydrate the cart from the server. Rewrite mutations as a reducer with a request sequence per line. Send a quantity delta instead of an absolute quantity, or serialize the calls. Split the provider (SPL-2).
- **Needs approval before work:** contract change, only if the quantity-delta option is chosen.

## 4.3 Security

### SEC-1 / W-D6 — Development secrets accepted in production
- **Priority / release:** P0. Release 1. W-D6 is in the first web step.
- **Area:** `apps/api/src/lib/env.ts:9,12`, `apps/cms/src/lib/env.ts:14`, `docker-compose.prod.yml:99-100`; web revalidation secret `shared/lib/env.server.ts:30` **[checked]**.
- **Problem:** Session and assertion secrets default to `"development-only-change-me"`. The production compose file passes the variable without a required marker, so an unset value becomes an empty string that validation accepts. Session tokens can then be forged. The web revalidation secret has a development default with no production guard.
- **Need:** No service starts in production with a default or empty secret.
- **Proposed solution:** In each env schema (`@t3-oss/env-*`), require a minimum length of 32 and reject the development default when `NODE_ENV` is `production`. Use `${VAR:?}` in the compose file. Apply the same rule to the web revalidation secret.

### SEC-2 — Empty health token opens diagnostics
- **Priority / release:** P0. Release 1.
- **Area:** `apps/api/src/lib/health-routes.ts:82-88`, `docker-compose.prod.yml:107`.
- **Problem:** With an empty `API_HEALTHCHECK_TOKEN`, a request with no `Authorization` header passes the comparison. Diagnostics and metrics are public. The operations document says the route must fail closed.
- **Need:** Fail closed.
- **Proposed solution:** Return 503 when the token is empty, before any comparison. Check the same pattern in `apps/cms` and `apps/web`.

### SEC-3 / SEC-6 — Disabled customers keep access; sign-out does not revoke
- **Priority / release:** SEC-3 P0, SEC-6 P2. Release 1.
- **Area:** `apps/cms/src/modules/auth/auth.operations.ts:95-158`, `apps/api/src/lib/session.ts:17`, `apps/api/src/rpc.ts:282-288`.
- **Problem:** A disabled or locked customer can log in with a password. Existing sessions of a disabled customer stay valid for 7 days. `signOut` deletes the cookie only; the token stays valid until it expires.
- **Need:** A blocked account loses access. A-4: a session version on the customer, checked on login, on checkout and on payment.
- **Proposed solution:** Check `status === "active"` in `authenticatePassword`. Add a session version to the customer. Put it in the session and compare it on sensitive operations (login, checkout, payment). Increment it on disable and on sign-out.
- **Needs approval before work:** session/token change; schema change (session version on the customer).

### SEC-4 — `auth.resetPassword` has no rate limit; attempt counter races
- **Priority / release:** P1. Release 1.
- **Area:** `apps/api/src/rpc.ts:255-281`, `apps/cms/src/modules/auth/auth.operations.ts:279`.
- **Problem:** The route has no API rate limit. The CMS counter of 5 attempts per challenge is read-then-write, so parallel requests can pass it.
- **Need:** Brute force must be blocked. A-1 keeps password login on this condition.
- **Proposed solution:** Add `consumeRateLimit` to the route. Make the counter atomic: `UPDATE … SET attempts = attempts + 1 WHERE attempts < 5 RETURNING`.

### SEC-5 — Rate limiter leaks memory and trusts client IP headers
- **Priority / release:** P1. Release 1.
- **Area:** `apps/api/src/middleware/rate-limit.ts:3-32`.
- **Problem:** The limiter keeps an in-memory map that never evicts. It takes the client IP from headers a client can set.
- **Need:** Rate limits that hold.
- **Proposed solution:** Evict expired entries. Trust the IP header only from the configured proxy. For more than one API replica, move the counters to a shared store.

## 4.4 Notifications and SMS

### NOT-1 — Notification link points to a wrong route
- **Priority / release:** P1. Release 1.
- **Area:** `apps/cms/src/modules/notifications/notification-projector.ts:119`.
- **Problem:** The link points to `/account/orders/…`. The route is `/profile/orders/[id]`.
- **Need:** Working links.
- **Proposed solution:** First step: correct the path. Then store a route key and the order id, and let the storefront build the URL.
- **Needs approval before work:** schema change, for the route-key step only.

### NOT-2 — SMS delivery URL not served; Kavenegar client in `apps/cms`
- **Status:** **Closed (replaced by the SMS SDK).** The old delivery URL, queue and delivery job no longer exist. SMS runs on `@nexload-sdk/sms`: the CMS queues messages in `sms-messages` and `apps/api` sends them through Kavenegar `verify/lookup` (`docs/operations/SMS.md`).
- **Priority / release:** P1. Release 1.
- **Need (D-6, D-10, D-11):** every SMS goes through Kavenegar pattern SMS; never log a login code; do not send inside a database transaction.

### SMS-1 — Login code sent by `apps/cms`
- **Status:** **Superseded.** The CMS creates the challenge and hands the code to `apps/api` over the service RPC, and `apps/api` sends it with `sendNow` (`docs/operations/SMS.md` section 8). The text below is the original record.
- **Priority / release:** Release 1 (SMS design).
- **Area:** `apps/cms/src/modules/auth/auth.operations.ts:191` (code generated here); `apps/api/src/modules/auth/otp-delivery.ts`; `AGENTS.md`; `SERVICE-BOUNDARIES.md`.
- **Problem:** The login code is generated in `apps/cms`, returned to `apps/api`, and `apps/api` posts it to `OTP_DELIVERY_URL`. The code crosses a service boundary.
- **Need:** D-11 (approved): login-code delivery moves to `apps/cms`; the operation stops returning the code. D-9: no voice-call fallback.
- **Proposed solution:**
  - `apps/cms` sends the code after the challenge transaction commits (`@nexload-sdk/payload-hooks`), by a direct provider call, not through the one-minute queue. A login code must arrive in seconds.
  - The operation returns only "sent" or "failed" to `apps/api`.
  - `apps/api` keeps rate limiting and abuse protection for the request route. Remove `deliverOtp`, `OTP_DELIVERY_URL` and `OTP_DELIVERY_AUTHORIZATION`.
  - Update `AGENTS.md` and `SERVICE-BOUNDARIES.md`: SMS delivery, the login code included, belongs to `apps/cms`. Payment gateways stay in `apps/api`.
- **Needs approval before work:** service contract change (the login-code operation stops returning the code). Approved by D-11.

### SMS-2 — Admin global "SMS settings"
- **Status:** **Implemented differently.** The provider key lives in the sealed `sms-providers` collection (no encryption key or environment fallback), and template names are fixed to the template keys. The global keeps the master switch, event switches, admin phones, daily limit, test send and credit (`docs/operations/SMS.md` section 9). The text below is the original record.
- **Priority / release:** Release 1 (SMS design).
- **Area:** New Payload global in `apps/cms`.
- **Problem:** SMS is switched by `COMMERCE_SMS_ENABLED`; no admin control exists.
- **Need:** D-7: provider key encrypted in an admin global, write-only, env fallback. D-13: changeable rules are settings.
- **Proposed solution:** Fields:
  - Enabled: master switch; replaces `COMMERCE_SMS_ENABLED`.
  - Provider API key: write-only; encrypted at rest with a secret from the environment; the admin sees the last 4 characters only; excluded from the audit log or masked in it; readable by the CMS runtime only (not through REST, not by an employee). Fallback: environment variable when the field is empty.
  - Template name per event: the provider template name, editable without a deployment.
  - Switch per event: one per row of SMS-3 and SMS-4.
  - Admin phones: receivers of admin alerts.
  - Daily limit per phone: abuse and cost guard.
  - Test send: action that sends a test message to one number.
  - Remaining credit: read from the provider, read-only.
- **Needs approval before work:** schema change and migration (new global). Recorded as approved in D-11.

### SMS-3 — Customer SMS templates
- **Priority / release:** Release 1 (recorded list; D-8). Templates are created at the provider later.
- **Area:** `apps/cms` notification types and SMS settings global.
- **Problem:** Several events have no notification type. The existing type `payment-late-confirmed` no longer fits after D-15.
- **Need:** D-8. The texts are drafts; the provider must approve each one. Kavenegar rule used: `token`, `token2`, `token3` hold no spaces; `token10` holds up to 5 spaces, `token20` up to 8. Unverified: confirm these limits in the provider documentation before creation.
- **Proposed solution:**

  | Key | Event | Exists as notification type | Tokens | Draft text |
  | --- | --- | --- | --- | --- |
  | `otp` | Login or sign-up code | — (not a notification) | `token` = code | کلاهت‌باکس\nکد ورود شما: %token |
  | `order-placed` | Order created, waiting for payment | `order-placed` | `token` = order number | کلاهت‌باکس\nسفارش %token ثبت شد. برای نهایی شدن، پرداخت را کامل کنید. |
  | `payment-confirmed` | Payment verified | `payment-confirmed` | `token` = order number | کلاهت‌باکس\nپرداخت سفارش %token تأیید شد. |
  | `order-processing` | Staff started preparation | `order-processing` | `token` = order number | کلاهت‌باکس\nسفارش %token در حال آماده‌سازی است. |
  | `order-shipped` | Order handed to the carrier | `order-shipped` | `token` = order number, `token2` = tracking code, `token10` = carrier | کلاهت‌باکس\nسفارش %token با %token10 ارسال شد.\nکد رهگیری: %token2 |
  | `order-delivered` | Order delivered | `order-delivered` | `token` = order number | کلاهت‌باکس\nسفارش %token تحویل شد. نظر شما برای ما مهم است. |
  | `order-cancelled` | Order cancelled | `order-cancelled` | `token` = order number | کلاهت‌باکس\nسفارش %token لغو شد. |
  | `order-expired` | Payment deadline passed | `order-expired` | `token` = order number | کلاهت‌باکس\nمهلت پرداخت سفارش %token تمام شد و سفارش لغو شد. |
  | `payment-not-accepted` | Callback refused to verify a payment (PV-1). Replaces the type `payment-late-confirmed`. | Rename | `token` = order number | کلاهت‌باکس\nپرداخت سفارش %token ثبت نشد. مبلغ به‌صورت خودکار به حساب شما برمی‌گردد. |
  | `refund-issued` | Refund recorded (F-3) | No | `token` = order number, `token2` = amount in Toman | کلاهت‌باکس\nمبلغ %token2 تومان بابت سفارش %token به حساب شما بازگردانده شد. |

  - The source writes `\n` in the `payment-not-accepted` draft and `\n` in the others. Which is intended is not recorded in the sources.
  - Not in the list: custom-order events (D-2); marketing messages (rejected, see "Do not build"). The list as built, with the messages for custom orders, returns, stock and account changes, is in `docs/operations/SMS.md` section 11.
  - Carrier name for `token10` comes from the shipping `provider` list (SHIP-1).
- **Needs approval before work:** schema change (new notification types `refund-issued`; rename `payment-late-confirmed` to `payment-not-accepted`). Recorded as approved in D-11.

### SMS-4 — Admin SMS templates
- **Priority / release:** Release 1 (recorded list; D-8).
- **Area:** `apps/cms` notification types; receivers from "Admin phones" in SMS-2.
- **Problem:** No admin alerts exist.
- **Need:** D-8. Same Kavenegar token limits as SMS-3 (unverified).
- **Proposed solution:**

  | Key | Event | Tokens | Draft text |
  | --- | --- | --- | --- |
  | `admin-new-order` | A paid order arrived | `token` = order number, `token2` = amount in Toman | سفارش جدید %token\nمبلغ: %token2 تومان |
  | `admin-order-cancelled` | A paid order was cancelled | `token` = order number | سفارش %token لغو شد. |
  | `admin-refund-required` | A refund record was opened (F-3) | `token` = order number, `token2` = amount in Toman | سفارش %token نیاز به بازگشت وجه دارد.\nمبلغ: %token2 تومان |
  | `admin-low-stock` | Stock reached the alert level (P-INV-1) | `token10` = product name, `token2` = quantity | موجودی %token10 به %token2 عدد رسید. |
  | `admin-sms-failing` | Repeated delivery failures | `token` = failed count | ارسال %token پیامک ناموفق بود. تنظیمات پیامک را بررسی کنید. |
  | `admin-new-inquiry` | Contact or supplier form submitted | `token10` = sender name | پیام جدید از %token10 در فرم سایت ثبت شد. |

  - The source writes `\n` in the `admin-refund-required` draft. Which is intended is not recorded in the sources.
  - The threshold for "repeated" failures is not recorded in the sources.
- **Needs approval before work:** schema change (new admin notification types). Recorded as approved in D-11.

## 4.5 Operations

### OPS-1 — Variant edit emits no cache invalidation
- **Priority / release:** P2.
- **Area:** `apps/cms/src/modules/catalog/product-variant.collection.ts`.
- **Problem:** A variant edit emits no cache invalidation. Price and stock stay stale for at most 300 seconds. Checkout re-prices on the server.
- **Need:** Fresh price and stock on the storefront.
- **Proposed solution:** Add the invalidation hooks (`@nexload-sdk/payload-revalidate`) to the variant collection. Use the event-to-tag table of W-D5.

### OPS-2 — Liveness route ignores its configured profile
- **Priority / release:** P2.
- **Area:** `apps/api/src/lib/health-routes.ts:112`.
- **Problem:** The liveness route ignores its configured profile.
- **Need:** Correct health semantics.
- **Proposed solution:** Pass the profile of the scope.

## 4.6 Catalog and content model

### CAT-1 — Review average and count wrong
- **Priority / release:** P1. Release 1.
- **Area:** `apps/web/src/modules/reviews/product-reviews.tsx:72-77`; CMS review operation.
- **Problem:** The average is computed from the loaded page only. It shows 5 when there are no reviews. The count is the page length.
- **Need:** Correct rating; F-14 also needs the aggregate on cards.
- **Proposed solution:** Return `averageRating` and `totalItems` from the CMS operation. Keep them on the product as aggregate fields, updated when a review is approved. Show no rating when there are no reviews.
- **Needs approval before work:** schema change (aggregate fields on the product); contract change.

### CAT-2 — Wishlist returns no images
- **Priority / release:** P1. Release 1.
- **Area:** `apps/cms/src/modules/wishlist/wishlist.operations.ts:61`.
- **Problem:** The wishlist list returns `image: null` for every product.
- **Need:** Wishlist shows product images.
- **Proposed solution:** Reuse the product-card projection of the catalog operations.

### CAT-3 — Wishlist toggle does not check the product
- **Priority / release:** P2.
- **Area:** `apps/cms/src/modules/wishlist/wishlist.operations.ts:100-109`.
- **Problem:** The toggle does not check that the product exists and is published.
- **Need:** Reject invalid products.
- **Proposed solution:** Check first and return `NOT_FOUND`.

### CAT-4 — Product card shows the maximum variant price
- **Priority / release:** P2. Also listed in PG-3.
- **Area:** `apps/web/src/shared/ui/product-card.tsx:28-31`.
- **Problem:** The card shows the maximum variant price.
- **Need:** An honest entry price.
- **Proposed solution:** Show "from" plus the minimum price when the prices differ.

### CAT-5 / P-SRCH-1 — Normalized Persian search
- **Priority / release:** CAT-5 P2. P-SRCH-1 verdict Now; release 2. Effort S (author estimate).
- **Area:** `apps/cms/src/modules/catalog/catalog.operations.ts:324`.
- **Problem:** Search matches `title contains` only. It does not normalize Arabic and Persian letter forms or digits. It ignores SKU and description. Many Persian keyboards type the Arabic forms, so such a query finds nothing although the product exists.
- **Need:** A failed search is a lost sale. Normalization rules live in `@nexload-sdk/persian`, not in new local code.
- **Proposed solution:** Normalize the query and a stored search column: Arabic and Persian forms of ي and ك, digits, half-space, diacritics. Search title, SKU, category and tag names. Use the PostgreSQL trigram index for partial matches. Show a useful empty state with categories. Trade-off: a stored column to keep in step with the product, and one PostgreSQL extension.
- **Needs approval before work:** schema change and migration (stored search column, trigram extension and index).

### CAT-6 — Wishlist and share hidden when out of stock
- **Status:** **Implemented**, and extended on the owner's order of 2026-12-27: a sold-out variant also offers a message when it is back (F-12).
- **Priority / release:** P2. Also listed in PG-2.
- **Area:** `apps/web/src/modules/shop/product-purchase-panel.tsx:910-924`.
- **Problem:** When every variant is out of stock, the wishlist and share buttons are hidden with the purchase controls.
- **Need:** The customer can keep a product that is sold out.
- **Proposed solution:** Hide only the purchase controls when out of stock. Keep wishlist and share visible.

### CAT-7 — Landing categories and portfolio switched off in code
- **Status:** **Implemented.** The `home-page` global shows or hides both sections (LND-4). Categories are shown by default, the portfolio is hidden.
- **Priority / release:** P2. BRD lower-weight group.
- **Area:** `apps/web/src/modules/landing/page.tsx:13`.
- **Problem:** `discoveryEnabled = false` hides the category and portfolio sections of the landing page. It looks deliberate.
- **Need:** D-18: every landing section is managed from the landing admin global.
- **Proposed solution:** Remove the code switch. The landing global (LND-4) controls visibility and order of the categories and portfolio sections.
- **Needs approval before work:** see LND-4.

## 4.7 Shipping

### SHIP-1 (also R-4, W-9) — Shipping method fields and seed
- **Priority / release:** Release 1 (shipping design, approved release 1).
- **Area:** `packages/schema/src/checkout/shipping-method.entity.ts`; Payload collection for shipping methods.
- **Problem:** The entity has `code`, `title`, `price`, `freeAbove`, `active`, `deliveryEstimate`, `sortOrder`. It has no provider, no description, no tracking code on the order. R-4 (shipping by destination: post, Tipax, courier, cost by province, free above an amount, delivery estimate) and W-9 (freight, cost paid on delivery) are ideas this design covers.
- **Need:** D-12: follow choobinooo.ir, extended. The reference does not confirm it filters inactive methods at checkout.
- **Proposed solution:** New fields:
  - `provider`: fixed list: post, Tipax, courier, freight, in-person pickup, other. A list, not free text, so the tracking link and the SMS carrier name are reliable.
  - `description`: shown at checkout.
  - `paymentMode`: `prepaid` (cost added to the order) or `pay-on-delivery` (customer pays the carrier; the order shows "paid on delivery" and adds 0). Freight normally uses the second.
  - `trackingUrlTemplate`: optional URL with a placeholder for the tracking code.
  - `provinces`: optional list where the method is offered; empty means everywhere.
  - `minimumOrderAmount`, `maximumOrderAmount`: optional.
  - `minimumItemCount`: optional, for bulk orders.
  - Seed defaults: post, Tipax, courier inside the shop's city, freight with pay-on-delivery, in-person pickup. The admin sets prices and disables unused ones.
  - Later, if needed: price by weight or by province table; carrier API for labels and live tracking. W-9 weight and carton count per order: not in this design.
- **Needs approval before work:** schema change and migration.

### SHIP-2 — Method selection, server cost and order snapshot
- **Priority / release:** Release 1.
- **Area:** `apps/cms/src/modules/checkout/checkout.operations.ts`; checkout contract.
- **Problem:** The order does not keep a full snapshot of the method.
- **Need:** D-12. The client value is never trusted.
- **Proposed solution:**
  1. Checkout lists the active methods that match the address province, the order amount and the item count, in `sortOrder`.
  2. The server computes the cost: 0 when the subtotal reaches `freeAbove` or the mode is `pay-on-delivery`, else `price`. The global threshold of POL-5 applies when the method has no `freeAbove`.
  3. The order stores a snapshot: title, provider, mode, estimate, amount. Later method edits do not change old orders.
- **Needs approval before work:** schema change (snapshot fields on the order); contract change (checkout method list and order fields).

### SHIP-3 (also R-5) — Tracking code, shipment SMS and delivery
- **Priority / release:** Release 1.
- **Area:** `orders.transition` in `apps/cms`; order page in `apps/web`.
- **Problem:** No tracking code on the order. R-5 (tracking code, SMS on shipment, tracking page without login) is an idea this design covers in part.
- **Need:** D-12, D-17 (choobinooo's `order-progress-updates` collection is not copied).
- **Proposed solution:**
  4. Staff move the order to "shipped" and must enter the tracking code, except for pickup and courier.
  5. The customer gets the `order-shipped` SMS with carrier and tracking code. The order page shows the tracking link built from `trackingUrlTemplate`.
  6. Staff, or later the carrier status, mark the order delivered. The return window (POL-2) starts then.
  - A tracking page without login (R-5): not recorded in the sources beyond the idea.
- **Needs approval before work:** schema change (tracking code on the order); contract change (order detail shows tracking).

## 4.8 Policy settings in admin globals

### POL-1 — Policy global mechanism
- **Priority / release:** Release 1 ("policy globals").
- **Area:** New Payload global(s) in `apps/cms`.
- **Problem:** Business rules are constants in code.
- **Need:** D-13: a business rule that can change is an admin setting.
- **Proposed solution:** Code holds the mechanism and safe defaults; the global holds the values. Each value is read on the server, snapshotted on the order when it affects that order, and validated (ranges, required pairs). Not a setting: security limits (rate limits, login-code attempts, session lifetime), money rounding, and the order status machine. These stay in code and environment. Groups: POL-2 to POL-9, tax (F-7), SMS (SMS-2), landing and fixed pages (LND-1 to LND-5).
- **Needs approval before work:** schema change and migration (new global).

### POL-2 — Returns settings
- **Status:** **Implemented** in `commerce-policy.returns`: enabled, window, start of the window, accepted reasons, excluded categories, condition text. Left out on purpose: custom-made goods (custom orders have no returns) and who pays the post; the condition text says it.
- **Priority / release:** Release 1.
- **Area:** Policy global; used by F-8.
- **Problem:** No return rules exist.
- **Need:** D-13. A-6 defaults (author proposal; legal basis to be confirmed by the owner's adviser).
- **Proposed solution:** Settings: enabled; window in days; counted from delivery or from shipment; condition text; excluded categories; custom-made goods excluded; who pays return shipping for a defect and for a change of mind; accepted reasons. Defaults: 7 days from delivery, unused goods only, custom-made excluded, shop pays return shipping only for a defect or wrong item.
- **Needs approval before work:** schema change (see POL-1).

### POL-3 — Cancellation settings
- **Priority / release:** Release 1.
- **Area:** Policy global; order `availableActions`.
- **Problem:** Cancellation rules are fixed in code.
- **Need:** A-5: allowed while unpaid, and after payment until staff start preparation.
- **Proposed solution:** Settings: until which order step the customer may cancel; whether a reason is required. A cancel after payment opens a refund (F-3).
- **Needs approval before work:** schema change (see POL-1).

### POL-4 — Payment deadline setting
- **Priority / release:** Release 1.
- **Area:** Policy global; order expiry (`apps/cms/src/jobs/order-expiry.task.ts`).
- **Problem:** The deadline is not an admin setting.
- **Need:** D-13; used by PAY-1 / PV-1.
- **Proposed solution:** Setting: payment deadline in minutes. Snapshot it on the order.
- **Needs approval before work:** schema change (see POL-1).

### POL-5 — Global free-shipping threshold
- **Priority / release:** Release 1.
- **Area:** Policy global; SHIP-2; P-PROMO-3.
- **Problem:** Only per-method `freeAbove` exists.
- **Need:** D-13.
- **Proposed solution:** Setting: global free-shipping threshold. A method's `freeAbove` overrides it.
- **Needs approval before work:** schema change (see POL-1).

### POL-6 — Review settings
- **Priority / release:** Release 1.
- **Area:** Policy global; used by CAT-1, F-18.
- **Problem:** Review rules are fixed in code.
- **Need:** A-9; BRD: reviews show only after manager approval.
- **Proposed solution:** Settings: only buyers may review; shop reviews enabled; approval required.
- **Needs approval before work:** schema change (see POL-1).

### POL-7 — Inventory settings
- **Status:** **Implemented in part:** the alert level (`lowStockThreshold`). There is no setting that hides sold-out products: they stay visible, and the customer can filter by stock or ask for a message.
- **Priority / release:** Release 1.
- **Area:** Policy global; used by P-INV-1.
- **Problem:** No low-stock level or out-of-stock visibility setting.
- **Need:** D-13.
- **Proposed solution:** Settings: low-stock alert level; hide or show out-of-stock products. The source also lists "back-in-stock requests enabled"; the switch of the `back-in-stock` SMS does this.
- **Needs approval before work:** schema change (see POL-1).

### POL-8 — Cart settings
- **Priority / release:** Release 1.
- **Area:** Policy global; used by CART-1.
- **Problem:** Cart limits are fixed in code.
- **Need:** D-13.
- **Proposed solution:** Settings: maximum quantity per line; cart lifetime.
- **Needs approval before work:** schema change (see POL-1).

### POL-9 — Trust and legal settings
- **Priority / release:** Release 1.
- **Area:** Policy or store-settings global; footer; used by F-9.
- **Problem:** No badge codes or legal links in settings.
- **Need:** D-14: the owner fills badge codes and legal texts.
- **Proposed solution:** Settings: badge codes (Enamad, Samandehi); links or pages for terms, privacy and return policy. Legal page text lives in the legal pages global (F-9). Policy numbers stay here; legal text may quote them but does not replace them.
- **Needs approval before work:** schema change (see POL-1).

## 4.9 Absent features approved for build

### F-2 / P-SEO-2 — Product and category SEO fields
- **Status:** **Implemented.** Staff edit both fields under «لینک و گوگل», and the metadata of products and categories uses them.
- **Priority / release:** P-SEO-2 verdict Now; release 2. Effort S (author estimate).
- **Area:** Product and category projections in `apps/cms` and `packages/contracts`; `apps/web` metadata through `@nexload-sdk/seo`.
- **Problem:** Only articles use `seoTitle`. Products and categories define `seoTitle` and `seoDescription`, but the projections omit them.
- **Need:** The shop controls how each product appears in search results. No redirect table: the owner states there is no old site.
- **Proposed solution:** Add the two fields to the product and category projections and use them in metadata. No plugin. F-2 also proposed a later `nexloadSeo` step (a database change); P-SEO-2 (the later document) says "no plugin". Build P-SEO-2 only; the `nexloadSeo` step is not approved.
- **Needs approval before work:** contract change.

### F-5 / P-ORD-3 — Per-order staff view: actions, tracking, events, notes
- **Priority / release:** D-19: core in release 1; internal notes in release 2 with P-ORD-1. Effort S (author estimate).
- **Area:** Payload admin, order view; `orders.transition`; order events written by the CMS.
- **Problem:** The operation `orders.transition` exists. No dedicated admin view. The CMS writes order events, but no view shows them. Staff have the raw Payload collection.
- **Need:** BRD: the manager changes the order status. Hand-over between staff and answers to disputes. Notes may hold personal data, so they follow the order's access rules.
- **Proposed solution:** One Payload admin view per order: status actions, tracking code, event history (who changed what, when), refund, internal staff notes not visible to the customer. Build on `orders.transition`; no second source of status rules. Respect A-2 roles.
- **Needs approval before work:** schema change (internal notes field or collection).
- **Split (D-19):** Release 1: status actions through `orders.transition`, tracking code entry, event history, record of a manual refund (F-3, D-16). No schema change is expected for this part beyond what F-3 needs. Release 2: internal staff notes (schema change).

### F-6 — Order detail: progress bar, breakdown, invoice
- **Status:** **Implemented, without the progress bar.** The customer prints a receipt at `/profile/orders/[id]/receipt`; staff print an invoice on the order page. Open: the progress bar.
- **Priority / release:** D-20: first part in release 1; progress bar and invoice in release 2.
- **Area:** `orderDetailSchema` in `packages/contracts/src/cms/index.ts`; `apps/web/src/modules/orders/order-detail-page.tsx` (one status chip today).
- **Problem:** `orderDetailSchema` omits subtotal, shipping amount, shipping method, creation date, events and number. No invoice.
- **Need:** BRD: visual progress bar. D-17: built from the fixed order statuses.
- **Proposed solution:** Extend the contract with number (ORD-1), amounts and events. Show a progress bar from the fixed statuses. Add a printable invoice page. An official invoice needs the seller and buyer legal fields (F-7, W-8), which are not designed.
- **Needs approval before work:** contract change.
- **Split (D-20):** Release 1: extend `orderDetailSchema` with number (ORD-1), creation date, subtotal, discount, shipping amount, shipping method and tracking code, and show them. Do it in the same contract change as ORD-1. Release 2: progress bar from the fixed statuses (D-17) with the event list, and the printable invoice page.

### F-7 — Tax (VAT)
- **Priority / release:** A-11 lists it for release 1; it is the tax group of the policy globals.
- **Area:** Store-settings global; checkout operations; order entity; `docs/architecture/CURRENCY-AND-PRICING.md`.
- **Problem:** No tax rate or tax field on orders.
- **Need:** D-4: VAT settings live in the store-settings global.
- **Proposed solution:** Settings: enabled flag; rate in basis points; whether listed prices include VAT. Checkout computes the tax on the server and stores rate and amount on the order as a snapshot. Write the rules in `CURRENCY-AND-PRICING.md`. Checkout shows the tax line from the server (PG-5).
- **Needs approval before work:** schema change and migration; contract change.

### F-8 — Returns
- **Status:** **Implemented** on the owner's order of 2026-12-27: one request per order line with reason and photos, a decision by an admin, and an optional record of the transfer when it is closed. Stock does not come back by itself; staff change it in the panel.
- **Priority / release:** Expected. Release not set.
- **Area:** New entity in `apps/cms`; order page in `apps/web`.
- **Problem:** No entity, status or UI.
- **Need:** A-5: after preparation starts, cancel becomes a return. Rules from POL-2.
- **Proposed solution:** A return request per order line with reason and photos. Staff approval. Stock return (through the ledger of P-INV-1 if built). Refund through F-3.
- **Needs approval before work:** schema change and migration; contract change.

### F-9 — Legal pages, `[slug]` route and trust badges
- **Priority / release:** Release 1 ("legal pages"); first step of the admin-global order; needed before launch.
- **Area:** `apps/web` routes and footer; `pages` collection (title, rich text, SEO fields); new global "legal pages"; store settings.
- **Problem:** No `/terms`, `/privacy` or CMS page route, although a `page` entity exists. No storefront route renders `pages`. No Enamad or Samandehi badge in the footer. A payment gateway normally requires Enamad.
- **Need:** D-14, D-18.
- **Proposed solution:** One global "legal pages" for terms, privacy and return policy, each with title, rich text, "last updated" date and SEO fields. The footer and the checkout consent line link to them. Keep the `pages` collection for pages the owner adds later, rendered by one `[slug]` route. Badge fields in settings (POL-9). Rules of LND-1 apply.
- **Needs approval before work:** schema change and migration; contract change.

### F-10 — Profile editing
- **Status:** **Implemented.** The customer changes the name, the phone (code to the new number) and the password. The last two need a proof of identity and end every other session.
- **Priority / release:** D-21: name editing in release 1; phone and password change in release 2.
- **Area:** `apps/cms` auth/customer operations; `apps/api`; `/profile` in `apps/web`.
- **Problem:** Only the one-time `completeProfile`. No name change, no phone change, no password change while logged in.
- **Need:** Customers maintain their account.
- **Proposed solution:** Add a profile update. A phone change needs an OTP on the new number (sent by `apps/cms`, SMS-1).
- **Needs approval before work:** contract change; session change if a phone or password change must revoke sessions (the sources do not say).
- **Split (D-21):** Release 1: edit the name only (contract change, no session change). Release 2: phone change with an OTP on the new number sent by `apps/cms` (SMS-1), and password change while logged in; both must state what happens to the other sessions (session change, needs approval). Until then the existing password reset flow (`/auth/password/reset/request`, `/auth/password/reset`) is the way to change a password.

### F-12 / P-RET-1 — Back-in-stock request
- **Status:** **Implemented** on the owner's order of 2026-12-27, which replaces the rejection of 2026-12-04. A signed-in customer asks for an SMS on a sold-out variant; the panel shows how many wait for each variant. The rules of the sending are in `docs/operations/SMS.md` section 10.

### F-13 / P-RPT-2 — Storefront analytics (Umami, self-hosted)
- **Status:** **Implemented differently.** All four events come from the browser, the purchase included: a purchase from the server has no visitor, so the funnel would not join. Blocked scripts are missing from the numbers; the panel is the source for sales. See `docs/operations/ANALYTICS.md`.
- **Priority / release:** P-RPT-2 verdict Next; release 4. Effort S to M (author estimate).
- **Area:** `apps/web`; paid-order outbox event in `apps/cms`.
- **Problem:** No script and no events.
- **Need:** Decisions on ads, pages and promotions need data. Decided: Umami, self-hosted.
- **Proposed solution:** Funnel events: view, add to cart, checkout, purchase. Send the purchase event from the server from the paid-order outbox event, so an ad blocker does not lose it. Trade-off: one more service and database to run, back up and update; it reports traffic and events, not deep revenue per campaign. Umami needs no cookie banner by design. F-13 proposed "a client tag with consent"; with Umami the sources record no consent banner.

### F-14 — Catalog filters and card rating
- **Status:** **Implemented, without the rating on the card.** Built: the filters `inStock`, `onSale` and brand, and the best-selling order (units sold in the last 30 days, counted every hour).
- **Priority / release:** Expected. Release not set.
- **Area:** Catalog contract and operations; product card.
- **Problem:** No availability filter, no rating on cards, no best-selling sort.
- **Need:** Customers find products faster. P-PDP-2 joins the availability filter to the attribute filters.
- **Proposed solution:** Add `inStock` and the aggregate rating of CAT-1 to the catalog contract. Best-selling sort: design not recorded in the sources.
- **Needs approval before work:** contract change.

### F-15 — Blog category filter and search
- **Priority / release:** Expected. Release not set. Also in PG-11.
- **Area:** `modules/blog/blog-index-page.tsx`.
- **Problem:** The operation accepts `categorySlug`; the page has no control.
- **Need:** Readers filter articles.
- **Proposed solution:** Add the category and search controls.

### F-17 — Copy a tier table to sibling variants (optional)
- **Priority / release:** Not set. Optional; the gap itself is closed.
- **Area:** `pricingTiers` on the variant; `packages/schema/src/catalog/product-pricing.ts`.
- **Problem:** None. D-1: tiers are set per variant, which is what the source does.
- **Need:** Admin convenience only.
- **Proposed solution:** An admin action that copies a tier table to the other variants of the same product.

### F-18 — Reviews of the shop
- **Priority / release:** BRD, lower weight.
- **Area:** `packages/schema/src/reviews/review.entity.ts`; landing customer-review section (LND-4).
- **Problem:** A review must point to a product.
- **Need:** BRD: rating and review of the shop, shown after manager approval. A-9: only a customer with at least one delivered order may review the shop.
- **Proposed solution:** Make the product optional with a `subject` field (`product` or `store`). Keep manager approval. Feed the landing review section.
- **Needs approval before work:** schema change and migration.

### F-20 — Map on the contact page
- **Priority / release:** D-23: built with LND-2, after release 1.
- **Area:** `apps/web/src/modules/inquiries/contact-page.tsx`.
- **Problem:** No map found.
- **Need:** BRD: contact page with map.
- **Proposed solution:** Embed a map from a provider that works in Iran. F-20 puts the coordinates in store settings; the later contact global design (LND-2, D-18) holds "map coordinates". Use LND-2. The provider is not recorded in the sources.
- **Needs approval before work:** see LND-2.

## 4.10 Customer management (CRM)

### P-CRM-1 — Customer management and follow-up (scope)
- **Priority / release:** Verdict Next; release 4. Parts A to F approved by the owner. Size M together (author estimate), "almost no risk".
- **Area:** `apps/cms` customer collection and admin views.
- **Problem:** The customer collection shows a phone number and a name only.
- **Need:** Requested by the owner instead of automatic discounts and the dashboard. Scope rule: ordinary features only, no large trade-off. The feature set is described from general knowledge of WordPress CRM plugins; no plugin was read.
- **Proposed solution:** Parts CRM-A to CRM-F. Order: A and B (effort S), then D and E (S to M), then C and F (S). Left out: email and automation flows, lead scoring and RFM, sales pipelines with forecasts, loyalty and referral, marketing SMS to a segment, export, price lists or permissions per group (D-5), a general dashboard. The customer-list header shows customers this month, repeat rate, average order.

### CRM-A — Customer list with figures
- **Priority / release:** Release 4, first step. Effort S (author estimate).
- **Area:** Customer entity; order transitions in `apps/cms`.
- **Problem:** No purchase figures per customer.
- **Need:** See who buys in quantity, who bought once, who stopped.
- **Proposed solution:** Per customer: paid order count, total paid, average order, first and last order date, city. Sort and filter on each. Store the figures on the customer and update them in the same transaction that marks an order paid, cancelled or refunded. Do not compute them on page load.
- **Needs approval before work:** schema change and migration.

### CRM-B — Customer type and organization
- **Priority / release:** Release 4, first step. Effort S (author estimate).
- **Area:** Customer entity; checkout.
- **Problem:** Lists cannot tell persons from organizations.
- **Need:** BRD names organizations and shops as main buyers. Not a wholesale account (D-5): no price or permission change.
- **Proposed solution:** Type (person, organization, shop) and organization name. Set by staff or by the customer at checkout. Optional field.
- **Needs approval before work:** schema change; contract change (checkout field).

### CRM-C — Tags and segments
- **Priority / release:** Release 4, third step. Effort S (author estimate).
- **Area:** Customer admin; settings global.
- **Problem:** No segments.
- **Need:** Lists kept current by the system. Rules stay a short fixed list; no free rule builder.
- **Proposed solution:** Manual tags by staff. Saved rule segments: new (first order in the last 30 days), repeat (2 or more orders), high value (total above an amount), inactive (no order for N days), signed up without an order, by type, by city. Thresholds are settings (D-13). Open: the owner sets "high value" and "inactive" thresholds; shipped defaults are placeholders.
- **Needs approval before work:** schema change (tags, threshold settings).

### CRM-D — Customer page
- **Priority / release:** Release 4, second step. Effort S to M with CRM-E (author estimate).
- **Area:** Payload admin view.
- **Problem:** History is spread across collections.
- **Need:** Staff answer a call with full history on one screen. Staff only; reads are covered by existing audit rules.
- **Proposed solution:** One view in time order: profile, figures, orders, reviews, form inquiries, SMS sent, notes.

### CRM-E — Notes and follow-ups
- **Priority / release:** Release 4, second step.
- **Area:** New collection or fields in `apps/cms`.
- **Problem:** Promised call-backs are written nowhere.
- **Need:** Quantity orders are sold by a call back.
- **Proposed solution:** A note on a customer. A follow-up: text, due date, assigned staff, done or open. A list "my follow-ups today". One list and one button; no SMS reminders to staff in the first version.
- **Needs approval before work:** schema change and migration.

### CRM-F — Inquiries as leads
- **Priority / release:** Release 4, third step. Effort S (author estimate).
- **Area:** Inquiry collection (contact and supplier forms).
- **Problem:** The forms create inquiries with no owner or outcome.
- **Need:** Each request has an owner and an outcome.
- **Proposed solution:** Add a status: new, contacted, waiting, won, lost. Link the inquiry to the customer with the same phone number. No stages per product line, no forecast.
- **Needs approval before work:** schema change.

## 4.11 Approved proposals

The sources record explicit owner approval for release 1, CRM-A to CRM-F, and W-3, W-6 and O-2 (D-26). For the other blocks here the verdict is the author's and was not rejected by the owner.

### P-ORD-1 — Order work queue for staff
- **Status:** **Partly implemented.** Built: the start page counts paid orders and orders in preparation, each with a link to its list, and shows the five orders that have waited longest, custom orders included. An admin also sees the pending refunds. The order list has the tabs paid, in preparation, shipped and delivered. The next action is one button on the order page, and shipping asks for the tracking code there. Open: the next action as a button in a list row, a list of shipped orders without a tracking code, and the bulk action that moves several orders at once. None of the three exists.
- **Priority / release:** Verdict Now; release 2. Rank 1. Effort M (author estimate).
- **Area:** One Payload admin view; `orders.transition`.
- **Problem:** Staff use the raw Payload collection. A paid order can be forgotten.
- **Need:** The daily tool of the shop; home for the pending-refund list (F-3).
- **Proposed solution:** One view listing orders by what must be done: paid and waiting for preparation, in preparation, ready to ship, shipped without a tracking code, pending refunds. Each row has the next action as one button. Shipping asks for the tracking code and sends the SMS. A bulk action moves several orders at once. Trade-off: custom admin views must follow Payload upgrades; keep one view on `orders.transition` with no second source of status rules.

### P-ORD-2 — Packing slip and address label
- **Status:** **Implemented in part:** the order page prints one packing slip with items, SKU, quantity, receiver, address and shipping method. Open: printing several orders at once, and an address label.
- **Priority / release:** Verdict Now, with P-ORD-1; release 2. Effort S (author estimate).
- **Area:** Printable admin page per order.
- **Problem:** Packing from a screen causes wrong items; addresses are re-typed.
- **Need:** Correct packing.
- **Proposed solution:** Per order: items with SKU and quantity, receiver, address, phone, shipping method. Batch print for selected orders. Start with one A5 slip and one label size. Not an official invoice.

### P-ORD-4 / W-11 — Order created by staff
- **Priority / release:** Verdict Later. W-11 "late priority". Effort M (author estimate).
- **Area:** Checkout path for staff.
- **Problem:** Organizations order by phone.
- **Need:** The order still passes through stock, pricing and payment.
- **Proposed solution:** Staff place an order for a customer and send a payment link by SMS. No price override in the first version. W-11 also lists a credit limit per customer: not designed in the sources.
- **Needs approval before work:** contract change (new checkout path).

### P-PDP-1 / R-1 — Size guide and head-size helper
- **Priority / release:** Verdict Now; release 3. Rank 2. Effort S (author estimate).
- **Area:** Product page; product-type data.
- **Problem:** Customers cannot try hats on; wrong size becomes a return costing two shipments.
- **Need:** Fewer wrong-size orders and support questions.
- **Proposed solution:** A size table per product type (head circumference in cm against size label), a short "how to measure" block with one picture, and a field where the customer enters a number and the page marks the matching size. Free-size products show their range. Table per product type, not per product. Wrong data is worse than none.
- **Needs approval before work:** schema change (size table data).

### P-PDP-2 / R-2 — Structured attributes and filters
- **Priority / release:** Verdict Now; release 3. Rank 3. Effort M (author estimate). The custom order (F-1) also needs it; build it now.
- **Area:** Product and variant schema; catalog filters; JSON-LD.
- **Problem:** Attributes live in description text.
- **Need:** Customers find "black winter beanie"; the data feeds JSON-LD and later the custom-order configurator.
- **Proposed solution:** Attributes as data: colour (with swatch), size, material, season, gender, style (cap, bucket, beanie, fedora, sun hat). Colour and size build variants; the rest are product facts. The attribute list is fixed in the schema; values are managed by the admin. Start with five filters. Join the availability filter (F-14). One-time clean-up of existing products.
- **Needs approval before work:** schema change and migration; contract change.

### P-PDP-3 / R-3 — Images per colour
- **Priority / release:** Verdict Now; release 3. Rank 4. Effort S (author estimate).
- **Area:** Product media; product gallery.
- **Problem:** "The colour is not what I expected."
- **Need:** The customer sees the exact item.
- **Proposed solution:** Each product image may link to a colour. Selecting a colour shows its images first. With no image for a colour, fall back to general images without an empty state.
- **Needs approval before work:** schema change; contract change.

### P-PDP-4 / W-4 — Bulk order matrix
- **Priority / release:** Verdict Next; release 3 after P-PDP-1 to P-PDP-3. Effort M (author estimate).
- **Area:** Product page; cart add.
- **Problem:** A buyer of 60 hats in 4 colours adds 4 lines one at a time.
- **Need:** BRD: the shop sells in quantity to organizations and shops.
- **Proposed solution:** One grid: colours as rows, sizes as columns, a quantity per cell, with tier price and line total updated live. One button adds all cells. Needs P-PDP-2. Falls back to a list on a phone. Appears only above a variant count (the count is not recorded in the sources).
- **Needs approval before work:** contract change, if a multi-line cart add is added (the sources do not say).

### P-PDP-5 / R-11 — Related products and recently viewed
- **Priority / release:** Verdict Later. Effort S (author estimate).
- **Area:** Product page.
- **Problem:** No way forward from an out-of-stock product.
- **Need:** More pages per visit. Low value while the catalog is small.
- **Proposed solution:** "Same category" and "recently viewed" rows. Rule-based only; no recommendation engine.

### P-INV-1 / O-1 — Inventory ledger and low-stock alert
- **Status:** **The panel list and the SMS are implemented.** The list is on the owner's order of 2026-12-23. The start page shows all staff the five active variants of published products with the lowest stock, at or below `commerce-policy.inventory.lowStockThreshold`, with a link to the full list. A sale that takes a variant to that level queues `inventory.low-stock`, which sends the `admin-low-stock` SMS when its switch is on. Open: the ledger and a level per variant.
- **Priority / release:** Verdict Now; release 2. Rank 5. Effort M (author estimate).
- **Area:** Every stock-changing path in `apps/cms` (including `reserveStock` in `apps/cms/src/modules/checkout/checkout.operations.ts`).
- **Problem:** Stock is one number per variant with no record of why it changed.
- **Need:** Find where shelf and site disagree. Low-stock alerts matter with tier pricing.
- **Proposed solution:** Every stock change writes a row: variant, change, reason (order, cancellation, return, manual count, correction), actor, time. Stock becomes the sum the ledger explains. An alert level per variant or global (POL-7) triggers `admin-low-stock` SMS and a panel list. Trade-off: every stock path must write the ledger, or it is worse than none; the table grows with every order. O-1 also lists a stock count import (see P-INV-2).
- **Needs approval before work:** schema change and migration.

### P-INV-2 / O-4 — Bulk price and stock import
- **Priority / release:** Verdict Next. Effort M (author estimate).
- **Area:** Admin import/export.
- **Problem:** Seasonal price updates and stock counts take a day of clicking.
- **Need:** Not needed while the catalog is small.
- **Proposed solution:** Export variants to a spreadsheet; edit price, tiers and stock; import with a preview of changes and a validation report. Stock changes go through the ledger. Dry run, a row limit, admin-only.

### P-SRCH-2 — Search engine with typo tolerance
- **Priority / release:** Verdict Later. Effort L (author estimate).
- **Area:** New search service.
- **Problem:** Normalized search (P-SRCH-1) has no typo tolerance or synonyms.
- **Need:** Better results on a large catalog. Not justified below a few thousand products.
- **Proposed solution:** A dedicated search service with typo tolerance, synonyms (کلاه نقاب‌دار and کپ) and instant results. A synonym table on top of P-SRCH-1 covers most of the gain.

### P-PROMO-2 — Bundles
- **Priority / release:** Verdict Later ("wrong for a first year"). Effort L (author estimate). This is the bundle part of R-7.
- **Area:** Catalog and checkout.
- **Problem:** No sets sold at one price.
- **Need:** Higher order value.
- **Proposed solution:** A set sold at one price, for example hat and scarf. Stock, returns and partial refunds of a set are hard; design not recorded in the sources.
- **Needs approval before work:** schema change.

### P-PROMO-3 — Free-shipping progress in the cart
- **Priority / release:** Verdict Now, with the shipping work; release 2. Effort S (author estimate).
- **Area:** Cart drawer and page in `apps/web`.
- **Problem:** Customers do not see how close they are to free shipping.
- **Need:** Raise order value cheaply.
- **Proposed solution:** "Add 120,000 Toman more for free shipping", from the threshold in settings (POL-5 or method `freeAbove`). Use the server number.

### P-SEO-3 — Landing pages for organizations
- **Priority / release:** Verdict Next. Effort S for code; content effort unknown (author estimate).
- **Area:** Content pages (`pages` collection and `[slug]` route of F-9).
- **Problem:** No pages for core-business searches.
- **Need:** BRD buyers: companies, events.
- **Proposed solution:** Pages such as "hats with a logo for companies" and "hats for events", each with portfolio samples and a call to the custom order. Without the custom-order flow the call ends in a contact form.

### W-3 — Minimum order and pack rules
- **Priority / release:** Later. Kept by the owner, 2026-12-04 (D-26).
- **Area:** Cart and checkout.
- **Problem:** None exists.
- **Need:** Minimum quantity per variant, minimum order amount, carton or dozen multiples.
- **Proposed solution:** Not designed.

### W-6 — Quote request
- **Priority / release:** Later. Kept by the owner, 2026-12-04 (D-26). Build it on the inquiry-as-lead part of the CRM (CRM-F); no separate pricing engine.
- **Area:** Shares entities with F-1.
- **Problem:** None exists.
- **Need:** Cart to quote; staff set price and validity; the customer accepts and pays.
- **Proposed solution:** Not designed.

### O-2 — Sales reports
- **Status:** **A small part is implemented**, on the owner's order of 2026-12-23. The start page shows an admin the received money of today, 7 days and 30 days, with the number of payments and the money returned, and the five best-selling variants of 30 days. Open: the report per period, product and category, retail against wholesale, and CSV export.
- **Priority / release:** Later. Kept by the owner, 2026-12-04 (D-26). One plain table (period, product, category) for the finance manager; no charts, no dashboard (P-RPT-1 is rejected).
- **Area:** Admin.
- **Problem:** No revenue reports.
- **Need:** Idea: revenue, orders, top products, retail against wholesale, per period; CSV export. The owner rejected the dashboard (P-RPT-1) and CSV export of segments (CRM-H), but did not rule on O-2.
- **Proposed solution:** Not designed.

## 4.12 Web foundations — data and rendering

### W-D1 — Protected pages load data in the browser
- **Priority / release:** Web step 1 (correctness and safety).
- **Area:** `modules/profile/profile-overview.tsx:26`, `modules/checkout/checkout-panel.tsx:96`, `orders-page.tsx:31`, `cart-page.tsx:40`, `product-reviews.tsx:50` **[checked: both effects exist]**.
- **Problem:** Profile, orders, checkout, cart page and reviews fetch in `useEffect`. A signed-out visitor to `/profile` or `/checkout` gets a client loading state, not a redirect. The profile overview fires 5 requests after load.
- **Need:** Correct auth gating and server data.
- **Proposed solution:** Read the session on the server. Redirect unauthenticated requests in the route. Load the first data in Server Components and pass it down. Client components only mutate.

### W-D2 — Layout blocks every route on CMS landing data
- **Priority / release:** Web step 1.
- **Area:** `app/(storefront)/layout.tsx:16` **[checked]**.
- **Problem:** The storefront layout awaits CMS landing data with no Suspense. Every storefront route, cart and checkout included, waits for it on a cache miss and fails with it.
- **Need:** Cart and checkout must not depend on landing content.
- **Proposed solution:** Load navigation in its own Suspense boundary with a static fallback navigation.

### W-D3 — `/shop` and `/blogs` forced dynamic
- **Priority / release:** Not set.
- **Area:** `modules/shop/shop-page.tsx:34`, `modules/blog/blog-index-page.tsx:21` **[checked]**.
- **Problem:** Both call `connection()`, which makes them dynamic on every request.
- **Need:** Cacheable listing pages.
- **Proposed solution:** Remove the call. The search parameters already scope what is dynamic.

### W-D4 — Landing carousels not in server HTML
- **Priority / release:** Not set. Also in PG-9.
- **Area:** `modules/landing/_products-carousel-loader.tsx:13`, `_articles-carousel-loader.tsx:14` **[checked]**.
- **Problem:** The product and article carousels load with `ssr: false`. Their links are not in the server HTML.
- **Need:** Crawlable links.
- **Proposed solution:** Render the list on the server; add carousel behavior on the client.

### W-D5 — Cache tags do not match revalidation
- **Priority / release:** Not set.
- **Area:** `app/api/revalidate/route.ts:71-75`, `modules/content/content.server.ts`; `next.config.ts`.
- **Problem:** Tags written by the content loaders do not all match the tags the revalidation route clears. The loaders do not use the named cache profiles of `next.config.ts`.
- **Need:** Every CMS change reaches the storefront. Each admin global and page must be tagged (LND-1).
- **Proposed solution:** One table that maps each CMS event to its tags, used by both sides. Use the named profiles.

### W-D7 — Browser client reads env directly and bundles the server logger
- **Priority / release:** Not set.
- **Area:** `shared/lib/api.client.ts:76` **[checked: direct read]**.
- **Problem:** The browser client reads `process.env.NEXT_PUBLIC_API_URL` directly and imports the server logger module into the client bundle.
- **Need:** AGENTS.md: env through `@t3-oss/env-nextjs`.
- **Proposed solution:** Client variables through `@t3-oss/env-nextjs`. Split browser logging from server logging.

### W-D8 / F-16 — Error boundaries and loading states
- **Priority / release:** Web step 1.
- **Area:** `apps/web/src/app/` **[checked]**.
- **Problem:** Only the root and `/shop` have an error boundary. No `global-error.tsx`. No error boundary for auth, profile, checkout, cart, blog. `app/loading.tsx` does exist.
- **Need:** No blank failures.
- **Proposed solution:** Add the root `global-error.tsx`. Add an error boundary and a loading state per route group.

### W-D9 — Checkout builds first state with three sequential calls
- **Priority / release:** Not set. Also in PG-5.
- **Area:** `modules/checkout/checkout-panel.tsx:24-42`.
- **Problem:** Three calls in sequence build the first state.
- **Need:** Fast checkout.
- **Proposed solution:** One preview call that returns the default address and shipping method.
- **Needs approval before work:** contract change (preview response).

### W-D11 — Small data-layer defects
- **Priority / release:** Not set. Fix each in its page rebuild.
- **Area:** `app/(storefront)/shop/c/[slug]/page/[page]/page.tsx:23`, `payment/result/page.tsx:24`, `modules/auth/_otp-session.ts`, `shared/layout/header.tsx`, `modules/orders/*`.
- **Problem:** The paged category route does not decode the slug as the first page does. `payment/result` reads search parameters without validation. Dead OTP session file. An import cycle between three header files. Duplicated `statusColor` with `if` chains.
- **Need:** Correctness; `ts-pattern` for status branching; Zod at trust boundaries.
- **Proposed solution:** Decode the slug. Validate result parameters with Zod (PG-6). Delete `_otp-session.ts`. Break the header cycle (PG-1). One status chip with `match(...).exhaustive()` (W-C9).

## 4.13 Web foundations — design system and tokens

Measured state (2026-12-04, `apps/web/src`, 145 `.tsx` files): HeroUI React 3.2.8 on Tailwind CSS 4 and React Aria (the colour guideline still names 3.1.0). Colour is complete: about 30 semantic variables in `apps/web/src/styles/globals.css`, one light theme, rules in `docs/design/HEROUI-COLOR-GUIDELINES.md`. Font: Vazirmatn through `next/font`. Icons: `@solar-icons/react-perf`, Linear style. Radius: `--radius: 0.25rem`, `--field-radius: 0.75rem`. Layout: `site-container` (max 80rem). Motion: three keyframes and a global reduced-motion rule. Type scale, spacing, elevation, layers, control sizes and motion durations are not defined. Keep: no raw hex colours in components (13 uses, all in the manifest, root layout and merchandise data), 1 Tailwind palette colour, one icon set, one font, `text-muted-foreground` unused.

### DS-1 — One token file
- **Priority / release:** Web step 2.
- **Area:** `apps/web/src/styles/globals.css`.
- **Problem:** The project has a colour system and a component library, not a design system. Nothing fixes size, space, depth or shape.
- **Need:** Every primitive builds only from tokens.
- **Proposed solution:** Token groups: colour (exists), type (5 to 6 named steps with size, line height, weight), space (section, block, inline), radius (3 roles), elevation (3 levels), layer (5 names), control size (one height per size, 44 px minimum on touch), motion (2 to 3 durations).

### DS-2 — One design guideline document
- **Priority / release:** Web step 2.
- **Area:** `docs/design/HEROUI-COLOR-GUIDELINES.md`.
- **Problem:** The guideline covers colour only and names HeroUI 3.1.0.
- **Need:** One reference for all token groups.
- **Proposed solution:** One guideline that replaces `HEROUI-COLOR-GUIDELINES.md` and covers all DS-1 groups.

### DS-3 — Lint rules that hold the system
- **Priority / release:** Web step 2.
- **Area:** `apps/web` lint config.
- **Problem:** Nothing prevents drift.
- **Need:** Keep DS-1 enforced.
- **Proposed solution:** Forbid arbitrary size, shadow and z-index values. Forbid opacity on text colour. Forbid native `button` and form controls outside `shared/ui`.

### W-T1 — `bg-background-secondary` not governed by the guideline
- **Priority / release:** Web step 2.
- **Area:** 8 files, 8 uses of `bg-background-secondary`.
- **Problem:** Corrected 2026-12-04: `bg-background-secondary` is a real HeroUI 3.2.8 token (`--background-secondary`: the canvas mixed with 4% of the foreground). The project sets no value for it and `HEROUI-COLOR-GUIDELINES.md` does not list it. So 8 files use a page colour the guideline does not govern.
- **Need:** Every colour in use has a role in the guideline.
- **Proposed solution:** Add the token to the guideline with a role, or replace it with `bg-background`.

### W-T2 / W-T11 — Text dimmed by opacity
- **Priority / release:** Web step 2.
- **Area:** Landing, blog, checkout; `product-purchase-panel.tsx:383`; 334 uses in 65 files.
- **Problem:** Text is dimmed with opacity (`text-foreground/60`) instead of the muted token. `text-foreground` appears at 8 opacities (35, 40, 58, 60, 62, 70, 80, 90). `/40` and `/35` cannot reach 4.5:1 on the canvas. Soft status pills use the wrong foreground token.
- **Need:** Contrast; the guideline warns against this.
- **Proposed solution:** Only semantic text tokens. No opacity on text. Use `text-muted` and one more text role if needed. Fix the pill foreground tokens.

### W-T3 / W-T16 / W-T17 — Elevation and layers by hand
- **Priority / release:** Web step 2.
- **Area:** `checkout-panel.tsx`, `blog-post-page.tsx`, drawers, header; 118 shadow uses in 41 files; 30 z-index uses in 14 files.
- **Problem:** Shadows, radii and z-index are inline raw values (`shadow-[0_12px_40px_rgb(...)]`, `z-30` to `z-70`). 11 z-index values from `z-0` to `z-[100]`.
- **Need:** Consistent depth and stacking.
- **Proposed solution:** Use HeroUI `--surface-shadow` and `--overlay-shadow`; define at most one more level. Name the layers once: header, sticky bar, drawer, modal, toast. Radius: see W-T10.

### W-T4 / W-T12 / W-T13 / W-T14 — Type scale, weights and line height
- **Priority / release:** Web step 2.
- **Area:** Whole `apps/web/src`. Contact and about headings far larger than home (seen in the browser).
- **Problem:** No fixed type scale; 14 size steps. `text-[11px]` 31, `text-[10px]` 11, `text-xs` 160, `text-sm` 182, `text-base` 41. Body text mostly 12 to 14 px. Weights: `font-black` 158, `font-bold` 143, `font-semibold` 12, `font-medium` 13; Vazirmatn at 900 is hard to read small. Line height: 11 values (`leading-7` 30, `leading-relaxed` 19, `leading-8` 16, `leading-6` 14, five arbitrary).
- **Need:** Readable Persian text; hierarchy.
- **Proposed solution:** Named steps: display, page title, section title, body, caption. Minimum 12 px. Three weights by role. Bind line height to the type step. Use it through the page-header primitive (W-C3).

### W-T5 — Field and button states look wrong
- **Priority / release:** Web step 2. Also PG-7.
- **Area:** Seen on login and contact.
- **Problem:** Fields look disabled: strong grey fill with a dark border. The phone placeholder has the colour of a real value, so the field looks filled. A disabled primary button is too pale to read as a button.
- **Need:** Clear control states.
- **Proposed solution:** Redesign states: rest, focus, filled, invalid, disabled. Placeholder clearly lighter than a value.

### W-T6 / W-T20 — Touch targets under 44 px
- **Priority / release:** Web step 2.
- **Area:** Filters, cart drawer, cart row, purchase panel.
- **Problem:** Targets of 24 to 36 px on chips, steppers, drawer controls. 47 controls of 28 to 36 px (`h-7` to `h-9`, `size-7` to `size-9`) against 20 of 44 px.
- **Need:** Mobile-first shop.
- **Proposed solution:** Minimum 44 px on touch screens; one height per control size (DS-1).

### W-T7 / W-T22 — RTL defects and physical direction classes
- **Priority / release:** Web step 2.
- **Area:** `styles/globals.css:296`, `_catalog-price-field.tsx:208`, `product-details.tsx:136` **[checked]**; 9 physical class uses in 4 files.
- **Problem:** A physical `padding-left` in global CSS. A physical `right` in the price slider. A class `dir-ltr` that does not exist, so SKUs are not forced left-to-right. Number inputs without `dir="ltr"`.
- **Need:** RTL rules in `docs/architecture/CURRENCY-AND-PRICING.md` and `nexload-design`.
- **Proposed solution:** Logical properties only. One `Ltr` helper for codes, numbers and phones (see W-C10).

### W-T8 — Raw characters as icons; motion without guard
- **Priority / release:** Web step 2.
- **Area:** Purchase panel, cart row, checkout, landing.
- **Problem:** Raw `✓` and `←` used as icons. Decorative motion without a reduced-motion guard.
- **Need:** One icon set; reduced-motion respect.
- **Proposed solution:** Icons from `@solar-icons/react-perf`. Motion behind `motion-safe`.

### W-T9 — Too many preloaded images; hero has no `sizes`
- **Priority / release:** Web step 2.
- **Area:** `landing/_hero-artwork.tsx`, `shared/layout/header.tsx`.
- **Problem:** Five images marked for preload. The hero image has no `sizes`.
- **Need:** `IMAGE-GUIDELINES.md`.
- **Proposed solution:** One preloaded image per page: the largest. `sizes` on every `fill` image.

### W-T10 / W-T23 — Radius scale collapsed and not tied to role
- **Priority / release:** Web step 2.
- **Area:** `--radius` in `apps/web/src/styles/globals.css`. 101 `rounded-xl`, 77 `rounded-2xl`, 51 `rounded-3xl`, 28 `rounded-lg`, 15 `rounded-md`.
- **Problem:** HeroUI derives every step from `--radius`. At `0.25rem`: `rounded-lg` 4 px, `rounded-xl` 6 px, `rounded-2xl` 8 px, `rounded-3xl` 12 px. Five names differ by 2 to 4 px. `--field-radius` is 12 px; a button is `--radius` x 3, also 12 px; cards use 6 to 12 px by chance.
- **Need:** Visible shape hierarchy.
- **Proposed solution:** Three radius roles: control, card, large surface. Set `--radius` so the steps are visible.

### W-T15 — No spacing rhythm
- **Priority / release:** Web step 2.
- **Area:** 99 distinct values over `p`, `px`, `py`, `gap`, `space-y`, `mt`, `mb`.
- **Problem:** No rhythm.
- **Need:** DS-1 space group.
- **Proposed solution:** Define section, block and inline spacing roles.

### W-T18 — Arbitrary values
- **Priority / release:** Web step 2.
- **Area:** 235 arbitrary values in 61 files.
- **Problem:** About 70 are valid state selectors (`data-[selected=true]`). The rest are sizes, widths and shadows, each a decision outside the system.
- **Need:** DS-3 lint.
- **Proposed solution:** Replace non-selector arbitrary values with tokens.

### W-T19 — Native controls bypass the library
- **Priority / release:** Web step 2.
- **Area:** 36 `<button>` in 19 files (6 in `product-purchase-panel.tsx`, 5 in `cart-item-row.tsx`); 22 native `<input>`, `<select>`, `<textarea>` in 6 files; local `.field` class in 2 files.
- **Problem:** No HeroUI focus, press, disabled or loading state. Two field systems side by side.
- **Need:** One control system.
- **Proposed solution:** Replace with HeroUI controls and the W-C8 field set. DS-3 forbids native controls outside `shared/ui`.

### W-T21 — Motion durations per component
- **Priority / release:** Web step 2.
- **Area:** 47 `duration-*` uses in 26 files.
- **Problem:** Durations chosen per component.
- **Need:** DS-1 motion group.
- **Proposed solution:** Two or three durations and one easing.

## 4.14 Web foundations — shared components

Build each once in `shared/ui` from DS-1 tokens, then replace the inline copies. `shared/ui` has 13 files today.

### W-C1 — Quantity stepper
- **Priority / release:** Web step 3.
- **Area:** Purchase panel (twice), cart drawer, cart row.
- **Problem:** Written inline four times.
- **Need:** One stepper, 44 px targets (W-T6).
- **Proposed solution:** One primitive in `shared/ui`.

### W-C2 — Empty state
- **Priority / release:** Web step 3.
- **Area:** Product grid, checkout, cart drawer, reviews, profile.
- **Problem:** Written inline.
- **Need:** Consistent empty states.
- **Proposed solution:** One primitive.

### W-C3 — Page header and section header
- **Priority / release:** Web step 3.
- **Area:** Landing sections, shop, profile, contact, about.
- **Problem:** Written inline; heading sizes differ (W-T4).
- **Need:** One type scale.
- **Proposed solution:** One primitive using the DS-1 type steps.

### W-C4 — Breadcrumbs
- **Priority / release:** Web step 3.
- **Area:** Shop, product, cart.
- **Problem:** Written inline.
- **Need:** Consistency.
- **Proposed solution:** One primitive.

### W-C5 — Pagination
- **Priority / release:** Web step 3.
- **Area:** Catalog, profile.
- **Problem:** Written inline.
- **Need:** Consistency.
- **Proposed solution:** One primitive.

### W-C6 — Link styled as a button
- **Priority / release:** Web step 3.
- **Area:** Empty cart and cart summary **[checked]**.
- **Problem:** A `button` nested inside an `a`: invalid HTML.
- **Need:** Valid HTML and accessible links.
- **Proposed solution:** One link-as-button primitive.

### W-C7 — Status message with live region
- **Priority / release:** Web step 3.
- **Area:** Purchase panel, reviews, addresses, password reset.
- **Problem:** Hand-made red banners. A success text shown in a danger alert in addresses. Tone chosen by searching the message for the word «خطا» in password reset.
- **Need:** Correct tone and screen-reader announcements.
- **Proposed solution:** One inline alert with a live region and an explicit tone prop.

### W-C8 — Form field set
- **Priority / release:** Web step 3.
- **Area:** Supplier form and checkout discount (raw inputs).
- **Problem:** No shared label, hint, error, required mark.
- **Need:** One field system (W-T19).
- **Proposed solution:** One field-set primitive.

### W-C9 — Order status chip
- **Priority / release:** Web step 3.
- **Area:** `modules/orders/*`.
- **Problem:** Two copies of `statusColor` with `if` chains.
- **Need:** `ts-pattern` over the status union.
- **Proposed solution:** One chip using `match(status).with(...).exhaustive()`.

### W-C10 — Money, number and code display
- **Priority / release:** Web step 3.
- **Area:** Many places; see W-T7.
- **Problem:** Direction of codes, numbers and phones is wrong.
- **Need:** Persian money and digits through `@nexload-sdk/persian`.
- **Proposed solution:** One display primitive with correct direction (the `Ltr` helper).

### W-C11 — Shared label and brand text
- **Priority / release:** Web step 3.
- **Area:** Several files.
- **Problem:** The brand is spelled two ways. Labels are repeated across files.
- **Need:** One spelling.
- **Proposed solution:** One shared label module. The correct brand spelling is not recorded in the sources.

### SPL-1 — Split `product-purchase-panel.tsx`
- **Priority / release:** Web step 3 (after primitives).
- **Area:** `modules/shop/product-purchase-panel.tsx` (927 lines).
- **Problem:** Too large to review or test.
- **Need:** Single-responsibility files.
- **Proposed solution:** Variant selector, tier price list, quantity stepper, mobile purchase bar, wishlist and share actions.

### SPL-2 — Split `cart-provider.tsx`
- **Priority / release:** Web step 3.
- **Area:** `modules/cart/cart-provider.tsx` (523 lines).
- **Problem:** Too large.
- **Need:** See CART-2 / W-D10.
- **Proposed solution:** Cart reducer and mutations, server sync, drawer state.

### SPL-3 — Split `product-reviews.tsx`
- **Priority / release:** Web step 3.
- **Area:** `modules/reviews/product-reviews.tsx` (448 lines).
- **Problem:** Too large.
- **Need:** Single-responsibility files.
- **Proposed solution:** Summary, list, card, form dialog.

### SPL-4 — Split `addresses-page.tsx`
- **Priority / release:** Web step 3.
- **Area:** `modules/profile/addresses-page.tsx` (419 lines).
- **Problem:** Too large.
- **Need:** Single-responsibility files.
- **Proposed solution:** List, form dialog, delete dialog.

### SPL-5 — Split `unified-auth-card.tsx`
- **Priority / release:** Web step 3.
- **Area:** `modules/auth/unified-auth-card.tsx` (418 lines).
- **Problem:** Too large.
- **Need:** Single-responsibility files.
- **Proposed solution:** OTP form, password form, shell.

### SPL-6 — Format single-line JSX
- **Priority / release:** Web step 3.
- **Area:** Orders, checkout, about, portfolio, contact pages.
- **Problem:** JSX on single lines of about 1,000 characters. They cannot be reviewed.
- **Need:** Reviewable code.
- **Proposed solution:** Format them.

## 4.15 Web pages

Order follows the money path. "Seen" states whether the source author saw the page in the browser. Pages not seen were not checked visually because the local database was down; their items come from code only.

### PG-1 — Header and navigation
- **Priority / release:** Web step 4, order 1. Seen: yes.
- **Area:** `shared/layout/header.tsx`.
- **Problem:** No search. White artefact beside the logo on scroll at mobile width. Import cycle between three header files.
- **Need:** Find products; correct cart count.
- **Proposed solution:** Add search and a category menu. Cart count from server state. Fix the artefact. Remove the import cycle.

### PG-2 — Product page
- **Priority / release:** Web step 4, order 2. Seen: no.
- **Area:** `modules/shop/product-purchase-panel.tsx`, gallery.
- **Problem:** Tier rows are `div` elements with a click handler and no keyboard access. Gallery slides and thumbnails lack button semantics and labels.
- **Need:** Accessibility; CAT-6.
- **Proposed solution:** Split the panel (SPL-1). Make tier rows buttons. Give slides and thumbnails button semantics and labels. Keep wishlist and share when out of stock (CAT-6). Size guide, attributes and colour images from P-PDP-1 to P-PDP-3.

### PG-3 — Shop list and filters
- **Priority / release:** Web step 4, order 3. Seen: error state only.
- **Area:** Catalog filters, `_catalog-price-field.tsx`.
- **Problem:** State is set during render in the filters and price field.
- **Need:** Correct React state.
- **Proposed solution:** Remove state set during render. Derive the mobile filter state. Card price "from" (CAT-4). Server-rendered first page.

### PG-4 — Cart (drawer and page)
- **Priority / release:** Web step 4, order 4. Seen: empty state.
- **Area:** `modules/cart/*`.
- **Problem:** A failed load looks like an empty cart. Empty-cart category chips are fixed text.
- **Need:** Honest errors.
- **Proposed solution:** Show the cart error with a retry. Reducer of W-D10. Empty-cart chips from data.

### PG-5 — Checkout
- **Priority / release:** Web step 4, order 5. Seen: no.
- **Area:** `modules/checkout/checkout-panel.tsx`.
- **Problem:** Client-loaded first state; `pay()` can be double-pressed.
- **Need:** One payment per press.
- **Proposed solution:** Server-loaded first state (W-D1, W-D9). Guard `pay()` against a double press. Field set for the discount code (W-C8). Show tax and shipping lines from the server (F-7, SHIP-2).

### PG-6 — Payment result
- **Priority / release:** Web step 4, order 6. Needed by PV-1. Seen: no.
- **Area:** `payment/result/page.tsx:24`.
- **Problem:** Search parameters are read without validation.
- **Need:** D-15: tell the customer why and that the money returns.
- **Proposed solution:** Validate parameters (Zod). Show the PV-1 reason codes in plain words: order expired, order cancelled, order already paid, amount mismatch, payment session expired.

### PG-7 — Auth
- **Priority / release:** Web step 4, order 7. Seen: yes.
- **Area:** `modules/auth/*`.
- **Problem:** Oversized card; weak field and button states; dead session file.
- **Need:** Clear login.
- **Proposed solution:** Split the card (SPL-5). Button and field states (W-T5). Remove `_otp-session.ts`.

### PG-8 — Profile, orders, addresses
- **Priority / release:** Web step 4, order 8. Seen: no.
- **Area:** `modules/profile/*`, `modules/orders/*`.
- **Problem:** Client gating and client data (W-D1). No order number, amounts or progress.
- **Need:** F-6, ORD-1.
- **Proposed solution:** Server gate and server data. Order number, amounts and status progress (F-6). Address form validation with the shared phone and postal helpers (`@nexload-sdk/persian`).

### PG-9 — Home
- **Priority / release:** Web step 4, order 9. Seen: yes.
- **Area:** `modules/landing/*`.
- **Problem:** A gap of about 100 px above the title at mobile width. Carousels client-only (W-D4).
- **Need:** D-18.
- **Proposed solution:** Remove the gap. Server-render the carousels. Every section reads content, order and visibility from the landing global (LND-4); this replaces the code switch of CAT-7.

### PG-10 — Content pages and footer
- **Priority / release:** Web step 4, order 10. Seen: yes.
- **Area:** About, contact, footer.
- **Problem:** Footer column titles start with `/`; footer text is small; no legal links or badges.
- **Need:** D-18, F-9.
- **Proposed solution:** One page-header primitive (W-C3). About, contact, terms, privacy and return policy read from their globals (F-9, LND-2, LND-3). Footer: remove the `/` before column titles, raise the text size, legal links and badges from settings (POL-9).

### PG-11 — Blog
- **Priority / release:** Web step 4, order 11. Seen: no.
- **Area:** `modules/blog/blog-index-page.tsx`.
- **Problem:** `connection()` forces dynamic rendering (W-D3). No category filter.
- **Need:** F-15.
- **Proposed solution:** Remove `connection()`. Add the category filter (F-15).

### VIS-1 — Visual pass still owed
- **Priority / release:** Web step 5.
- **Area:** Shop list, product page, filled cart, checkout, profile, orders, blog.
- **Problem:** These pages were not seen in the browser; the local database was down.
- **Need:** Visual verification.
- **Proposed solution:** A visual pass on the data pages, then a second pass on the whole storefront at mobile width (375 px).

## 4.16 Content and trust

### CT-1 — Brand logos of unconfirmed partners
- **Status:** **Closed.** The logos are gone. The row shows the brands of the shop's own products that have a logo in the panel.
- **Priority / release:** Not set.
- **Area:** Landing section "cooperation with brands and organizations".
- **Problem:** The section shows the logos of Stetson, Akubra and Borsalino.
- **Need:** If they are not real partners, this is a legal and reputation risk. Under D-18 the section becomes admin content (LND-4).
- **Proposed solution:** Remove the logos unless the owner confirms them. The seeded defaults of LND-4 must not carry them unless the owner confirms.

### CT-2 — Unsupported measured claims
- **Priority / release:** Not set.
- **Area:** Landing quality section.
- **Problem:** Measured claims, for example shape kept after 200 uses.
- **Need:** Keep only claims the shop can support.
- **Proposed solution:** Remove unsupported claims. The seeded defaults of LND-4 must not carry them unless the owner confirms.

### CT-4 — Console prints client error objects
- **Priority / release:** Not set.
- **Area:** `apps/web` client API code (`shared/lib/api.client.ts` is the browser client).
- **Problem:** The browser console prints client error objects on every page when the API is unreachable.
- **Need:** AGENTS.md: no `console.*`; use the logger.
- **Proposed solution:** Route browser errors through the split browser logger (W-D7). The exact source of the prints is not recorded in the sources.

### CT-3 — Public custom-order demo
- **Status:** **Closed (replaced by the real custom-order flow, F-1).**
- **Area:** `/custom-order/demo` (deleted; returns 404 with no redirect).
- **Resolution:** Replaced by the production `/custom-order` configurator (`apps/web/src/modules/custom-orders/`) and the home-page custom-order band.

## 4.17 Landing and fixed pages from admin globals

Current state: globals `navigation`, `store-settings`, `contact-channels`, `legal-pages` and `home-page`; collections `pages` (title, rich text, SEO fields) and `faqs`. The texts of the home page sections are code by the owner's decision (LND-4); order, variant, visibility and banner photo are in `home-page`. About and portfolio pages are code.

### LND-1 — Rules for all admin-managed pages
- **Priority / release:** Applies to F-9 and LND-2 to LND-5.
- **Area:** `apps/cms` globals; `apps/web` renderers.
- **Problem:** Content is code.
- **Need:** D-18.
- **Proposed solution:**
  - A section is typed data, not free HTML and not a free page builder. The storefront owns the design; the admin owns words, images, order and visibility.
  - Rich text through the shared editor (`createEditor`) and the existing renderer. No raw HTML field.
  - Images are media relations with required alt text, served through `IMAGE-GUIDELINES.md`.
  - Every text has a length limit matching its layout place.
  - Each global has safe seeded defaults from today's code, so the first deployment looks the same (except CT-1, CT-2). A missing or empty section is skipped; the page never fails for absent content.
  - A change emits a cache invalidation event; the storefront tags each global and page (W-D5).
  - Each global and page has SEO title and description, used through `@nexload-sdk/seo`.
  - Policy numbers stay in the policy global (POL-1); legal text may quote them.
  - Trade-offs: a new section type still needs code (intended). An admin can publish weak content or an oversized image; limits, alt text and a preview reduce it. A global per fixed page gives own fields; a new fixed page with its own layout needs code.
- **Needs approval before work:** schema change, contracts, operations, seed data and a migration.

### LND-2 — Contact global
- **Priority / release:** Admin-global order step 2.
- **Area:** `apps/web/src/modules/inquiries/contact-page.tsx`.
- **Problem:** Contact page is code; no map (F-20).
- **Need:** D-18; BRD: form, map, contact channels, social networks.
- **Proposed solution:** Fields: text, phone, address, map coordinates, social links, opening hours. Rules of LND-1.
- **Needs approval before work:** schema change and migration; contract change.

### LND-3 — About global
- **Priority / release:** Admin-global order step 2.
- **Area:** About page (code today).
- **Problem:** Content is code.
- **Need:** D-18.
- **Proposed solution:** One global for the about page. Its field list is not recorded in the sources. Rules of LND-1.
- **Needs approval before work:** schema change and migration; contract change.

### LND-4 — Landing global with ordered sections
- **Status:** **Implemented differently**, by the owner's decision of 2026-12-27. The global `home-page` holds a closed list of sections: the admin sets the order, picks a ready-made variant, shows or hides a section and chooses the banner photo. The texts and the look are code, so the field table below was not built. Not built: the quality section and customer reviews. Spec: `docs/superpowers/specs/2026-12-27-shop-features-design.md` section 1.
- **Priority / release:** Admin-global order step 3, hero first.
- **Area:** `apps/web/src/modules/landing/*`; new global.
- **Problem:** Sections are code; CAT-7 switch; no customer-review section.
- **Need:** D-18; BRD home page: intro video, custom-order banner, products, portfolio samples, customer reviews "if needed".
- **Proposed solution:** One global with an ordered list of typed sections. The admin reorders, hides and edits them.

  | Section type | Fields |
  | --- | --- |
  | Hero | Eyebrow, title, text, primary and secondary button (label, link), images |
  | About with video | Title, text, link, video file, poster image |
  | Quality | Title, text, items (title, text, icon from a fixed list), image, footnote |
  | Brands and organizations | Title, text, logos (image, name, link) |
  | Products | Title, source (newest, a category, or a hand-picked list), count |
  | Categories | Title, list of categories |
  | Portfolio samples | Title, images with captions, link |
  | Customer reviews | Title, source (approved shop reviews, F-18), count |
  | Articles | Title, count |
  | FAQ | Title, categories to show |
  | Call to action | Title, text, button; used for the custom-order invitation |

  Use `ts-pattern` over the section `blockType`. Seeded defaults per LND-1, without CT-1 logos or CT-2 claims unless confirmed.
- **Needs approval before work:** schema change and migration; contract change.

### LND-5 — Portfolio global
- **Priority / release:** Admin-global order step 4.
- **Area:** Portfolio page (code today).
- **Problem:** Content is code.
- **Need:** D-18.
- **Proposed solution:** One global for the portfolio page. Its field list is not recorded in the sources. Rules of LND-1.
- **Needs approval before work:** schema change and migration; contract change.

## 5. Do not build

| Item | Source ID | Owner's reason, if recorded |
| --- | --- | --- |
| Progress steps per order (and choobinooo `order-progress-updates`) | F-19 | D-17: fixed statuses are enough. |
| Wholesale customer account | W-1 | D-5. |
| Price list per customer group | W-2 | D-5: quantity tiers per variant are enough. |
| Reorder and saved order lists | W-5, P-RET-5 | P-RET-5 rejected. No separate decision recorded for saved lists. |
| Automatic and first-order discounts | P-PROMO-1, R-7 | Rejected 2026-12-04. The timed part is built since the owner's order of 2026-12-27, as a sale price per variant (`docs/architecture/CURRENCY-AND-PRICING.md`). The bundle part of R-7 continues as P-PROMO-2. |
| Loyalty points, wallet, referral | P-RET-4, R-9 | D-16 avoids a wallet. P-RET-4 verdict "No, for now". |
| Price-comparison and marketplace feeds (Torob, Emalls, Google Merchant) | O-3, P-SEO-1 | Rejected 2026-12-04: no interest in price-comparison sites. |
| Marketing consent and SMS campaigns | O-8 | Rejected with CRM-G: no marketing SMS, so no consent flag. |
| Message to a segment | CRM-G (part G of P-CRM-1) | Rejected 2026-12-04. |
| Customer segment export (CSV) | CRM-H (part H of P-CRM-1) | Rejected 2026-12-04. |
| Operations dashboard | P-RPT-1 | Rejected: P-ORD-1 shows waiting orders and refunds; customer figures move to P-CRM-1. On the owner's order of 2026-12-23 the start page shows received money for 1, 7 and 30 days, five best sellers and low stock. Reports stay in O-2. |
| Voice-call fallback for the login code | — | D-9. |
| Gateway refund | — | D-16: refunds are manual. |
| `nexloadSeo` plugin step of F-2 | F-2 (second step) | P-SEO-2 says "no plugin". |
| Abandoned cart reminder SMS | P-RET-3, R-10 | D-22, 2026-12-04: marketing SMS is rejected, so it needs no consent flag and is not built. |
| Offline and staged payment | W-7 | Owner, 2026-12-04: not kept. Not kept. The staff-recorded payment of the custom-order track (CO-2) is a separate item. |
| Official invoice | W-8 | Owner, 2026-12-04: not kept. The printable invoice of F-6 is enough. |
| Review with photos and verified-buyer mark | R-6 | Owner, 2026-12-04: not kept. D-25: reviews stay minimal. |
| Gift options | R-8 | Owner, 2026-12-04: not kept. |
| Product questions and answers | R-12 | Owner, 2026-12-04: not kept. D-25: reviews stay minimal; the size guide and FAQ answer these questions. |
| Compare | R-13 | Owner, 2026-12-04: not kept. |
| Second payment gateway | O-5 | Owner, 2026-12-04: not kept. |
| Instalment or pay-later providers | O-6 | Owner, 2026-12-04: not kept. |
| Support channel (in-site chat) | O-7 | Owner, 2026-12-04: not kept. The messenger links of the contact global (LND-2) are enough. |
| Prometheus and OpenTelemetry health export | F-4 | Owner, 2026-12-04: not kept. |
| Email channel | F-11 | Owner, 2026-12-04: not kept. |
| Review request SMS after delivery (and its `review-request` template and day-count setting) | P-RET-2 | D-28, 2026-12-04: withdrawn by the owner. Reviews are a formality (D-25). |
| Redirect table | — | The owner states there is no old site. |

## 6. Blocked on the owner

These blocks wait for an owner decision or for documents. Do not start them.

### F-1 — Custom order production domain
- **Status:** **Implemented** (per `docs/superpowers/specs/2026-12-06-custom-order-business-design.md` and owner decisions 2026-12-07).
- **Area:** `/custom-order`, `/profile/custom-orders`, `/profile/custom-orders/[id]`; `packages/schema/src/modules/custom-orders/`; `packages/contracts/src/modules/custom-orders/`; `apps/api/src/modules/custom-orders/`; `apps/cms/src/modules/custom-orders/`.
- **Current state:** Customers configure hat model, fabric, color, sizes, and optional placements with live pricing (`quoteCustomOrder`, global quantity tiers, full-bolt discount, shared `computeVat`), upload artwork per placement, place an order (`awaiting-deposit` with `depositDeadline`), pay deposit and balance online via Zibal (`purpose: "deposit" | "balance"`), and receive `custom-order-deposit-paid`, `custom-order-balance-ready`, and `custom-order-shipped` notifications/SMS. Staff manage lifecycle transitions, tracking codes, artwork replacement, and admin-only adjustments/cancellations in Payload Admin. `/custom-order/demo` is deleted.

### P-INV-3 — Pre-order and made-to-order stock
- **Priority / release:** Verdict Later, tied to D-2. Effort M (author estimate).
- **Area:** Stock rules.
- **Problem:** A variant cannot be sold without stock.
- **Need:** A producing workshop sells before stocking.
- **Proposed solution:** A variant may be sold without stock, with a stated preparation time. It changes the oversell protection and overlaps the custom order.
- **Missing:** Custom-order documents (D-2).

### CO-1 — File upload with validation and storage
- **Status:** **Implemented for custom-order artwork.**
- **Area:** `apps/api/src/modules/custom-orders/_file-validation.util.ts` and `file-download.endpoint.ts`; `apps/cms/src/modules/custom-orders/_file.service.ts` and `file.collection.ts`.
- **Current state:** `apps/api` validates extension (`png`, `jpeg`, `pdf`, `ai`, `svg`, `eps` per `custom-order-settings`), size (default max 20 MB), magic-byte signatures, and SVG safety. `apps/cms` stores files in private `custom-order-files` storage with transaction-rollback cleanup and serves downloads only to the owning customer (`GET /rpc/custom-orders/files/:fileId`) or staff. Review photos and bank-transfer receipts remain unbuilt.

### CO-2 — Manual payment record by staff
- **Status:** **Superseded for custom orders; manual offline payment remains unbuilt for ordinary orders.**
- **Area:** `apps/cms/src/modules/payments/`, `apps/cms/src/modules/custom-orders/_staff.operations.ts`.
- **Current state:** Custom-order deposit and balance are paid online through Zibal (`targetType: "custom-order"`, `purpose: "deposit" | "balance"`). Admins can record price adjustments (`custom-order-adjustments`) that change the balance due (`computeBalance`). Custom-order refunds are handled outside the site.

### W-10 — Logo and branding on bulk orders
- **Priority / release:** Not set.
- **Area:** Shares the design-file flow of F-1.
- **Problem:** None exists.
- **Need:** Embroidery or print upload with a proof approval step.
- **Proposed solution:** Part of F-1.
- **Missing:** Custom-order documents (D-2).

## 7. New IDs created in this file

| ID | Item | Source section |
| --- | --- | --- |
| PV-1 | Payment verification sequence | STOREFRONT-GAPS 12.1, 12.2 |
| SMS-1 | Login code sent by `apps/cms` | STOREFRONT-GAPS 9.2, 9.3 |
| SMS-2 | SMS settings global | STOREFRONT-GAPS 9.4 |
| SMS-3 | Customer SMS templates | STOREFRONT-GAPS 9.5 |
| SMS-4 | Admin SMS templates | STOREFRONT-GAPS 9.5 |
| SHIP-1 | Shipping method fields and seed | STOREFRONT-GAPS 10.1, 10.2, 10.3 |
| SHIP-2 | Method selection, cost, snapshot | STOREFRONT-GAPS 10.3 steps 1-3 |
| SHIP-3 | Tracking, shipment SMS, delivery | STOREFRONT-GAPS 10.3 steps 4-6 |
| POL-1 to POL-9 | Policy global mechanism and groups | STOREFRONT-GAPS 11 |
| CRM-A to CRM-F | CRM parts (G, H rejected) | FEATURE-PROPOSALS 14.1 |
| DS-1 to DS-3 | Token file, guideline, lint rules | WEB-REBUILD 4.2 |
| SPL-1 to SPL-5 | Oversized files to split | WEB-REBUILD 5 |
| SPL-6 | Single-line JSX formatting | WEB-REBUILD 5 |
| PG-1 to PG-11 | Pages | WEB-REBUILD 6 |
| VIS-1 | Visual pass owed | WEB-REBUILD 1, 8 |
| CT-1 to CT-4 | Content and trust (CT-3 blocked) | WEB-REBUILD 7 |
| LND-1 to LND-5 | Admin-global rules and pages | WEB-REBUILD 9 |
| CO-1, CO-2 | Custom-order preparation pieces | FEATURE-PROPOSALS 11 |

The manual refund flow (STOREFRONT-GAPS 12.3) is merged into F-3. The legal pages global and `[slug]` route (WEB-REBUILD 9.2) are merged into F-9.

## 8. Coverage check

"Block" includes merged blocks that name the ID in their heading. Every source ID is placed once.

| Prefix | IDs in sources | In item blocks (section 4) | In "Do not build" | In "Blocked" blocks | Total placed |
| --- | --- | --- | --- | --- | --- |
| PAY | 8 | 8 | 0 | 0 | 8 |
| ORD | 2 | 2 | 0 | 0 | 2 |
| CART | 2 | 2 | 0 | 0 | 2 |
| SEC | 6 | 6 | 0 | 0 | 6 |
| NOT | 2 | 2 | 0 | 0 | 2 |
| OPS | 2 | 2 | 0 | 0 | 2 |
| CAT | 7 | 7 | 0 | 0 | 7 |
| F | 20 | 16 | 3 (F-4, F-11, F-19) | 1 (F-1) | 20 |
| W (ideas) | 11 | 5 (W-3, W-4, W-6, W-9, W-11) | 5 (W-1, W-2, W-5, W-7, W-8) | 1 (W-10) | 11 |
| R | 13 | 6 (R-1, R-2, R-3, R-4, R-5, R-11) | 7 (R-6, R-7, R-8, R-9, R-10, R-12, R-13) | 0 | 13 |
| O | 8 | 3 (O-1, O-2, O-4) | 5 (O-3, O-5, O-6, O-7, O-8) | 0 | 8 |
| P-ORD | 4 | 4 | 0 | 0 | 4 |
| P-PDP | 5 | 5 | 0 | 0 | 5 |
| P-INV | 3 | 2 | 0 | 1 | 3 |
| P-SRCH | 2 | 2 | 0 | 0 | 2 |
| P-PROMO | 3 | 2 | 1 | 0 | 3 |
| P-RET | 5 | 1 (P-RET-1) | 4 | 0 | 5 |
| P-RPT | 2 | 1 | 1 | 0 | 2 |
| P-SEO | 3 | 2 | 1 | 0 | 3 |
| P-CRM | 1 | 1 | 0 | 0 | 1 |
| W-D | 11 | 11 | 0 | 0 | 11 |
| W-T | 23 | 23 | 0 | 0 | 23 |
| W-C | 11 | 11 | 0 | 0 | 11 |
| D | 18 | Decision table (section 2) | — | — | 18 |
| A | 10 (A-3 does not exist) | Defaults table (section 2) | — | — | 10 |
| CRM parts (new) | 8 parts A-H | 6 | 2 (CRM-G, CRM-H) | 0 | 8 |
