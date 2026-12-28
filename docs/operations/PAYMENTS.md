# Payments

This file records the contract of the Zibal payment gateway as its documentation states it, and how the shop takes payments on `@nexload-sdk/payment` (sections 2 to 5). Section 1 is the gateway; sections 2 to 5 describe the system as built.

## 1. Zibal gateway contract

### Source

- Official API reference: <https://help.zibal.ir/ipg/>. The page renders the OpenAPI 3.1.1 document <https://api.zibal.ir/static/helpdocs/ipg.json> ("Zibal IPG API", version `1.0.0`). Read on 2026-12-04.
- Every fact below comes from that document unless it is marked **unconfirmed**. A fact marked **not documented** is absent from the document; the code must not rely on it.
- Server: `https://gateway.zibal.ir`. The shop uses the standard method: `POST /v1/request`, `GET /start/{trackId}`, `POST /v1/verify`, `POST /v1/inquiry` (adapter: `apps/api/src/modules/payments/zibal/zibal.adapter.ts`). The Lazy method (`POST /request/lazy`, `POST /verify`) is not used.
- Test merchant: `merchant: "zibal"` exercises every service without a contract. The adapter sends it for every payment method in `sandbox` mode, whatever merchant is stored. A `live` method whose merchant is `zibal` is refused when a payment starts (`TEST_CREDENTIALS_IN_LIVE`, from `zibalDescriptor.testCredentials` in `packages/contracts/src/modules/payments/zibal.constants.ts`).
- Amounts are integers in Rial on every endpoint. The request amount must be at least 1,000 Rial (`result` 105); the global ceiling is 4,000,000,000 Rial (`result` 113). The shop stores Toman; the adapter converts to Rial once, in `request`, and refuses an amount outside 1,000 to 4,000,000,000 Rial before calling Zibal (`ZIBAL_AMOUNT_OUT_OF_RANGE`).

### Request: `POST /v1/request`

Body: `merchant`, `amount` (Rial), `callbackUrl` (required; its domain must match the website registered for the gateway; at most 5,000 characters), optional `orderId`, `description`, `mobile` and others. Response: `trackId` (int64), `result`, `message`. `result` 100 means the session was created; every other code is a refusal (102-118, 140, 141: merchant, amount, callback URL, IP and multiplexing errors). The adapter sends `merchant`, `amount`, `callbackUrl` and `orderId` (the attempt id), and throws `ZIBAL_REQUEST_<result>` for a refusal.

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

The documentation says that the shop must call `verify` to finish the payment session of a successful payment. The callback parameters are not signed: they are a hint, and only `verify` is authoritative. The adapter reads `trackId`, `success` and `status` from the query string (and from a form body when Zibal posts) and turns them into a hint only: `success=1` is `success`, `status=3` is `cancelled`, anything else is `failed`.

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

A callback with `success=1` normally carries `status=2` (paid, not verified). `status=1` means that the transaction is already verified, for example when the payer reloads the callback URL after the shop verified it (an inference: the Zibal documentation does not describe this case). It is a paid payment, not a failure: the adapter reads `success=1` as a success hint, and a `verify` answer of 201 counts as captured.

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

Facts that the adapter uses (`apps/api/src/modules/payments/zibal/_zibal-result.util.ts`, `interpretZibalVerify`):

- **"Already verified" is `result` 201.** Confirmed by the official document. The adapter treats 100 as `paid` and 201 as `already-verified`; both count as captured.
- **`amount` when `result` is 201: not documented.** The schema lists `amount` without a condition, but no example shows a 201 answer. A third-party SDK (iran-pay, `providers/zibal.rs`) reads `amount` for both 100 and 201: **unconfirmed** against the official document. The adapter counts 100 or 201 as captured only when `amount` is a safe integer of at least 1; an answer without one is `retryable`, never `paid` and never a mismatch.
- `result` 202 (not paid) is read by `status`: 3 is `cancelled`, -1 is `pending`, any other status is a final `failed` with code `ZIBAL_STATUS_<status>`.
- Any other `result` (102, 103, 104, 115, 203 and any code Zibal adds) throws `ZIBAL_VERIFY_<result>`. A thrown error is not a final answer: see "Refused verify" in section 2.
- The Lazy verify table has an extra code `-1` ("another request for this transaction is being processed"). It does not apply to the standard method.

