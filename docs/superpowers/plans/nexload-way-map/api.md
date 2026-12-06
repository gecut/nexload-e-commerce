# nexload-way map: `apps/api`

Scope: `git ls-files apps/api/src` = 33 files (measured 2026-12-06). All paths below are relative to `apps/api/src/` unless they start with `apps/`, `docs/` or `scripts/`.

Workspace files outside `src/` (`.env.example`, `.gitignore`, `Dockerfile`, `README.md`, `eslint.config.mjs`, `package.json`, `tsconfig.json`) do not change. `Dockerfile` and `package.json` build `src/index.ts`; that path stays.

Layout decisions:

- `src/lib/` and `src/middleware/` hold code that two or more domain modules use today (the procedure builders, the session, cookies, rate limiting, the CMS client, logging, env). They go to `shared/lib/` (ladder rung 3). Files only `shared/lib/` itself uses take the `_` prefix.
- `src/middleware/` goes to `shared/lib/`, not to `modules/rate-limit/`. Consumers: the procedure builders (`shared/lib`), the auth, inquiries and orders routers, and the Zibal callback (`modules/payments`). Four modules use it, and it has no router of its own.
- The health files have one consumer (`src/index.ts`), so they become the `modules/health/` module.
- `rpc.ts` splits into one `<what>.router.ts` per domain module, plus the composition mount `routes/rpc.ts`.
- Imports in modules use `@/shared/lib` and `@/modules/<m>` (alias `@/*` → `./src/*` is in `apps/api/tsconfig.json`). Files inside `shared/lib/` import siblings directly (`./session.util`), never the `./index` door, to avoid cycles.

## Moves

