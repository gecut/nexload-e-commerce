# nexload-way map: `apps/cms`

Task 2.3, Phase 2. Measured at `76bda86` (`main`). Line counts are current `wc -l`.

Conventions used in this map:

- Paths are repo-relative. `—` in the new-path column means the path does not change. `(deleted)` means the file goes away and its content moves where the notes say. `(new)` in the current-path column means a file a later task creates.
- `owner` in the notes names the task that applies the row: 4.2 (root folders), 4.3 (jobs, admin, module doors, mounts), 5.1 `{auth,carts,catalog,checkout}`, 5.2 `{content,customers,inquiries,integration,notifications}`, 5.3 `{orders,payments,refunds}`, 5.4 `{reviews,settings,sms,wishlist,health}` + `shared` + `admin`, 6.2a/6.2b (splits). A row with only a lane number (`5.1`) is an in-module rename by that lane.
- Inside a module, imports stay relative to the file. Across modules, an import goes through the door `@/modules/<m>` (`index.ts`). Shared code is imported from `@/shared/lib`. Files inside `shared/lib/` import each other relatively. The `@/` alias works for `next`, `bun` and the `payload` bin (the bin loads files through `tsx`, which reads `tsconfig` `paths`).
- No runtime markers (`.server`/`.client`) are added in cms. Everything outside `src/admin/` is server code, and `src/admin/` is the client root (ST-09).
- A file whose symbols the module door re-exports has no `_` prefix. A `_` file is used only inside its module.
- Exported symbols do not change unless the row says `old → new`. Collection slugs, field names, hook order, access functions, endpoint paths, job slugs, log event strings and cache tags stay byte-identical.
- A symbol rename that crosses a module boundary is applied by 4.3, the task that rewrites every cross-module import. Phase 5 lanes rename only symbols whose consumers sit in their own directories.

## Moves

479 rows: the 457 files of `git ls-files apps/cms` plus 22 `(new)` rows (18 doors, 1 health endpoint, 3 hook-split files). Files that a split creates are listed only under `## Splits`.

