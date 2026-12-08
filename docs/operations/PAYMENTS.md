# Payments

This file records the contract of the Zibal payment gateway as its documentation states it, and the verification sequence that `apps/api` and `apps/cms` implement on top of it (spec U-4, phase 05).

## 1. Zibal gateway contract

### Source

- Official API reference: <https://help.zibal.ir/ipg/>. The page renders the OpenAPI 3.1.1 document <https://api.zibal.ir/static/helpdocs/ipg.json> ("Zibal IPG API", version `1.0.0`). Read on 2026-12-04.
- Every fact below comes from that document unless it is marked **unconfirmed**. A fact marked **not documented** is absent from the document; the code must not rely on it.
- Server: `https://gateway.zibal.ir`. The shop uses the standard method: `POST /v1/request`, `GET /start/{trackId}`, `POST /v1/verify`, `POST /v1/inquiry`. The Lazy method (`POST /request/lazy`, `POST /verify`) is not used.
- Test merchant: `merchant: "zibal"` exercises every service without a contract.
- Amounts are integers in Rial on every endpoint. The request amount must be at least 1,000 Rial (`result` 105); the global ceiling is 4,000,000,000 Rial (`result` 113).

### Request: `POST /v1/request`

Body: `merchant`, `amount` (Rial), `callbackUrl` (required; its domain must match the website registered for the gateway; at most 5,000 characters), optional `orderId`, `description`, `mobile` and others. Response: `trackId` (int64), `result`, `message`. `result` 100 means the session was created; every other code is a refusal (102-118, 140, 141: merchant, amount, callback URL, IP and multiplexing errors).

### Start: `GET /start/{trackId}`

The browser is sent to this URL. The request must carry a `Referer` header whose domain matches the registered website; a browser navigation from the shop sends it.

### Callback

Zibal calls `callbackUrl` with `GET` and a query string when the payment state changes. Example from the documentation: `https://yourcallbackurl.com/callback?trackId=9900&success=1&status=2&orderId=1`.

| Parameter | Meaning |
| --- | --- |
| `success` | `1` when the transaction succeeded, otherwise `0`. |
| `trackId` | The tracking id of the payment session (from `request`). |
| `orderId` | The `orderId` sent with `request`, when one was sent. |
| `status` | The payment status; values in the status table below. |

The documentation says that the shop must call `verify` to finish the payment session of a successful payment. The callback parameters are not signed: they are a hint, and only `verify` is authoritative.

### Status table (`status` of the callback, of `verify` and of `inquiry`)

| `status` | Meaning |
| --- | --- |
| -1 | Waiting for payment. |
| -2 | Internal error. |
| 1 | Paid, verified. |
| 2 | Paid, not verified. |
| 3 | Cancelled by the payer. |
| 4 | Invalid card number. |
| 5 | Insufficient balance. |
| 6 | Wrong PIN. |
| 7 | Too many requests. |
| 8 | Daily count limit of internet payments exceeded. |
| 9 | Daily amount limit of internet payments exceeded. |
| 10 | Invalid card issuer. |
| 11 | Switch error. |
| 12 | Card not reachable. |
| 15 | Refunded. |
| 16 | Refund in progress. |
| 18 | Reversed. |
| 21 | Invalid merchant. |

A callback with `success=1` normally carries `status=2` (paid, not verified). `status=1` means that the transaction is already verified, for example when the payer reloads the callback URL after the shop verified it (an inference: the Zibal documentation does not describe this case). It is a paid payment, not a failure (ruling R-17: the callback treats only `success !== "1"` as a gateway failure).

### Verify: `POST /v1/verify`

Body: `merchant`, `trackId` (int64). Response fields: `result`, `message`, `status`, `amount` (Rial), `paidAt`, `cardNumber` (masked), `refNumber`, `description`, `orderId`, `multiplexingInfos`. The documentation qualifies `paidAt`, `refNumber`, `description` and `orderId` with "when the payment succeeded"; it does not qualify `amount`. Its only response examples have `result: 100, status: 1` and an `amount`.

| `result` | Meaning |
| --- | --- |
| 100 | Verified successfully. |
| 102 | `merchant` not found. |
| 103 | `merchant` inactive. |
| 104 | `merchant` invalid. |
| 115 | The caller IP is not registered in the panel. |
| 201 | **Already verified.** |
| 202 | The order was not paid or the payment failed (see `status`). |
| 203 | `trackId` invalid. |

Facts that the implementation uses:

- **"Already verified" is `result` 201.** Confirmed by the official document. `apps/api` treats 100 and 201 as captured (spec U-4 step 3).
- **`amount` when `result` is 201: not documented.** The schema lists `amount` without a condition, but no example shows a 201 answer. A third-party SDK (iran-pay, `providers/zibal.rs`) reads `amount` for both 100 and 201: **unconfirmed** against the official document. The implementation counts 100 or 201 as captured only when a safe-integer `amount` is present; a captured answer without one throws `ZIBAL_CAPTURED_WITHOUT_AMOUNT` and the attempt stays `verifying` for the reconciler (ruling R-1).
- **`amount` when `result` is not 100 or 201: not documented.** The implementation reads it as optional (`amountInRial = null` when absent) and never throws for its absence on a failed verify (M-9).
- The Lazy verify table has an extra code `-1` ("another request for this transaction is being processed"). It does not apply to the standard method.

### Inquiry: `POST /v1/inquiry`

Body: `merchant`, `trackId`. Response: `result`, `message`, `status`, `amount`, `wage`, `createdAt`, `paidAt`, `verifiedAt`, `cardNumber`, `refNumber`, `orderId`, `description`, `multiplexingInfos`. `result` codes: 100 (report created), 102, 103, 104, 203. Inquiry reads the state and changes nothing. The shop does not call it today; the reconciler repairs with `verify`, which is idempotent through code 201.

### Capture and unverified payments

- **Capture.** The documentation describes `verify` as the call that confirms the payment and ends the payment session, and status `2` as "paid, not verified". It does not use the word "capture". The design treats an unverified payment as not settled to the shop. Not contradicted by the documentation.
- **Unverified payment, Lazy method:** the documentation states that a payment that is not verified within 20 minutes after it was paid is returned to the paying card.
- **Unverified payment, standard method (used by the shop): not documented.** The same paragraph adds that the other differences between Lazy and the standard method are in the parameters, which suggests the 20-minute window is specific to Lazy. No duration and no explicit automatic return is documented for the standard method. The return without an action by the shop (assumption (c) of P05-T1) is therefore **unconfirmed**, not contradicted. Until Zibal confirms it, customer-facing text says that the money returns automatically and names no duration (D-15); the operator confirms the standard-method rule with Zibal support before release 1.

### Assumptions checked for phase 05

| # | Assumption | Documentation |
| --- | --- | --- |
| (a) | The gateway settles the money only after `verify`. | Consistent: `verify` confirms the payment and ends the session; status 2 is "paid, not verified". Not stated in those words. |
| (b) | `verify` may be called again for a verified transaction and answers "already verified" with the amount. | Code confirmed: 201. The amount on 201 is not documented (see above). |
| (c) | An unverified payment returns to the payer without an action by the shop. | Stated for Lazy (20 minutes). Not documented for the standard method. |

None of the three is contradicted, so phase 05 continues (ruling R-1).

## 2. Verification sequence (spec U-4)

### Attempt statuses

`created`, `redirected`, `verifying`, `verified`, `failed`, `expired`, `cancelled`, `rejected`. New attempt fields: `rejectionReason` (`order-expired`, `order-cancelled`, `order-already-paid`, `amount-mismatch`, `session-expired`) and `verifyingUntil`. `duplicate` is not a status: step 2 makes a second verified capture unreachable, and the defensive branch covers the rest.

### Sequence

One function `completeGatewayPayment` in `apps/api` runs steps 1 to 4. The callback route and the reconciler call it.

1. `apps/api` calls the CMS operation `payments.prepareVerification` with the provider and the gateway reference (Zibal `trackId`). An unknown provider answers `NOT_FOUND`.
2. The CMS, in one transaction, locks the order row and then the attempt row, decides on the locked values (`decidePrepare`, first match wins), and answers one of:
   - `already-recorded` with the earlier result, when the attempt is `verified`, `failed` or `rejected` (with its stored reason). A payer who reloads the callback URL sees the same result page.
   - `in-progress`, when the attempt is `verifying` and its lease (`verifyingUntil`) is still live.
   - `verify`, when the attempt is `verifying` with an expired lease (the earlier worker stopped; the lease is taken over), or when the attempt is `redirected`, the order is `pending-payment`, no other attempt of the order is `verifying` or `verified`, the attempt amount equals the order `finalAmount`, and the attempt is not past `expiresAt`. The attempt becomes `verifying` with `verifyingUntil = now + 2 minutes`.
   - `reject` with one reason code: attempt `cancelled` → `order-expired` when the order is `expired` (the expiry closes open attempts), otherwise `order-cancelled` (ruling R-24); attempt `expired` or `created` → `session-expired`; for a `redirected` attempt: order `expired` → `order-expired`, order `cancelled` → `order-cancelled`, order `paid`, `processing`, `shipped` or `delivered` → `order-already-paid`, another attempt `verifying` or `verified` → `order-already-paid`, unequal amounts → `amount-mismatch`, past `expiresAt` → `session-expired`. The CMS sets the attempt to `rejected` with `rejectionReason` in the same transaction and writes an `order-events` row `payment-rejected` (`actorType: "service"`, `metadata: { attemptId, reason }`). `apps/api` never calls the gateway for a rejected attempt. The `payment.rejected` outbox event, with its contract and projector mapping, arrives in phase 08 (ruling R-16).