### Inquiry: `POST /v1/inquiry`

Body: `merchant`, `trackId`. Response: `result`, `message`, `status`, `amount`, `wage`, `createdAt`, `paidAt`, `verifiedAt`, `cardNumber`, `refNumber`, `orderId`, `description`, `multiplexingInfos`. `result` codes: 100 (report created), 102, 103, 104, 203. Inquiry reads the state and changes nothing. The payment worker asks it for attempts that did not finish (the descriptor declares `capabilities: { inquiry: true }`). The adapter requires `result` 100 (otherwise it throws `ZIBAL_INQUIRY_<result>`) and a `status`: 1 is `already-verified` (with the amount rule above), 2 runs `verify`, and every other status maps as for `verify` (3 cancelled, -1 pending, else failed).

### Capture and unverified payments

- **Capture.** The documentation describes `verify` as the call that confirms the payment and ends the payment session, and status `2` as "paid, not verified". It does not use the word "capture". The shop treats an unverified payment as not settled. Not contradicted by the documentation.
- **Unverified payment, Lazy method:** the documentation states that a payment that is not verified within 20 minutes after it was paid is returned to the paying card.
- **Unverified payment, standard method (used by the shop): not documented.** The same paragraph adds that the other differences between Lazy and the standard method are in the parameters, which suggests the 20-minute window is specific to Lazy. No duration and no explicit automatic return is documented for the standard method. The return without an action by the shop (assumption (c) below) is therefore **unconfirmed**, not contradicted. Until Zibal confirms it, customer-facing text says that the money returns automatically and names no duration; the operator confirms the standard-method rule with Zibal support before release 1. The descriptor records a 20-minute `verifyDeadlineMs` and a 60-second `reconcileAfterMs` for Zibal (`zibal.constants.ts`).

### Assumptions checked

| # | Assumption | Documentation |
| --- | --- | --- |
| (a) | The gateway settles the money only after `verify`. | Consistent: `verify` confirms the payment and ends the session; status 2 is "paid, not verified". Not stated in those words. |
| (b) | `verify` may be called again for a verified transaction and answers "already verified" with the amount. | Code confirmed: 201. The amount on 201 is not documented (see above); without it the adapter answers `retryable`. |
| (c) | An unverified payment returns to the payer without an action by the shop. | Stated for Lazy (20 minutes). Not documented for the standard method. |

None of the three is contradicted.

## 2. Payment flow

### Who owns what

`apps/cms` owns payment state through `paymentPlugin` (`apps/cms/src/modules/payments/payment-plugin.config.ts`): the SDK collections `payment-methods`, `payment-invoices`, `payment-attempts`, `payment-verifications`, `payment-refunds`, `payment-tasks` and `payment-events`, plus the shop's `payments`, `order-refunds` and `payment-settlements`. `apps/api` owns every call to the gateway: it runs `createPaymentServer` (`apps/api/src/modules/payments/server.service.ts`) with the Zibal adapter and talks to the CMS through the SDK's `paymentContract` operations, authenticated with `PAYMENT_SERVICE_TOKEN`. The CMS makes no outbound payment call. Gateway credentials are sealed with the CMS public key and opened only by the API (`docs/operations/SMS.md` section 9 lists the shared seal variables). Card-to-card is off. Invoices carry Toman (`IRT`); only the Zibal adapter converts to Rial.

The API registers the Zibal adapter in every environment and the SDK `mockAdapter()` only when `NODE_ENV` is not `production` (`_gateway-adapters.util.ts`). The mock method type stays in the CMS schema in every environment, because it is part of the `payment-methods.type` enum; in production a mock method cannot take a payment, because starting it finds no adapter.