| current path | new path | role | exported symbols old → new | notes |
| --- | --- | --- | --- | --- |
| `index.ts` | — | exempt (`index.ts`) | none | Entry point stays (`Dockerfile`, `package.json` build it). Imports change: `./lib/env` → `./shared/lib` (`apiEnv`, `logApiError`, `withApiRequestLogging`); `./lib/health-routes` and `./lib/healthcheck` → `./modules/health` (`createApiHealthRouteHandlers`, `apiHealthCheck`, `registerApiServerHealthMetrics`); `./modules/payments/*` → `./modules/payments` (`startVerificationReconciler`, `handleZibalCallback`); `./rpc` → `./routes/rpc` (`rpcHandler`). The default import `healthCheck` becomes the named `apiHealthCheck` (2 uses: `manager:`, `setShutdownState`). |
| `lib/cms-error-codes.ts` | `shared/lib/_cms-error.constants.ts` | constants | `cmsMappedErrorCodes`, `apiOwnedErrorCodes` → unchanged | Only consumer: `shared/lib/procedure.service.ts` (`cmsErrors` middleware). The doc comment names `cms-error-codes.test.ts`: change it to `_cms-error.constants.test.ts`. |
| `lib/cms-error-codes.test.ts` | `shared/lib/_cms-error.constants.test.ts` | constants (test) | none | Import `./_cms-error.constants`. |
| `lib/cms.ts` | `shared/lib/cms.adapter.ts` | adapter | `cms` → unchanged | CMS HTTP client. Consumers: every router, `modules/auth/login.service.ts`, payments files. `routes/rpc.test.ts` mocks this file: `mock.module("../shared/lib/cms.adapter", …)`. |
| `lib/env-secret.ts` | `shared/lib/_secret.util.ts` | util | `DEVELOPMENT_SECRET`, `enforceSecrets`, `secretSchema` → unchanged | Only consumer: `shared/lib/env.constants.ts`. Edit its own header comment, lines 1–2: line 2 `// Tests for all three live in apps/api/src/lib/env-secret.test.ts.` → `// Tests for all three live in apps/api/src/shared/lib/_secret.util.test.ts.`; line 1 names the cms and web copies, whose new paths come from the cms and web maps. Comments in `apps/cms/src/lib/env-secret.ts` and `apps/web/src/shared/lib/env-secret.server.ts` name this path: see Shared-file edits. |
| `lib/env-secret.test.ts` | `shared/lib/_secret.util.test.ts` | util (test) | none | Import `./_secret.util`. |
| `lib/env.ts` | `shared/lib/env.constants.ts` | constants (unclear, see `## Unclear role`) | `apiEnv` → unchanged | Fixed path in `scripts/check-nexload-adoption.mjs:71` and in docs: see Shared-file edits. Imports `./_secret.util`, `./session-cookie.util`, `./_trusted-proxy.constants`. |
| `lib/health-routes.ts` | `modules/health/probe.router.ts` | router | `createApiHealthRouteHandlers` → unchanged | Builds the Bun HTTP route table `/health*`. Imports `withApiRequestLogging` from `@/shared/lib`. 219 lines. |
| `lib/health-routes.test.ts` | `modules/health/probe.router.test.ts` | router (test) | none | Import `./probe.router`. |
| `lib/healthcheck.ts` | `modules/health/manager.service.ts` | service | `default healthCheck` → `apiHealthCheck` (named); `registerApiServerHealthMetrics` → unchanged | Default export removed (see `## Default exports`). Imports `apiEnv` from `@/shared/lib`. Check name strings (`cms.readiness`, service `api`) unchanged. |
| `lib/logging.test.ts` | `shared/lib/logging.service.test.ts` | service (test) | none | Import `./logging.service`. |
| `lib/logging.ts` | `shared/lib/logging.service.ts` | service | `currentTraceId`, `currentLogger`, `traceIdFromHeaders`, `withApiRequestLogging`, `withApiJobLogging`, `logApiTrace`, `logApiError` → unchanged | Holds `AsyncLocalStorage` request state, so `util` (pure) does not fit. Log event names unchanged. |
| `lib/session-cookie-writer.ts` | `shared/lib/cookie-writer.util.ts` | util | `CookieTarget`, `writeCookie`, `clearLegacyCookie`, `clearCookie` → unchanged | Consumers: `shared/lib/procedure.service.ts`, `modules/auth/login.service.ts`, `modules/auth/session.router.ts`. Imports `./env.constants`, `./session-cookie.util`. |
| `lib/session-cookies.test.ts` | `shared/lib/session-cookie.util.test.ts` | util (test) | none | Import `./session-cookie.util`. |
| `lib/session-cookies.ts` | `shared/lib/session-cookie.util.ts` | util | `SESSION_COOKIE`, `GUEST_COOKIE`, `LEGACY_SESSION_COOKIE`, `LEGACY_GUEST_COOKIE`, `SESSION_MAX_AGE_SECONDS`, `GUEST_MAX_AGE_SECONDS`, `sessionCookieDomainSchema`, `readSessionToken`, `readGuestId`, `CookieAttributes`, `setCookieHeader`, `clearCookieHeader` → unchanged | Cookie name strings unchanged. Named by `docs/architecture/decisions/2026-12-session-cookies.md:16` and by a comment in `apps/web/src/shared/lib/session-cookies.ts:3`. |
| `lib/session.test.ts` | `shared/lib/session.util.test.ts` | util (test) | none | Import `./session.util`. |
| `lib/session.ts` | `shared/lib/session.util.ts` | util | `Session`, `signSession`, `verifySession`, `customerAssertionHeaders`, `CartOwner`, `cartOwnerInput`, `anonymousAssertionHeaders`, `cartOwnerAssertionHeaders` → unchanged | JWT policy strings (`nexload-commerce-web`, `nexload-commerce-api`) unchanged. Consumers: procedures, auth, carts routers, `routes/rpc.test.ts`. |
| `lib/trusted-proxy-headers.ts` | `shared/lib/_trusted-proxy.constants.ts` | constants | `TRUSTED_PROXY_HEADERS`, `TrustedProxyHeader` → unchanged | Consumers: `shared/lib/env.constants.ts`, `shared/lib/rate-limit.service.ts` only. |
| `middleware/phone-rate-key.ts` | `shared/lib/phone-rate-key.util.ts` | util | `phoneRateKey` → unchanged | Consumers: `modules/auth/session.router.ts`, `modules/inquiries/inquiry.router.ts`. |
| `middleware/rate-limit.test.ts` | `shared/lib/rate-limit.service.test.ts` | service (test) | none | Import `./rate-limit.service`. |
| `middleware/rate-limit.ts` | `shared/lib/rate-limit.service.ts` | service | `consumeRateLimit`, `rateLimitBucketCount`, `clientIdentity` → unchanged | Holds the in-memory bucket `Map`, so `util` (pure) does not fit. Import `./_trusted-proxy.constants`. Rate-limit key strings in the routers unchanged. |
| `modules/payments/complete-gateway-payment.test.ts` | `modules/payments/_gateway-completion.service.test.ts` | service (test) | none | Import `./_gateway-completion.service`. |
| `modules/payments/complete-gateway-payment.ts` | `modules/payments/_gateway-completion.service.ts` | service | `PaymentResult`, `GatewayPaymentDeps`, `createGatewayPaymentCompleter`, `completeZibalPayment` → unchanged | Module-private: only `verification.job.ts` and `zibal-callback.endpoint.ts` use it. Imports `cms`, `logApiError` from `@/shared/lib`; `./_zibal.adapter`; `./_rial.util`. |
| `modules/payments/providers/zibal.test.ts` | `modules/payments/_zibal.adapter.test.ts` | adapter (test) | none | Import `./_zibal.adapter`. |
| `modules/payments/providers/zibal.ts` | `modules/payments/_zibal.adapter.ts` | adapter | `createZibalPayment`, `interpretZibalVerify`, `verifyZibalPayment` → unchanged | `providers/` folder removed (flattened). Imports `apiEnv`, `logApiError`, `logApiTrace` from `@/shared/lib`. Consumers: `payment.router.ts`, `_gateway-completion.service.ts`. |
| `modules/payments/rial.test.ts` | `modules/payments/_rial.util.test.ts` | util (test) | none | Import `./_rial.util`. |
| `modules/payments/rial.ts` | `modules/payments/_rial.util.ts` | util | `tomanToRial`, `rialToToman` → unchanged | Consumers: `payment.router.ts`, `_gateway-completion.service.ts`. Named in `CODING-STANDARDS.md:47`, `NEXLOAD-SDK-ADOPTION.md:36`, `PROJECT-KNOWLEDGE-BASE.md:44`. |
| `modules/payments/verification-reconciler.test.ts` | `modules/payments/verification.job.test.ts` | job (test) | none | Imports `./verification.job` and `type PaymentResult` from `./_gateway-completion.service`. |
| `modules/payments/verification-reconciler.ts` | `modules/payments/verification.job.ts` | job | `reconcileOnce`, `startVerificationReconciler` → unchanged | Consumer: `src/index.ts` through `modules/payments/index.ts`. |
| `modules/payments/zibal-callback.test.ts` | `modules/payments/zibal-callback.endpoint.test.ts` | endpoint (test) | none | Import `./zibal-callback.endpoint`. |
| `modules/payments/zibal-callback.ts` | `modules/payments/zibal-callback.endpoint.ts` | endpoint | `ZibalCallbackDeps`, `createZibalCallbackHandler`, `handleZibalCallback` → unchanged | Serves `GET /rpc/payments/callback/zibal` (dispatched in `src/index.ts`; path unchanged). Imports `cms`, `apiEnv`, `logApiError`, `logApiTrace`, `clientIdentity`, `consumeRateLimit` from `@/shared/lib`. |
| `rpc.test.ts` | `routes/rpc.test.ts` | exempt dir (`routes/`) | none | Moves beside the mount it tests (`rpcHandler`). Update: `mock.module("../shared/lib/cms.adapter", …)`; `await import("./rpc")` stays; static imports `signSession` from `../shared/lib/session.util` and the cookie names from `../shared/lib/session-cookie.util` (import the files directly, not the `@/shared/lib` door: the door loads `cms.adapter` before `mock.module` runs). Task 4.1 adds its test `root router exposes the same procedure paths` to this file; that is why there is no separate `(new)` row for `routes/rpc.test.ts`. |
| `rpc.ts` | `routes/rpc.ts` | exempt dir (`routes/`) | `rpcHandler` → unchanged | Becomes the composition mount after the split (see `## Splits`). Keeps `rpcHandler` (`OpenAPIHandler` + plugins, CORS config byte-identical) and builds the root router from each module `index.ts`. |
| (new) | `shared/lib/index.ts` | exempt (`index.ts`, door) | re-exports only symbols used outside `shared/lib/` | Door for rung-3 code. Must not re-export `_` files. See `## Splits` for the export list. |
| (new) | `shared/lib/procedure.service.ts` | service (unclear, see `## Unclear role`) | `base` → `apiBase`; `publicProcedures`, `protectedProcedures`, `cartProcedures` → unchanged (now exported); `identityOf` → `requestClientIdentity`; `customerHeaders` → `customerCmsOptions`; `cartHeaders` → `cartCmsOptions` | From `rpc.ts` lines 57–202 except the context types (57–64), which go to `procedure.types.ts`. Was module-local; now exported, so names follow NM-05. Imports the context types with `import type { ApiBaseContext, ApiAuthContext, ApiCartContext } from "./procedure.types";`. |
| (new) | `shared/lib/procedure.types.ts` | types | `BaseContext` → `ApiBaseContext`; `AuthContext` → `ApiAuthContext`; `CartContext` → `ApiCartContext` (all now exported) | From `rpc.ts` lines 57–64. Types only. Needs `import type { RequestHeadersPluginContext, ResponseHeadersPluginContext } from "@orpc/server/plugins";` and `import type { CartOwner, Session } from "./session.util";`. Consumers: `procedure.service.ts`, `modules/auth/login.service.ts` (`ApiBaseContext`: `syncGuestCartOnLogin`, `setCustomerSession`, `logInCustomer`), `modules/customers/customer.router.ts` (`ApiAuthContext`: `saveProfileName`). |
| (new) | `modules/auth/index.ts` | exempt (`index.ts`, door) | `authRouter`, `setCustomerSession` | `setCustomerSession` is used by `modules/customers/customer.router.ts`. |
| (new) | `modules/auth/session.router.ts` | router | `authRouter` (new) | Procedures `auth.*` (7). From `rpc.ts` lines 302–460. |
| (new) | `modules/auth/login.service.ts` | service | `logIn` → `logInCustomer`; `setCustomerSession` (now exported) | From `rpc.ts` lines 204–280. `syncGuestCartOnLogin`, `skippedCartItemsOutput` stay local. Log strings `cart.merge` / `auth.mergeGuestCart` unchanged. Signatures use `ApiBaseContext`: `import type { ApiBaseContext, Session } from "@/shared/lib";`. |
| (new) | `modules/carts/index.ts` | exempt (`index.ts`, door) | `cartRouter` | |
| (new) | `modules/carts/cart.router.ts` | router | `cartRouter` (new) | Procedures `cart.*` (5). From `rpc.ts` lines 461–484. |
| (new) | `modules/catalog/index.ts` | exempt (`index.ts`, door) | `catalogRouter` | |
| (new) | `modules/catalog/product.router.ts` | router | `catalogRouter` (new) | Procedures `catalog.*` (2). From `rpc.ts` lines 485–488. |
| (new) | `modules/checkout/index.ts` | exempt (`index.ts`, door) | `checkoutRouter` | |
| (new) | `modules/checkout/placement.router.ts` | router | `checkoutRouter` (new) | Procedures `checkout.*` (2). From `rpc.ts` lines 489–496. `<what>` avoids repeating the folder and avoids a second `order.router.ts`. |
| (new) | `modules/content/index.ts` | exempt (`index.ts`, door) | `contentRouter` | |
| (new) | `modules/content/article.router.ts` | router | `contentRouter` (new) | Procedures `content.*` (2). From `rpc.ts` lines 497–500. |
| (new) | `modules/customers/index.ts` | exempt (`index.ts`, door) | `customerRouter` | |
| (new) | `modules/customers/customer.router.ts` | router | `customerRouter` (new) | Procedures `customers.*` (7). From `rpc.ts` lines 501–527, plus `saveProfileName` (lines 282–299) as a local unit above the router. Imports `setCustomerSession` from `@/modules/auth`. `saveProfileName(context: ApiAuthContext, …)` uses `import type { ApiAuthContext } from "@/shared/lib";`. |
| (new) | `modules/inquiries/index.ts` | exempt (`index.ts`, door) | `inquiryRouter` | |
| (new) | `modules/inquiries/inquiry.router.ts` | router | `inquiryRouter` (new) | Procedures `inquiries.*` (2). From `rpc.ts` lines 528–555. |
| (new) | `modules/notifications/index.ts` | exempt (`index.ts`, door) | `notificationRouter` | |
| (new) | `modules/notifications/notification.router.ts` | router | `notificationRouter` (new) | Procedures `notifications.*` (4). From `rpc.ts` lines 556–569. |
| (new) | `modules/orders/index.ts` | exempt (`index.ts`, door) | `orderRouter` | |
| (new) | `modules/orders/order.router.ts` | router | `orderRouter` (new) | Procedures `orders.*` (4). From `rpc.ts` lines 570–593. |
| (new) | `modules/payments/index.ts` | exempt (`index.ts`, door) | `paymentRouter`, `handleZibalCallback`, `startVerificationReconciler` | Exports no `_` file. |
| (new) | `modules/payments/payment.router.ts` | router | `paymentRouter` (new) | Procedures `payments.*` (1). From `rpc.ts` lines 594–626. Imports `./_rial.util`, `./_zibal.adapter`. The gateway URL string `https://gateway.zibal.ir/start/` unchanged. |
| (new) | `modules/reviews/index.ts` | exempt (`index.ts`, door) | `reviewRouter` | |
| (new) | `modules/reviews/review.router.ts` | router | `reviewRouter` (new) | Procedures `reviews.*` (2). From `rpc.ts` lines 627–638. |
| (new) | `modules/wishlists/index.ts` | exempt (`index.ts`, door) | `wishlistRouter` | Module is plural (entity); the contract key stays `wishlist`. |
| (new) | `modules/wishlists/wishlist.router.ts` | router | `wishlistRouter` (new) | Procedures `wishlist.*` (2). From `rpc.ts` lines 639–646. |
| (new) | `modules/health/index.ts` | exempt (`index.ts`, door) | `createApiHealthRouteHandlers`, `apiHealthCheck`, `registerApiServerHealthMetrics` | |