| current path | new path | role | exported symbols old → new | notes |
| --- | --- | --- | --- | --- |
| `apps/cms/.env.example` | — | — | — | unchanged |
| `apps/cms/.gitignore` | — | — | — | unchanged |
| `apps/cms/Dockerfile` | — | — | — | unchanged; no `src/seed` or `src/scripts` reference; line 61 copies only `apps/cms/src` into the runtime image, so after D5 the seed scripts (`apps/cms/scripts/**`) are not in the image (today `src/seed` is). The image never runs them (`seed` and `seed:prod` run from a checkout); flag for the user if seeding from the image is expected |
| `apps/cms/README.md` | — | — | — | unchanged; Task 7.2 checks cited paths |
| `apps/cms/components.json` | — | — | — | unchanged path; owner 4.2 edits aliases `"components": "@/components"` → `"@/admin"`, `"utils": "@/lib/utils"` → `"@/shared/lib/class-names.util"`, `"lib": "@/lib"` → `"@/shared/lib"` (shadcn generator only; no runtime effect) |
| `apps/cms/eslint.config.js` | — | — | — | unchanged; ignores `src/app/(payload)/admin/**`, `src/generated/**`, `src/migrations/**` stay valid |
| `apps/cms/next.config.js` | — | — | — | unchanged |
| `apps/cms/package.json` | — | — | — | unchanged path; owner 4.2 edits `seed`, `seed:prod`, `lint` (see Shared-file edits) |
| `apps/cms/postcss.config.mjs` | — | — | — | unchanged |
| `apps/cms/tsconfig.json` | — | — | — | unchanged; `include: ["**/*.ts", "**/*.tsx", …]` already covers `scripts/**`, `test/**`, `types/**`; `@/*` → `./src/*` unchanged |
| `apps/cms/src/app/(frontend)/globals.css` | — | — | — | exempt dir `app` |
| `apps/cms/src/app/(frontend)/layout.tsx` | — | — | default `Layout`, `metadata` (unchanged) | exempt dir `app`; see Mounts (kept) |
| `apps/cms/src/app/(payload)/admin/[[...segments]]/not-found.tsx` | — | — | — | Payload-generated template; untouched |
| `apps/cms/src/app/(payload)/admin/[[...segments]]/page.tsx` | — | — | — | Payload-generated template; untouched |
| `apps/cms/src/app/(payload)/admin/importMap.js` | — | — | — | GENERATED; regenerate in 4.3 with `pnpm --filter cms generate:importmap`; only the 4 `@/components/payload/…` keys/imports change (8 `@/` references → 8) |
| `apps/cms/src/app/(payload)/api/[...slug]/route.ts` | — | — | `GET POST DELETE PATCH PUT OPTIONS` (unchanged) | owner 4.3: see Mounts (`instrumentRoute` moves to `shared/lib/logging.service.ts`) |
| `apps/cms/src/app/(payload)/custom.css` | — | — | — | exempt dir `app` |
| `apps/cms/src/app/(payload)/custom.scss` | — | — | — | exempt dir `app` |
| `apps/cms/src/app/(payload)/layout.tsx` | — | — | — | Payload-generated template (font props only); untouched |
| `apps/cms/src/app/api/health/diagnostics/route.ts` | — | — | `runtime dynamic revalidate fetchCache GET HEAD` | 8 lines; import `@/health/health-routes` → `@/modules/health` (owner 4.3) |
| `apps/cms/src/app/api/health/livez/route.ts` | — | — | same | 8 lines; import → `@/modules/health` (owner 4.3) |
| `apps/cms/src/app/api/health/readyz/route.ts` | — | — | same | 8 lines; import → `@/modules/health` (owner 4.3) |
| `apps/cms/src/app/api/health/route.ts` | — | — | `GET HEAD` + segment config | 39 lines; see Mounts (owner 4.3) |
| `apps/cms/src/components/payload/order-actions/_operations-client.ts` | `apps/cms/src/admin/order-actions/_operations.adapter.ts` | adapter | `orderOperationsClient` (unchanged) | owner 4.3; identical to the sms client (dedupe is optional, not mapped) |
| `apps/cms/src/components/payload/order-actions/_order-events.tsx` | `apps/cms/src/admin/order-actions/_events.comp.tsx` | comp | `OrderEvents` → `OrderActionsEvents`; `OrderEventsProps` → `OrderActionsEventsProps` | owner 4.3; NM-05 clash: `OrderEvents` is also the collection in `modules/orders/order-event.collection.ts` |
| `apps/cms/src/components/payload/order-actions/_pending-refund-forms.tsx` | `apps/cms/src/admin/order-actions/_pending-refund-forms.comp.tsx` | comp | `PendingRefundForms` (unchanged); `RunOperation` → `RunOrderOperation` | owner 4.3; NM-05 (`RunOperation` unreadable without path) |
| `apps/cms/src/components/payload/order-actions/_refund-list.tsx` | `apps/cms/src/admin/order-actions/_refund-list.comp.tsx` | comp | `RefundList`, `RefundListProps` (unchanged) | owner 4.3 |
| `apps/cms/src/components/payload/order-actions/order-actions-panel.tsx` | `apps/cms/src/admin/order-actions/panel.comp.tsx` | comp | `OrderActionsPanel` (unchanged) | owner 4.3; admin path string in `modules/orders/order.collection.ts:58` changes (Shared-file edits §C) |
| `apps/cms/src/components/payload/percentage-discount-field.tsx` | `apps/cms/src/admin/percentage-discount-field.comp.tsx` | comp | `PercentageDiscountField` (unchanged) | owner 4.3; path string lives in `packages/schema/src/modules/catalog/product-variant.entity.ts:18` (cross-workspace, Import fan-out) |
| `apps/cms/src/components/payload/sms-settings/_sms-operations-client.ts` | `apps/cms/src/admin/sms-settings/_operations.adapter.ts` | adapter | `smsOperationsClient` (unchanged) | owner 4.3 |
| `apps/cms/src/components/payload/sms-settings/sms-credit.tsx` | `apps/cms/src/admin/sms-settings/credit.comp.tsx` | comp | `SmsCredit` (unchanged) | owner 4.3; path string in `modules/sms/sms-settings.global.ts:34` |
| `apps/cms/src/components/payload/sms-settings/sms-test-send.tsx` | `apps/cms/src/admin/sms-settings/test-send.comp.tsx` | comp | `SmsTestSend` (unchanged) | owner 4.3; path string in `modules/sms/sms-settings.global.ts:29` |
| `apps/cms/src/generated/payload-types.ts` | — | — | — | GENERATED; must not change (`generate:types` diff = stop) |
| `apps/cms/src/health/health-routes.ts` | `apps/cms/src/modules/health/route.endpoint.ts` | endpoint | `createCmsHealthRoute`, `createProtectedCmsHealthRoute` (unchanged) | owner 4.2; `import healthCheck from "./healthcheck"` → `import { cmsHealthCheck } from "./manager.service"`; `@/lib/env` → `@/shared/lib`; keeps `import "server-only"`; R-P2-18 (route builder role `endpoint`, manager symbol `cmsHealthCheck`); `PROJECT-KNOWLEDGE-BASE.md:40` is edited only by api.md |
| `apps/cms/src/health/healthcheck.ts` | `apps/cms/src/modules/health/manager.service.ts` | service | default `healthCheck` → named `cmsHealthCheck` | owner 4.2; see Default exports; `@/lib/env` → `@/shared/lib`; R-P2-18 (route builder role `endpoint`, manager symbol `cmsHealthCheck`); `PROJECT-KNOWLEDGE-BASE.md:40` is edited only by api.md |
| `apps/cms/src/instrumentation.ts` | — | — | `register` (unchanged) | exempt basename |
| `apps/cms/src/jobs/commerce-queue-backlog.ts` | `apps/cms/src/modules/sms/_queue-backlog.service.ts` | service | `CommerceQueueBacklog`, `readCommerceQueueBacklog`, `commerceQueueBacklogLog` (unchanged) | owner 4.3; only consumer is the sms delivery job; reads `outbox_events` + `notification_deliveries` counts |
| `apps/cms/src/jobs/index.ts` | (deleted) | — | `jobs` → removed | owner 4.3; D7: `jobs` config inlined in `payload.config.ts` (`autoRun` order kept: default, commerce-orders, commerce-notifications, commerce-notifications-sms; `tasks: [orderExpiryJob, notificationProjectorJob, smsDeliveryJob]` in today's order); each job exported from its module `index.ts` |
| `apps/cms/src/jobs/notification-projector.integration.test.ts` | `apps/cms/src/modules/notifications/projector.job.integration.test.ts` | job (test) | — | owner 4.3; dynamic `import("./notification-projector.task")` → `import("./projector.job")` |
| `apps/cms/src/jobs/notification-projector.task.ts` | `apps/cms/src/modules/notifications/projector.job.ts` | job | `notificationProjectorTask` → `notificationProjectorJob`; `claimNotificationEvents`, `projectClaimedNotificationEvent` (unchanged) | owner 4.3; task slug `projectNotifications` unchanged; 434 lines → Splits (6.2b) |
| `apps/cms/src/jobs/order-expiry.task.ts` | `apps/cms/src/modules/orders/expiry.job.ts` | job | `orderExpiryTask` → `orderExpiryJob`; `expireOrder` (unchanged) | owner 4.3; task slug `expirePendingOrders` unchanged; importers: `orders/order-transitions.integration.test.ts`, `payments/payment-verification.integration.test.ts` (latter via `@/modules/orders` door, which must export `expireOrder`) |
| `apps/cms/src/jobs/sms-delivery.integration.test.ts` | `apps/cms/src/modules/sms/delivery.job.integration.test.ts` | job (test) | — | owner 4.3; `import("./sms-delivery.task")` → `import("./delivery.job")`; `../modules/sms/sms-settings` → `./sms-settings` (then 5.4 renames) |
| `apps/cms/src/jobs/sms-delivery.task.ts` | `apps/cms/src/modules/sms/delivery.job.ts` | job | `smsDeliveryTask` → `smsDeliveryJob`; `SMS_FAILING_THRESHOLD`, `SMS_FAILING_WINDOW_MS`, `recoverStaleSmsDeliveries`, `claimSmsDeliveries`, `processClaimedSmsDelivery`, `raiseSmsFailingAlert` (unchanged) | owner 4.3; task slug `deliverNotificationsSms` unchanged; 476 lines → Splits (6.2b) |
| `apps/cms/src/lib/env-secret.ts` | `apps/cms/src/shared/lib/_secret.util.ts` | util | `DEVELOPMENT_SECRET`, `enforceSecrets`, `secretSchema` (unchanged) | owner 4.2; same role and name as api (`apps/api` → `shared/lib/_secret.util.ts`): primary exports are `enforceSecrets` and the `secretSchema` factory, not a schema value; only consumer `env`; not exported from the door; R-P2-20: 4.2 sets lines 1–2 to exactly `// Intentional copy: keep identical to apps/api/src/shared/lib/_secret.util.ts and apps/web/src/shared/lib/_secret.util.ts.` and `// Tests for all three live in apps/api/src/shared/lib/_secret.util.test.ts.` |
| `apps/cms/src/lib/env.ts` | `apps/cms/src/shared/lib/env.constants.ts` | constants | `cmsEnv` (unchanged) | owner 4.2; D7 (env); `check-nexload-adoption.mjs:72` path changes |
| `apps/cms/src/lib/job-logging.ts` | `apps/cms/src/shared/lib/job-logging.service.ts` | service | `jobTraceId`, `withCmsJob`, `logCmsJobItemError` (unchanged) | owner 4.2; R-P2-13 (logging → `service`; gate still asks the user once); consumers: the 3 jobs (3 modules) |
| `apps/cms/src/lib/logging.ts` | `apps/cms/src/shared/lib/logging.service.ts` | service | `cmsTraceId`, `currentCmsLogger`, `withCmsTrace`, `withCmsRequestLogging`, `writeCmsTrace`, `CmsEventFields`, `writeCmsEvent`, `writeCmsError`, `safeCmsPath` (unchanged); + `instrumentPayloadRoute` (new, from the Payload REST mount) | owner 4.2 (move), 4.3 (adds `instrumentPayloadRoute`); R-P2-13 (logging → `service`; gate still asks the user once); log event strings unchanged |
| `apps/cms/src/lib/operation-logging.test.ts` | `apps/cms/src/shared/lib/operation-logging.service.test.ts` | service (test) | — | owner 4.2 |
| `apps/cms/src/lib/operation-logging.ts` | `apps/cms/src/shared/lib/operation-logging.service.ts` | service | `instrumentCmsOperationHandlers` (unchanged) | owner 4.2; R-P2-13 (logging → `service`; gate still asks the user once) |
| `apps/cms/src/lib/postgres-errors.ts` | `apps/cms/src/shared/lib/postgres-errors.util.ts` | util | `UniqueViolationTarget`, `isUniqueViolation` (unchanged) | owner 4.2 |
| `apps/cms/src/lib/postgres-transaction.ts` | `apps/cms/src/shared/lib/postgres-transaction.service.ts` | service | `PostgresTransaction`, `postgresTransaction`, `LockedOrder`, `lockOrderForUpdate`, `LockedPaymentAttempt`, `lockPaymentAttemptForUpdate`, `LockedCart`, `lockNewestCartForCustomer`, `lockCartsForUpdate`, `lockProductsForPricing`, `lockDiscountForUpdate` (unchanged) | owner 4.2; 203 lines (under 250) |
| `apps/cms/src/lib/relation-id.ts` | `apps/cms/src/shared/lib/relation-id.util.ts` | util | `relationId` (unchanged) | owner 4.2; checkout keeps its own local `relationId` (throws) — see discount hooks rows |
| `apps/cms/src/lib/rich-text-editor.ts` | `apps/cms/src/shared/lib/rich-text-editor.util.ts` | util | `editorFeatures`, `configureRichTextEditor` (unchanged) | owner 4.2; `check-nexload-adoption.mjs:65-66` path changes |
| `apps/cms/src/lib/storefront-preview.test.ts` | `apps/cms/src/shared/lib/storefront-preview.util.test.ts` | util (test) | — | owner 4.2 |
| `apps/cms/src/lib/storefront-preview.ts` | `apps/cms/src/shared/lib/storefront-preview.util.ts` | util | `storefrontPreview` (unchanged) | owner 4.2 |
| `apps/cms/src/lib/utils.ts` | `apps/cms/src/shared/lib/class-names.util.ts` | util | `cn` (unchanged) | owner 4.2; ST-11 (`utils`); 0 importers in source (only the shadcn `components.json` alias) — not exported from the door; deletion is a user option |
| `apps/cms/src/operations.ts` | (deleted) | — | `cmsOperationHandlers` → local `const` in `payload.config.ts` | owner 4.3; D7: handler composition is registration (ST-03/ST-12) → inlined in `payload.config.ts`; handlers come from module doors; key order (auth … wishlist) kept; still wrapped by `instrumentCmsOperationHandlers` |
| `apps/cms/src/payload-config.test.ts` | `apps/cms/src/shared/lib/payload-config.util.test.ts` | util (test) | — | owner 4.2; D7-4 approved by user (role-less structure test); `./payload.config` → `../../payload.config` |
| `apps/cms/src/payload.config.ts` | — | — | `commerceCollections`, `commerceGlobals`, default (unchanged) | exempt; owner 4.3: imports only module doors + `@/shared/lib`; inlines `jobs` and the operation handlers, each handler key in one-line spread form (`auth: { ...authHandlers },`); collection and global array order unchanged; gate at 4.3: `wc -l apps/cms/src/payload.config.ts` ≤ 250, else the fallback in `## Unclear role` (`operations.ts` row) |
| `apps/cms/src/scripts/reset-db.ts` | `apps/cms/scripts/reset-db.ts` | — | — | owner 4.2; D5; out of `src/` (no doctrine name check); not split |
| `apps/cms/src/scripts/seed-production.ts` | `apps/cms/scripts/seed-production.ts` | — | — | owner 4.2; D5; `../seed/*` → `./seed/*`; `../modules/reviews/review-aggregates` → `@/modules/reviews/review-aggregates` (deep on purpose; 5.4 then rewrites it to `@/modules/reviews/aggregates.util`) — the reviews door would load the collections and `cmsEnv` into this standalone `bun` script; 840 lines, not split (D5) |
| `apps/cms/src/seed/catalog.ts` | `apps/cms/scripts/seed/catalog.ts` | — | — | owner 4.2; D5; `../generated/payload-types` → `@/generated/payload-types`; `../modules/reviews/review-aggregates` → `@/modules/reviews` |
| `apps/cms/src/seed/commerce.ts` | `apps/cms/scripts/seed/commerce.ts` | — | — | owner 4.2; D5; `../generated/…` → `@/generated/…`; 974 lines, not split (D5) |
| `apps/cms/src/seed/content.ts` | `apps/cms/scripts/seed/content.ts` | — | — | owner 4.2; D5; `../generated/payload-types` (line 3) → `@/generated/payload-types`; `../modules/content/global-kit` → `@/modules/content` (door exports `seedGlobalOnce`) |
| `apps/cms/src/seed/data/blog.json` | `apps/cms/scripts/seed/data/blog.json` | — | — | owner 4.2; D5; read via `new URL("./data/blog.json", import.meta.url)` (relative layout kept) |
| `apps/cms/src/seed/data/products.json` | `apps/cms/scripts/seed/data/products.json` | — | — | owner 4.2; D5 |
| `apps/cms/src/seed/index.ts` | `apps/cms/scripts/seed/index.ts` | — | — | owner 4.2; D5; `../payload.config` → `@/payload.config`; run by `pnpm payload run scripts/seed/index.ts` |
| `apps/cms/src/seed/principals.ts` | `apps/cms/scripts/seed/principals.ts` | — | — | owner 4.2; D5; `../generated/payload-types` (line 5) → `@/generated/payload-types`; `../modules/auth/customer-credentials` → `@/modules/auth` (door exports `hashCustomerPassword`) |
| `apps/cms/src/seed/rich-text.ts` | `apps/cms/scripts/seed/rich-text.ts` | — | — | owner 4.2; D5; `../generated/payload-types` (line 1) → `@/generated/payload-types` |
| `apps/cms/src/seed/seed-helpers.integration.test.ts` | `apps/cms/scripts/seed/seed-helpers.integration.test.ts` | — | — | owner 4.2; D5; `../test/integration` → `../../test/integration`; `../modules/reviews/…` → `@/modules/reviews` |
| `apps/cms/src/seed/seed-helpers.ts` | `apps/cms/scripts/seed/seed-helpers.ts` | — | — | owner 4.2; D5; `../generated/payload-types` (line 14) → `@/generated/payload-types` |
| `apps/cms/src/seed/shipping-rows.ts` | `apps/cms/scripts/seed/shipping-rows.ts` | — | — | owner 4.2; D5 |
| `apps/cms/src/seed/source-data.test.ts` | `apps/cms/scripts/seed/source-data.test.ts` | — | — | owner 4.2; D5 |
| `apps/cms/src/seed/source-data.ts` | `apps/cms/scripts/seed/source-data.ts` | — | — | owner 4.2; D5; asset paths use `import.meta.url` + `./assets/…` (layout kept) |
| `apps/cms/src/test/commerce-fixtures.ts` | `apps/cms/test/commerce-fixtures.ts` | — | 15 `createFixture*`/`fixture*`/`*AssertionHeaders` exports (unchanged) | owner 4.2; D7 (test fixtures); out of `src/` → not split (426 lines); `../generated/…` → `@/generated/…`, `../modules/reviews/…` → `@/modules/reviews` |
| `apps/cms/src/test/integration.ts` | `apps/cms/test/integration.ts` | — | `integrationPayload` (unchanged) | owner 4.2; D7 (test harness); `import("../payload.config")` → `import("../src/payload.config")`; 18 importers switch to relative `…/test/integration` |
| `apps/cms/src/types/images.d.ts` | `apps/cms/types/images.d.ts` | — | — | owner 4.2; D7 (ambient `*.d.ts`, ST-01 root `types`); its `export default` is a module declaration, not a default export |
| `apps/cms/src/types/payload-next-css.d.ts` | `apps/cms/types/payload-next-css.d.ts` | — | — | owner 4.2; D7 |
| `apps/cms/src/modules/access.ts` | `apps/cms/src/shared/lib/principal.access.ts` | access | `CommercePrincipal`, `isAdmin`, `isStaff`, `isCustomer`, `isService`, `publicRead`, `authenticated`, `adminOnly`, `staffOnly`, `nobody`, `staffOnlyField`, `serverOnlyField`, `hiddenUnlessStaff`, `hiddenUnlessAdmin`, `serviceOrAdmin`, `serviceOrStaff`, `ownCustomerRecord`, `ownerOrPrivileged`, `ownerThroughOrPrivileged`, `publishedOrStaff` (unchanged) | owner 4.2; 48 importers in 16 modules; not `modules/auth/` because `integration`, `settings`, `sms` (auth's own dependencies) import it — door cycle auth→sms→settings→integration→auth |
| `apps/cms/src/modules/admin-localization.ts` | `apps/cms/src/shared/lib/admin-localization.util.ts` | util | `localizeCollection`, `localizeGlobal` (unchanged) | owner 4.2; only consumer `payload.config.ts`; 394 lines → Splits (6.2b) |
| `apps/cms/src/modules/admin-preview.test.ts` | `apps/cms/src/modules/content/preview.collection.test.ts` | collection (test) | — | owner 4.2; tests `admin.preview` of `Products`, `Articles`, `Pages`; no exact sibling (3 targets) — flagged; imports `Products` via `@/modules/catalog` |
| `apps/cms/src/modules/customer-access.integration.test.ts` | `apps/cms/src/modules/auth/customer-assertion.service.integration.test.ts` | service (test) | — | owner 4.2; imports `cartHandlers`/`checkoutHandlers`/`orderHandlers`/`paymentHandlers` via doors (`@/modules/carts` …) and `bumpSessionVersion` relative |
| `apps/cms/src/modules/customer-assertion.test.ts` | `apps/cms/src/modules/auth/customer-assertion.service.test.ts` | service (test) | — | owner 4.2 |
| `apps/cms/src/modules/customer-assertion.ts` | `apps/cms/src/modules/auth/customer-assertion.service.ts` | service | `readCustomerAssertion`, `requireCustomer`, `CartOwner`, `requireCartOwner` (unchanged) | owner 4.2; consumers in auth, carts, checkout, customers, notifications, orders, payments, reviews, wishlist → auth door exports `requireCustomer`, `requireCartOwner`, `CartOwner` |
| `apps/cms/src/modules/operations.access.ts` | `apps/cms/src/shared/lib/operation.access.ts` | access | `commerceOperationAccess`, `paymentVerificationOperationAccess`, `serviceOperationAccess`, `staffOperationAccess`, `cmsOperationAccess` (unchanged) | owner 4.2; consumers `payload.config.ts`, `refunds/refunds.integration.test.ts` |
| `apps/cms/src/modules/auth/auth-attempts.integration.test.ts` | `apps/cms/src/modules/auth/_challenge.service.integration.test.ts` | service (test) | — | 5.1; tests `consumeChallengeAttempt`, which moves to `_challenge.service.ts` in 6.2b (6.2b updates the import) |
| `apps/cms/src/modules/auth/auth-challenge.collection.ts` | `apps/cms/src/modules/auth/challenge.collection.ts` | collection | `AuthChallenges` (unchanged) | 5.1; slug `auth-challenges` unchanged |
| `apps/cms/src/modules/auth/auth-policy.ts` | (deleted) | — | `normalizeIranianPhone` (alias of `normalizeIranianMobile`) → removed | 5.1; 1-line `as` re-export (NM-06); `login.operations.ts` (was `auth.operations.ts`) imports `normalizeIranianMobile` from `@repo/schema/semantic-fields` and calls it by that name |
| `apps/cms/src/modules/auth/auth-status.integration.test.ts` | `apps/cms/src/modules/auth/login.operations.integration.test.ts` | operations (test) | — | 5.1; R-P2-3 (`auth` = folder); tests `authHandlers`; imports `customerHandlers` via `@/modules/customers`, `readSmsSettings` via `@/modules/sms`; line 109 `const { authHandlers, challengeCodeHash } = await import("./auth.operations")` → `authHandlers` from `./login.operations` (5.1) and, after the 6.2b split, `challengeCodeHash` from `./_challenge.service` |
| `apps/cms/src/modules/auth/auth.operations.ts` | `apps/cms/src/modules/auth/login.operations.ts` | operations | `authHandlers`, `challengeCodeHash`, `consumeChallengeAttempt` (unchanged) | 5.1; R-P2-3 (`auth` = folder): customer login, OTP, password and session handlers; 441 lines → Splits (6.2b); `operations.ts` composition imports `authHandlers` from the door |
| `apps/cms/src/modules/auth/customer-credentials.ts` | `apps/cms/src/modules/auth/customer-credentials.service.ts` | service | `hashCustomerPassword`, `verifyCustomerPassword`, `passwordAttemptState` (unchanged) | 5.1; door exports `hashCustomerPassword` (seed) |
| `apps/cms/src/modules/auth/customer-profile.test.ts` | `apps/cms/src/modules/auth/customer-profile.util.test.ts` | util (test) | — | 5.1 |
| `apps/cms/src/modules/auth/customer-profile.ts` | `apps/cms/src/modules/auth/customer-profile.util.ts` | util | `isCustomerProfileComplete`, `customerDisplayName` (unchanged) | 5.1; door exports both (customers) |
| `apps/cms/src/modules/auth/customer.collection.ts` | — | collection | `Customers` | hooks stay inline: `beforeChange[0] = omitSessionVersionOnUpdate`, `afterChange[0] = bumpSessionVersionOnLeavingActive` (from session-version) |
| `apps/cms/src/modules/auth/request-otp.test.ts` | `apps/cms/src/modules/auth/request-otp.util.test.ts` | util (test) | — | 5.1 |
| `apps/cms/src/modules/auth/request-otp.ts` | `apps/cms/src/modules/auth/request-otp.util.ts` | util | `OtpDelivery`, `otpDeliveryOutcome`, `assertOutsideTransaction` (unchanged) | 5.1; `../sms/send-sms` type import → `@/modules/sms` |
| `apps/cms/src/modules/auth/send-login-code.ts` | `apps/cms/src/modules/auth/send-login-code.service.ts` | service | `sendLoginCode` (unchanged) | 5.1 |
| `apps/cms/src/modules/auth/service-account.collection.ts` | — | collection | `ServiceAccounts` | unchanged |
| `apps/cms/src/modules/auth/session-version.integration.test.ts` | `apps/cms/src/modules/auth/session-version.service.integration.test.ts` | service (test) | — | 5.1 |
| `apps/cms/src/modules/auth/session-version.test.ts` | `apps/cms/src/modules/auth/session-version.service.test.ts` | service (test) | — | 5.1 |
| `apps/cms/src/modules/auth/session-version.ts` | `apps/cms/src/modules/auth/session-version.service.ts` | service | `leavesActiveStatus`, `bumpSessionVersion`, `omitSessionVersionOnUpdate`, `withSessionVersionValidation`, `bumpSessionVersionOnLeavingActive` (unchanged) | 5.1; holds 2 Customers hooks (not a `*.hooks.ts`; not split here): `Customers.hooks.beforeChange[0]`, `Customers.hooks.afterChange[0]` |
| `apps/cms/src/modules/auth/staff.collection.ts` | — | collection | `Staff`, `syncStaffPhoneIdentity`, `normalizeStaffLoginData` | unchanged; inline hooks `beforeOperation[0]`, `beforeValidate[0]` |
| `apps/cms/src/modules/carts/cart-item.collection.ts` | `apps/cms/src/modules/carts/item.collection.ts` | collection | `CartItems` (unchanged) | 5.1; ST-06 repeats folder; slug `cart-items` unchanged |
| `apps/cms/src/modules/carts/cart-merge.integration.test.ts` | `apps/cms/src/modules/carts/cart.operations.integration.test.ts` | operations (test) | — | 5.1; tests the `merge` handler; `../../lib/postgres-transaction` → `@/shared/lib` |
| `apps/cms/src/modules/carts/cart-merge.test.ts` | `apps/cms/src/modules/carts/merge-plan.util.test.ts` | util (test) | — | 5.1 |
| `apps/cms/src/modules/carts/cart-merge.ts` | `apps/cms/src/modules/carts/merge-plan.util.ts` | util | `MergeLine`, `MergeVariant`, `MergePlan`, `DELETED_PRODUCT_TITLE`, `countSkippedByReason`, `planCartMerge` (unchanged) | 5.1; pure planner |
| `apps/cms/src/modules/carts/cart.collection.ts` | — | collection | `Carts` | unchanged |
| `apps/cms/src/modules/carts/cart.operations.ts` | — | operations | `cartHandlers` | 505 lines → Splits (6.2a) |
| `apps/cms/src/modules/catalog/catalog.operations.ts` | `apps/cms/src/modules/catalog/product.operations.ts` | operations | `catalogHandlers`; re-export `toMedia` → removed | 5.1; R-P2-3 (`catalog` = folder): all 5 handlers are product reads/writes; 508 lines → Splits (6.2a); drop `export { toMedia } from "./media-projection"` (door exports it from `media.mapper.ts`) |
| `apps/cms/src/modules/catalog/category.collection.ts` | — | collection | `Categories` | unchanged |
| `apps/cms/src/modules/catalog/media-projection.test.ts` | `apps/cms/src/modules/catalog/media.mapper.test.ts` | mapper (test) | — | 5.1 |
| `apps/cms/src/modules/catalog/media-projection.ts` | `apps/cms/src/modules/catalog/media.mapper.ts` | mapper | `toMedia` (unchanged) | 5.1; door exports `toMedia` (carts, content) |
| `apps/cms/src/modules/catalog/media.collection.test.ts` | — | collection (test) | — | unchanged |
| `apps/cms/src/modules/catalog/media.collection.ts` | — | collection | `Media`, `protectMediaBytes` | unchanged; inline `beforeOperation[0] = protectMediaBytes` |
| `apps/cms/src/modules/catalog/pricing-resolver.ts` | `apps/cms/src/modules/catalog/pricing.service.ts` | service | `quotePricingItems` (unchanged) | 5.1; door export (carts, checkout) |
| `apps/cms/src/modules/catalog/product-card-projection.ts` | `apps/cms/src/modules/catalog/product-card.mapper.ts` | mapper | `toProductCard` (unchanged) | 5.1; door export (wishlist) |
| `apps/cms/src/modules/catalog/product-category.collection.ts` | — | collection | `ProductCategories` | unchanged |
| `apps/cms/src/modules/catalog/product-media.collection.ts` | — | collection | `ProductMedia`, `synchronizePrimaryProductMedia` | unchanged; inline `beforeChange[0] = synchronizePrimaryProductMedia` |
| `apps/cms/src/modules/catalog/product-tag.collection.ts` | — | collection | `ProductTags` | unchanged |
| `apps/cms/src/modules/catalog/product-variant.collection.ts` | — | collection | `ProductVariants` | unchanged |
| `apps/cms/src/modules/catalog/product.collection.ts` | — | collection | `Products` | unchanged |
| `apps/cms/src/modules/catalog/stock-errors.test.ts` | `apps/cms/src/modules/catalog/stock.errors.test.ts` | errors (test) | — | 5.1 |
| `apps/cms/src/modules/catalog/stock-errors.ts` | `apps/cms/src/modules/catalog/stock.errors.ts` | errors | `STOCK_ERROR_CODES`, `StockErrorCode`, `StockError`, `classifyStockError`, `StockOperationErrors`, `stockOperationError` (unchanged) | 5.1; door exports `StockError`, `classifyStockError`, `stockOperationError` (checkout, orders) |
| `apps/cms/src/modules/catalog/stock.integration.test.ts` | `apps/cms/src/modules/catalog/stock.service.integration.test.ts` | service (test) | — | 5.1 |
| `apps/cms/src/modules/catalog/stock.test.ts` | `apps/cms/src/modules/catalog/stock.service.test.ts` | service (test) | — | 5.1 |
| `apps/cms/src/modules/catalog/stock.ts` | `apps/cms/src/modules/catalog/stock.service.ts` | service | `StockReason`, `StockActor`, `stockChangeTags`, `adjustStock`, `releaseOrderStock` (unchanged); no re-export of `STOCK_ERROR_CODES`, `StockError`, `StockErrorCode` (R-P2-12: in-module callers import them from `stock.errors.ts`) | 5.1; door exports `adjustStock`, `releaseOrderStock` from here and `StockError` from `stock.errors.ts` only (one source per name) |
| `apps/cms/src/modules/catalog/tag.collection.ts` | — | collection | `Tags` | unchanged |
| `apps/cms/src/modules/checkout/checkout-errors.test.ts` | `apps/cms/src/modules/checkout/conflict.errors.test.ts` | errors (test) | — | 5.1; R-P2-3; `../catalog/stock-errors` → `@/modules/catalog` |
| `apps/cms/src/modules/checkout/checkout-errors.ts` | `apps/cms/src/modules/checkout/conflict.errors.ts` | errors | `CHECKOUT_CONFLICT_CODES`, `CheckoutErrorKind`, `classifyCheckoutError`, `CheckoutOperationErrors`, `checkoutOperationError`, `previewOperationError` (unchanged) | 5.1; R-P2-3 (`checkout` = folder): conflict codes and their classification |
| `apps/cms/src/modules/checkout/checkout-shipping.integration.test.ts` | `apps/cms/src/modules/checkout/order-placement.operations.integration.test.ts` | operations (test) | — | 5.1; R-P2-3; shipping/tax/preview scenarios of `checkoutHandlers` |
| `apps/cms/src/modules/checkout/checkout.operations.ts` | `apps/cms/src/modules/checkout/order-placement.operations.ts` | operations | `checkoutHandlers` | 5.1; R-P2-3 (`checkout` = folder): handlers `placeOrder`, `preview`; 682 lines → Splits (6.2a) |
| `apps/cms/src/modules/checkout/discount-category.collection.ts` | — | collection | `DiscountCategories` | hooks: `beforeChange[0] = validateDiscountTargetChange("categories")`, `beforeDelete[0] = preventActiveDiscountTargetDelete("categories")` — import paths change (5.1) |
| `apps/cms/src/modules/checkout/discount-product.collection.ts` | — | collection | `DiscountProducts` | hooks: `beforeChange[0] = validateDiscountTargetChange("products")`, `beforeDelete[0] = preventActiveDiscountTargetDelete("products")` — import paths change (5.1) |
| `apps/cms/src/modules/checkout/discount-redemption.collection.ts` | — | collection | `DiscountRedemptions` | unchanged |
| `apps/cms/src/modules/checkout/discount-resolver.ts` | `apps/cms/src/modules/checkout/discount.service.ts` | service | `resolveDiscountEvaluation` (unchanged) | 5.1; door export (carts) |
| `apps/cms/src/modules/checkout/discount-scope.hooks.ts` | `apps/cms/src/modules/checkout/_discount-scope.before-change.ts` | before-change | `validateDiscountScopeChange` (unchanged) | 5.1; hook split 1/4: registered `Discounts.hooks.beforeChange[0]` (`discounts`; `beforeValidate[0]` stays the inline `validateDiscount`) |
| (new) | `apps/cms/src/modules/checkout/_discount-target.before-change.ts` | before-change | `validateDiscountTargetChange` (unchanged, factory) | 5.1; hook split 2/4 from `discount-scope.hooks.ts`: `DiscountProducts.hooks.beforeChange[0]` ("products"), `DiscountCategories.hooks.beforeChange[0]` ("categories") |
| (new) | `apps/cms/src/modules/checkout/_discount-target-delete.service.ts` | service | `preventActiveDiscountTargetDelete` (unchanged, factory) | 5.1; hook split 3/4 from `discount-scope.hooks.ts`: `DiscountProducts.hooks.beforeDelete[0]`, `DiscountCategories.hooks.beforeDelete[0]`; D7: no `before-delete` role (proposed `_discount-target.before-delete.ts`) |
| (new) | `apps/cms/src/modules/checkout/_discount-target.service.ts` | service | local `relationId` → `discountRelationId`; `effectiveValue` → `effectiveDiscountField`; `targetCollection` → `discountTargetCollection`; `countTargets` → `countDiscountTargets`; type `TargetKind` → `DiscountTargetKind` | 5.1; split 4/4: the helpers shared by the 3 hooks (rung 2; `countDiscountTargets` reads the DB, so not `util`); messages and status codes unchanged |
| `apps/cms/src/modules/checkout/discount.collection.ts` | — | collection | `Discounts` | `import { validateDiscountScopeChange } from "./discount-scope.hooks"` → `./_discount-scope.before-change` (5.1) |
| `apps/cms/src/modules/checkout/place-order.integration.test.ts` | `apps/cms/src/modules/checkout/_place-order.operations.integration.test.ts` | operations (test) | — | 5.1; sibling `_place-order.operations.ts` is created by the 6.2a split (until then the test imports `./order-placement.operations`) |
| `apps/cms/src/modules/checkout/shipping-method.collection.ts` | — | collection | `ShippingMethods` | unchanged |
| `apps/cms/src/modules/checkout/shipping-policy.test.ts` | `apps/cms/src/modules/checkout/shipping-policy.util.test.ts` | util (test) | — | 5.1 |
| `apps/cms/src/modules/checkout/shipping-policy.ts` | `apps/cms/src/modules/checkout/shipping-policy.util.ts` | util | `ShippingRule`, `ShippingContext`, `resolveProvinceCode`, `availableShippingMethods`, `shippingCost`, `freeShippingGap` (unchanged) | 5.1; pure |
| `apps/cms/src/modules/checkout/tax-policy.test.ts` | `apps/cms/src/modules/checkout/tax-policy.util.test.ts` | util (test) | — | 5.1 |
| `apps/cms/src/modules/checkout/tax-policy.ts` | `apps/cms/src/modules/checkout/tax-policy.util.ts` | util | `TaxSettings`, `TaxInput`, `TaxResult`, `computeTax` (unchanged) | 5.1; pure; `../orders/order-tax-snapshot`, `../settings/store-settings` type imports → `@/modules/orders`, `@/modules/settings` |
| `apps/cms/src/modules/content/article-category.collection.ts` | — | collection | `ArticleCategories` | unchanged |
| `apps/cms/src/modules/content/article-publication.hooks.ts` | `apps/cms/src/modules/content/article-publication.before-change.ts` | before-change | `prepareArticlePublication`, `articlePublicationHooks` (unchanged); local `stampPublication` stays local | 5.2; R-P2-2: no `_` because the content door re-exports `articlePublicationHooks` (used by `integration/revalidation-hooks.test.ts:15`); registered `Articles.hooks.beforeChange[0]` via `...articlePublicationHooks` spread placed before `...revalidator.hooks("articles", …)` — keep that spread order |
| `apps/cms/src/modules/content/article.collection.ts` | — | collection | `Articles` | import path of the publication hook changes (5.2) |
| `apps/cms/src/modules/content/content.operations.test.ts` | `apps/cms/src/modules/content/site.operations.test.ts` | operations (test) | — | 5.2; R-P2-3 |
| `apps/cms/src/modules/content/content.operations.ts` | `apps/cms/src/modules/content/site.operations.ts` | operations | `contentHandlers` | 5.2; R-P2-3 (`content` = folder): storefront site content handlers (articles, landing, legal pages, pages, site chrome); 282 lines → Splits (6.2b) |
| `apps/cms/src/modules/content/faq.collection.ts` | — | collection | `Faqs` | unchanged |
| `apps/cms/src/modules/content/global-kit.test.ts` | `apps/cms/src/modules/content/managed-global.service.test.ts` | service (test) | — | 5.2 |
| `apps/cms/src/modules/content/global-kit.ts` | `apps/cms/src/modules/content/managed-global.service.ts` | service | `managedGlobal`, `isEmptyRichText`, `seedGlobalOnce` (unchanged) | 5.2; `service`, not `util`: `seedGlobalOnce` reads and writes the DB; door exports `seedGlobalOnce` (seed) |
| `apps/cms/src/modules/content/legal-pages.global.ts` | — | global | `LegalPagesGlobal` | unchanged |
| `apps/cms/src/modules/content/legal-pages.test.ts` | `apps/cms/src/modules/content/legal-pages.service.test.ts` | service (test) | — | 5.2; `../../lib/logging` → `@/shared/lib` |
| `apps/cms/src/modules/content/legal-pages.ts` | `apps/cms/src/modules/content/legal-pages.service.ts` | service | `LegalPages`, `LegalPage`, `parseLegalPages`, `readLegalPages` (unchanged) | 5.2 |
| `apps/cms/src/modules/content/navigation.global.ts` | — | global | `Navigation` | unchanged |
| `apps/cms/src/modules/content/navigation.ts` | `apps/cms/src/modules/content/navigation.service.ts` | service | `readNavigation` (unchanged) | 5.2 |
| `apps/cms/src/modules/content/page.collection.ts` | — | collection | `Pages` | import path of `rejectReservedPageSlug` changes (5.2) |
| `apps/cms/src/modules/content/reserved-slugs.test.ts` | `apps/cms/src/modules/content/_reserved-slug.before-validate.test.ts` | before-validate (test) | — | 5.2 |
| `apps/cms/src/modules/content/reserved-slugs.ts` | `apps/cms/src/modules/content/_reserved-slug.before-validate.ts` | before-validate | `RESERVED_PAGE_SLUGS`, `isReservedPageSlug`, `rejectReservedPageSlug` (unchanged) | 5.2; one hook: `Pages.hooks.beforeValidate[0]` (declared after `...revalidator.hooks("pages", …)`; keep order) |
| `apps/cms/src/modules/content/store-settings.global.ts` | — | global | `StoreSettingsGlobal` | import path of the trust hook changes (5.2) |
| `apps/cms/src/modules/content/store-settings.hooks.test.ts` | `apps/cms/src/modules/content/_trust-badges.before-validate.test.ts` | before-validate (test) | — | 5.2 |
| `apps/cms/src/modules/content/store-settings.hooks.ts` | `apps/cms/src/modules/content/_trust-badges.before-validate.ts` | before-validate | `mergedTrust`, `validateTrustBadgePairs` (unchanged) | 5.2; one hook: `StoreSettingsGlobal.hooks.beforeValidate[0]` (global `store-settings`; key declared after `...revalidator.globalHooks(…)`; keep order); role text says "collection" — see Unclear role |
| `apps/cms/src/modules/customers/address-projection.ts` | `apps/cms/src/modules/customers/address.mapper.ts` | mapper | `toAddress` (unchanged) | 5.2; door export (checkout) |
| `apps/cms/src/modules/customers/address.collection.ts` | — | collection | `Addresses` | unchanged |
| `apps/cms/src/modules/customers/customer.operations.ts` | — | operations | `customerHandlers` | 252 lines → Splits (6.2b) |
| `apps/cms/src/modules/inquiries/inquiry.collection.ts` | — | collection | `Inquiries` | unchanged |
| `apps/cms/src/modules/inquiries/inquiry.operations.ts` | — | operations | `inquiryHandlers` | unchanged |
| `apps/cms/src/modules/integration/outbox-event.collection.ts` | — | collection | `OutboxEvents`, `assertOutboxEventContract` | unchanged; inline `beforeValidate[0]` |
| `apps/cms/src/modules/integration/revalidation-hooks.test.ts` | `apps/cms/src/modules/integration/revalidation.adapter.test.ts` | adapter (test) | — | 5.2; collection/global imports → doors `@/modules/catalog`, `@/modules/checkout`, `@/modules/content`, `@/modules/reviews`, `@/modules/settings` |
| `apps/cms/src/modules/integration/revalidation-rules.test.ts` | `apps/cms/src/modules/integration/cache-tags.util.test.ts` | util (test) | — | 5.2 |
| `apps/cms/src/modules/integration/revalidation-rules.ts` | `apps/cms/src/modules/integration/cache-tags.util.ts` | util | `productDocumentTags`, `productRelationTags`, `categoryTags`, `tagCollectionTags`, `pageTags`, `articleTags`, `articleCategoryTags`, `faqTags`, `navigationTags`, `storeSettingsTags`, `reviewTags`, `shippingMethodTags`, `globalTags` (unchanged) | 5.2; tag strings unchanged; door exports all 13 |
| `apps/cms/src/modules/integration/revalidator.ts` | `apps/cms/src/modules/integration/revalidation.adapter.ts` | adapter | `revalidator` (unchanged) | 5.2; `check-nexload-adoption.mjs:78` path changes |
| `apps/cms/src/modules/notifications/notification-delivery.collection.ts` | `apps/cms/src/modules/notifications/delivery.collection.ts` | collection | `NotificationDeliveries` (unchanged) | 5.2; slug `notification-deliveries` unchanged |
| `apps/cms/src/modules/notifications/notification-projector.test.ts` | `apps/cms/src/modules/notifications/message-plan.util.test.ts` | util (test) | — | 5.2 |
| `apps/cms/src/modules/notifications/notification-projector.ts` | `apps/cms/src/modules/notifications/message-plan.util.ts` | util | `EventContext`, `PlannedMessage`, `planEventMessages`, `notificationCopy` (unchanged) | 5.2; pure; after 4.3 its only consumer is `projector.job.ts` in the same module |
| `apps/cms/src/modules/notifications/notification.collection.ts` | — | collection | `Notifications` | unchanged |
| `apps/cms/src/modules/notifications/notification.operations.ts` | — | operations | `notificationHandlers`, `toNotificationProjection` | unchanged |
| `apps/cms/src/modules/orders/order-event.collection.ts` | `apps/cms/src/modules/orders/event.collection.ts` | collection | `OrderEvents` (unchanged) | 5.3; slug `order-events` unchanged |
| `apps/cms/src/modules/orders/order-item.collection.ts` | `apps/cms/src/modules/orders/item.collection.ts` | collection | `OrderItems` (unchanged) | 5.3; slug `order-items` unchanged |
| `apps/cms/src/modules/orders/order-lifecycle.test.ts` | `apps/cms/src/modules/orders/lifecycle.service.test.ts` | service (test) | — | 5.3 |
| `apps/cms/src/modules/orders/order-lifecycle.ts` | `apps/cms/src/modules/orders/lifecycle.service.ts` | service | `OrderStatus`, `ShippingProvider`, `LifecycleActor`, `TransitionTarget`, `ClosingTarget`, `TransitionRefusal`, `TransitionDecision`, `TransitionInput`, `isClosingTarget`, `decideTransition`, `StaffAction`, `staffActions`, `CustomerAction`, `customerActions` (unchanged) | 5.3; door exports `OrderStatus`, `TransitionRefusal` (payments) |
| `apps/cms/src/modules/orders/order-projection.test.ts` | `apps/cms/src/modules/orders/order.mapper.test.ts` | mapper (test) | — | 5.3 |
| `apps/cms/src/modules/orders/order-projection.ts` | `apps/cms/src/modules/orders/order.mapper.ts` | mapper | `OrderSummary`, `OrderDetail`, `SummaryContext`, `toOrderSummary`, `projectOrderItem`, `toOrderDetail` (unchanged) | 5.3; door exports `toOrderSummary` (checkout) |
| `apps/cms/src/modules/orders/order-staff-view.integration.test.ts` | `apps/cms/src/modules/orders/order.operations.integration.test.ts` | operations (test) | — | 5.3 |
| `apps/cms/src/modules/orders/order-tax-snapshot.integration.test.ts` | `apps/cms/src/modules/orders/tax-snapshot.util.integration.test.ts` | util (test) | — | 5.3 |
| `apps/cms/src/modules/orders/order-tax-snapshot.ts` | `apps/cms/src/modules/orders/tax-snapshot.util.ts` | util | `TaxSnapshot`, `readTaxSnapshot`, `writeNullTaxSnapshot` (unchanged) | 5.3; holds `Orders.hooks.beforeOperation[0] = writeNullTaxSnapshot` (no `before-operation` role; stays here); door exports `TaxSnapshot` (checkout) |
| `apps/cms/src/modules/orders/order-tracking.test.ts` | `apps/cms/src/modules/orders/tracking.util.test.ts` | util (test) | — | 5.3 |
| `apps/cms/src/modules/orders/order-tracking.ts` | `apps/cms/src/modules/orders/tracking.util.ts` | util | `trackingUrl` (unchanged) | 5.3 |
| `apps/cms/src/modules/orders/order-transitions.integration.test.ts` | `apps/cms/src/modules/orders/transition.service.integration.test.ts` | service (test) | — | 5.3; `../../jobs/order-expiry.task` → `./expiry.job` (4.3) |
| `apps/cms/src/modules/orders/order-transitions.ts` | `apps/cms/src/modules/orders/transition.service.ts` | service | `TransitionRequest`, `orderSummaryContext`, `hasVerifyingAttempt`, `verifyingOrderIds`, `staffActor`, `TrackingCodeRefusal`, `applyTrackingCode`, `logTrackingCodeSet`, `logOrderTransitioned`, `applyOrderTransition` (unchanged) | 5.3; 361 lines → Splits (6.2b); door exports `applyOrderTransition`, `logOrderTransitioned`, `orderSummaryContext`, `hasVerifyingAttempt`, `staffActor`, `TransitionRequest` |
| `apps/cms/src/modules/orders/order.collection.test.ts` | — | collection (test) | — | unchanged |
| `apps/cms/src/modules/orders/order.collection.ts` | — | collection | `Orders` | admin path string line 58 changes (4.3, Shared-file edits §C); inline `beforeOperation[0] = writeNullTaxSnapshot` |
| `apps/cms/src/modules/orders/order.operations.ts` | — | operations | `orderHandlers` | 383 lines → Splits (6.2b) |
| `apps/cms/src/modules/payments/payment-attempt.collection.ts` | `apps/cms/src/modules/payments/attempt.collection.ts` | collection | `PaymentAttempts` (unchanged) | 5.3; slug `payment-attempts` unchanged |
| `apps/cms/src/modules/payments/payment-verification-policy.test.ts` | `apps/cms/src/modules/payments/verification-policy.service.test.ts` | service (test) | — | 5.3 |
| `apps/cms/src/modules/payments/payment-verification-policy.ts` | `apps/cms/src/modules/payments/verification-policy.service.ts` | service | `PrepareDecision`, `VERIFYING_LEASE_MS`, `PrepareInput`, `decidePrepare` (unchanged) | 5.3 |
| `apps/cms/src/modules/payments/payment-verification.collection.ts` | `apps/cms/src/modules/payments/verification.collection.ts` | collection | `PaymentVerifications` (unchanged) | 5.3; slug `payment-verifications` unchanged |
| `apps/cms/src/modules/payments/payment-verification.integration.test.ts` | `apps/cms/src/modules/payments/payment.operations.integration.test.ts` | operations (test) | — | 5.3; `../../jobs/order-expiry.task` → `@/modules/orders` (`expireOrder`); `../orders/order.operations` → `@/modules/orders` (`orderHandlers`) |
| `apps/cms/src/modules/payments/payment.collection.ts` | — | collection | `Payments` | unchanged |
| `apps/cms/src/modules/payments/payment.operations.ts` | — | operations | `paymentHandlers` | 768 lines → Splits (6.2a) |
| `apps/cms/src/modules/refunds/payment-refund.collection.ts` | — | collection | `PaymentRefunds` | unchanged (`payment-` does not repeat `refunds`) |
| `apps/cms/src/modules/refunds/refunds.integration.test.ts` | `apps/cms/src/modules/refunds/refund.service.integration.test.ts` | service (test) | — | 5.3; `../payments/payment.operations`, `../orders/order.operations` → doors; `../operations.access` → `@/shared/lib` |
| `apps/cms/src/modules/refunds/refunds.test.ts` | `apps/cms/src/modules/refunds/refund.service.test.ts` | service (test) | — | 5.3 |
| `apps/cms/src/modules/refunds/refunds.ts` | `apps/cms/src/modules/refunds/refund.service.ts` | service | 19 exports (`RefundCause` … `lockPendingRefund`) unchanged | 5.3; 313 lines → Splits (6.2b); door exports the 16 names used by orders/payments |
| `apps/cms/src/modules/reviews/review-aggregates.integration.test.ts` | `apps/cms/src/modules/reviews/review.operations.integration.test.ts` | operations (test) | — | 5.4 |
| `apps/cms/src/modules/reviews/review-aggregates.test.ts` | `apps/cms/src/modules/reviews/aggregates.util.test.ts` | util (test) | — | 5.4 |
| `apps/cms/src/modules/reviews/review-aggregates.ts` | `apps/cms/src/modules/reviews/aggregates.util.ts` | util | `AggregateDelta`, `RatingSummary`, `aggregateDelta`, `ratingSummary`, `EMPTY_REVIEW_AGGREGATES` (unchanged) | 5.4; door exports `EMPTY_REVIEW_AGGREGATES`, `ratingSummary` (catalog, seed, fixtures) |
| `apps/cms/src/modules/reviews/review.collection.ts` | — | collection | `Reviews` | unchanged; inline `beforeChange[0..1] = deriveCreatedReview, lockPreviousStatus`, `afterChange[0] = applyRatingAggregate` then revalidator spread |
| `apps/cms/src/modules/reviews/review.operations.ts` | — | operations | `reviewHandlers` | unchanged |
| `apps/cms/src/modules/settings/_setting-values.ts` | `apps/cms/src/modules/settings/value.schema.ts` | schema | `settingBoolean`, `settingEnum`, `settingInteger`, `settingText`, `settingNullableText`, `settingNullableMoney`, `settingRowList`, `settingRelationIds`, `settingEnumList`, `settingGroup`, `readSettingsGlobal` (unchanged) | 5.4; drops `_`: sms imports it today (ST-05 cross-module `_` import); door exports the 6 names sms uses |
| `apps/cms/src/modules/settings/commerce-policy.global.ts` | — | global | `CommercePolicyGlobal` | unchanged |
| `apps/cms/src/modules/settings/commerce-policy.ts` | `apps/cms/src/modules/settings/commerce-policy.service.ts` | service | `CommercePolicy`, `CustomerCancelUntil`, `parseCommercePolicy`, `readCommercePolicy` (unchanged) | 5.4; door exports `CommercePolicy`, `CustomerCancelUntil`, `readCommercePolicy` |
| `apps/cms/src/modules/settings/settings-readers.test.ts` | `apps/cms/src/modules/settings/commerce-policy.service.test.ts` | service (test) | — | 5.4; also covers `store-settings.service.ts` (2 targets) — flagged |
| `apps/cms/src/modules/settings/store-settings.ts` | `apps/cms/src/modules/settings/store-settings.service.ts` | service | `StoreSettings`, `parseStoreSettings`, `readStoreSettings` (unchanged) | 5.4; door exports `StoreSettings`, `readStoreSettings` |
| `apps/cms/src/modules/sms/count-sms-to-phone.ts` | `apps/cms/src/modules/sms/phone-count.service.ts` | service | `countSmsToPhoneSince` (unchanged) | 5.4 |
| `apps/cms/src/modules/sms/create-sms-delivery.ts` | `apps/cms/src/modules/sms/delivery.service.ts` | service | `createSmsDelivery` (unchanged) | 5.4; consumers: both jobs (projector in notifications → door) |
| `apps/cms/src/modules/sms/kavenegar-client.test.ts` | `apps/cms/src/modules/sms/kavenegar.adapter.test.ts` | adapter (test) | — | 5.4 |
| `apps/cms/src/modules/sms/kavenegar-client.ts` | `apps/cms/src/modules/sms/kavenegar.adapter.ts` | adapter | `SmsSendResult`, `buildLookupRequest`, `interpretLookupResponse`, `providerResponseLog`, `sendLookup`, `fetchCredit` (unchanged) | 5.4 |
| `apps/cms/src/modules/sms/secret-box.test.ts` | `apps/cms/src/modules/sms/secret-box.util.test.ts` | util (test) | — | 5.4 |
| `apps/cms/src/modules/sms/secret-box.ts` | `apps/cms/src/modules/sms/secret-box.util.ts` | util | `sealSecret`, `openSecret`, `maskSecret`, `isMaskedSecret` (unchanged) | 5.4 |
| `apps/cms/src/modules/sms/send-sms.ts` | `apps/cms/src/modules/sms/send.service.ts` | service | `SmsSkipped`, `SmsTemplateSendResult`, `sendPreparedSms`, `sendTemplateSms` (unchanged) | 5.4; door exports `sendPreparedSms`, `SmsTemplateSendResult` (auth) |
| `apps/cms/src/modules/sms/sms-daily-limit.ts` | `apps/cms/src/modules/sms/daily-limit.service.ts` | service | `isUnderSmsDailyLimit` (unchanged) | 5.4; door export (auth) |
| `apps/cms/src/modules/sms/sms-delivery-outcome.test.ts` | `apps/cms/src/modules/sms/delivery-outcome.util.test.ts` | util (test) | — | 5.4 |
| `apps/cms/src/modules/sms/sms-delivery-outcome.ts` | `apps/cms/src/modules/sms/delivery-outcome.util.ts` | util | `SmsDeliveryOutcome`, `deliveryOutcome` (unchanged) | 5.4 |
| `apps/cms/src/modules/sms/sms-settings.global.ts` | `apps/cms/src/modules/sms/settings.global.ts` | global | `SmsSettingsGlobal` (unchanged) | 5.4; slug `sms-settings` unchanged; admin path strings lines 29, 34 change in 4.3; field hooks `apiKey.afterRead[+1] = apiKeyAfterRead`, `apiKey.beforeChange[+1] = apiKeyBeforeChange` (appended after the field's own) — order unchanged |
| `apps/cms/src/modules/sms/sms-settings.test.ts` | `apps/cms/src/modules/sms/settings.service.test.ts` | service (test) | — | 5.4; `../../lib/env` → `@/shared/lib` |
| `apps/cms/src/modules/sms/sms-settings.ts` | `apps/cms/src/modules/sms/settings.service.ts` | service | `SmsRuntimeSettings`, `SmsSendPlan`, `apiKeyBeforeChange`, `apiKeyAfterRead`, `readSmsSettings`, `resolveSmsSend` (unchanged) | 5.4; `../settings/_setting-values` → `@/modules/settings`; door exports `readSmsSettings`, `resolveSmsSend`, `SmsRuntimeSettings` |
| `apps/cms/src/modules/sms/sms-tokens.test.ts` | `apps/cms/src/modules/sms/tokens.util.test.ts` | util (test) | — | 5.4 |
| `apps/cms/src/modules/sms/sms-tokens.ts` | `apps/cms/src/modules/sms/tokens.util.ts` | util | `TOKEN10_MAX_SPACES`, `TOKEN20_MAX_SPACES`, `SmsTokenData`, `sanitizeToken`, `buildSmsTokens` (unchanged) | 5.4; door exports `buildSmsTokens`, `SmsTokenData` |
| `apps/cms/src/modules/sms/sms.operations.ts` | `apps/cms/src/modules/sms/admin.operations.ts` | operations | `smsHandlers` | 5.4; R-P2-3 (`sms` = folder): staff-panel handlers `getCredit`, `sendTest` |
| `apps/cms/src/modules/wishlist/wishlist-item.collection.ts` | `apps/cms/src/modules/wishlist/item.collection.ts` | collection | `WishlistItems` (unchanged) | 5.4; slug `wishlist-items` unchanged |
| `apps/cms/src/modules/wishlist/wishlist.integration.test.ts` | `apps/cms/src/modules/wishlist/item.operations.integration.test.ts` | operations (test) | — | 5.4; R-P2-3 |
| `apps/cms/src/modules/wishlist/wishlist.operations.ts` | `apps/cms/src/modules/wishlist/item.operations.ts` | operations | `wishlistHandlers` | 5.4; R-P2-3 (`wishlist` = folder): wishlist item handlers |
| (new) | `apps/cms/src/modules/auth/index.ts` | door | see Module doors | 4.3 |
| (new) | `apps/cms/src/modules/carts/index.ts` | door | see Module doors | 4.3 |
| (new) | `apps/cms/src/modules/catalog/index.ts` | door | see Module doors | 4.3 |
| (new) | `apps/cms/src/modules/checkout/index.ts` | door | see Module doors | 4.3 |
| (new) | `apps/cms/src/modules/content/index.ts` | door | see Module doors | 4.3 |
| (new) | `apps/cms/src/modules/customers/index.ts` | door | see Module doors | 4.3 |
| (new) | `apps/cms/src/modules/health/index.ts` | door | see Module doors | 4.3 |
| (new) | `apps/cms/src/modules/inquiries/index.ts` | door | see Module doors | 4.3 |
| (new) | `apps/cms/src/modules/integration/index.ts` | door | see Module doors | 4.3 |
| (new) | `apps/cms/src/modules/notifications/index.ts` | door | see Module doors | 4.3 |
| (new) | `apps/cms/src/modules/orders/index.ts` | door | see Module doors | 4.3 |
| (new) | `apps/cms/src/modules/payments/index.ts` | door | see Module doors | 4.3 |
| (new) | `apps/cms/src/modules/refunds/index.ts` | door | see Module doors | 4.3 |
| (new) | `apps/cms/src/modules/reviews/index.ts` | door | see Module doors | 4.3 |
| (new) | `apps/cms/src/modules/settings/index.ts` | door | see Module doors | 4.3 |
| (new) | `apps/cms/src/modules/sms/index.ts` | door | see Module doors | 4.3 |
| (new) | `apps/cms/src/modules/wishlist/index.ts` | door | see Module doors | 4.3 |
| (new) | `apps/cms/src/shared/lib/index.ts` | door | see Module doors | 4.2 |
| (new) | `apps/cms/src/modules/health/query-route.endpoint.ts` | endpoint | `healthQueryGet`, `healthQueryHead` (new; body of `app/api/health/route.ts`) | 4.3; see Mounts |
| `apps/cms/public/apple-touch-icon.png` | — | — | — | unchanged (static asset) |
| `apps/cms/public/favicon.ico` | — | — | — | unchanged (static asset) |
| `apps/cms/public/icon-192-maskable.png` | — | — | — | unchanged (static asset) |
| `apps/cms/public/icon-192.png` | — | — | — | unchanged (static asset) |
| `apps/cms/public/icon-512-maskable.png` | — | — | — | unchanged (static asset) |
| `apps/cms/public/icon-512.png` | — | — | — | unchanged (static asset) |
| `apps/cms/public/next.svg` | — | — | — | unchanged (static asset) |
| `apps/cms/public/vercel.svg` | — | — | — | unchanged (static asset) |
| `apps/cms/src/migrations/20260924_085351_baseline.json` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20260924_085351_baseline.ts` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261003_120000_order_sequence.ts` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261203_235700_staff_reset_password_requested_at.ts` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261203_235755_remove_cache_invalidate_events.json` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261203_235755_remove_cache_invalidate_events.ts` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261204_002651_commerce_policy_and_store_settings.json` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261204_002651_commerce_policy_and_store_settings.ts` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261204_010044_order_core.json` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261204_010044_order_core.ts` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261204_095812_payment_verification.json` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261204_095812_payment_verification.ts` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261204_120822_customer_session_version.json` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261204_120822_customer_session_version.ts` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261204_140907_legal_pages.json` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261204_140907_legal_pages.ts` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261204_162639_refund_lifecycle.json` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261204_162639_refund_lifecycle.ts` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261205_003618_sms_settings.json` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261205_003618_sms_settings.ts` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261205_004913_sms_deliveries.json` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261205_004913_sms_deliveries.ts` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261205_015248_shipping_and_tax.json` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261205_015248_shipping_and_tax.ts` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261205_025704_review_aggregates.json` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/20261205_025704_review_aggregates.ts` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/migrations/index.ts` | — | — | — | exempt dir `migrations`; never edited |
| `apps/cms/src/seed/assets/images/3f8499d3e0521afc7dead4d4452d76ca56a0fc02.png` | `apps/cms/scripts/seed/assets/images/3f8499d3e0521afc7dead4d4452d76ca56a0fc02.png` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/6651308e119549dfd434991bebc837f935a447aa.png` | `apps/cms/scripts/seed/assets/images/6651308e119549dfd434991bebc837f935a447aa.png` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/82f4c60908fafe890e4f078b3f4d33fb2f587bde.png` | `apps/cms/scripts/seed/assets/images/82f4c60908fafe890e4f078b3f4d33fb2f587bde.png` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/arbaeen-cap.jpg` | `apps/cms/scripts/seed/assets/images/blog/arbaeen-cap.jpg` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/custom-print-cap.jpg` | `apps/cms/scripts/seed/assets/images/blog/custom-print-cap.jpg` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/default-blog.webp` | `apps/cms/scripts/seed/assets/images/blog/default-blog.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/embroidered-custom-cap.jpg` | `apps/cms/scripts/seed/assets/images/blog/embroidered-custom-cap.jpg` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/english-flat-cap.jpg` | `apps/cms/scripts/seed/assets/images/blog/english-flat-cap.jpg` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/kids-knit-hat.jpg` | `apps/cms/scripts/seed/assets/images/blog/kids-knit-hat.jpg` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/kids-winter-hat.jpg` | `apps/cms/scripts/seed/assets/images/blog/kids-winter-hat.jpg` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/mens-winter-hat.jpg` | `apps/cms/scripts/seed/assets/images/blog/mens-winter-hat.jpg` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-10175-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-10175-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-10586-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-10586-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-10673-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-10673-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-10888-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-10888-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-13045-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-13045-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-14116-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-14116-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-15257-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-15257-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-16212-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-16212-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-17879-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-17879-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-18605-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-18605-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-19786-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-19786-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-20097-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-20097-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-23926-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-23926-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-30938-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-30938-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-31125-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-31125-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-31322-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-31322-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-31384-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-31384-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-32544-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-32544-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-35320-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-35320-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-35397-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-35397-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-35828-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-35828-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-35994-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-35994-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-36076-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-36076-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-36185-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-36185-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-40004-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-40004-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-45388-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-45388-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-45412-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-45412-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/post-8770-cover.webp` | `apps/cms/scripts/seed/assets/images/blog/post-8770-cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/russian-hat-history.jpg` | `apps/cms/scripts/seed/assets/images/blog/russian-hat-history.jpg` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/russian-hat.jpg` | `apps/cms/scripts/seed/assets/images/blog/russian-hat.jpg` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/visor-cap-guide.jpg` | `apps/cms/scripts/seed/assets/images/blog/visor-cap-guide.jpg` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/winter-hat-guide.jpg` | `apps/cms/scripts/seed/assets/images/blog/winter-hat-guide.jpg` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/blog/womens-winter-hat.jpg` | `apps/cms/scripts/seed/assets/images/blog/womens-winter-hat.jpg` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/brand-story/b35d7d6f19fe3c443b49e9d1f3d485ecee90700c.png` | `apps/cms/scripts/seed/assets/images/brand-story/b35d7d6f19fe3c443b49e9d1f3d485ecee90700c.png` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/brand-story/be70c767e2b8219267b67e2c9b7692699023601e.png` | `apps/cms/scripts/seed/assets/images/brand-story/be70c767e2b8219267b67e2c9b7692699023601e.png` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/adult-tricot-beanie/cover.webp` | `apps/cms/scripts/seed/assets/images/products/adult-tricot-beanie/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/adult-tricot-beanie/gallery-01.webp` | `apps/cms/scripts/seed/assets/images/products/adult-tricot-beanie/gallery-01.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/adult-tricot-beanie/gallery-02.webp` | `apps/cms/scripts/seed/assets/images/products/adult-tricot-beanie/gallery-02.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/adult-tricot-beanie/gallery-03.webp` | `apps/cms/scripts/seed/assets/images/products/adult-tricot-beanie/gallery-03.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/bear-fantasy-baseball-cap/cover.webp` | `apps/cms/scripts/seed/assets/images/products/bear-fantasy-baseball-cap/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/bear-fantasy-baseball-cap/gallery-01.webp` | `apps/cms/scripts/seed/assets/images/products/bear-fantasy-baseball-cap/gallery-01.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/bear-fantasy-baseball-cap/gallery-02.webp` | `apps/cms/scripts/seed/assets/images/products/bear-fantasy-baseball-cap/gallery-02.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/bear-fantasy-baseball-cap/gallery-03.webp` | `apps/cms/scripts/seed/assets/images/products/bear-fantasy-baseball-cap/gallery-03.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/black-formal-fedora/cover.webp` | `apps/cms/scripts/seed/assets/images/products/black-formal-fedora/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/black-formal-fedora/gallery-01.webp` | `apps/cms/scripts/seed/assets/images/products/black-formal-fedora/gallery-01.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/black-formal-fedora/gallery-02.webp` | `apps/cms/scripts/seed/assets/images/products/black-formal-fedora/gallery-02.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/black-formal-fedora/gallery-03.webp` | `apps/cms/scripts/seed/assets/images/products/black-formal-fedora/gallery-03.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/black-twill-baseball-cap/cover.webp` | `apps/cms/scripts/seed/assets/images/products/black-twill-baseball-cap/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/black-twill-baseball-cap/gallery-01.webp` | `apps/cms/scripts/seed/assets/images/products/black-twill-baseball-cap/gallery-01.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/black-twill-baseball-cap/gallery-02.webp` | `apps/cms/scripts/seed/assets/images/products/black-twill-baseball-cap/gallery-02.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/camouflage-cotton-cowboy-hat/cover.webp` | `apps/cms/scripts/seed/assets/images/products/camouflage-cotton-cowboy-hat/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/camouflage-cotton-cowboy-hat/gallery-01.webp` | `apps/cms/scripts/seed/assets/images/products/camouflage-cotton-cowboy-hat/gallery-01.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/camouflage-cotton-cowboy-hat/gallery-02.webp` | `apps/cms/scripts/seed/assets/images/products/camouflage-cotton-cowboy-hat/gallery-02.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/camouflage-cotton-cowboy-hat/gallery-03.webp` | `apps/cms/scripts/seed/assets/images/products/camouflage-cotton-cowboy-hat/gallery-03.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/cap-size-adjustment-strap/cover.webp` | `apps/cms/scripts/seed/assets/images/products/cap-size-adjustment-strap/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/cap-size-adjustment-strap/gallery-01.webp` | `apps/cms/scripts/seed/assets/images/products/cap-size-adjustment-strap/gallery-01.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/cap-size-adjustment-strap/gallery-02.webp` | `apps/cms/scripts/seed/assets/images/products/cap-size-adjustment-strap/gallery-02.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/classic-english-flat-cap/cover.webp` | `apps/cms/scripts/seed/assets/images/products/classic-english-flat-cap/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/classic-imported-fedora/cover.webp` | `apps/cms/scripts/seed/assets/images/products/classic-imported-fedora/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/classic-imported-fedora/gallery-01.webp` | `apps/cms/scripts/seed/assets/images/products/classic-imported-fedora/gallery-01.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/classic-imported-fedora/gallery-02.webp` | `apps/cms/scripts/seed/assets/images/products/classic-imported-fedora/gallery-02.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/classic-imported-fedora/gallery-03.webp` | `apps/cms/scripts/seed/assets/images/products/classic-imported-fedora/gallery-03.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/corduroy-captain-hat/cover.webp` | `apps/cms/scripts/seed/assets/images/products/corduroy-captain-hat/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/corduroy-captain-hat/gallery-01.webp` | `apps/cms/scripts/seed/assets/images/products/corduroy-captain-hat/gallery-01.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/corduroy-captain-hat/gallery-02.webp` | `apps/cms/scripts/seed/assets/images/products/corduroy-captain-hat/gallery-02.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/corduroy-captain-hat/gallery-03.webp` | `apps/cms/scripts/seed/assets/images/products/corduroy-captain-hat/gallery-03.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/embroidered-sport-cotton-cap/cover.webp` | `apps/cms/scripts/seed/assets/images/products/embroidered-sport-cotton-cap/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/embroidered-sport-cotton-cap/gallery-01.webp` | `apps/cms/scripts/seed/assets/images/products/embroidered-sport-cotton-cap/gallery-01.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/embroidered-sport-cotton-cap/gallery-02.webp` | `apps/cms/scripts/seed/assets/images/products/embroidered-sport-cotton-cap/gallery-02.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/floral-straw-beach-hat/cover.webp` | `apps/cms/scripts/seed/assets/images/products/floral-straw-beach-hat/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/floral-straw-beach-hat/gallery-01.webp` | `apps/cms/scripts/seed/assets/images/products/floral-straw-beach-hat/gallery-01.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/floral-straw-beach-hat/gallery-02.webp` | `apps/cms/scripts/seed/assets/images/products/floral-straw-beach-hat/gallery-02.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/floral-straw-beach-hat/gallery-03.webp` | `apps/cms/scripts/seed/assets/images/products/floral-straw-beach-hat/gallery-03.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/fur-russian-earflap-hat/cover.webp` | `apps/cms/scripts/seed/assets/images/products/fur-russian-earflap-hat/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/fur-russian-earflap-hat/gallery-01.webp` | `apps/cms/scripts/seed/assets/images/products/fur-russian-earflap-hat/gallery-01.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/fur-russian-earflap-hat/gallery-02.webp` | `apps/cms/scripts/seed/assets/images/products/fur-russian-earflap-hat/gallery-02.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/fur-russian-earflap-hat/gallery-03.webp` | `apps/cms/scripts/seed/assets/images/products/fur-russian-earflap-hat/gallery-03.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49716-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49716-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49716-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49716-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49727-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49727-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49727-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49727-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49732-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49732-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49732-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49732-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49743-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49743-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49775-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49775-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49775-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49775-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49789-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49789-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49807-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49807-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49810-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49810-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49810-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49810-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49835-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49835-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49853-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49853-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49853-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49853-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49860-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49860-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49869-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49869-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49890-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49890-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49900-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49900-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49904-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49904-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49906-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49906-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49906-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49906-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49966-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49966-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49970-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49970-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49976-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49976-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49979-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49979-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49988-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49988-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49999-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49999-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-49999-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-49999-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50002-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50002-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50097-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50097-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50157-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50157-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50189-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50189-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50192-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50192-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50192-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50192-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50223-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50223-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50223-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50223-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50285-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50285-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50285-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50285-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50298-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50298-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50298-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50298-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50333-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50333-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50333-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50333-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50379-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50379-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50386-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50386-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50389-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50389-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50391-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50391-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50391-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50391-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50408-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50408-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50413-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50413-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50416-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50416-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50416-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50416-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50421-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50421-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50425-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50425-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50427-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50427-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50430-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50430-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50443-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50443-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50459-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50459-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50464-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50464-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50467-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50467-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50469-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50469-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50472-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50472-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50474-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50474-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50477-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50477-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50479-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50479-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50481-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50481-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50484-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50484-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50487-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50487-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50527-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50527-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50527-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50527-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50535-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50535-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50535-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50535-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50549-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50549-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50549-2.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50549-2.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50560-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50560-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50568-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50568-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/klt-50574-1.webp` | `apps/cms/scripts/seed/assets/images/products/klt-50574-1.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/printed-cotton-baseball-cap/cover.webp` | `apps/cms/scripts/seed/assets/images/products/printed-cotton-baseball-cap/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/printed-cotton-baseball-cap/gallery-01.webp` | `apps/cms/scripts/seed/assets/images/products/printed-cotton-baseball-cap/gallery-01.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/printed-cotton-baseball-cap/gallery-02.webp` | `apps/cms/scripts/seed/assets/images/products/printed-cotton-baseball-cap/gallery-02.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/printed-cotton-baseball-cap/gallery-03.webp` | `apps/cms/scripts/seed/assets/images/products/printed-cotton-baseball-cap/gallery-03.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/promotional-cotton-cap/cover.webp` | `apps/cms/scripts/seed/assets/images/products/promotional-cotton-cap/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/promotional-cotton-cap/gallery-01.webp` | `apps/cms/scripts/seed/assets/images/products/promotional-cotton-cap/gallery-01.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/promotional-cotton-cap/gallery-02.webp` | `apps/cms/scripts/seed/assets/images/products/promotional-cotton-cap/gallery-02.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/promotional-cotton-cap/gallery-03.webp` | `apps/cms/scripts/seed/assets/images/products/promotional-cotton-cap/gallery-03.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/reversible-cotton-bucket-hat/cover.webp` | `apps/cms/scripts/seed/assets/images/products/reversible-cotton-bucket-hat/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/reversible-cotton-bucket-hat/gallery-01.webp` | `apps/cms/scripts/seed/assets/images/products/reversible-cotton-bucket-hat/gallery-01.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/reversible-cotton-bucket-hat/gallery-02.webp` | `apps/cms/scripts/seed/assets/images/products/reversible-cotton-bucket-hat/gallery-02.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/simple-color-knit-beanie/cover.webp` | `apps/cms/scripts/seed/assets/images/products/simple-color-knit-beanie/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/simple-color-knit-beanie/gallery-01.webp` | `apps/cms/scripts/seed/assets/images/products/simple-color-knit-beanie/gallery-01.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/simple-color-knit-beanie/gallery-02.webp` | `apps/cms/scripts/seed/assets/images/products/simple-color-knit-beanie/gallery-02.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/simple-color-knit-beanie/gallery-03.webp` | `apps/cms/scripts/seed/assets/images/products/simple-color-knit-beanie/gallery-03.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/turkish-leather-baseball-cap/cover.webp` | `apps/cms/scripts/seed/assets/images/products/turkish-leather-baseball-cap/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/turkish-leather-baseball-cap/gallery-01.webp` | `apps/cms/scripts/seed/assets/images/products/turkish-leather-baseball-cap/gallery-01.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/turkish-leather-baseball-cap/gallery-02.webp` | `apps/cms/scripts/seed/assets/images/products/turkish-leather-baseball-cap/gallery-02.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/turkish-leather-baseball-cap/gallery-03.webp` | `apps/cms/scripts/seed/assets/images/products/turkish-leather-baseball-cap/gallery-03.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/womens-sequin-mesh-cap/cover.webp` | `apps/cms/scripts/seed/assets/images/products/womens-sequin-mesh-cap/cover.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/womens-sequin-mesh-cap/gallery-01.webp` | `apps/cms/scripts/seed/assets/images/products/womens-sequin-mesh-cap/gallery-01.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/womens-sequin-mesh-cap/gallery-02.webp` | `apps/cms/scripts/seed/assets/images/products/womens-sequin-mesh-cap/gallery-02.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |
| `apps/cms/src/seed/assets/images/products/womens-sequin-mesh-cap/gallery-03.webp` | `apps/cms/scripts/seed/assets/images/products/womens-sequin-mesh-cap/gallery-03.webp` | — | — | owner 4.2; D5 (asset, path relative to `source-data.ts` kept) |

### Hook registration (order preserved)

The rows above split the three `*.hooks.ts` files and `reserved-slugs.ts` into one role file per hook function. Each function keeps its registration slot. Only its import path changes. Expected fingerprint: identical hook counts per collection.

| collection or global (slug) | hook array | index | function | file after |
| --- | --- | --- | --- | --- |
| `Discounts` (`discounts`) | `beforeChange` | 0 | `validateDiscountScopeChange` | `apps/cms/src/modules/checkout/_discount-scope.before-change.ts` |
| `Discounts` (`discounts`) | `beforeValidate` | 0 | `validateDiscount` (inline) | `discount.collection.ts` (unchanged) |
| `DiscountProducts` (`discount-products`) | `beforeChange` | 0 | `validateDiscountTargetChange("products")` | `apps/cms/src/modules/checkout/_discount-target.before-change.ts` |
| `DiscountProducts` (`discount-products`) | `beforeDelete` | 0 | `preventActiveDiscountTargetDelete("products")` | `apps/cms/src/modules/checkout/_discount-target-delete.service.ts` (D7) |
| `DiscountCategories` (`discount-categories`) | `beforeChange` | 0 | `validateDiscountTargetChange("categories")` | `apps/cms/src/modules/checkout/_discount-target.before-change.ts` |
| `DiscountCategories` (`discount-categories`) | `beforeDelete` | 0 | `preventActiveDiscountTargetDelete("categories")` | `apps/cms/src/modules/checkout/_discount-target-delete.service.ts` (D7) |
| `Articles` (`articles`) | `beforeChange` | 0 | `stampPublication` (local; reached through `...articlePublicationHooks`, spread before `...revalidator.hooks("articles", …)`) | `apps/cms/src/modules/content/article-publication.before-change.ts` |
| `Pages` (`pages`) | `beforeValidate` | 0 | `rejectReservedPageSlug` (key after `...revalidator.hooks("pages", …)`) | `apps/cms/src/modules/content/_reserved-slug.before-validate.ts` |
| `StoreSettingsGlobal` (`store-settings`) | `beforeValidate` | 0 | `validateTrustBadgePairs` (key after `...revalidator.globalHooks("store-settings", …)`) | `apps/cms/src/modules/content/_trust-badges.before-validate.ts` |

Hooks that are not in a `*.hooks.ts` file stay where they are (not split by this plan): `Customers` `beforeChange[0]`/`afterChange[0]` (`session-version.service.ts`), `Staff` `beforeOperation[0]`/`beforeValidate[0]` (inline), `Media` `beforeOperation[0]` (inline), `ProductMedia` `beforeChange[0]`, `Categories`/`Products`/`ProductVariants` inline `beforeChange`, `Orders` `beforeOperation[0] = writeNullTaxSnapshot` (`tax-snapshot.util.ts`), `Reviews` inline `beforeChange[0..1]`/`afterChange[0]`, `OutboxEvents` inline `beforeValidate[0]`, the `apiKey` field hooks of `SmsSettingsGlobal`. `beforeOperation` and `beforeDelete` have no role in the closed table (see `## Unclear role`).

### Module doors (`index.ts`)

Each door re-exports only what `payload.config.ts`, another module, `scripts/`, `test/` or an app mount uses. Owner: 4.3 creates the doors with today's file names; each Phase 5 lane updates the `from "./…"` targets of its own doors after its renames. A name is exported from exactly one file.

| door | exports (consumer) |
| --- | --- |
| `apps/cms/src/modules/auth/index.ts` | `AuthChallenges`, `Customers`, `ServiceAccounts`, `Staff`, `authHandlers` (config); `hashCustomerPassword` (seed); `customerDisplayName`, `isCustomerProfileComplete` (customers); `requireCustomer`, `requireCartOwner`, `type CartOwner` (carts, checkout, customers, notifications, orders, payments, reviews, wishlist) |
| `apps/cms/src/modules/carts/index.ts` | `Carts`, `CartItems`, `cartHandlers` (config; auth test) |
| `apps/cms/src/modules/catalog/index.ts` | `Categories`, `Media`, `Products`, `ProductVariants`, `ProductCategories`, `ProductMedia`, `Tags`, `ProductTags` (config; integration and content tests); `catalogHandlers` (config, content); `toMedia` (carts, content); `quotePricingItems` (carts, checkout); `toProductCard` (wishlist); `StockError`, `classifyStockError`, `stockOperationError` (checkout, orders; from `stock.errors.ts`); `adjustStock`, `releaseOrderStock` (checkout, orders) |
| `apps/cms/src/modules/checkout/index.ts` | `ShippingMethods`, `Discounts`, `DiscountProducts`, `DiscountCategories`, `DiscountRedemptions`, `checkoutHandlers` (config; auth test; integration test for `ShippingMethods`); `resolveDiscountEvaluation` (carts) |
| `apps/cms/src/modules/content/index.ts` | `ArticleCategories`, `Articles`, `Pages`, `Faqs`, `Navigation`, `StoreSettingsGlobal`, `LegalPagesGlobal`, `contentHandlers` (config; integration test); `seedGlobalOnce` (seed); `articlePublicationHooks` (integration test) |
| `apps/cms/src/modules/customers/index.ts` | `Addresses`, `customerHandlers` (config; auth test); `toAddress` (checkout) |
| `apps/cms/src/modules/health/index.ts` | `createCmsHealthRoute`, `createProtectedCmsHealthRoute`, `healthQueryGet`, `healthQueryHead` (app mounts) |
| `apps/cms/src/modules/inquiries/index.ts` | `Inquiries`, `inquiryHandlers` (config) |
| `apps/cms/src/modules/integration/index.ts` | `OutboxEvents` (config); `revalidator`; `productDocumentTags`, `productRelationTags`, `categoryTags`, `tagCollectionTags`, `pageTags`, `articleTags`, `articleCategoryTags`, `faqTags`, `navigationTags`, `storeSettingsTags`, `reviewTags`, `shippingMethodTags`, `globalTags` (catalog, checkout, content, reviews, settings) |
| `apps/cms/src/modules/notifications/index.ts` | `Notifications`, `NotificationDeliveries`, `notificationHandlers`, `notificationProjectorJob` (config) |
| `apps/cms/src/modules/orders/index.ts` | `Orders`, `OrderItems`, `OrderEvents`, `orderHandlers`, `orderExpiryJob` (config; auth, payments, refunds tests); `expireOrder` (payments test); `type OrderStatus` (payments); `toOrderSummary`, `type TaxSnapshot`, `orderSummaryContext` (checkout); `applyOrderTransition`, `logOrderTransitioned`, `hasVerifyingAttempt`, `staffActor`, `type TransitionRequest` (payments) |
| `apps/cms/src/modules/payments/index.ts` | `Payments`, `PaymentAttempts`, `PaymentVerifications`, `paymentHandlers` (config; auth and refunds tests) |
| `apps/cms/src/modules/refunds/index.ts` | `PaymentRefunds` (config); `refundProjection`, `logRefundMilestone`, `openRefund`, `type RefundActor`, `remainingRefundable`, `SYSTEM_REFUND_ACTOR`, `awaitsRefundDestination`, `customerOrderRefunds`, `lockOrderRefundStatus`, `needsRefundDestination`, `ordersNeedingRefundDestination`, `staffOrderRefunds`, `CLEARED_DESTINATION`, `lockPayment`, `lockPendingRefund`, `paymentStatusAfterRefund` (orders, payments) |
| `apps/cms/src/modules/reviews/index.ts` | `Reviews`, `reviewHandlers` (config); `EMPTY_REVIEW_AGGREGATES` (catalog, seed, fixtures); `ratingSummary` (catalog) |
| `apps/cms/src/modules/settings/index.ts` | `CommercePolicyGlobal` (config); `readCommercePolicy`, `type CommercePolicy`, `type CustomerCancelUntil` (carts, checkout, orders, reviews); `readStoreSettings`, `type StoreSettings` (checkout, content); `readSettingsGlobal`, `settingBoolean`, `settingGroup`, `settingInteger`, `settingNullableText`, `settingRowList` (sms) |
| `apps/cms/src/modules/sms/index.ts` | `SmsSettingsGlobal`, `smsHandlers`, `smsDeliveryJob` (config); `createSmsDelivery`, `resolveSmsSend`, `type SmsRuntimeSettings`, `type SmsTokenData` (notifications); `sendPreparedSms`, `type SmsTemplateSendResult`, `isUnderSmsDailyLimit`, `buildSmsTokens`, `readSmsSettings` (auth) |
| `apps/cms/src/modules/wishlist/index.ts` | `WishlistItems`, `wishlistHandlers` (config) |
| `apps/cms/src/shared/lib/index.ts` | `cmsEnv`; `currentCmsLogger`, `writeCmsEvent`, `writeCmsError`, `writeCmsTrace`, `withCmsRequestLogging`, `instrumentPayloadRoute`; `withCmsJob`, `logCmsJobItemError`; `instrumentCmsOperationHandlers`; `isUniqueViolation`; `postgresTransaction`, `lockOrderForUpdate`, `lockPaymentAttemptForUpdate`, `lockNewestCartForCustomer`, `lockCartsForUpdate`, `lockProductsForPricing`, `lockDiscountForUpdate`; `relationId`; `editorFeatures`, `configureRichTextEditor`; `storefrontPreview`; `adminOnly`, `hiddenUnlessAdmin`, `hiddenUnlessStaff`, `isAdmin`, `isCustomer`, `isService`, `isStaff`, `nobody`, `ownCustomerRecord`, `ownerOrPrivileged`, `ownerThroughOrPrivileged`, `publicRead`, `publishedOrStaff`, `serverOnlyField`, `serviceOrAdmin`, `serviceOrStaff`, `staffOnly`, `staffOnlyField`; `cmsOperationAccess`, `serviceOperationAccess`; `localizeCollection`, `localizeGlobal`. Not exported: `_secret.util.ts`, `_admin-field-labels.constants.ts`, `class-names.util.ts` (0 consumers) |

Door graph after 4.3 (no cycle): `integration → shared`; `settings → integration`; `sms → settings`; `auth → sms`; `reviews → integration, settings`; `catalog → integration, reviews`; `customers → auth`; `orders → catalog, refunds, settings`; `checkout → auth, catalog, customers, integration, orders, settings`; `carts → auth, catalog, checkout, settings`; `payments → auth, orders, refunds`; `content → catalog, integration, settings`; `notifications → auth, sms`; `wishlist → auth, catalog`; `refunds`, `inquiries` → shared only; `health → payload.config` (the config never imports health).

### Cross-module deep imports to switch (owner 4.3)

Every import below crosses a module or a moved root folder. It switches to the door shown. Specifiers are today's. `(relative to apps/cms/test/)` means the import becomes a relative path to `apps/cms/test/<file>` (for example `../../../test/integration` from `src/modules/<m>/`). Imports inside one module stay relative.

| importer (today) | specifier → door |
| --- | --- |
| `src/app/(payload)/api/[...slug]/route.ts` | `@/lib/logging` → `@/shared/lib` |
| `src/app/api/health/diagnostics/route.ts` | `@/health/health-routes` → `@/modules/health` |
| `src/app/api/health/livez/route.ts` | `@/health/health-routes` → `@/modules/health` |
| `src/app/api/health/readyz/route.ts` | `@/health/health-routes` → `@/modules/health` |
| `src/app/api/health/route.ts` | `@/health/health-routes` → `@/modules/health` |
| `src/health/health-routes.ts` | `@/lib/env` → `@/shared/lib` |
| `src/health/healthcheck.ts` | `@/lib/env` → `@/shared/lib` |
| `src/jobs/commerce-queue-backlog.ts` | `../lib/postgres-transaction` → `@/shared/lib` |
| `src/jobs/notification-projector.integration.test.ts` | `../test/integration` → `(relative to apps/cms/test/)` |
| `src/jobs/notification-projector.task.ts` | `../lib/job-logging`, `../lib/postgres-transaction`, `../lib/relation-id` → `@/shared/lib`; `../modules/sms/create-sms-delivery`, `../modules/sms/sms-settings` → `@/modules/sms` |
| `src/jobs/order-expiry.task.ts` | `../lib/job-logging`, `../lib/logging`, `../lib/postgres-transaction` → `@/shared/lib` |
| `src/jobs/sms-delivery.integration.test.ts` | `../test/integration` → `(relative to apps/cms/test/)` |
| `src/jobs/sms-delivery.task.ts` | `../lib/job-logging`, `../lib/logging`, `../lib/postgres-transaction` → `@/shared/lib` |
| `src/modules/admin-preview.test.ts` | `../lib/env` → `@/shared/lib`; `./catalog/product.collection` → `@/modules/catalog` |
| `src/modules/auth/auth-attempts.integration.test.ts` | `../../test/integration` → `(relative to apps/cms/test/)` |
| `src/modules/auth/auth-challenge.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/auth/auth-status.integration.test.ts` | `../../test/commerce-fixtures`, `../../test/integration` → `(relative to apps/cms/test/)`; `../customers/customer.operations` → `@/modules/customers`; `../sms/sms-settings` → `@/modules/sms` |
| `src/modules/auth/auth.operations.ts` | `../../lib/env`, `../../lib/postgres-transaction` → `@/shared/lib`; `../sms/send-sms`, `../sms/sms-daily-limit`, `../sms/sms-settings`, `../sms/sms-tokens` → `@/modules/sms` |
| `src/modules/auth/customer.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/auth/request-otp.ts` | `../sms/send-sms` → `@/modules/sms` |
| `src/modules/auth/send-login-code.ts` | `../sms/send-sms` → `@/modules/sms`; `../../lib/logging` → `@/shared/lib` |
| `src/modules/auth/service-account.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/auth/session-version.integration.test.ts` | `../../test/commerce-fixtures`, `../../test/integration` → `(relative to apps/cms/test/)` |
| `src/modules/auth/session-version.ts` | `../../lib/postgres-transaction` → `@/shared/lib` |
| `src/modules/auth/staff.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/carts/cart-item.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/carts/cart-merge.integration.test.ts` | `../../lib/postgres-transaction` → `@/shared/lib`; `../../test/commerce-fixtures`, `../../test/integration` → `(relative to apps/cms/test/)` |
| `src/modules/carts/cart.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/carts/cart.operations.ts` | `../../lib/logging`, `../../lib/postgres-transaction`, `../../lib/relation-id` → `@/shared/lib`; `../catalog/catalog.operations`, `../catalog/pricing-resolver` → `@/modules/catalog`; `../checkout/discount-resolver` → `@/modules/checkout`; `../customer-assertion` → `@/modules/auth`; `../settings/commerce-policy` → `@/modules/settings` |
| `src/modules/catalog/catalog.operations.ts` | `../../lib/relation-id`, `../access` → `@/shared/lib`; `../reviews/review-aggregates` → `@/modules/reviews` |
| `src/modules/catalog/category.collection.ts` | `../access` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration` |
| `src/modules/catalog/media-projection.ts` | `../../lib/env` → `@/shared/lib` |
| `src/modules/catalog/media.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/catalog/product-card-projection.ts` | `../reviews/review-aggregates` → `@/modules/reviews` |
| `src/modules/catalog/product-category.collection.ts` | `../access` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration` |
| `src/modules/catalog/product-media.collection.ts` | `../access` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration` |
| `src/modules/catalog/product-tag.collection.ts` | `../access` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration` |
| `src/modules/catalog/product-variant.collection.ts` | `../access` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration` |
| `src/modules/catalog/product.collection.ts` | `../../lib/rich-text-editor`, `../../lib/storefront-preview`, `../access` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration` |
| `src/modules/catalog/stock.integration.test.ts` | `../../test/commerce-fixtures`, `../../test/integration` → `(relative to apps/cms/test/)` |
| `src/modules/catalog/stock.ts` | `../../lib/postgres-transaction` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration` |
| `src/modules/catalog/tag.collection.ts` | `../access` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration` |
| `src/modules/checkout/checkout-errors.test.ts` | `../catalog/stock-errors` → `@/modules/catalog` |
| `src/modules/checkout/checkout-errors.ts` | `../../lib/logging` → `@/shared/lib`; `../catalog/stock-errors` → `@/modules/catalog` |
| `src/modules/checkout/checkout-shipping.integration.test.ts` | `../../test/commerce-fixtures`, `../../test/integration` → `(relative to apps/cms/test/)` |
| `src/modules/checkout/checkout.operations.ts` | `../orders/order-tax-snapshot`, `../orders/order-projection`, `../orders/order-transitions` → `@/modules/orders`; `../../lib/logging`, `../../lib/postgres-errors`, `../../lib/postgres-transaction`, `../../lib/relation-id` → `@/shared/lib`; `../catalog/pricing-resolver`, `../catalog/stock` → `@/modules/catalog`; `../customer-assertion` → `@/modules/auth`; `../customers/address-projection` → `@/modules/customers`; `../settings/commerce-policy`, `../settings/store-settings` → `@/modules/settings` |
| `src/modules/checkout/discount-category.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/checkout/discount-product.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/checkout/discount-redemption.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/checkout/discount-resolver.ts` | `../../lib/postgres-transaction`, `../../lib/relation-id` → `@/shared/lib` |
| `src/modules/checkout/discount.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/checkout/place-order.integration.test.ts` | `../../test/commerce-fixtures`, `../../test/integration` → `(relative to apps/cms/test/)` |
| `src/modules/checkout/shipping-method.collection.ts` | `../access` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration` |
| `src/modules/checkout/tax-policy.ts` | `../orders/order-tax-snapshot` → `@/modules/orders`; `../settings/store-settings` → `@/modules/settings` |
| `src/modules/content/article-category.collection.ts` | `../access` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration` |
| `src/modules/content/article.collection.ts` | `../../lib/rich-text-editor`, `../../lib/storefront-preview`, `../access` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration` |
| `src/modules/content/content.operations.ts` | `../catalog/catalog.operations`, `../catalog/media-projection` → `@/modules/catalog`; `../settings/store-settings` → `@/modules/settings` |
| `src/modules/content/faq.collection.ts` | `../../lib/rich-text-editor`, `../access` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration` |
| `src/modules/content/global-kit.ts` | `../access` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration` |
| `src/modules/content/legal-pages.global.ts` | `../../lib/rich-text-editor`, `../access` → `@/shared/lib` |
| `src/modules/content/legal-pages.test.ts` | `../../lib/logging` → `@/shared/lib` |
| `src/modules/content/legal-pages.ts` | `../../lib/logging` → `@/shared/lib` |
| `src/modules/content/navigation.global.ts` | `../access` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration` |
| `src/modules/content/page.collection.ts` | `../../lib/rich-text-editor`, `../../lib/storefront-preview`, `../access` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration` |
| `src/modules/content/store-settings.global.ts` | `../access` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration` |
| `src/modules/customer-access.integration.test.ts` | `../test/commerce-fixtures`, `../test/integration` → `(relative to apps/cms/test/)`; `./orders/order.operations` → `@/modules/orders`; `./carts/cart.operations` → `@/modules/carts`; `./checkout/checkout.operations` → `@/modules/checkout`; `./payments/payment.operations` → `@/modules/payments` |
| `src/modules/customer-assertion.ts` | `../lib/env` → `@/shared/lib` |
| `src/modules/customers/address.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/customers/customer.operations.ts` | `../auth/customer-profile`, `../customer-assertion` → `@/modules/auth` |
| `src/modules/inquiries/inquiry.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/integration/outbox-event.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/integration/revalidation-hooks.test.ts` | `../catalog/category.collection`, `../catalog/product-category.collection`, `../catalog/product-media.collection`, `../catalog/product-tag.collection`, `../catalog/product-variant.collection`, `../catalog/product.collection`, `../catalog/tag.collection` → `@/modules/catalog`; `../checkout/shipping-method.collection` → `@/modules/checkout`; `../content/article-category.collection`, `../content/article-publication.hooks`, `../content/article.collection`, `../content/faq.collection`, `../content/navigation.global`, `../content/page.collection`, `../content/store-settings.global` → `@/modules/content`; `../reviews/review.collection` → `@/modules/reviews`; `../settings/commerce-policy.global` → `@/modules/settings` |
| `src/modules/integration/revalidator.ts` | `../../lib/env`, `../../lib/logging` → `@/shared/lib` |
| `src/modules/notifications/notification-delivery.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/notifications/notification-projector.ts` | `../sms/sms-tokens` → `@/modules/sms` |
| `src/modules/notifications/notification.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/notifications/notification.operations.ts` | `../customer-assertion` → `@/modules/auth` |
| `src/modules/orders/order-event.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/orders/order-item.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/orders/order-lifecycle.ts` | `../settings/commerce-policy` → `@/modules/settings` |
| `src/modules/orders/order-projection.ts` | `../settings/commerce-policy` → `@/modules/settings`; `../refunds/refunds` → `@/modules/refunds` |
| `src/modules/orders/order-staff-view.integration.test.ts` | `../../test/commerce-fixtures`, `../../test/integration` → `(relative to apps/cms/test/)` |
| `src/modules/orders/order-tax-snapshot.integration.test.ts` | `../../test/commerce-fixtures`, `../../test/integration` → `(relative to apps/cms/test/)` |
| `src/modules/orders/order-transitions.integration.test.ts` | `../../test/commerce-fixtures`, `../../test/integration` → `(relative to apps/cms/test/)` |
| `src/modules/orders/order-transitions.ts` | `../settings/commerce-policy` → `@/modules/settings`; `../../lib/logging`, `../../lib/postgres-transaction`, `../../lib/relation-id`, `../access` → `@/shared/lib`; `../catalog/stock` → `@/modules/catalog`; `../refunds/refunds` → `@/modules/refunds` |
| `src/modules/orders/order.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/orders/order.operations.ts` | `../../lib/relation-id`, `../access` → `@/shared/lib`; `../catalog/stock-errors` → `@/modules/catalog`; `../customer-assertion` → `@/modules/auth`; `../refunds/refunds` → `@/modules/refunds`; `../settings/commerce-policy` → `@/modules/settings` |
| `src/modules/payments/payment-attempt.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/payments/payment-verification-policy.ts` | `../orders/order-lifecycle` → `@/modules/orders` |
| `src/modules/payments/payment-verification.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/payments/payment-verification.integration.test.ts` | `../../test/commerce-fixtures`, `../../test/integration` → `(relative to apps/cms/test/)`; `../../jobs/order-expiry.task`, `../orders/order.operations` → `@/modules/orders` |
| `src/modules/payments/payment.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/payments/payment.operations.ts` | `../orders/order-lifecycle`, `../orders/order-transitions` → `@/modules/orders`; `../../lib/logging`, `../../lib/postgres-transaction`, `../../lib/relation-id`, `../access` → `@/shared/lib`; `../customer-assertion` → `@/modules/auth`; `../refunds/refunds` → `@/modules/refunds` |
| `src/modules/refunds/payment-refund.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/refunds/refunds.integration.test.ts` | `../../test/commerce-fixtures`, `../../test/integration` → `(relative to apps/cms/test/)`; `../payments/payment.operations` → `@/modules/payments`; `../operations.access` → `@/shared/lib`; `../orders/order.operations` → `@/modules/orders` |
| `src/modules/refunds/refunds.ts` | `../../lib/logging`, `../../lib/postgres-transaction`, `../../lib/relation-id` → `@/shared/lib` |
| `src/modules/reviews/review-aggregates.integration.test.ts` | `../../test/commerce-fixtures`, `../../test/integration` → `(relative to apps/cms/test/)` |
| `src/modules/reviews/review.collection.ts` | `../../lib/postgres-transaction`, `../../lib/relation-id`, `../access` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration`; `../settings/commerce-policy` → `@/modules/settings` |
| `src/modules/reviews/review.operations.ts` | `../../lib/postgres-errors`, `../../lib/relation-id`, `../access` → `@/shared/lib`; `../customer-assertion` → `@/modules/auth`; `../settings/commerce-policy` → `@/modules/settings` |
| `src/modules/settings/commerce-policy.global.ts` | `../access` → `@/shared/lib`; `../integration/revalidation-rules`, `../integration/revalidator` → `@/modules/integration` |
| `src/modules/sms/kavenegar-client.ts` | `../../lib/logging` → `@/shared/lib` |
| `src/modules/sms/sms-settings.global.ts` | `../access` → `@/shared/lib` |
| `src/modules/sms/sms-settings.test.ts` | `../../lib/env` → `@/shared/lib` |
| `src/modules/sms/sms-settings.ts` | `../../lib/env`, `../../lib/logging` → `@/shared/lib`; `../settings/_setting-values` → `@/modules/settings` |
| `src/modules/wishlist/wishlist-item.collection.ts` | `../access` → `@/shared/lib` |
| `src/modules/wishlist/wishlist.integration.test.ts` | `../../test/commerce-fixtures`, `../../test/integration` → `(relative to apps/cms/test/)` |
| `src/modules/wishlist/wishlist.operations.ts` | `../../lib/relation-id` → `@/shared/lib`; `../catalog/product-card-projection` → `@/modules/catalog`; `../customer-assertion` → `@/modules/auth` |
| `src/operations.ts` | `./lib/operation-logging` → `@/shared/lib`; `./modules/auth/auth.operations` → `@/modules/auth`; `./modules/carts/cart.operations` → `@/modules/carts`; `./modules/catalog/catalog.operations` → `@/modules/catalog`; `./modules/checkout/checkout.operations` → `@/modules/checkout`; `./modules/content/content.operations` → `@/modules/content`; `./modules/customers/customer.operations` → `@/modules/customers`; `./modules/inquiries/inquiry.operations` → `@/modules/inquiries`; `./modules/notifications/notification.operations` → `@/modules/notifications`; `./modules/orders/order.operations` → `@/modules/orders`; `./modules/payments/payment.operations` → `@/modules/payments`; `./modules/reviews/review.operations` → `@/modules/reviews`; `./modules/sms/sms.operations` → `@/modules/sms`; `./modules/wishlist/wishlist.operations` → `@/modules/wishlist` |
| `src/payload.config.ts` | `./lib/env`, `./lib/rich-text-editor`, `./modules/admin-localization`, `./modules/operations.access` → `@/shared/lib`; `./modules/auth/auth-challenge.collection`, `./modules/auth/customer.collection`, `./modules/auth/service-account.collection`, `./modules/auth/staff.collection` → `@/modules/auth`; `./modules/carts/cart-item.collection`, `./modules/carts/cart.collection` → `@/modules/carts`; `./modules/catalog/category.collection`, `./modules/catalog/media.collection`, `./modules/catalog/product-category.collection`, `./modules/catalog/product-media.collection`, `./modules/catalog/product-tag.collection`, `./modules/catalog/product-variant.collection`, `./modules/catalog/product.collection`, `./modules/catalog/tag.collection` → `@/modules/catalog`; `./modules/checkout/discount-category.collection`, `./modules/checkout/discount-product.collection`, `./modules/checkout/discount-redemption.collection`, `./modules/checkout/discount.collection`, `./modules/checkout/shipping-method.collection` → `@/modules/checkout`; `./modules/content/article-category.collection`, `./modules/content/article.collection`, `./modules/content/faq.collection`, `./modules/content/legal-pages.global`, `./modules/content/navigation.global`, `./modules/content/page.collection`, `./modules/content/store-settings.global` → `@/modules/content`; `./modules/customers/address.collection` → `@/modules/customers`; `./modules/inquiries/inquiry.collection` → `@/modules/inquiries`; `./modules/integration/outbox-event.collection` → `@/modules/integration`; `./modules/notifications/notification-delivery.collection`, `./modules/notifications/notification.collection` → `@/modules/notifications`; `./modules/orders/order-event.collection`, `./modules/orders/order-item.collection`, `./modules/orders/order.collection` → `@/modules/orders`; `./modules/payments/payment-attempt.collection`, `./modules/payments/payment-verification.collection`, `./modules/payments/payment.collection` → `@/modules/payments`; `./modules/refunds/payment-refund.collection` → `@/modules/refunds`; `./modules/reviews/review.collection` → `@/modules/reviews`; `./modules/settings/commerce-policy.global` → `@/modules/settings`; `./modules/sms/sms-settings.global` → `@/modules/sms`; `./modules/wishlist/wishlist-item.collection` → `@/modules/wishlist` |
| `src/scripts/seed-production.ts` | `../modules/reviews/review-aggregates` → `@/modules/reviews/aggregates.util (deep, see note)` |
| `src/seed/catalog.ts` | `../modules/reviews/review-aggregates` → `@/modules/reviews` |
| `src/seed/content.ts` | `../modules/content/global-kit` → `@/modules/content` |
| `src/seed/principals.ts` | `../modules/auth/customer-credentials` → `@/modules/auth` |
| `src/seed/seed-helpers.integration.test.ts` | `../modules/reviews/review-aggregates` → `@/modules/reviews`; `../test/commerce-fixtures`, `../test/integration` → `(relative to apps/cms/test/)` |
| `src/test/commerce-fixtures.ts` | `../modules/reviews/review-aggregates` → `@/modules/reviews`; `../lib/env` → `@/shared/lib` |

Exception: `scripts/seed-production.ts` keeps a deep import of the pure reviews file (`@/modules/reviews/review-aggregates`, then `@/modules/reviews/aggregates.util` after 5.4). It is a standalone `bun` script against a remote CMS. The reviews door would load the Payload collections and `cmsEnv`, and production secret enforcement could then fail the script. The 5.4 rename of that file is a shared-file edit inside cms for this one import.

## Module and folder renames

D4 renames only web modules. No cms module is renamed; `apps/cms/src/modules` stays the root that `scripts/check-payload-schema-coverage.mjs` walks.

| old dir | new dir | owner | note |
| --- | --- | --- | --- |
| `apps/cms/src/lib/` | `apps/cms/src/shared/lib/` | 4.2 | every file gets a role name (see Moves) |
| `apps/cms/src/health/` | `apps/cms/src/modules/health/` | 4.2 | new module `health` |
| `apps/cms/src/jobs/` | (removed) | 4.3 | jobs go to `modules/notifications/`, `modules/orders/`, `modules/sms/` as `<what>.job.ts`; `index.ts` is inlined in `payload.config.ts` |
| `apps/cms/src/components/payload/` | `apps/cms/src/admin/` | 4.3 | `order-actions/`, `sms-settings/` subfolders kept; files become `.comp.tsx` / `.adapter.ts` |
| `apps/cms/src/seed/` | `apps/cms/scripts/seed/` | 4.2 | D5; `assets/` and `data/` keep their layout |
| `apps/cms/src/scripts/` | `apps/cms/scripts/` | 4.2 | D5 |
| `apps/cms/src/test/` | `apps/cms/test/` | 4.2 | D7 proposal |
| `apps/cms/src/types/` | `apps/cms/types/` | 4.2 | D7 proposal |
| `apps/cms/src/modules/*.ts` (6 loose files) | `apps/cms/src/shared/lib/`, `apps/cms/src/modules/auth/`, `apps/cms/src/modules/content/` | 4.2 | see Moves |

## Unclear role

D7 decisions for the approval gate. The `## Moves` column holds the proposal, so the map is applicable as written; a different ruling changes only these rows.

| path | why no role fits | proposed role and path (approved by user (D7)) |
| --- | --- | --- |
| `apps/cms/src/lib/env.ts` | validated runtime config built with `@t3-oss/env-nextjs`; no `env` or `config` role | `constants`: `apps/cms/src/shared/lib/env.constants.ts` (`cmsEnv`). Alternative: a new `env` role, `apps/cms/src/shared/lib/cms.env.ts`. Keep consistent with the api and web maps. Approved by user (D7). |
| `apps/cms/src/lib/logging.ts`, `job-logging.ts`, `operation-logging.ts` | logging setup and wrappers; they write logs, so not `util` | R-P2-13: `service` — `apps/cms/src/shared/lib/logging.service.ts`, `job-logging.service.ts`, `operation-logging.service.ts` (+ `operation-logging.service.test.ts`). The gate asks the user once about logging. Approved by user (D7). |
| `apps/cms/src/jobs/index.ts` | a `JobsConfig` registration; no role for config fragments | deleted; `autoRun` and `tasks` inlined in `payload.config.ts` (ST-12: the config registers from module doors) Approved by user (D7). |
| `apps/cms/src/operations.ts` | composition of all handler trees for `createPayloadEndpoints`; registration, not domain logic; cannot live in `shared/lib` (would import modules) | deleted; inlined in `payload.config.ts` as a local `const cmsOperationHandlers = instrumentCmsOperationHandlers({ auth: { ...authHandlers }, … })` with today's key order, one line per key (`auth: { ...authHandlers },`). Size gate at 4.3: `wc -l apps/cms/src/payload.config.ts` ≤ 250. **Fallback** if it is still over 250: a new module `apps/cms/src/modules/operations/` holding `registry.operations.ts` → `cmsOperationHandlers` (the same composition, importing the 13 handler trees from their doors and wrapping them in `instrumentCmsOperationHandlers`), exported from `apps/cms/src/modules/operations/index.ts`; only `payload.config.ts` imports it, so it adds no door cycle. If the user prefers, the same file can sit at `apps/cms/src/shared/lib/operation-handlers.constants.ts`, but `shared/lib` would then import modules (direction violation), so the module is the recommended fallback. Approved by user (D7). |
| `apps/cms/src/payload-config.test.ts` | a test of `payload.config.ts` must sit beside it at the `src/` root, which ST-01 forbids (exempt basename covers only `payload.config.ts`) | D7-4: `apps/cms/src/shared/lib/payload-config.util.test.ts`, importing `../../payload.config` (or `@/payload.config`); not `apps/cms/test/`. Approved by user (D7). |
| `apps/cms/src/test/integration.ts`, `apps/cms/src/test/commerce-fixtures.ts` | test harness and fixtures; no role; `src/test/` violates ST-01 | move out of `src/` to `apps/cms/test/` (no split, no role name; `tsconfig` `include` covers it). Alternative: `apps/cms/src/shared/lib/integration-payload.util.ts` and `commerce-fixtures.util.ts`, never exported from the door; `commerce-fixtures` (426 lines) then needs a split by entity group (catalog fixtures, order/payment fixtures, principal/assertion fixtures). D7-5. Approved by user (D7). |
| `apps/cms/src/types/images.d.ts`, `payload-next-css.d.ts` | ambient declarations; `*.d.ts` are exempt from names but `types/` is not an allowed `src/` root | `apps/cms/types/` (out of `src/`). Alternative: `apps/cms/src/shared/lib/*.d.ts`. D7-5. Approved by user (D7). |
| `apps/cms/src/modules/checkout/discount-scope.hooks.ts` → `preventActiveDiscountTargetDelete` | a `beforeDelete` collection hook; the table has `after-delete` but no `before-delete` | add role `before-delete` and use `apps/cms/src/modules/checkout/_discount-target.before-delete.ts`. Until then (and in Moves): `apps/cms/src/modules/checkout/_discount-target-delete.service.ts`. D7-7: `before-delete` goes to the SDK as a request; until the SDK has it, the fallback `_discount-target-delete.service.ts` stays. Approved by user (D7). |
| `apps/cms/src/modules/content/store-settings.hooks.ts` → `validateTrustBadgePairs` | a **global** `beforeValidate` hook; the `before-validate` role text says "collection" | accept `before-validate` for globals: `apps/cms/src/modules/content/_trust-badges.before-validate.ts` Approved by user (D7). |
| `beforeOperation` hooks (`writeNullTaxSnapshot`, `protectMediaBytes`, Staff `normalizePhoneLogin`) | no `before-operation` role | no move now; they stay in `tax-snapshot.util.ts`, `media.collection.ts`, `staff.collection.ts`. Add a role only if the user wants them in their own files. Approved by user (D7). |
| `apps/cms/src/components/payload/*/_*operations-client.ts` | browser client of the CMS's own operation endpoints | `adapter` (connects to a service over HTTP): `apps/cms/src/admin/order-actions/_operations.adapter.ts`, `apps/cms/src/admin/sms-settings/_operations.adapter.ts` Approved by user (D7). |

Tests with no exact sibling (ST-10 judgment, not a role gap): `apps/cms/src/modules/admin-preview.test.ts` → `apps/cms/src/modules/content/preview.collection.test.ts` (asserts on `Products`, `Articles`, `Pages`); `apps/cms/src/modules/settings/settings-readers.test.ts` → `apps/cms/src/modules/settings/commerce-policy.service.test.ts` (also covers `store-settings.service.ts`). Splitting each into one test per target is the alternative.

## Splits

Every non-test cms file over 250 lines that stays in `src/`. Measured now with `wc -l`. `scripts/seed-production.ts` (840), `scripts/seed/commerce.ts` (974), `scripts/seed/catalog.ts` (376) leave `src/` (D5) and `test/commerce-fixtures.ts` (426) leaves `src/` (D7 proposal), so they are not split. Generated `payload-types.ts` is excluded.

Method (CD-08): move the largest local unit first, measure, repeat until ≤ 250. A handler leaves the `xxxHandlers` object as a named const typed `XxxHandlers["<name>"]`; the object keeps today's key order and references it (`createAttempt: createAttemptHandler`). Helpers used only by a moved unit move with it as local units. Helpers used by both sides go to the `_` service named in the row. Public operation names exported from the door do not change. Sizes marked ≈ are estimates; the lane measures.

| file (new path) | lines | step | unit name → new file → symbol | ≈ lines left |
| --- | --- | --- | --- | --- |
| `apps/cms/src/modules/payments/payment.operations.ts` (6.2a) | 768 | 1 | `recordVerification` handler (140) + local `storedVerificationResult`, `updateCapturedPayment` → `apps/cms/src/modules/payments/_record-verification.operations.ts` → `recordVerificationHandler` | 584 |
| | | 2 | `VerificationReference`, `findAttemptByReference`, `lockOrderThenAttempt`, `lockAttemptByReference` (shared by 4 handlers, ≈55) → `apps/cms/src/modules/payments/_attempt-lock.service.ts` → same names; `PaymentHandlers`/`PaymentErrors` types move to `apps/cms/src/modules/payments/payment.types.ts` if two files need them | 530 |
| | | 3 | `createAttempt` handler (140) → `apps/cms/src/modules/payments/_create-attempt.operations.ts` → `createAttemptHandler`; `attemptProjection` (shared with `attachGatewayToken`) → `apps/cms/src/modules/payments/_attempt.mapper.ts` → `toPaymentAttemptProjection` | 385 |
| | | 4 | `prepareVerification` handler (91) + local `otherAttemptStatuses` → `apps/cms/src/modules/payments/_prepare-verification.operations.ts` → `prepareVerificationHandler` | 270 |
| | | 5 | `settleRefund` (78) + `rejectRefund` (45) → `apps/cms/src/modules/payments/_refund.operations.ts` → `settleRefundHandler`, `rejectRefundHandler` | ≈150 |
| `apps/cms/src/modules/checkout/order-placement.operations.ts` (was `checkout.operations.ts`, 6.2a) | 682 | 1 | `placeOrder` handler (242) + local `findCustomerOrderWhere`, `findOrderByIdempotencyKey`, `findOrderBySourceCart`, `orderSummary`, `nextOrderNumber` → `apps/cms/src/modules/checkout/_place-order.operations.ts` → `placeOrderHandler` | 396 |
| | | 2 | `resolveCheckout` (193) + `toShippingOption` (local), `findShippingOption`, `checkoutTotals` (shared by `placeOrder` and `preview`) → `apps/cms/src/modules/checkout/_resolve.service.ts` → `resolveCheckout`, `findShippingOption`, `checkoutTotals`; types `ResolvedItem`, `ShippingOption`, `ResolvedCheckout`, `ResolveCheckoutOptions` → `apps/cms/src/modules/checkout/resolution.types.ts` | ≈120 |
| `apps/cms/src/modules/catalog/product.operations.ts` (was `catalog.operations.ts`, 6.2a) | 508 | 1 | `listStorefrontProducts` handler (187) → `apps/cms/src/modules/catalog/_storefront-products.operations.ts` → `listStorefrontProductsHandler` | 321 |
| | | 2 | `getProductPage` handler (96) + local `populatedRelation`, `productPricingTiers` → `apps/cms/src/modules/catalog/_product-page.operations.ts` → `getProductPageHandler`; `toCategory`, `toTag` (shared with `listStorefrontFacets`) → `apps/cms/src/modules/catalog/_taxonomy.mapper.ts` → `toCatalogCategory`, `toCatalogTag` | ≈200 |
| `apps/cms/src/modules/carts/cart.operations.ts` (6.2a) | 505 | 1 | `resolveCartPricing` (113) → `apps/cms/src/modules/carts/_pricing.service.ts` → `resolveCartPricing` (`renderCart` stays) | 392 |
| | | 2 | `mergeGuestCart` (84) + local `toMergeLine`, `toMergeVariant`, `readUnreadableVariantTitles`, `MERGE_LOCK_ATTEMPTS`, `lockMergeCarts`, `assertBulkWriteSucceeded` → `apps/cms/src/modules/carts/_guest-merge.service.ts` → `mergeGuestCart`; `findActiveCart`, `requireCart` (shared by all handlers and `lockMergeCarts`) → `apps/cms/src/modules/carts/_active-cart.service.ts` → same names | ≈190 |
| `apps/cms/src/modules/auth/login.operations.ts` (was `auth.operations.ts`, 6.2b) | 441 | 1 | `verifyOtp` handler (139) → `apps/cms/src/modules/auth/_verify-otp.operations.ts` → `verifyOtpHandler` | 302 |
| | | 2 | `MAX_CHALLENGE_ATTEMPTS`, `VerificationPayload`, `digest` (local), `challengeCodeHash`, `matchesDigest`, `signVerificationToken`, `readVerificationToken`, `challengePurpose`, `consumeChallengeAttempt` (≈83) → `apps/cms/src/modules/auth/_challenge.service.ts` → same names, `matchesDigest` → `matchesChallengeDigest`; update the imports of `consumeChallengeAttempt` in `_challenge.service.integration.test.ts` and of `challengeCodeHash` in `login.operations.integration.test.ts:109` (dynamic `import("./login.operations")` → `import("./_challenge.service")` for that name; `authHandlers` stays on `./login.operations`) | ≈222 |
| `apps/cms/src/modules/orders/order.operations.ts` (6.2b) | 383 | 1 | `TransitionErrors`, `refusalError`, `writeOrderInTransaction`, `runTransition`, `runStaffTransition` (≈86) → `apps/cms/src/modules/orders/_transition-runner.service.ts` → same names | 297 |
| | | 2 | `getStaffView` handler (39) + local `staffRefund`, `staffEvents` → `apps/cms/src/modules/orders/_staff-view.operations.ts` → `getStaffViewHandler` | ≈220 |
| `apps/cms/src/modules/orders/transition.service.ts` (was `order-transitions.ts`, 6.2b) | 361 | 1 | `applyTrackingCode` (44) + `TrackingCodeRefusal`, `logTrackingCodeSet` → `apps/cms/src/modules/orders/_tracking-code.service.ts` → same names | 306 |
| | | 2 | `openCancellationRefund` (30) + `refundActor`, `OpenedRefund` → `apps/cms/src/modules/orders/_cancellation-refund.service.ts` → same names (imports `type TransitionRequest` back: type-only) | 257 |
| | | 3 | `verifyingOrderIds` (24), `hasVerifyingAttempt` (18), `orderSummaryContext` (12) → `apps/cms/src/modules/orders/summary-context.service.ts` (holds the verifying-attempt lookups and `orderSummaryContext`, which the order summary needs) → same names (door re-exports `hasVerifyingAttempt`, `orderSummaryContext`) | ≈205 |
| `apps/cms/src/modules/refunds/refund.service.ts` (was `refunds.ts`, 6.2b) | 313 | 1 | `openRefund` (60) + `RefundCause`, `refundableAmount`, `remainingRefundable` → `apps/cms/src/modules/refunds/opening.service.ts` → same names (door re-exports `openRefund`, `remainingRefundable`; `lockPayment` stays and is imported one way) | ≈225 |
| `apps/cms/src/modules/content/site.operations.ts` (was `content.operations.ts`, 6.2b) | 282 | 1 | `populatedCategory` (local), `articleCategoryProjection`, `articleCardProjection`, `articleDetailProjection` (≈47) → `apps/cms/src/modules/content/_article.mapper.ts` → same names. Chosen over the `getLanding` handler (58), which would need `listPublishedArticles` back from `site.operations.ts` (import cycle) | ≈237 |
| `apps/cms/src/modules/customers/customer.operations.ts` (6.2b) | 252 | 1 | `addressData` (36) + local `recipientNames` → `apps/cms/src/modules/customers/_address-input.mapper.ts` → `addressData` → `toAddressData` | ≈204 |
| `apps/cms/src/modules/sms/delivery.job.ts` (was `jobs/sms-delivery.task.ts`, 6.2b) | 476 | 1 | `processClaimedSmsDelivery` (97) + local `endUncertainAfterProviderCall` → `apps/cms/src/modules/sms/_delivery-send.service.ts` → `processClaimedSmsDelivery` | 355 |
| | | 2 | `SqlFragment`, `withClaimedUpdate` (local), `updateDeliveryRetry`, `markSmsDeliverySent`, `markSmsDeliveryFinal` (≈103, shared by step 1 and `recoverStaleSmsDeliveries`) → `apps/cms/src/modules/sms/_delivery-state.service.ts` → same names | 255 |
| | | 3 | `raiseSmsFailingAlert` (62) + `SMS_FAILING_THRESHOLD`, `SMS_FAILING_WINDOW_MS` → `apps/cms/src/modules/sms/_failing-alert.service.ts` → same names; `delivery.job.integration.test.ts` imports moved names from the new files | ≈195 |
| `apps/cms/src/modules/notifications/projector.job.ts` (was `jobs/notification-projector.task.ts`, 6.2b) | 434 | 1 | the `projectEvent` dependency tree: `projectEvent` (28), `eventContext` (38), `orderContext` (42), `numericOrderId` (10), `ensureDelivery` (25), `ensureCustomerNotification` (47), `adminDeliveryKey` (6), `INQUIRY_ALERT_WINDOW_MS` (≈198) → `apps/cms/src/modules/notifications/_event-projection.service.ts` → `projectEvent` → `projectNotificationEvent` (others local) | ≈240 |
| `apps/cms/src/shared/lib/admin-localization.util.ts` (was `modules/admin-localization.ts`, 6.2b) | 394 | 1 | `fieldLabels` table (179) → `apps/cms/src/shared/lib/_admin-field-labels.constants.ts` → `adminFieldLabels` | ≈216 |

All split file names pass `doctrine.mjs names` (checked; see report).

Conductor ruling R-P6-3 (6.2a, accepted): the split added files this map does not list. `apps/cms/src/modules/checkout/_order-snapshot.mapper.ts` (`toOrderData`, `toOrderItemData`) is unmapped; it brings `_place-order.operations.ts` under 250 lines. The type files `apps/cms/src/modules/checkout/order-placement.types.ts` (`CheckoutHandlers`) and `apps/cms/src/modules/catalog/product.types.ts` (`CatalogHandlers`) follow the `payment.types.ts` pattern (no underscore, role `types`).

## Default exports

| file | today | replacement |
| --- | --- | --- |
| `apps/cms/src/health/healthcheck.ts` → `apps/cms/src/modules/health/manager.service.ts` | `export default healthCheck;` | `export const cmsHealthCheck = …`; `route.endpoint.ts` imports `{ cmsHealthCheck } from "./manager.service"` (owner 4.2) |

Allowed and unchanged: `src/app/**` (layouts, pages, route handlers), `src/payload.config.ts`, `src/migrations/**` (exempt dir), `*.config.{js,mjs}`. `types/images.d.ts` declares `export default src` inside `declare module "*.png"`; that is a type declaration, not a default export.

## Mounts

`apps/cms/src/app/**` files over 8 lines that hold logic, Payload-generated files excluded. Owner: 4.3 (needs the doors). Next reads route segment config statically, so `dynamic`, `runtime`, `revalidate`, `fetchCache` stay literals in the route file.

| app file (lines) | logic today | module file that owns it | mount after |
| --- | --- | --- | --- |
| `apps/cms/src/app/api/health/route.ts` (39) | `liveness`/`readiness` routes, `routeFor` (`?type=` switch), `invalidTypeResponse` (Persian 400 body, `no-store` headers) | `apps/cms/src/modules/health/query-route.endpoint.ts` → `healthQueryGet(request)`, `healthQueryHead(request)` (body and headers byte-identical) | the 4 segment-config literals, then `export { healthQueryGet as GET, healthQueryHead as HEAD } from "@/modules/health";` |
| `apps/cms/src/app/(payload)/api/[...slug]/route.ts` (30) | `RouteArgs`, `RouteHandler`, `instrumentRoute` (wraps each REST handler in `withCmsRequestLogging`) | `apps/cms/src/shared/lib/logging.service.ts` → `instrumentPayloadRoute` (+ its 2 types, local) | keeps `import "@payloadcms/next/css"`, the `REST_*` import and `config`; then `import { instrumentPayloadRoute } from "@/shared/lib";` and 6 lines `export const GET = instrumentPayloadRoute(REST_GET(config));` … `OPTIONS` (registration only; `REST_*` need `config`, so no plain re-export) |

Not moved:

- `apps/cms/src/app/(frontend)/layout.tsx` (22): font setup, static `metadata` and RTL markup; no logic and no cms module owns a storefront frontend, so a module for it would be an extra layer (ST-14). Kept as is.
- `apps/cms/src/app/(payload)/layout.tsx` (47), `apps/cms/src/app/(payload)/admin/[[...segments]]/page.tsx` (27), `not-found.tsx` (30), `apps/cms/src/app/(payload)/admin/importMap.js` (66): Payload-generated templates.
- `apps/cms/src/app/api/health/{livez,readyz,diagnostics}/route.ts`: 8 lines each; only the import changes to `@/modules/health`.

## Shared-file edits

### A. `scripts/check-nexload-adoption.mjs` (apply at the integrate after the rename lands)

| line | before | after | applied at |
| --- | --- | --- | --- |
| 65 | `  ["apps/cms/src/lib/rich-text-editor.ts", "@nexload-sdk/payload-editor"],` | `  ["apps/cms/src/shared/lib/rich-text-editor.util.ts", "@nexload-sdk/payload-editor"],` | 4.5 |
| 66 | `  ["apps/cms/src/lib/rich-text-editor.ts", "createEditor"],` | `  ["apps/cms/src/shared/lib/rich-text-editor.util.ts", "createEditor"],` | 4.5 |
| 72 | `  ["apps/cms/src/lib/env.ts", "@t3-oss/env-"],` | `  ["apps/cms/src/shared/lib/env.constants.ts", "@t3-oss/env-"],` (follows the D7 env ruling) | 4.5 |
| 78 | `  ["apps/cms/src/modules/integration/revalidator.ts", "@nexload-sdk/payload-revalidate"],` | `  ["apps/cms/src/modules/integration/revalidation.adapter.ts", "@nexload-sdk/payload-revalidate"],` | 5.10 |

Lines 67–68 (`apps/cms/src/payload.config.ts`) do not change. `createPayloadEndpoints` and `@nexload-sdk/payload-preset` stay in `payload.config.ts`.

### B. Other root scripts

- `scripts/check-payload-schema-coverage.mjs`: no edit. `cmsModulesRoot` stays `apps/cms/src/modules`; every `*.collection.ts` / `*.global.ts` keeps its suffix and its single `@repo/schema` entity import. `health` adds no collection.
- `scripts/check-doctrine-names.mjs` line 21: `export const enforcedWorkspaces = [];` → add `"apps/cms"` once `node scripts/check-doctrine-names.mjs --report` shows `apps/cms … bad_files=0` (expected after 5.10). D7-7: `before-delete` is an SDK request; the fallback name `_discount-target-delete.service.ts` already passes.

### C. Admin component path strings (owner 4.3; inside cms, listed so the `importMap.js` regeneration can be checked)

| file:line | before | after |
| --- | --- | --- |
| `apps/cms/src/modules/orders/order.collection.ts:58` | `"@/components/payload/order-actions/order-actions-panel#OrderActionsPanel"` | `"@/admin/order-actions/panel.comp#OrderActionsPanel"` |
| `apps/cms/src/modules/sms/sms-settings.global.ts:29` | `"@/components/payload/sms-settings/sms-test-send#SmsTestSend"` | `"@/admin/sms-settings/test-send.comp#SmsTestSend"` |
| `apps/cms/src/modules/sms/sms-settings.global.ts:34` | `"@/components/payload/sms-settings/sms-credit#SmsCredit"` | `"@/admin/sms-settings/credit.comp#SmsCredit"` |
| `packages/schema/src/modules/catalog/product-variant.entity.ts:18` (R-P2-23; line 18 today in `packages/schema/src/catalog/`) — owner 4.3 (R-P2-5), then `generate:importmap` | `path: "@/components/payload/percentage-discount-field#PercentageDiscountField"` | `path: "@/admin/percentage-discount-field.comp#PercentageDiscountField"` |

After `pnpm --filter cms generate:importmap`: `importMap.js` keeps 8 `@/` references (4 imports + 4 map keys) and the same entry count. Only these 4 path strings change. The component export names stay the same. Field config is unchanged, so the Payload fingerprint does not change.

### D. `apps/cms/package.json` (owner 4.2; inside cms)

| key | before | after |
| --- | --- | --- |
| `lint` | `"eslint --ignore-pattern .next --ignore-pattern src/scripts --max-warnings 0 ."` | `"eslint --ignore-pattern .next --ignore-pattern 'scripts/*.ts' --max-warnings 0 ."` (ignores the two moved scripts only; `scripts/seed/**` stays linted, as `src/seed/**` is today) |
| `seed` | `"pnpm payload run src/seed/index.ts"` | `"pnpm payload run scripts/seed/index.ts"` |
| `seed:prod` | `"bun src/scripts/seed-production.ts"` | `"bun scripts/seed-production.ts"` |

`apps/cms/tsconfig.json` needs no edit: `include` is `**/*.ts`, `**/*.tsx`, so `scripts/**`, `test/**` and `types/**` stay type-checked; `@/*` keeps pointing at `./src/*`. `apps/cms/components.json` aliases: see its Moves row.

### E. Docs (Task 7.2 replaces paths with this table; historical `docs/superpowers/**` untouched)

| old path | new path | cited in |
| --- | --- | --- |
| `apps/cms/src/lib/env.ts` | `apps/cms/src/shared/lib/env.constants.ts` | `docs/architecture/CODING-STANDARDS.md:24`, `NEXLOAD-SDK-ADOPTION.md:48`, `PROJECT-KNOWLEDGE-BASE.md:42` |
| `apps/cms/src/lib/rich-text-editor.ts` | `apps/cms/src/shared/lib/rich-text-editor.util.ts` | `NEXLOAD-SDK-ADOPTION.md:28`, `PROJECT-KNOWLEDGE-BASE.md:39` |
| `apps/cms/src/modules/integration/revalidator.ts` | `apps/cms/src/modules/integration/revalidation.adapter.ts` | `CODING-STANDARDS.md:51`, `NEXLOAD-SDK-ADOPTION.md:31`, `PROJECT-KNOWLEDGE-BASE.md:45`, `docs/operations/HEALTH-AND-INVALIDATION.md:33` |
| `apps/cms/src/modules/integration/revalidation-rules.ts` | `apps/cms/src/modules/integration/cache-tags.util.ts` | `PROJECT-KNOWLEDGE-BASE.md:45`, `HEALTH-AND-INVALIDATION.md:33` |
| `apps/cms/src/modules/checkout/tax-policy.ts` | `apps/cms/src/modules/checkout/tax-policy.util.ts` | `docs/architecture/CURRENCY-AND-PRICING.md:51` |
| `apps/cms/src/seed/seed-helpers.ts` | `apps/cms/scripts/seed/seed-helpers.ts` | `NEXLOAD-SDK-ADOPTION.md:22` |
| `apps/cms/src/components/payload/percentage-discount-field.tsx` | `apps/cms/src/admin/percentage-discount-field.comp.tsx` | `NEXLOAD-SDK-ADOPTION.md:37`, `PROJECT-KNOWLEDGE-BASE.md:44` |
| `apps/cms/src/modules/notifications/notification-projector.ts` | `apps/cms/src/modules/notifications/message-plan.util.ts` | `NEXLOAD-SDK-ADOPTION.md:37`, `PROJECT-KNOWLEDGE-BASE.md:44` |
| `apps/cms/src/health/health-routes.ts` | `apps/cms/src/modules/health/route.endpoint.ts` | `NEXLOAD-SDK-ADOPTION.md:39`, `HEALTH-AND-INVALIDATION.md:22` |
| `apps/cms/src/health/healthcheck.ts` | `apps/cms/src/modules/health/manager.service.ts` | `NEXLOAD-SDK-ADOPTION.md:39,43`, `HEALTH-AND-INVALIDATION.md:9` |
| `apps/*/src/**/healthcheck*.ts`, `health-routes*.ts` (glob) | merged line owned by api.md (R-P2-18) | `PROJECT-KNOWLEDGE-BASE.md:40` — not edited by this map |
| `apps/cms/src/modules/admin-localization.ts` | `apps/cms/src/shared/lib/admin-localization.util.ts` | `docs/architecture/decisions/2026-12-admin-localization.md:9` |
| `apps/cms/src/modules/catalog/catalog.operations.ts` | `apps/cms/src/modules/catalog/product.operations.ts` | `NEXLOAD-SDK-ADOPTION.md:22` |
| `apps/cms/src/modules/orders/order.operations.ts`, `apps/cms/src/instrumentation.ts`, `apps/cms/src/payload.config.ts`, `apps/cms/src/app/(payload)/admin/importMap.js`, `apps/cms/src/modules/` | unchanged | — |

`AGENTS.md:112` cites `apps/cms/src/generated/` — unchanged.

## Import fan-out

`rg` for `apps/cms/src`, `@/components/payload`, `@/lib/`, `@/health`, `@/jobs` outside `apps/cms` (node_modules, `.next`, `dist`, `docs/`, `graphify-out/` excluded). No source file outside cms imports a cms file. Three references to cms paths exist:

| file:line | reference | action |
| --- | --- | --- |
| `packages/schema/src/modules/catalog/product-variant.entity.ts:18` (today `packages/schema/src/catalog/product-variant.entity.ts:18`; R-P2-23) | admin component path string `@/components/payload/percentage-discount-field#PercentageDiscountField` | change to `@/admin/percentage-discount-field.comp#PercentageDiscountField` (§C). Per R-P2-5, Task 4.3 owns this one-line edit (at the path Phase 3 gave the entity) and regenerates `importMap.js` after it. |
| `apps/api/src/lib/env-secret.ts:1` | comment `keep identical to apps/cms/src/lib/env-secret.ts` | none in this map: R-P2-20 — the api lane writes its own header (lines 1–2) naming `apps/cms/src/shared/lib/_secret.util.ts` |
| `apps/web/src/shared/lib/env-secret.server.ts:1` | same comment | none in this map: R-P2-20 — the web lane writes its own header |

Inside cms, 4.2 sets lines 1–2 of `apps/cms/src/shared/lib/_secret.util.ts` to exactly (R-P2-20):

```ts
// Intentional copy: keep identical to apps/api/src/shared/lib/_secret.util.ts and apps/web/src/shared/lib/_secret.util.ts.
// Tests for all three live in apps/api/src/shared/lib/_secret.util.test.ts.
```