### Starting a payment

1. The storefront calls `POST /payments/attempts` on the API (`createAttempt`, `packages/contracts/src/modules/payments/api.contract.ts`) with an idempotency key and the target: an order (`targetType: "order"`, `orderId`) or a custom order (`targetType: "custom-order"`, `customOrderId`, `purpose`).
2. The API calls the CMS operation `payments.resolveInvoice` with the session's customer id. The CMS locks the target and refuses with `FORBIDDEN` (not the customer's), `NOT_FOUND`, or `CONFLICT` with a reason: `not-payable` (order not `pending-payment` or past `paymentDeadline`; deposit not `awaiting-deposit` or past `depositDeadline`; balance not `awaiting-balance`), `payment-in-progress` (an attempt of the target is `verifying` inside its verify window, below, or its invoice is already `paid`) or `nothing-to-pay` (nothing due). Otherwise it creates the open invoice for what the target owes now, or reuses the open one that still matches the amount and deadline, or cancels a stale open one and creates a new one (`apps/cms/src/shared/lib/target-invoice.service.ts`).
3. The API lists the invoice's methods and takes the available `zibal` one; without one the answer is `CONFLICT`. It starts the attempt with the payable amount it listed as `expectedPayable`. Zibal's `request` returns a `trackId`; the browser is sent to `https://gateway.zibal.ir/start/<trackId>`.
4. SDK refusals map to API errors (`_attempt-refusal.util.ts`): `NOT_OWNER` is `FORBIDDEN`; `INVOICE_NOT_OPEN`, `INVOICE_EXPIRED`, `METHOD_UNAVAILABLE`, `PRICE_CHANGED`, `IDEMPOTENCY_CONFLICT`, `REVIEW_PENDING`, `INVALID_TRANSITION` and `ATTEMPT_NOT_FOUND` are `CONFLICT`. A gateway or configuration failure passes through unchanged.

### The callback and the result page

Zibal returns the browser to `<PAYMENT_CALLBACK_URL>/<attemptId>` with GET or POST. The API route path is the path of `PAYMENT_CALLBACK_URL` plus `/<attemptId>` (1 to 12 digits), derived at startup by `callbackPathPattern` (`apps/api/src/modules/payments/_route-path.util.ts`), so changing the variable moves the route; the shipped default is `/rpc/payments/callback/zibal`. The route is unauthenticated. Before the payment server runs, the API checks the attempt id and a rate limit (60 requests per minute per client); a malformed id or a limited request answers `303` to the web result page with `outcome=error` and makes no CMS call.

The payment server then checks the callback's `trackId` against the stored one, calls the adapter's `verify` once, records the result in the CMS, and answers `303` to `PAYMENT_RESULT_URL` with `attemptId` and `status` (`paid`, `failed`, `cancelled`, `pending` or `error`). The result route's path is the path of `PAYMENT_RESULT_URL` (default `/rpc/payments/result`).

The result route (`apps/api/src/modules/payments/result.endpoint.ts`) validates `attemptId` and `status`, applies a second rate limit (60 per minute per client), and shows a target only to the logged-in owner: it needs a valid session cookie and asks the CMS `payments.describeAttempt`, which answers `NOT_FOUND` for an unknown attempt and for another customer's attempt alike. Without a session, with another customer's attempt, or when the CMS cannot describe the attempt, the page gets `outcome=error` and no target. The route then answers `303`, `cache-control: no-store`, to the web `/payment/result` page (`_result-mapping.util.ts`):

| SDK `status` | CMS settlement of the attempt | `outcome` |
| --- | --- | --- |
| `paid` | none yet (the shop has not booked it) | `pending` |
| `paid` | `paid` | `succeeded` |
| `paid` | `mismatch` | `rejected`, `reason=amount-mismatch` |
| `paid` | `late` | `rejected`, `reason` = why the target could not take it |
| `failed`, `cancelled`, `pending` | any | the same word |
| `error` | any | `error` |

