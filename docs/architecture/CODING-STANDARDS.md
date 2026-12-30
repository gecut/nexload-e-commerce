# Coding standards

These rules apply to every workspace. The agent contract is [AGENTS.md](../../AGENTS.md). Which SDK package is adopted where is in [NEXLOAD-SDK-ADOPTION.md](./NEXLOAD-SDK-ADOPTION.md).

File roles, file names, module layout, helpers and exports follow the `nexload-way` skill (`.claude/skills/nexload-way/`); this file does not restate them. One role is added here: `.feature.client.ts` in `apps/web`, the functionality of a page without its look ([STOREFRONT-FEATURES.md](./STOREFRONT-FEATURES.md)); `scripts/check-doctrine-names.mjs` knows it.

`pnpm check-nexload-adoption` enforces the rules marked **checked**.

## Branching: ts-pattern

`ts-pattern` 5.9.2 is a dependency of `packages/contracts`, `packages/schema`, `apps/api`, `apps/cms` and `apps/web`. Load the `ts-pattern` skill before you write or review branching over unions.

- Use `match(value).with(...).exhaustive()` for discriminated unions, enum-like string unions, order/payment/cart status values and Payload `blockType` values.
- `.exhaustive()` is the default. Use `.otherwise()` only when the input is open, and write a comment that says why the input is open.
- Use `P.union`, `P.string` and `P.select()` instead of nested `if` statements over the same value.
- Use `isMatching(pattern)` for a type guard at a trust boundary only after Zod has parsed the input. ts-pattern does not replace Zod.
- Do not use `match` for a single boolean `if`.

Closed unions use `match().exhaustive()`. ESLint forbids `SwitchStatement` in all six workspaces.

All six workspaces also load `doctrineConfig` from `@nexload-sdk/eslint-config/doctrine` (no default exports outside framework mounts, file roles, import boundaries). The rules turned off per workspace, and why, are listed in `NEXLOAD-SDK-ADOPTION.md`.

## Zod at trust boundaries

- Parse every untrusted input with a Zod schema before use: HTTP bodies, RPC input, provider responses, environment variables, URL state.
- Canonical field schemas live in `packages/schema`. Transport and operation schemas live in `packages/contracts`. Do not define a second schema for the same field in an app.
- A CMS operation handler returns the parsed output type of its contract. When a Payload document carries JSON, parse it with the contract schema (example: `pricingSnapshotSchema.parse` in `apps/cms/src/modules/orders/order.mapper.ts`).
- Environment variables are read only in `apps/api/src/shared/lib/env.constants.ts`, `apps/cms/src/shared/lib/env.constants.ts`, `apps/web/src/shared/lib/env.constants.server.ts` and `apps/web/src/shared/lib/_env.constants.client.ts` (`NEXT_PUBLIC_*` only), through `createEnv` from `@t3-oss/env-core` or `@t3-oss/env-nextjs`. The two exceptions are variables of Next.js itself: `NEXT_PHASE` and `NEXT_RUNTIME`. An import of `@nexload-sdk/env` is an error (**checked**).

## Logging

- Load the `logger` skill before you add, change or review a log call, a `catch` block, a job or an outbound call.
- Never use `console.*` in app or package source (**checked**; hard error). ESLint forbids `console.*` in all six workspaces.
- Apps do not import `@nexload-sdk/logger`. They use `@repo/observability`:
  - `configureServiceLogger(service)` runs once per runtime: `apps/api/src/index.ts`, and the `register` function in `apps/cms/src/instrumentation.ts` and `apps/web/src/instrumentation.ts`.
  - `createServiceLogger(service, component)` returns a child logger. Each app wraps it in its `logging.service.ts` module (`apps/web` splits it into `logging.service.server.ts` and `logging.service.client.ts`).
- Each log carries stable `service`, `component` and `event` fields. An answer that the contract foresees (no stock, a changed price, a rate limit) is one `warn` line with its code; a wrong input is `debug`; `error` is for what nobody expected. Never log authorization values, cookies, OTPs, passwords, phone numbers, email addresses, request bodies or provider payloads. See [HEALTH-AND-INVALIDATION.md](../operations/HEALTH-AND-INVALIDATION.md).

## Persian helpers

- The owner of Persian digit, text, mobile, postal code, national code, money, Jalali date and bank helpers is `@nexload-sdk/persian` (adopted).
- Do not add a new Persian or Arabic digit table (**checked**; hard error).
- Reuse `normalizeIranianMobile` and `postalCodeField` in `packages/schema/src/modules/fields/semantic-fields.util.ts`, and the formatters in `apps/web/src/shared/lib/format.util.ts`. In `apps/web`, ESLint allows `Intl` and `toLocale*` calls only in `src/shared/lib/format.util.ts`.
- Store canonical values (Latin digits, `+989XXXXXXXXX` mobile numbers, ISO dates). Convert to Persian digits and Jalali dates only at presentation boundaries.

## Money helpers

- The canonical currency is the Iranian Toman (IRT), stored as a non-negative safe integer. See [CURRENCY-AND-PRICING.md](./CURRENCY-AND-PRICING.md).
- Define a money field with `canonicalMoney` from `packages/schema/src/modules/fields/canonical-money.util.ts`. It wraps `moneyField` from `@nexload-sdk/payload-fields` with `currency: "IRT"`.
- Format a price in the storefront with `formatMoney` from `apps/web/src/shared/lib/format.util.ts`.
- Rial exists only at the payment boundary: `apps/api/src/modules/payments/zibal/zibal.adapter.ts` converts the amount for the gateway, and `capturedToman` in `apps/cms/src/modules/payments/_settlement.service.ts` converts a verified amount back.
- `quoteVariantPricing` in `packages/schema/src/modules/catalog/product-pricing.service.ts` decides every catalog price. Do not compare a sale or a tier with a price anywhere else; the one exception is its SQL twin in `apps/cms/src/modules/catalog/_variant-offers.service.ts`.

## Cache invalidation

- `apps/cms` never calls `revalidatePath` or `revalidateTag` (**checked**). It sends cache tags through the revalidator in `apps/cms/src/modules/integration/revalidation.adapter.ts` (`@nexload-sdk/payload-revalidate`).
- Build every cache tag from `CACHE_TAGS` in `packages/contracts/src/modules/cache/tags.constants.ts`, in the CMS rules (`apps/cms/src/modules/integration/cache-tags.util.ts`) and in the Web `cacheTag()` calls. One tag stands for one reason why a page can change; who sends and who carries each is in [STOREFRONT-PERFORMANCE.md](./STOREFRONT-PERFORMANCE.md).
- `apps/web/src/app/api/revalidate/route.ts` (mount of `apps/web/src/modules/content/revalidate.endpoint.server.ts`) is the only receiver. It uses `createRevalidateHandler` from `@nexload-sdk/payload-revalidate/next`.
