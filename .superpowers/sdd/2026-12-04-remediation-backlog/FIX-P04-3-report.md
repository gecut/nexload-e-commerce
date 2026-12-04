# FIX-P04-3 report

Status: DONE_WITH_CONCERNS. Base a707e805e580af24ee2d1f09ff5cd4f425b53d49.

## Built
- `apps/cms/src/modules/catalog/stock-errors.ts` (pure, env-free): `STOCK_ERROR_CODES` tuple, `StockError` (message = code), `classifyStockError` (exhaustive `match` on code), `stockOperationError(errors, error)` (the one mapper; non-stock errors returned unchanged). `stock.ts` throws `StockError` and re-exports codes/class/type.
- `order.operations.ts` and `payment.operations.ts` catch blocks use `throw stockOperationError(errors, error)` instead of the pasted message compare. `classifyCheckoutError` delegates stock errors to `classifyStockError`; `INSUFFICIENT_STOCK` removed from `CHECKOUT_CONFLICT_CODES`; checkout throws `StockError`.
- Checkout finders: `findOrderByIdempotencyKey`, `findOrderBySourceCart` over a private `findCustomerOrderWhere(req, customerId, Where)`; ternary removed. Orders-module `findCustomerOrder` untouched.
- Logging via new `writeCmsEvent(level, fields, msg)` in `lib/logging.ts` (primitive-only fields; IDs, codes, counts):
  - `order.expiry.refused` warn {orderId, reason} (expireOrder lifecycle refusal)
  - `order.placement.replayed` info {orderId, outcome: "idempotent-replay"} (isUniqueViolation fallback)
  - `cart.merge.items_skipped` info, counts per reason via new `countSkippedByReason` (no titles), logged after commit
  - `order.lifecycle.transitioned` success {orderId, from, to, actorKind}, after commit, in `runTransition` and `expireOrder`. `applyOrderTransition` now also returns `from`.

## Logger Decision flow notes
- Milestone: skill table says business milestone -> `success`, domain state transition is a boundary, so it belongs here. Brief said `info`; used `success` per the skill.
- Expiry refusal: used `warn` (handled degradation that repeats every minute while the order stays a candidate); brief allowed info or warn.
- Logs are after commit (not inside the transaction) so a rollback never leaves a false milestone.

## TDD
RED: `bun test src/modules/catalog/stock-errors.test.ts` -> `Cannot find module './stock-errors'`, 0 pass 1 fail. Also `bun test src/modules/carts/cart-merge.test.ts` -> `Export named 'countSkippedByReason' not found`.
GREEN: stock-errors + cart-merge + checkout-errors tests: 27 pass 0 fail.
Full: `bun test` in apps/cms with TEST_DATABASE_URL=DATABASE_URL=nexload_commerce_test: 193 pass 0 fail (20 files). check-types clean, eslint --max-warnings 0 clean on touched files.

## Files
apps/cms/src: jobs/order-expiry.task.ts, lib/logging.ts, modules/carts/{cart-merge.ts,cart-merge.test.ts,cart.operations.ts}, modules/catalog/{stock.ts,stock-errors.ts,stock-errors.test.ts}, modules/checkout/{checkout-errors.ts,checkout-errors.test.ts,checkout.operations.ts}, modules/orders/{order-transitions.ts,order.operations.ts}, modules/payments/payment.operations.ts.

## Concerns
- `writeCmsEvent` bypasses the observability `safeLogFields` allowlist (it would drop `orderId`); safety is by primitive-only field type and call-site discipline.
- Order/payment catch now also maps `INSUFFICIENT_STOCK` to CONFLICT (unreachable there today: release paths only add stock).
- No direct unit test asserts the emitted log lines (no log-capture seam); verified by integration test output.

## Fix round 1
Base 4cf865b3ee2eef1a5cf20d0d359270740763c8d8.

Finding 1 (writeCmsEvent bypassed `safeLogFields`) fixed, finding was right.
- `packages/observability/src/index.ts`: added `actorKind`, `from`, `inactive`, `orderId`, `outOfStock`, `quantityReduced`, `reason`, `to`, `unpublished` to `SAFE_KEY_SET`. None match `SENSITIVE_KEY_PATTERN`.
- `apps/cms/src/lib/logging.ts` `writeCmsEvent`: fields now go through `safeLogFields`, and are spread BEFORE `component`/`service`/`traceId`, so a caller cannot overwrite them. Doc comment updated. The earlier concern (bypass) is closed.
- New test in `packages/observability/src/index.test.ts`: `safeLogFields` keeps the event keys and drops `email`, `phone`, `title`.
- Manual check: `writeCmsEvent("success", {orderId, from, to, actorKind, email, service: "evil"})` prints orderId/from/to/actorKind, drops `email`, `service` stays `cms`.

Tests (all green):
- `cd packages/observability && bun test` -> 6 pass 0 fail; `pnpm check-types` clean; eslint --max-warnings 0 clean on touched files.
- `cd apps/cms && TEST_DATABASE_URL=DATABASE_URL=<.env url with db nexload_commerce_test> bun test` -> 193 pass 0 fail (20 files); `pnpm check-types` clean; eslint clean on `src/lib/logging.ts`.