The query also carries the target: `target=order&orderId=<id>`, or `target=custom-order&customOrderId=<id>&purpose=<deposit|balance>`. Rejection reasons: `order-expired`, `order-cancelled`, `order-already-paid`, `amount-mismatch`, `session-expired`. The page's text names no refund duration.

The address of the page is open to anybody, so the page does not trust `outcome=succeeded`. It reads the order of the signed-in customer (`apps/web/src/modules/checkout/_payment-confirmation.service.server.ts`) and shows the success only when the shop has booked the money: `paidAt` of an order, `depositPaid` or `balancePaid` of a custom order. Those are written in the same transaction as the `paid` settlement. An unpaid order, or one that cannot be read, is shown as `pending`; a signed-out visitor or another customer's order as `error`. The other outcomes are shown as they come.

### Verification and the worker

`verify` is called in the callback request, and again by the payment worker. The worker (`paymentServer.worker()`, started in `apps/api/src/index.ts`; one per deployment) runs a pass every `intervalMs`; `apps/api/src/index.ts` passes none, so the SDK default applies: the smallest `reconcileAfterMs` of the registered adapters, floored at 30 seconds (`zibalDescriptor` declares 60 seconds, so 60 seconds, and a `verifyDeadlineMs` of 20 minutes that the Zibal adapter does not use, because it has `inquiry`). It takes attempts in `redirected` or `verifying` that have not changed for that long, and asks the adapter's `inquiry`. A final answer is recorded; a thrown error, a timeout, a `pending` answer, or a success without an amount leaves the attempt `verifying` and the next pass asks again. The SDK also expires attempts left `created` for more than 30 minutes (the plugin default `attemptTtlMs`).

**Refused verify.** When Zibal answers `verify` with a result code the adapter does not recognise as a payment outcome (102, 103, 104, 115, 203, ...), the adapter throws and the callback records the attempt as retryable. The attempt stays `verifying`; it does not fail at once. The worker closes it later, when `inquiry` returns a final status.

A `verifying` attempt blocks the target from closing: an order or custom order cannot be cancelled or expired while one of its invoices has a `verifying` attempt (the lifecycle refuses with `payment-in-progress`, and the expiry jobs skip it), and `resolveInvoice` refuses a new payment. The order expiry job (`expirePendingOrders`, every minute) also skips an order whose invoice the SDK already marked `paid`, so an order is not expired between the SDK capture and the shop's handler (`apps/cms/src/modules/orders/expiry.job.ts`).

**Abandoned attempts.** A `verifying` attempt blocks only inside its verify window: its method type's `verifyDeadlineMs` plus 5 minutes, counted from the attempt's `createdAt` (`apps/cms/src/shared/lib/target-invoice-state.service.ts`). For Zibal that is 25 minutes. A method type the CMS no longer registers gets the largest registered deadline. The bound exists because Zibal's `inquiry` answers status -1 (`pending`) for a trackId nobody paid, and the SDK never ends such an attempt (SDK gap G-P10): a customer who leaves the gateway page would otherwise lock the order, and its reserved stock, for good. The 5 minutes let a payment made in the last second of Zibal's window be verified by the callback or the next worker pass. After the window the order or custom order can expire or be cancelled, and `resolveInvoice` lets the customer start a new attempt. The old attempt stays `verifying` in the SDK and the worker keeps asking `inquiry`. If Zibal later reports it paid, the SDK still settles it: on a cancelled or already-paid invoice it writes `onInvoicePaidLate`, and the shop books a `late` incident (below), with a refund for an order.

**Alerts.** Two SDK error logs need an alert, because no shop event follows them:

- `payment.verification.amount_mismatched`: the provider verified an amount different from the attempt's payable amount. When the attempt had already ended, no event reaches the shop (SDK gap G-P9), so nothing is booked or refunded; the admin opens the refund by hand.
- `payment.attempt.unresolved`: the attempt is still unresolved more than 24 hours past its verify deadline. With Zibal this is usually an abandoned attempt (G-P10); the admin checks the trackId with Zibal.

### Events and the settlement ledger

The SDK writes an event for each state change and delivers it after commit, at least once. The shop registers three handlers (`event-settlement.service.ts`, passed to `createShopPaymentPlugin({ events })` in `payload.config.ts`): `onInvoicePaid`, `onInvoicePaidLate` and `onAttemptFailed`. The SDK task `payment-redispatch-events` re-dispatches an event that is still undispatched after 60 seconds; the shop schedules it every minute on the queue `commerce-payments`. A handler that throws leaves the payment state intact and the event is dispatched again.

Each handler runs in one transaction. It locks the target (order or custom order), then books the attempt in `payment-settlements` (`kind`: `paid`, `late` or `mismatch`; the unique `attempt` column turns a replay into a no-op), then writes what follows. Lock order: target, then payment, then refund.

| Event | What the shop does |
| --- | --- |
| `onInvoicePaid`, whole-Toman amount | Order: `applyOrderTransition` to `paid` with the `system` actor; custom order: `deposit-paid` for a deposit, `ready-to-ship` for a balance. When the move is applied: the amount is added to `paidAmount` (`paidAt` is set once, by the first capture), the payment becomes `paid`, an order writes a `payment.verified` outbox row (`succeeded: true`), and the transition milestone is logged after commit. |
| `onInvoicePaid` and the target refuses the move (expired, cancelled, already paid) | The settlement is re-booked `late`; the capture is booked as an incident (below). |
| `onInvoicePaidLate` | A verified payment arrived after the invoice was no longer open, including a second capture for an invoice already `paid` (two tabs). Booked as a `late` incident. |
| Either of the two, with an amount that is not a whole Toman | A Rial amount that is not a multiple of 10 cannot equal a Toman invoice: booked as a `mismatch` incident, rounded up to the next Toman so the refund never returns less than the customer paid. |
| `onAttemptFailed` with `AMOUNT_MISMATCH` | The SDK refused a capture whose verified amount differs from the payable one. The verified amount is read from the newest failed `payment-verifications` row; booked as a `mismatch` incident. With no amount recorded, nothing is booked as captured. |
| `onAttemptFailed`, any other code | Moves no money. An order writes a `payment.verified` outbox row with `succeeded: false`, which sends no SMS. |

An **incident** (`_incident.service.ts`) adds the captured amount to `paidAmount` and:

- for an order, opens a refund of the captured amount with cause `verification-incident` and reason «پرداخت برای سفارشی ثبت شد که قابل پرداخت نبود.», and, for a `late` capture, writes a `payment.rejected` outbox row so the customer is told why (SMS `payment-not-accepted`);
- for a custom order, opens no refund: custom-order refunds are handled outside the site;
- logs `payment.verification.incident` at `error` after commit, with ids and the settlement kind and no amount.

The same customer paying an order twice therefore produces one `paid` settlement and one `late` incident with its own refund: `paidAmount` grows once per capture and the order moves to `paid` once.

The shop does not use the SDK's provider refund action: it is hidden on invoices, because Zibal cannot refund through the provider (`REFUND_NOT_SUPPORTED`) and a provider refund would bypass the shop's ledger (section 3).

## 3. Refunds

### Lifecycle

A refund (`order-refunds`) belongs to one payment and starts `pending`, except the refund of a return, which is written `paid` at once. It ends `paid` (settled) or `rejected`; both are final. The refund money moves outside the gateway, by bank transfer to the destination the customer gives.