Row counts: 33 rows for existing files (= `git ls-files apps/api/src | wc -l`), plus 29 `(new)` rows (61 new paths in total). Renamed or moved: 32. Unchanged: 1 (`index.ts`).

NM-05 check (app-unique exported symbols): the new names `ApiBaseContext`, `ApiAuthContext`, `ApiCartContext`, `apiBase`, `requestClientIdentity`, `customerCmsOptions`, `cartCmsOptions`, `logInCustomer`, `apiHealthCheck` and the 12 `<x>Router` names do not clash with any current `apps/api` export (`rg "export (const|function|type) <name>" apps/api/src` returns nothing for each). `cms` is short but already app-unique; it stays because `routes/rpc.test.ts` mocks the key `cms`.

## Module and folder renames

D4 (web) and D5 (cms) do not apply to `apps/api`.

| old dir | new dir |
| --- | --- |
| `src/lib/` | `src/shared/lib/` (except `health-routes*`, `healthcheck.ts` → `src/modules/health/`) |
| `src/middleware/` | `src/shared/lib/` |
| `src/modules/payments/providers/` | `src/modules/payments/` (flattened; folder removed) |
| `src/rpc.ts`, `src/rpc.test.ts` | `src/routes/` |
| (new) | `src/modules/auth/`, `src/modules/carts/`, `src/modules/catalog/`, `src/modules/checkout/`, `src/modules/content/`, `src/modules/customers/`, `src/modules/health/`, `src/modules/inquiries/`, `src/modules/notifications/`, `src/modules/orders/`, `src/modules/reviews/`, `src/modules/wishlists/` |