3. On `verify`, `apps/api` calls the gateway `verify`. `result` 100 and 201 with a safe-integer `amount` count as captured. If the gateway call or step 4 throws after step 2 answered `verify`, `apps/api` logs `error` with event `payment.verification.record_failed` and reports `pending`; the reconciler finishes the attempt when its lease expires.
4. `apps/api` calls `payments.recordVerification`. It is idempotent on the gateway reference: the duplicate lookup runs first and runs again after the order and attempt locks, so a concurrent second call gets the stored result (ruling R-13).
   - Success: the attempt becomes `verified`, the payment `paid` (with `paidAmount` and `paidAt`), and the order moves `pending-payment → paid` through `applyOrderTransition` with the `system` actor, which writes the `order-events` row and emits `order.lifecycle.transitioned` after commit. A `payment.verified` outbox row is written. The status is never written directly.
   - A captured amount that differs from the attempt amount is an incident (phase 06, ruling R-21): the verification row is stored with `outcome: "succeeded"`, the attempt becomes `rejected` with `rejectionReason: "amount-mismatch"`, the order does not move, the captured amount is added to `paidAmount`, a refund of the captured amount opens with cause `verification-incident`, the incident log is written, and the call answers `failed`. A replay answers `failed` too, because a stored verification counts as `succeeded` only while its attempt is `verified`. An uncaptured result with a different amount still answers `CONFLICT`.
   - Failure (not captured): the attempt becomes `failed`, the payment stays `pending`, and a `payment.verified` outbox row with `succeeded: false` is written.
5. A callback that reports failure (`success !== "1"`) calls `payments.recordGatewayFailure`, and the attempt becomes `failed` (PAY-6). The rate limiter of the callback runs before this branch and before the completer; a limited request redirects with `outcome=error` and makes no CMS call (ruling R-18).

### Invariants

- An order that has a `verifying` attempt is never expired and never cancelled. The expiry job skips it without a log; cancel answers `CONFLICT`; the customer sees neither `cancel` nor `pay`.
- `createAttempt` expires the earlier open (`created`, `redirected`) attempts of the order. One order has at most one open attempt. A replayed idempotency key returns its attempt only while it is `created` or `redirected`; an order with a `verifying` attempt answers `CONFLICT` (ruling R-15).
- A reconciler in `apps/api` runs every 60 seconds. It asks the CMS for attempts that are `verifying` past their lease (`payments.listStaleVerifications`) and runs steps 3 and 4 for each. The gateway `verify` is idempotent (code 201), so a crash between step 3 and step 4 is repaired. The CMS lease keeps two API replicas off the same attempt. The gateway is called only from `apps/api`.
- Defensive branch in `recordVerification`: if the order is not payable in spite of these invariants, the capture is still recorded and the refund is opened. `paidAmount` is cumulative: the payment row is locked and the captured amount is added to it, and `paidAt` is set only when it is empty, so a second capture on an already-paid order never overwrites the first. The order transition runs first; only when it is applied does the payment become `paid`. When it is refused, the payment status is `paymentStatusAfterRefund(paidAmount, refundedAmount)` and a refund of the captured amount opens with cause `verification-incident` and reason «پرداخت برای سفارشی ثبت شد که قابل پرداخت نبود.». The branch writes no payment outbox event: the `refund.opened` row that `openRefund` writes in the same transaction carries the admin alert, and the customer is told by `refund-issued`. An `error` log with event `payment.verification.incident` (`orderId`, `paymentId`, `durationMs`) is written after commit.
- The public procedure `payments.verify` (`POST /payments/callback/{provider}`) is removed (M-1). The only verification entries are the provider callback route and the reconciler, and no remaining path takes a provider from client input (PAY-8).
- The result page validates its query parameters with Zod and shows each reason code in plain words (PG-6). Its text names no refund duration (see "Capture and unverified payments").

## 3. Refunds (phase 06)

### Lifecycle

A refund (`payment-refunds`) belongs to one payment and starts `pending`. It ends `paid` (settled) or `rejected`; both are final. The refund money moves outside the gateway, by bank transfer to the destination the customer gives.

| Status | Meaning |
| --- | --- |
| `pending` | Opened. Its amount is reserved: `refundableAmount = paidAmount - refundedAmount - sum(pending refunds)`. |
| `paid` | An admin transferred the money. `providerReference` (the transfer reference) and `transferredAt` are stored, `refundedAmount` of the payment grows by the amount, and the payment status becomes `paymentStatusAfterRefund(paidAmount, refundedAmount)`: `paid`, `partially-refunded` or `refunded`. |
| `rejected` | An admin closed it without a transfer, with a `rejectionNote`. The amount is no longer reserved. |