| Status | Meaning |
| --- | --- |
| `pending` | Opened. Its amount is reserved: `refundableAmount = paidAmount - refundedAmount - sum(pending refunds)`. |
| `paid` | An admin transferred the money. `providerReference` (the transfer reference) and `transferredAt` are stored, `refundedAmount` of the payment grows by the amount, and the payment status becomes `paymentStatusAfterRefund(paidAmount, refundedAmount)`: `paid`, `partially-refunded` or `refunded`. |
| `rejected` | An admin closed it without a transfer, with a `rejectionNote`. The amount is no longer reserved. |

A refund opens in the same transaction as its cause:

- Cause `order-cancelled`: a cancel of a `paid` or `processing` order (by the customer, while `commerce-policy.cancellation.customerCancelUntil` allows it, or by an admin through `orders.cancelByStaff`) cancels the order, restores stock and opens one refund of what is still refundable on the order's payment. Its reason is the cancel reason, or «لغو سفارش». An order with no payment, or with nothing left to refund, opens none and the cancel proceeds. With `customerCancelUntil: "pending-payment"` the customer cancel of a paid order answers `CONFLICT` and opens nothing.
- Cause `verification-incident`: a captured payment the order cannot take: it arrived late, was a second capture, or had the wrong amount (section 2, "Events and the settlement ledger"). A non-whole-Toman capture is refunded rounded up.
- Cause `return`: when an admin closes an approved return (`returns.close`), they may record a transfer they already made: amount, transfer reference and date. The row is written `paid` at once (`recordTransferredRefund`, `apps/cms/src/modules/refunds/settlement.service.ts`), in the transaction that closes the return. Nothing is `pending`, and nobody is asked for a bank account. An amount above the refundable amount, or a reference that another refund has, answers `CONFLICT` and closes nothing. Approving or closing a return without these fields moves no money.
- There is no other manual refund: no operation opens a refund with the cause `other`, and nobody can create a row of `order-refunds` in the panel.

An admin settles or rejects a pending refund in the card «بازگشت وجه» on the order page (`apps/cms/src/admin/order-actions/_refund-card.comp.tsx`), which calls the two operations below. The list `order-refunds` shows every refund and links to its order.

The panel accepts a transfer date from the day of the order (for a return, the day of the request) to today (`apps/cms/src/shared/lib/settlement-check.util.ts`). The operations do not check it.

Every opening writes an `order-events` row `refunded` (`metadata.stage: "opened"`) and a `refund.opened` outbox row; settling, and recording the refund of a return, writes `stage: "settled"` and a `refund.settled` outbox row; rejecting writes `stage: "rejected"`. Milestone logs `payment.refund.opened`, `payment.refund.settled` and `payment.refund.rejected` carry `orderId`, `paymentId` and `refundId` only, after commit. No log carries an amount, a destination, a Sheba, a card number, a holder name or a request body.

Lock order: the order (the target), then the payment, then the refund, in every writer.

### Who may do what

| Actor | May |
| --- | --- |
| Customer (through `apps/api`) | See the refunds of their own order on the order page, the paid ones also on the receipt, and submit a refund destination (`orders.submitRefundDestination`: Sheba preferred, or card number, with holder name) for a `pending` refund of their own order. A refund of another customer's order answers `FORBIDDEN`; a refund that is no longer pending answers `CONFLICT`. |
| Admin | Settle (`payments.settleRefund`, with a unique transfer reference and the transfer time) or reject (`payments.rejectRefund`, with a note) a `pending` refund. A settled or rejected refund answers `CONFLICT`. Record the refund of a return while closing it (`returns.close`). |
| Employee | Neither: settle and reject answer `FORBIDDEN` (403). An employee also cannot cancel a paid order (`orders.cancelByStaff` answers 403) or decide on a return. The invoice an employee prints does show the amount and date of the paid refunds. |

The destination is cleared (Sheba, card number and holder name set to null) when the refund is settled and when it is rejected, so no bank detail outlives the refund.

### Outbox

`refund.opened` and `refund.settled` rows are written `pending`. The notification projector maps `refund.opened` to the admin alert `admin-refund-required` and `refund.settled` to the customer message `refund-issued` (`apps/cms/src/modules/notifications/message-plan.util.ts`). Until the projector claims a row it counts in the `outboxPending` backlog.