## Unclear role

| path | why no role fits | proposed role and path |
| --- | --- | --- |
| `lib/env.ts` | It validates `process.env` with `createEnv` + Zod and exports the parsed config object `apiEnv`. No `env` or `config` role exists. `schema` would claim a Zod schema export, but the export is the parsed value. The same question exists for `apps/cms/src/lib/env.ts` and `apps/web/src/shared/lib/env.server.ts`; decide once for all three. | `shared/lib/env.constants.ts` (role `constants`: the export is a load-time constant). Alternative: add an `env` role to `roles.md` → `shared/lib/api.env.ts`. Either way, update `scripts/check-nexload-adoption.mjs:71` and the docs in Shared-file edits. |
| `shared/lib/procedure.service.ts` (from `rpc.ts` lines 57–202) | oRPC middleware and procedure builders (`requestLogging`, `cmsErrors`, `authenticated`, `cartSession`, `apiBase`, `publicProcedures`, …). No `middleware` role exists (`doctrine.mjs names` rejects `procedure.middleware.ts` with ST-07). `router` registers routes; these files only build the procedures the routers use. | `shared/lib/procedure.service.ts` (role `service`). Alternative: add a `middleware` role to `roles.md` → `shared/lib/procedure.middleware.ts`. |

## Splits

Only one non-test file is over 250 lines: `src/rpc.ts`, 674 lines (measured). `src/rpc.test.ts` (565 lines) is a test and is not split.