A refund opens in the same transaction as its cause:

- Cause `order-cancelled`: a cancel of a `paid` or `processing` order (by the customer, while `commerce-policy.cancellation.customerCancelUntil` allows it, or by an admin through `orders.cancelByStaff`) cancels the order, restores stock and opens one refund of what is still refundable on the order's payment. Its reason is the cancel reason, or «لغو سفارش». An order with no payment, or with nothing left to refund, opens none and the cancel proceeds. With `customerCancelUntil: "pending-payment"` the customer cancel of a paid order answers `CONFLICT` and opens nothing.
- Cause `verification-incident`: a captured verification the order cannot take (section 2, defensive branch and amount mismatch).
- There is no manual refund (cause `other`) and no admin refund panel yet; admins settle and reject through the operations only.

Every opening writes an `order-events` row `refunded` (`metadata.stage: "opened"`) and a `refund.opened` outbox row; settling writes `stage: "settled"` and a `refund.settled` outbox row; rejecting writes `stage: "rejected"`. Milestone logs `payment.refund.opened`, `payment.refund.settled` and `payment.refund.rejected` carry `orderId`, `paymentId` and `refundId` only, after commit. No log carries an amount, a destination, a Sheba, a card number, a holder name or a request body.

Lock order: order, then attempt, then payment, then refund, in every writer.

### Who may do what

| Actor | May |
| --- | --- |
| Customer (through `apps/api`) | See the refunds of their own order on the order page, and submit a refund destination (`orders.submitRefundDestination`: Sheba preferred, or card number, with holder name) for a `pending` refund of their own order. A refund of another customer's order answers `FORBIDDEN`; a refund that is no longer pending answers `CONFLICT`. |
| Admin | Settle (`payments.settleRefund`, with a unique transfer reference and the transfer time) or reject (`payments.rejectRefund`, with a note) a `pending` refund. A settled or rejected refund answers `CONFLICT`. |
| Employee | Neither: settle and reject answer `FORBIDDEN` (403). An employee also cannot cancel a paid order (`orders.cancelByStaff` answers 403). |

The destination is cleared (Sheba, card number and holder name set to null) when the refund is settled and when it is rejected, so no bank detail outlives the refund.

### Outbox

`refund.opened` and `refund.settled` rows are written `pending` and wait for phase 08, which maps them to customer notifications. Until then the notification projector ignores them and they count in the `outboxPending` backlog.

## 4. Custom-order payments (deposit and balance)

`payments.createAttempt` and the verification pipeline support two targets (`TargetPaymentKey`):

- `targetType: "order"` with `purpose: "full"` (gateway `orderId`: `<orderId>`).
- `targetType: "custom-order"` with `purpose: "deposit" | "balance"` (gateway `orderId`: `custom-order-<customOrderId>-<purpose>`).

### Eligibility and expiry (`payableCustomOrder`)

- **Deposit (`purpose: "deposit"`):** accepted only while `status === "awaiting-deposit"` and `depositDeadline > now`. The attempt `expiresAt` is `depositDeadline`. The amount due is `depositAmount`.
- **Balance (`purpose: "balance"`):** accepted only while `status === "awaiting-balance"`; a zero remaining balance is then refused as `nothing-to-pay`. The attempt `expiresAt` uses `StoreSettings.paymentTimeoutMinutes`.
- A running `verifying` attempt blocks new attempts (`payment-in-progress`), `expireCustomOrderDeposits`, and admin cancellation.

### Verification and incident handling

- `prepareVerification` maps the custom order's status and purpose to the prepare policy (`awaiting-deposit` + `deposit` and `awaiting-balance` + `balance` map to `pending-payment`; later statuses map to `paid`; `expired`/`cancelled` keep their cause). Rejected attempts record `deposit-rejected` or `balance-rejected` in `custom-order-events`.
- `recordVerification` transitions the custom order via `applyCustomOrderTransition` (`system` actor): `deposit` → `deposit-paid`, `balance` → `ready-to-ship`.
- A custom-order payment writes no `payment.verified` or `payment.rejected` outbox row (custom orders notify via `custom-order.deposit-paid` and `custom-order.balance-ready`).
- If a captured custom-order payment is refused by the lifecycle or fails amount matching, `paidAmount` is recorded, but `openIncidentRefund` opens no `payment-refunds` row (`null`): custom-order refunds are handled outside the site.

### Result redirect query (`paymentResultQuery`)

The API → web `/payment/result` 303 redirect includes `outcome` (and `reason` when present) plus the target query:

- Order: `target=order&orderId=<id>`
- Custom order: `target=custom-order&customOrderId=<id>&purpose=<deposit|balance>`