## 4. Custom-order payments (deposit and balance)

The same flow serves two targets (`invoiceRefOf`, `apps/cms/src/shared/lib/target-invoice-state.service.ts`):

- `targetType: "order"` with `purpose: "full"` (invoice ref type `order`).
- `targetType: "custom-order"` with `purpose: "deposit" | "balance"` (invoice ref types `custom-order-deposit` and `custom-order-balance`; one custom order has both).

### Eligibility and expiry

- **Deposit:** accepted only while the custom order is `awaiting-deposit` and `depositDeadline` is in the future. The invoice expires at `depositDeadline`. The amount due is `depositAmount`.
- **Balance:** accepted only while the custom order is `awaiting-balance`. The invoice has no deadline. The amount due is the balance after the captured deposit; a zero or negative balance answers `CONFLICT` with reason `nothing-to-pay`. A stale open balance invoice is cancelled and replaced when the balance changes.
- A `verifying` attempt on either invoice blocks new payments and closing the custom order (section 2).

### Settlement

A captured deposit moves the custom order to `deposit-paid`; a captured balance moves it to `ready-to-ship`, both through `applyCustomOrderTransition` with the `system` actor. A custom-order payment writes no `payment.verified` or `payment.rejected` outbox row: custom orders notify through `custom-order.deposit-paid` and `custom-order.balance-ready`. When the lifecycle refuses the move or the amount does not match, `paidAmount` is recorded and no `order-refunds` row opens: custom-order refunds are handled outside the site. This includes a late capture (`onInvoicePaidLate`, for example a second deposit from another tab): it is added to `paidAmount` with no automatic refund row, so ops refunds it by hand. A second deposit capture also lowers the computed balance, because the balance is the order total minus every captured deposit.

### Result redirect query

The API to web `/payment/result` redirect (section 2) carries `outcome`, `reason` when present, and the target query:

- Order: `target=order&orderId=<id>`
- Custom order: `target=custom-order&customOrderId=<id>&purpose=<deposit|balance>`

## 5. Operator setup

The project is not in production. Any deployed database from before the SDK adoption must be dropped and recreated: the migrations were rebuilt as one baseline, `apps/cms/src/migrations/20261227_162407_baseline.ts` (see `docs/operations/V2-RELEASE.md`). No data is carried over, so no gateway merchant survives.

1. Generate the seal key pair and set `NEXLOAD_SEAL_PUBLIC_KEY` on the CMS and `NEXLOAD_SEAL_PRIVATE_KEY` on the API only (`docs/operations/SMS.md` section 12, step 1). SMS and payment share the pair.
2. Set `PAYMENT_SERVICE_TOKEN` to the same random value (at least 32 characters) on the CMS and the API.
3. Set `PAYMENT_CALLBACK_URL` and `PAYMENT_RESULT_URL` on the API. Both must be URLs; in production both are required (the API refuses to start, and `docker-compose.prod.yml` refuses to run, without them), and the localhost defaults apply only outside production. The callback URL is the public address Zibal returns the browser to; its domain must match the website registered with Zibal. The API serves the routes at the paths of these two URLs (section 2).
4. In the admin panel create a payment method in `payment-methods`: type `zibal`, mode `live`, and the merchant id as credentials (sealed in the browser). Activate it. Keep its adjustment (`adjustmentPercent`) at 0 unless you mean to charge a different amount: the SDK charges the adjusted payable amount, and the shop books that payable amount as captured. For a test environment use mode `sandbox`; the adapter then sends the Zibal test merchant `zibal`. A `live` method with the merchant `zibal` is refused when a payment starts.
5. Make a small payment and watch the attempt reach `paid`, the `payment-settlements` row (`kind: paid`), and the order move to `paid`.
6. Confirm the standard-method return of unverified payments with Zibal support (section 1) before release 1.