CD-08 order: the largest local unit is the `router` object (lines 301–647, 347 lines). It splits by its top-level keys into one router per domain module. The next largest units are the procedure builders (lines 57–202, 146 lines) and the login helpers (lines 204–299). What remains (`rpcHandler`, lines 649–674) stays in the mount.

### Units of `src/rpc.ts`

| unit (rpc.ts lines) | new file | symbol |
| --- | --- | --- |
| `router.auth` (302–460, 159 lines) | `modules/auth/session.router.ts` | `authRouter` |
| `router.payments` (594–626) | `modules/payments/payment.router.ts` | `paymentRouter` |
| `router.inquiries` (528–555) | `modules/inquiries/inquiry.router.ts` | `inquiryRouter` |
| `router.customers` (501–527) + `saveProfileName` (282–299, local) | `modules/customers/customer.router.ts` | `customerRouter` |
| `router.cart` (461–484) | `modules/carts/cart.router.ts` | `cartRouter` |
| `router.orders` (570–593) | `modules/orders/order.router.ts` | `orderRouter` |
| `router.notifications` (556–569) | `modules/notifications/notification.router.ts` | `notificationRouter` |
| `router.reviews` (627–638) | `modules/reviews/review.router.ts` | `reviewRouter` |
| `router.checkout` (489–496) | `modules/checkout/placement.router.ts` | `checkoutRouter` |
| `router.wishlist` (639–646) | `modules/wishlists/wishlist.router.ts` | `wishlistRouter` |
| `router.catalog` (485–488) | `modules/catalog/product.router.ts` | `catalogRouter` |
| `router.content` (497–500) | `modules/content/article.router.ts` | `contentRouter` |
| types `BaseContext`, `AuthContext`, `CartContext` (57–64) | `shared/lib/procedure.types.ts` | `ApiBaseContext`, `ApiAuthContext`, `ApiCartContext` (exported, type-only) |
| `identityOf` (66–72), `resolveSession` (74–89), `base` (91), `requestLogging` (92–112), `cmsErrors` (113–128), `endRevokedSession` (129–146), `authenticated` (148–156), `cartSession` (158–190), procedure chains (192–194), `customerHeaders` / `cartHeaders` (196–202) | `shared/lib/procedure.service.ts` | `apiBase`, `publicProcedures`, `protectedProcedures`, `cartProcedures`, `requestClientIdentity`, `customerCmsOptions`, `cartCmsOptions` (exported); `resolveSession`, the middlewares and `endRevokedSession` stay file-local |
| `syncGuestCartOnLogin` (204–242), `skippedCartItemsOutput` (243–246), `setCustomerSession` (248–259), `logIn` (261–280) | `modules/auth/login.service.ts` | `logInCustomer`, `setCustomerSession` (exported); the other two stay local |
| `rpcHandler` (649–674) and the root `router` composition | `routes/rpc.ts` | `rpcHandler` |

Estimated sizes after the split (body + imports): `session.router.ts` ≈ 185, `procedure.service.ts` ≈ 185, `procedure.types.ts` ≈ 15, `login.service.ts` ≈ 100, `routes/rpc.ts` ≈ 75, every other router < 70. All under 250.

### Composition mount `routes/rpc.ts`

```ts
import { apiBase } from "@/shared/lib";
import { authRouter } from "@/modules/auth";
import { cartRouter } from "@/modules/carts";
// … one import per module door …

const router = apiBase.router({
  auth: authRouter,
  cart: cartRouter,
  catalog: catalogRouter,
  checkout: checkoutRouter,
  content: contentRouter,
  customers: customerRouter,
  inquiries: inquiryRouter,
  notifications: notificationRouter,
  orders: orderRouter,
  payments: paymentRouter,
  reviews: reviewRouter,
  wishlist: wishlistRouter,
});

export const rpcHandler = new OpenAPIHandler(router, { /* plugins: byte-identical to rpc.ts lines 650–673 */ });
```

- The root keys and their order are identical to `rpc.ts` and to `apiContract.router({...})` in `packages/contracts/src/api/index.ts:453–466`.
- Each module router is a plain object literal of the same `<builder>.<key>.<procedure>.handler(...)` calls, for example `export const cartRouter = { clear: cartProcedures.cart.clear.handler(...), … };`. `apiBase.router(...)` type-checks the whole tree against `apiContract`, so a missing or renamed procedure fails `pnpm check-types`.
- Every router imports `publicProcedures` / `protectedProcedures` / `cartProcedures` from the single `shared/lib/procedure.service.ts` instance. The middleware order (`requestLogging` → `cmsErrors` → `authenticated` | `cartSession`) is unchanged.

### `shared/lib/index.ts` exports

Re-export only symbols used outside `shared/lib/` today. `apps/api/tsconfig.json` sets `verbatimModuleSyntax`, so every type-only symbol is re-exported with `export type { … }`; all other lines are value exports `export { … } from "./<file>";`:

- `env.constants`: `apiEnv`.
- `cms.adapter`: `cms`.
- `logging.service`: `logApiError`, `logApiTrace`, `withApiRequestLogging`, `withApiJobLogging`.
- `session.util`: `export type { CartOwner, Session } from "./session.util";` and `export { anonymousAssertionHeaders, cartOwnerInput, customerAssertionHeaders, signSession } from "./session.util";`.
- `session-cookie.util`: `SESSION_COOKIE`, `LEGACY_SESSION_COOKIE`, `GUEST_COOKIE`, `LEGACY_GUEST_COOKIE`, `SESSION_MAX_AGE_SECONDS`, `readGuestId`.
- `cookie-writer.util`: `writeCookie`, `clearCookie`, `clearLegacyCookie`.
- `rate-limit.service`: `consumeRateLimit`, `clientIdentity`.
- `phone-rate-key.util`: `phoneRateKey`.
- `procedure.types`: `export type { ApiAuthContext, ApiBaseContext, ApiCartContext } from "./procedure.types";`.
- `procedure.service`: `apiBase`, `publicProcedures`, `protectedProcedures`, `cartProcedures`, `requestClientIdentity`, `customerCmsOptions`, `cartCmsOptions`.

