# Graph Report - nexload  (2026-08-30)

## Corpus Check
- 216 files · ~339,302 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1449 nodes · 2284 edges · 157 communities (71 shown, 86 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 74 edges (avg confidence: 0.69)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `21479ce9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- staff.collection.ts
- api.client.ts
- not-found.tsx
- dependencies
- rpc.ts
- checkout.operations.ts
- api/index.ts
- contracts/package.json
- product-media.collection.ts
- devDependencies
- include
- tasks
- Complete base icon catalog
- compilerOptions
- scripts
- publicRead
- compilerOptions
- access.ts
- payload.config.ts
- components.json
- client-only
- health-routes.server.ts
- staffOnly
- cn
- api/src/lib/health-routes.ts
- devDependencies
- compilerOptions
- operations.ts
- schema/tsconfig.json
- auth.operations.ts
- service-account.collection.ts
- Contributing to `apps/web`
- web/package.json
- cart-item.entity.ts
- admin-localization.ts
- AGENTS Guide (`apps/web`)
- dependencies
- cms/index.ts
- schema/src/index.ts
- notification-projector.task.ts
- catalog.operations.ts
- discount-evaluation.ts
- [...slug]/route.ts
- dependencies
- scripts
- @nexload-sdk/healthcheck
- canvas-confetti
- sms-delivery.task.ts
- 20260830_104106_commerce_baseline.ts
- product-pricing.ts
- order-policy.ts
- outbox-delivery.task.ts
- common.ts
- notification-delivery-retry.ts
- isService
- wishlist-item.collection.ts
- (frontend)/layout.tsx
- images.d.ts
- AGENTS.md
- .next/**
- api/README.md
- next.config.js
- class-variance-authority
- clsx
- lucide-react
- @nexload-sdk/env
- @nexload-sdk/healthcheck
- @nexload-sdk/healthcheck-next
- @nexload-sdk/healthcheck-node
- @nexload-sdk/healthcheck-payload
- @nexload-sdk/logger
- @nexload-sdk/payload-editor
- @nexload-sdk/payload-fields
- @nexload-sdk/payload-hooks
- @faceless-ui/modal
- @nexload-sdk/payload-schema
- next
- payload
- @payloadcms/db-postgres
- @payloadcms/drizzle
- @payloadcms/next
- @payloadcms/richtext-lexical
- @payloadcms/translations
- @payloadcms/ui
- pg
- @radix-ui/react-slot
- react
- @repo/contracts
- @repo/schema
- tailwind-merge
- tw-animate-css
- @types/pg
- Nexload Commerce CMS
- @nexload-sdk/env
- payload-next-css.d.ts
- exports
- order.operations.ts
- @nexload-sdk/logger
- cart.operations.ts
- revalidate/route.ts
- @nexload-sdk/healthcheck-next
- @nexload-sdk/healthcheck-node
- env.server.ts
- @nexload-sdk/payload-operations
- next
- nuqs
- @orpc/client
- @orpc/contract
- @orpc/openapi-client
- @payloadcms/sdk
- react
- react-dom
- @repo/contracts
- @rpldy/upload-drop-zone
- @rpldy/uploady
- server-only
- @solar-icons/react-perf
- @uidotdev/usehooks
- postgres-transaction.ts
- embla-carousel
- embla-carousel-fade
- eslint
- motion
- @nexload-sdk/eslint-config
- @nexload-sdk/typescript-config
- build
- @orpc/tanstack-query
- postcss
- tailwindcss
- @tailwindcss/postcss
- @tanstack/react-query
- @types/canvas-confetti
- @types/node
- @types/react
- vaul
- zod
- web/README.md
- PAYLOAD-SCHEMA-EXCEPTIONS.md
- SERVICE-BOUNDARIES.md
- REFERENCE-KIT-CUTOVER.md
- HEALTH-AND-INVALIDATION.md
- sms-delivery.ts
- article-publication.hooks.ts
- notification.entity.ts
- @heroui/styles
- baseline-browser-mapping
- outbox-event.collection.ts
- @heroui/react

## God Nodes (most connected - your core abstractions)
1. `scripts` - 24 edges
2. `postgresTransaction` - 22 edges
3. `isStaff()` - 21 edges
4. `staffOnly()` - 21 edges
5. `isService()` - 20 edges
6. `Complete base icon catalog` - 20 edges
7. `include` - 19 edges
8. `cmsOperations` - 18 edges
9. `compilerOptions` - 17 edges
10. `isAdmin()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `updateDeliveryRetry()` --calls--> `planNotificationDeliveryRetry()`  [EXTRACTED]
  apps/cms/src/jobs/sms-delivery.task.ts → packages/schema/src/notifications/notification-delivery-retry.ts
- `syncStaffPhoneIdentity()` --calls--> `normalizeIranianMobile()`  [EXTRACTED]
  apps/cms/src/modules/auth/staff.collection.ts → packages/schema/src/semantic-fields.ts
- `normalizeStaffLoginData()` --calls--> `normalizeIranianMobile()`  [EXTRACTED]
  apps/cms/src/modules/auth/staff.collection.ts → packages/schema/src/semantic-fields.ts
- `toProductCard()` --calls--> `minimumVariantTierPrice()`  [EXTRACTED]
  apps/cms/src/modules/catalog/catalog.operations.ts → packages/schema/src/catalog/product-pricing.ts
- `quotePricingItems()` --calls--> `quoteVariantPricing()`  [EXTRACTED]
  apps/cms/src/modules/catalog/pricing-resolver.ts → packages/schema/src/catalog/product-pricing.ts

## Import Cycles
- None detected.

## Communities (157 total, 86 thin omitted)

### Community 0 - "staff.collection.ts"
Cohesion: 0.38
Nodes (6): adminOrFirstStaff(), normalizePhoneLogin(), normalizeStaffLoginData(), Staff, syncPhoneIdentity(), syncStaffPhoneIdentity()

### Community 1 - "api.client.ts"
Cohesion: 0.06
Nodes (34): HomeContent(), CategoryContent(), CategoryPageProps, ShopContent(), ShopPageProps, ProductContent(), ProductPageProps, AuthForm() (+26 more)

### Community 2 - "not-found.tsx"
Cohesion: 0.16
Nodes (5): importMap, Args, Args, Args, fontSans

### Community 3 - "dependencies"
Cohesion: 0.04
Nodes (45): dependencies, @nexload-sdk/env, @nexload-sdk/healthcheck, @nexload-sdk/healthcheck-bun, @nexload-sdk/jwt, @nexload-sdk/logger, @nexload-sdk/payload-operations, @orpc/openapi (+37 more)

### Community 4 - "rpc.ts"
Cohesion: 0.09
Nodes (33): healthRoutes, server, baseURL, cms, apiEnv, manager, healthCheck, registerApiServerHealthMetrics() (+25 more)

### Community 5 - "checkout.operations.ts"
Cohesion: 0.17
Nodes (15): lockDiscountForUpdate(), lockProductsForPricing(), quotePricingItems(), relationId(), resolveCheckout(), ResolvedCheckout, ResolvedItem, DiscountLine (+7 more)

### Community 6 - "api/index.ts"
Cohesion: 0.06
Nodes (30): auth, cart, catalog, checkout, content, customers, emptyInput, notifications (+22 more)

### Community 7 - "contracts/package.json"
Cohesion: 0.05
Nodes (42): default, import, types, default, import, types, default, import (+34 more)

### Community 8 - "product-media.collection.ts"
Cohesion: 0.47
Nodes (4): ProductMedia, relationId(), synchronizePrimaryProductMedia(), productMediaEntity

### Community 9 - "devDependencies"
Cohesion: 0.05
Nodes (37): devDependencies, eslint, @nexload-sdk/eslint-config, @nexload-sdk/typescript-config, postcss, tailwindcss, @tailwindcss/postcss, @types/node (+29 more)

### Community 10 - "include"
Cohesion: 0.06
Nodes (35): compilerOptions, baseUrl, declaration, declarationMap, ignoreDeprecations, incremental, lib, paths (+27 more)

### Community 11 - "tasks"
Cohesion: 0.09
Nodes (22): ^check-types, HOSTNAME, ^lint, ^lint:fix, LOG_LEVEL, NODE_ENV, PORT, dependsOn (+14 more)

### Community 12 - "Complete base icon catalog"
Cohesion: 0.07
Nodes (27): Aliases, Available styles, Business, analytics & education (28), Category index, Communication (75), Complete base icon catalog, Devices & technology (63), Editor, design & formatting (63) (+19 more)

### Community 13 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowImportingTsExtensions, baseUrl, declaration, declarationMap, ignoreDeprecations, lib, module (+16 more)

### Community 14 - "scripts"
Cohesion: 0.04
Nodes (48): devDependencies, prettier, prettier-plugin-tailwindcss, turbo, typescript, engines, node, turbo (+40 more)

### Community 15 - "publicRead"
Cohesion: 0.11
Nodes (12): publicRead(), Media, ProductCategories, ProductTags, Tags, Navigation, mediaEntity, productCategoryEntity (+4 more)

### Community 16 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, baseUrl, ignoreDeprecations, incremental, lib, paths, plugins, exclude (+12 more)

### Community 17 - "access.ts"
Cohesion: 0.23
Nodes (12): authenticated(), CommercePrincipal, isCustomer(), isStaff(), ownCustomerRecord(), ownerOrPrivileged(), ownerThroughOrPrivileged(), principal() (+4 more)

### Community 18 - "payload.config.ts"
Cohesion: 0.09
Nodes (20): AuthChallenges, Customers, Carts, CartItems, Discounts, DiscountRedemptions, Addresses, Orders (+12 more)

### Community 19 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 21 - "health-routes.server.ts"
Cohesion: 0.20
Nodes (9): { GET, HEAD }, { GET, HEAD }, { GET, HEAD }, createProtectedWebHealthRoute(), createWebHealthRoute(), missingTokenResponse(), protectedRouteHeaders, sanitizedHealthCheck (+1 more)

### Community 22 - "staffOnly"
Cohesion: 0.10
Nodes (20): publishedOrStaff(), staffOnly(), Categories, productFormFields, Products, statusField, ShippingMethods, ArticleCategories (+12 more)

### Community 23 - "cn"
Cohesion: 0.23
Nodes (12): Button(), buttonVariants, Card(), CardAction(), CardContent(), CardDescription(), CardFooter(), CardHeader() (+4 more)

### Community 24 - "api/src/lib/health-routes.ts"
Cohesion: 0.24
Nodes (14): ApiHealthRoute, ApiHealthRouteHandler, ApiHealthRouteOptions, constantTimeEquals(), createApiHealthRouteHandlers(), extractBearerToken(), HealthResponseOptions, healthRoute() (+6 more)

### Community 25 - "devDependencies"
Cohesion: 0.13
Nodes (15): devDependencies, embla-carousel-autoplay, embla-carousel-react, monaco-editor, @next/env, @payloadcms/richtext-lexical, @types/react-dom, typescript (+7 more)

### Community 26 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, declaration, declarationMap, noEmit, outDir, paths, exclude, extends (+6 more)

### Community 27 - "operations.ts"
Cohesion: 0.14
Nodes (14): CheckoutHandlers, constantTimeEqual(), hasValidCustomerAssertion(), addressData(), CustomerHandlers, recipientNames(), NotificationHandlers, relationId() (+6 more)

### Community 28 - "schema/tsconfig.json"
Cohesion: 0.17
Nodes (11): compilerOptions, declaration, declarationMap, noEmit, exclude, extends, include, dist (+3 more)

### Community 29 - "auth.operations.ts"
Cohesion: 0.05
Nodes (44): dynamic, fetchCache, { GET, HEAD }, revalidate, runtime, dynamic, fetchCache, { GET, HEAD } (+36 more)

### Community 30 - "service-account.collection.ts"
Cohesion: 0.22
Nodes (6): adminOnly(), ServiceAccounts, StoreSettings, PaymentRefunds, storeSettingsEntity, paymentRefundEntity

### Community 31 - "Contributing to `apps/web`"
Cohesion: 0.18
Nodes (10): Adding a New Feature Module, Contributing to `apps/web`, Import Rules, Local Development, Naming Rules, Prerequisites, Project Structure Contract, Pull Request Checklist (+2 more)

### Community 32 - "web/package.json"
Cohesion: 0.18
Nodes (10): browserslist, name, private, type, version, chrome >= 100, edge >= 100, firefox >= 100 (+2 more)

### Community 33 - "cart-item.entity.ts"
Cohesion: 0.67
Nodes (3): cartItemEntity, cartItemMutationSchema, productId()

### Community 34 - "admin-localization.ts"
Cohesion: 0.27
Nodes (9): entityDescriptions, fieldDescriptions, fieldLabels, globalDescriptions, hasPersianLabel(), localizeCollection(), localizeField(), localizeGlobal() (+1 more)

### Community 35 - "AGENTS Guide (`apps/web`)"
Cohesion: 0.20
Nodes (9): AGENTS Guide (`apps/web`), Change Checklist (Required), Import Boundary Rules, Non-Negotiable Architecture Rules, Route Contract, Scope, Skill Selection Policy, Skills Registry (`.agents/skills`) (+1 more)

### Community 36 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, @nexload-sdk/payload-operations, @radix-ui/react-label, react-dom, sharp, @nexload-sdk/payload-operations, react-dom, @radix-ui/react-label (+1 more)

### Community 37 - "cms/index.ts"
Cohesion: 0.09
Nodes (26): articleCategoryProjectionSchema, CacheInvalidationEvent, cacheInvalidationEventSchema, canonicalPhone, commerceOperationErrors, mediaProjectionSchema, money, NotificationOutboxEvent (+18 more)

### Community 38 - "schema/src/index.ts"
Cohesion: 0.05
Nodes (51): isPricingTierInput(), PricingTierInput, ProductVariants, validateVariantPricing(), requestAuthChallengeSchema, verifyAuthChallengeSchema, customerProfileSchema, publicCustomerSchema (+43 more)

### Community 39 - "notification-projector.task.ts"
Cohesion: 0.21
Nodes (13): markProjectionDelivered(), markProjectionFailure(), NOTIFICATION_EVENT_TYPES, NotificationProjectorTaskContract, projectClaimedNotificationEvent(), relationId(), classifyNotificationEvent(), MESSAGE_COPY (+5 more)

### Community 40 - "catalog.operations.ts"
Cohesion: 0.24
Nodes (10): CatalogHandlers, toMedia(), toProductCard(), articleCardProjection(), articleCategoryProjection(), articleDetailProjection(), articleMediaProjection(), ContentHandlers (+2 more)

### Community 41 - "discount-evaluation.ts"
Cohesion: 0.08
Nodes (30): DiscountCategories, DiscountProducts, countTargets(), effectiveValue(), preventActiveDiscountTargetDelete(), relationId(), targetCollection(), TargetKind (+22 more)

### Community 42 - "[...slug]/route.ts"
Cohesion: 0.29
Nodes (6): DELETE, GET, OPTIONS, PATCH, POST, PUT

### Community 43 - "dependencies"
Cohesion: 0.29
Nodes (7): dependencies, babel-plugin-react-compiler, media-chrome, @rpldy/upload-button, babel-plugin-react-compiler, media-chrome, @rpldy/upload-button

### Community 44 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, check-types, dev, lint, lint:fix, start

### Community 47 - "sms-delivery.task.ts"
Cohesion: 0.19
Nodes (17): BacklogRow, CommerceQueueBacklog, commerceQueueBacklogLog(), readCommerceQueueBacklog(), claimNotificationEvents(), claimSmsDeliveries(), deliveryNotification(), markSmsDeliverySent() (+9 more)

### Community 49 - "product-pricing.ts"
Cohesion: 0.18
Nodes (16): assertMoney(), assertQuantity(), discountedUnitPrice(), findNextTier(), findSelectedTier(), minimumVariantTierPrice(), PricingConfigurationError, PricingConfigurationErrorCode (+8 more)

### Community 51 - "outbox-delivery.task.ts"
Cohesion: 0.20
Nodes (7): jobs, notificationProjectorTask, orderExpiryTask, claimOutboxDeliveryEvents(), outboxDeliveryTask, OutboxTaskContract, smsDeliveryTask

### Community 52 - "common.ts"
Cohesion: 0.33
Nodes (5): CoercedIDSchema, IDSchema, PaginationQuerySchema, PaginationSchema, SlugSchema

### Community 53 - "notification-delivery-retry.ts"
Cohesion: 0.20
Nodes (10): DEFAULT_NOTIFICATION_DELIVERY_RETRY_POLICY, durationSchema, NotificationDeliveryRetryDecision, notificationDeliveryRetryDecisionSchema, NotificationDeliveryRetryInput, notificationDeliveryRetryInputSchema, NotificationDeliveryRetryPolicy, notificationDeliveryRetryPolicySchema (+2 more)

### Community 54 - "isService"
Cohesion: 0.14
Nodes (17): isAdmin(), isService(), fields, Notifications, notificationStorageAccess(), readOwnNotification(), NotificationDeliveries, notificationDeliveryAccess() (+9 more)

### Community 55 - "wishlist-item.collection.ts"
Cohesion: 0.50
Nodes (3): WishlistItems, wishlistItemEntity, wishlistToggleSchema

### Community 59 - ".next/**"
Cohesion: 0.22
Nodes (4): nextConfig, metadata, peyda, .next/**

### Community 95 - "exports"
Cohesion: 0.04
Nodes (48): dependencies, @nexload-sdk/payload-fields, @nexload-sdk/payload-schema, payload, zod, devDependencies, eslint, @nexload-sdk/eslint-config (+40 more)

### Community 96 - "order.operations.ts"
Cohesion: 0.29
Nodes (5): findCustomerOrder(), OrderHandlers, relationId(), orderEntity, orderItemEntity

### Community 98 - "cart.operations.ts"
Cohesion: 0.38
Nodes (5): CartHandlers, findActiveCart(), renderCart(), requireCart(), resolveCartPricing()

### Community 99 - "revalidate/route.ts"
Cohesion: 0.33
Nodes (6): matches(), POST(), replayCache, !.next/cache/**, outputs, dist/**

### Community 118 - "postgres-transaction.ts"
Cohesion: 0.23
Nodes (9): expireOrder(), OrderExpiryTaskContract, relationId(), LockedOrder, lockOrderForUpdate(), QueryResult, TransactionSession, classifySuccessfulVerification() (+1 more)

### Community 125 - "build"
Cohesion: 0.33
Nodes (6): ^build, .env*, $TURBO_DEFAULT$, dependsOn, inputs, build

### Community 146 - "sms-delivery.ts"
Cohesion: 0.50
Nodes (4): sendSmsDelivery(), SmsDeliveryInput, SmsDeliveryResult, smsDeliveryUrl()

### Community 151 - "article-publication.hooks.ts"
Cohesion: 0.27
Nodes (9): articlePublicationHooks, enqueuePublicInvalidation(), prepareArticlePublication(), PublicationActor, PublicationDocument, relationId(), resolveArticleInvalidation(), stampPublication() (+1 more)

### Community 152 - "notification.entity.ts"
Cohesion: 0.50
Nodes (3): notificationEntity, NotificationType, notificationTypeSchema

### Community 168 - "outbox-event.collection.ts"
Cohesion: 0.40
Nodes (3): OutboxEventInput, OutboxEvents, outboxEventEntity

## Knowledge Gaps
- **624 isolated node(s):** `name`, `type`, `dev`, `build`, `lint` (+619 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **86 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `outputs` connect `revalidate/route.ts` to `.next/**`, `build`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Why does `build` connect `build` to `revalidate/route.ts`, `tasks`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **Why does `tasks` connect `tasks` to `build`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **What connects `name`, `type`, `dev` to the rest of the system?**
  _624 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `api.client.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05649717514124294 - nodes in this community are weakly interconnected._
- **Should `dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.043478260869565216 - nodes in this community are weakly interconnected._
- **Should `rpc.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08985200845665962 - nodes in this community are weakly interconnected._