Task 4.1 trims this list to what the moved code actually imports.

### Procedure tree, old → new router file (40 procedures)

Every dotted path, its HTTP route from `apiContract` and its builder are unchanged. Old file for every row: `src/rpc.ts`.

| procedure path | HTTP route | builder | rpc.ts lines | new router file | new router symbol |
| --- | --- | --- | --- | --- | --- |
| `auth.loginWithPassword` | `POST /auth/password/login` | public | 303–323 | `modules/auth/session.router.ts` | `authRouter` |
| `auth.me` | `GET /auth/me` | protected | 324–335 | `modules/auth/session.router.ts` | `authRouter` |
| `auth.requestOtp` | `POST /auth/otp/request` | public | 336–357 | `modules/auth/session.router.ts` | `authRouter` |
| `auth.requestPasswordReset` | `POST /auth/password/reset/request` | public | 358–379 | `modules/auth/session.router.ts` | `authRouter` |
| `auth.resetPassword` | `POST /auth/password/reset` | public | 380–409 | `modules/auth/session.router.ts` | `authRouter` |
| `auth.signOut` | `POST /auth/sign-out` | protected | 410–439 | `modules/auth/session.router.ts` | `authRouter` |
| `auth.verifyOtp` | `POST /auth/otp/verify` | public | 440–459 | `modules/auth/session.router.ts` | `authRouter` |
| `cart.clear` | `DELETE /cart` | cart | 462–464 | `modules/carts/cart.router.ts` | `cartRouter` |
| `cart.get` | `GET /cart` | cart | 465–467 | `modules/carts/cart.router.ts` | `cartRouter` |
| `cart.quote` | `POST /cart/quote` | cart | 468–473 | `modules/carts/cart.router.ts` | `cartRouter` |
| `cart.removeItem` | `DELETE /cart/items/{itemId}` | cart | 474–476 | `modules/carts/cart.router.ts` | `cartRouter` |
| `cart.setItem` | `PUT /cart/items/{variantId}` | cart | 477–483 | `modules/carts/cart.router.ts` | `cartRouter` |
| `catalog.detail` | `GET /catalog/products/{slug}` | public | 486 | `modules/catalog/product.router.ts` | `catalogRouter` |
| `catalog.listing` | `GET /catalog/products` | public | 487 | `modules/catalog/product.router.ts` | `catalogRouter` |
| `checkout.placeOrder` | `POST /checkout/orders` | protected | 490–492 | `modules/checkout/placement.router.ts` | `checkoutRouter` |
| `checkout.preview` | `POST /checkout/preview` | protected | 493–495 | `modules/checkout/placement.router.ts` | `checkoutRouter` |
| `content.getArticle` | `GET /content/articles/{slug}` | public | 498 | `modules/content/article.router.ts` | `contentRouter` |
| `content.listArticles` | `GET /content/articles` | public | 499 | `modules/content/article.router.ts` | `contentRouter` |
| `customers.completeProfile` | `POST /customers/profile` | protected | 502–504 | `modules/customers/customer.router.ts` | `customerRouter` |
| `customers.createAddress` | `POST /customers/addresses` | protected | 505–507 | `modules/customers/customer.router.ts` | `customerRouter` |
| `customers.listAddresses` | `GET /customers/addresses` | protected | 508–510 | `modules/customers/customer.router.ts` | `customerRouter` |
| `customers.removeAddress` | `DELETE /customers/addresses/{addressId}` | protected | 511–513 | `modules/customers/customer.router.ts` | `customerRouter` |
| `customers.setDefaultAddress` | `POST /customers/addresses/{addressId}/default` | protected | 514–516 | `modules/customers/customer.router.ts` | `customerRouter` |
| `customers.updateAddress` | `PATCH /customers/addresses/{addressId}` | protected | 517–523 | `modules/customers/customer.router.ts` | `customerRouter` |
| `customers.updateProfile` | `PATCH /customers/profile` | protected | 524–526 | `modules/customers/customer.router.ts` | `customerRouter` |
| `inquiries.submitContact` | `POST /inquiries/contact` | public | 529–541 | `modules/inquiries/inquiry.router.ts` | `inquiryRouter` |
| `inquiries.submitSupplierApplication` | `POST /inquiries/supplier` | public | 542–554 | `modules/inquiries/inquiry.router.ts` | `inquiryRouter` |
| `notifications.list` | `GET /notifications` | protected | 557–559 | `modules/notifications/notification.router.ts` | `notificationRouter` |
| `notifications.markAllRead` | `POST /notifications/read-all` | protected | 560–562 | `modules/notifications/notification.router.ts` | `notificationRouter` |
| `notifications.markRead` | `POST /notifications/{notificationId}/read` | protected | 563–565 | `modules/notifications/notification.router.ts` | `notificationRouter` |
| `notifications.unreadCount` | `GET /notifications/unread-count` | protected | 566–568 | `modules/notifications/notification.router.ts` | `notificationRouter` |
| `orders.cancel` | `POST /orders/{orderId}/cancel` | protected | 571–573 | `modules/orders/order.router.ts` | `orderRouter` |
| `orders.detail` | `GET /orders/{orderId}` | protected | 574–576 | `modules/orders/order.router.ts` | `orderRouter` |
| `orders.list` | `GET /orders` | protected | 577–579 | `modules/orders/order.router.ts` | `orderRouter` |
| `orders.submitRefundDestination` | `POST /orders/{orderId}/refunds/{refundId}/destination` | protected | 580–592 | `modules/orders/order.router.ts` | `orderRouter` |
| `payments.createAttempt` | `POST /payments/attempts` | protected | 595–625 | `modules/payments/payment.router.ts` | `paymentRouter` |
| `reviews.list` | `GET /products/{productId}/reviews` | public | 628 | `modules/reviews/review.router.ts` | `reviewRouter` |
| `reviews.submit` | `POST /products/{productId}/reviews` | protected | 629–637 | `modules/reviews/review.router.ts` | `reviewRouter` |
| `wishlist.list` | `GET /wishlist` | protected | 640–642 | `modules/wishlists/wishlist.router.ts` | `wishlistRouter` |
| `wishlist.toggle` | `PUT /wishlist/{productId}` | protected | 643–645 | `modules/wishlists/wishlist.router.ts` | `wishlistRouter` |

Count: auth 7, cart 5, catalog 2, checkout 2, content 2, customers 7, inquiries 2, notifications 4, orders 4, payments 1, reviews 2, wishlist 2 = 40. The non-oRPC route `GET /rpc/payments/callback/zibal` stays dispatched in `src/index.ts` to `handleZibalCallback` (now from `modules/payments`).

Strings that must stay byte-identical in the moved code: rate-limit keys (`password-login-client:`, `password-login:`, `otp-client:`, `otp:`, `password-reset-client:`, `password-reset:`, `password-reset-verify-client:`, `password-reset-verify:`, `otp-verify:`, `contact-client:`, `contact-inquiry:`, `supplier-client:`, `supplier-inquiry:`, `refund-destination:`) with their limits and windows; log events `api.procedure`, `auth.sign_out.revoke`, `cart.merge`; operations `auth.signOut`, `auth.mergeGuestCart`; component `rpc`; OTP purposes `login`, `set-password`; provider `zibal`.

## Default exports

| file | current | replacement |
| --- | --- | --- |
| `lib/healthcheck.ts` → `modules/health/manager.service.ts` | `const healthCheck = createHealthManager({...}); … export default healthCheck;` | `export const apiHealthCheck = createHealthManager({...});` (no default). `registerApiServerHealthMetrics` uses `apiHealthCheck`. `modules/health/index.ts` re-exports it; `src/index.ts` uses `import { apiHealthCheck, createApiHealthRouteHandlers, registerApiServerHealthMetrics } from "./modules/health";` and replaces both uses of `healthCheck`. |

No other `export default` exists in `apps/api/src` (`grep -rn "export default" apps/api/src`). `apps/api/eslint.config.mjs` keeps its default export (config file, allowed).

## Mounts

Not applicable: `apps/api` has no `app/` tree. The only mount is `routes/rpc.ts` (see `## Splits`). It composes the routers and owns `rpcHandler`; it holds no domain logic.

## Shared-file edits

`scripts/**`:

- `scripts/check-nexload-adoption.mjs:71`
  - before: `  ["apps/api/src/lib/env.ts", "@t3-oss/env-core"],`
  - after: `  ["apps/api/src/shared/lib/env.constants.ts", "@t3-oss/env-core"],` (path follows the D7 ruling on `env`).
- `scripts/check-doctrine-names.mjs`: no path edit. The integrate task appends `"apps/api"` to `enforcedWorkspaces` once api names are clean.

Root `package.json`, `AGENTS.md`: no api file path. No edit.

`docs/**` (path-only edits; `<env>` = the D7 path for `env.ts`):

- `docs/architecture/CODING-STANDARDS.md:24`: `` `apps/api/src/lib/env.ts` `` → `` `apps/api/src/shared/lib/<env>` ``.
- `docs/architecture/CODING-STANDARDS.md:47`: `` (`apps/api/src/modules/payments/rial.ts`, called from `apps/api/src/rpc.ts` and `apps/api/src/modules/payments/complete-gateway-payment.ts`) `` → `` (`apps/api/src/modules/payments/_rial.util.ts`, called from `apps/api/src/modules/payments/payment.router.ts` and `apps/api/src/modules/payments/_gateway-completion.service.ts`) ``.
- `docs/architecture/PROJECT-KNOWLEDGE-BASE.md:20`: `` `src/rpc.ts`, `src/modules` `` → `` `src/routes/rpc.ts`, `src/modules` ``.
- `docs/architecture/PROJECT-KNOWLEDGE-BASE.md:40`: `` `apps/*/src/**/healthcheck*.ts`, `health-routes*.ts` `` → for api, `` `apps/api/src/modules/health/manager.service.ts`, `apps/api/src/modules/health/probe.router.ts` ``. The cms and web lanes rename their health files too; merge the final glob with their maps.
- `docs/architecture/PROJECT-KNOWLEDGE-BASE.md:41`: `` `apps/api/src/lib/session.ts` `` → `` `apps/api/src/shared/lib/session.util.ts` ``.
- `docs/architecture/PROJECT-KNOWLEDGE-BASE.md:42`: `` `apps/api/src/lib/env.ts` `` → `` `apps/api/src/shared/lib/<env>` ``.
- `docs/architecture/PROJECT-KNOWLEDGE-BASE.md:44`: `` `apps/api/src/modules/payments/rial.ts` `` → `` `apps/api/src/modules/payments/_rial.util.ts` ``.
- `docs/architecture/NEXLOAD-SDK-ADOPTION.md:26`: `` `apps/api/src/lib/cms.ts` `` → `` `apps/api/src/shared/lib/cms.adapter.ts` ``.
- `docs/architecture/NEXLOAD-SDK-ADOPTION.md:36`: `` `apps/api/src/modules/payments/rial.ts` `` → `` `apps/api/src/modules/payments/_rial.util.ts` ``.
- `docs/architecture/NEXLOAD-SDK-ADOPTION.md:40`: `` `apps/api/src/lib/healthcheck.ts`, `apps/api/src/lib/health-routes.ts` `` → `` `apps/api/src/modules/health/manager.service.ts`, `apps/api/src/modules/health/probe.router.ts` ``.
- `docs/architecture/NEXLOAD-SDK-ADOPTION.md:44`: `` `apps/api/src/lib/healthcheck.ts` `` → `` `apps/api/src/modules/health/manager.service.ts` ``.
- `docs/architecture/NEXLOAD-SDK-ADOPTION.md:46`: `` `apps/api/src/lib/session.ts` `` → `` `apps/api/src/shared/lib/session.util.ts` ``.
- `docs/architecture/NEXLOAD-SDK-ADOPTION.md:48`: `` `apps/api/src/lib/env.ts` `` → `` `apps/api/src/shared/lib/<env>` ``.
- `docs/architecture/decisions/2026-12-jwt.md:9`: `` `apps/api/src/lib/session.ts` `` → `` `apps/api/src/shared/lib/session.util.ts` ``.
- `docs/architecture/decisions/2026-12-session-cookies.md:16`: `` `apps/api/src/lib/session-cookies.ts` `` → `` `apps/api/src/shared/lib/session-cookie.util.ts` ``.
- `docs/operations/HEALTH-AND-INVALIDATION.md:11`: `` `apps/api/src/lib/healthcheck.ts` `` → `` `apps/api/src/modules/health/manager.service.ts` ``.
- `docs/operations/HEALTH-AND-INVALIDATION.md:23`: `` `apps/api/src/lib/health-routes.ts` `` → `` `apps/api/src/modules/health/probe.router.ts` ``.
- `docs/product/REMEDIATION-BACKLOG.md`: the line suffixes are already stale and do not survive the split. Replace each path and name the unit instead of a line:
  - `:169` (PAY-8): `` `apps/api/src/rpc.ts:481` `` → `` `apps/api/src/modules/payments/payment.router.ts` (`payments.createAttempt`) ``.
  - `:208` (CART-1): `` `apps/api/src/rpc.ts:151` `` → `` `apps/api/src/modules/auth/login.service.ts` (`syncGuestCartOnLogin`) ``.
  - `:226`: `` `apps/api/src/lib/env.ts:9,12` `` → `` `apps/api/src/shared/lib/<env>` ``.
  - `:233`, `:367`: `` `apps/api/src/lib/health-routes.ts:…` `` → `` `apps/api/src/modules/health/probe.router.ts` ``.
  - `:240` (SEC-3/SEC-6): `` `apps/api/src/lib/session.ts:17` `` → `` `apps/api/src/shared/lib/session.util.ts` ``; `` `apps/api/src/rpc.ts:282-288` `` → `` `apps/api/src/modules/auth/session.router.ts` (`auth.signOut`) ``.
  - `:248` (SEC-4): `` `apps/api/src/rpc.ts:255-281` `` → `` `apps/api/src/modules/auth/session.router.ts` (`auth.resetPassword`) ``.
  - `:255` (SEC-5): `` `apps/api/src/middleware/rate-limit.ts:3-32` `` → `` `apps/api/src/shared/lib/rate-limit.service.ts` ``.
  - Lines 102, 118, 155, 272 name `apps/api/src/index.ts`, which stays. Line 285 names `apps/api/src/modules/auth/otp-delivery.ts`, which does not exist today; leave it.
- `docs/superpowers/**` (specs and plans) are historical records: no edit.

Comment-only edits in other workspaces (not imports; owned by the cms and web lanes, which also rename these files, so write the final text after all maps are approved):

- `apps/cms/src/lib/env-secret.ts:1-2` and `apps/web/src/shared/lib/env-secret.server.ts:1-2`: `apps/api/src/lib/env-secret.ts` → `apps/api/src/shared/lib/_secret.util.ts`; `apps/api/src/lib/env-secret.test.ts` → `apps/api/src/shared/lib/_secret.util.test.ts`.
- `apps/web/src/shared/lib/session-cookies.ts:3`: `apps/api/src/lib/session-cookies.ts` → `apps/api/src/shared/lib/session-cookie.util.ts`.

## Import fan-out

Empty. `rg` for the old specifiers (`apps/api/src/…`, `api/src/lib`, `api/src/rpc`, `api/src/middleware`, `api/src/modules`) outside `apps/api/` finds no import. The only hits are the comments listed above and `scripts/check-nexload-adoption.mjs:71` (a file path, listed under Shared-file edits). `.github/workflows/publish-containers.yml:34` names `./apps/api/Dockerfile`, which does not change.
