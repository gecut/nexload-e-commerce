# Graph Report - nexload  (2026-08-23)

## Corpus Check
- 221 files · ~342,185 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1467 nodes · 2346 edges · 164 communities (75 shown, 89 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 81 edges (avg confidence: 0.7)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `21479ce9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- staff.collection.ts
- api.client.ts
- health-routes.server.ts
- dependencies
- rpc.ts
- discount-scope.hooks.ts
- api/index.ts
- contracts/package.json
- discount-redemption.collection.ts
- devDependencies
- include
- tasks
- Complete base icon catalog
- compilerOptions
- scripts
- payload.config.ts
- compilerOptions
- access.ts
- service-account.collection.ts
- components.json
- payment-refund.entity.ts
- cart.operations.ts
- staffOnly
- cn
- cart.collection.ts
- devDependencies
- compilerOptions
- operations.ts
- schema/tsconfig.json
- auth.operations.ts
- checkout.operations.ts
- Contributing to `apps/web`
- web/package.json
- cart-item.entity.ts
- admin-localization.ts
- AGENTS Guide (`apps/web`)
- dependencies
- article.entity.ts
- semantic-fields.ts
- notification-projector.task.ts
- pricing-resolver.ts
- discount-evaluation.ts
- [...slug]/route.ts
- dependencies
- scripts
- pricing-tier.hooks.ts
- cms/index.ts
- sms-delivery.task.ts
- 20260823_162154_commerce_baseline.ts
- product-pricing.ts
- order-policy.ts
- outbox-delivery.task.ts
- common.ts
- notification-delivery-retry.ts
- isService
- payment-verification.collection.ts
- (frontend)/layout.tsx
- images.d.ts
- AGENTS.md
- content.operations.ts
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
- @nexload-sdk/payload-operations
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
- order.operations.ts
- payload-next-css.d.ts
- exports
- @heroui/styles
- media-chrome
- @nexload-sdk/env
- @nexload-sdk/healthcheck
- @nexload-sdk/healthcheck-next
- @nexload-sdk/healthcheck-node
- @nexload-sdk/logger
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
- @next/env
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
- notification-delivery.entity.ts
- order.entity.ts
- navigation.global.ts
- baseline-browser-mapping
- contracts/src/index.ts
- product.entity.ts
- payment-attempt.entity.ts
- canonicalMoney
- outbox-event.collection.ts
- article-category.entity.ts
- schema/src/index.ts
- @heroui/react

## God Nodes (most connected - your core abstractions)
1. `scripts` - 24 edges
2. `isStaff()` - 23 edges
3. `staffOnly()` - 23 edges
4. `postgresTransaction` - 22 edges
5. `isService()` - 22 edges
6. `Complete base icon catalog` - 20 edges
7. `include` - 19 edges
8. `cmsOperations` - 18 edges
9. `compilerOptions` - 17 edges
10. `isAdmin()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `updateDeliveryRetry()` --calls--> `planNotificationDeliveryRetry()`  [EXTRACTED]
  apps/cms/src/jobs/sms-delivery.task.ts → packages/schema/src/notifications/notification-delivery-retry.ts
- `quotePricingItems()` --calls--> `quoteProductPricing()`  [EXTRACTED]
  apps/cms/src/modules/catalog/pricing-resolver.ts → packages/schema/src/catalog/product-pricing.ts
- `resolveDiscountEvaluation()` --calls--> `evaluateDiscount()`  [EXTRACTED]
  apps/cms/src/modules/checkout/discount-resolver.ts → packages/schema/src/checkout/discount-evaluation.ts
- `claimOutboxDeliveryEvents()` --calls--> `postgresTransaction`  [EXTRACTED]
  apps/cms/src/jobs/outbox-delivery.task.ts → apps/cms/src/lib/postgres-transaction.ts
- `nextOrderNumber()` --calls--> `postgresTransaction`  [EXTRACTED]
  apps/cms/src/modules/checkout/checkout.operations.ts → apps/cms/src/lib/postgres-transaction.ts

## Import Cycles
- None detected.

## Communities (164 total, 89 thin omitted)

### Community 0 - "staff.collection.ts"
Cohesion: 0.27
Nodes (9): adminOrFirstStaff(), normalizePhoneLogin(), normalizeStaffLoginData(), Staff, syncPhoneIdentity(), syncStaffPhoneIdentity(), staffEntity, normalizeIranianMobile() (+1 more)

### Community 1 - "api.client.ts"
Cohesion: 0.06
Nodes (33): HomeContent(), CategoryContent(), CategoryPageProps, ShopContent(), ShopPageProps, ProductContent(), ProductPageProps, AuthForm() (+25 more)

### Community 2 - "health-routes.server.ts"
Cohesion: 0.06
Nodes (20): importMap, Args, Args, Args, fontSans, nextConfig, { GET, HEAD }, { GET, HEAD } (+12 more)

### Community 3 - "dependencies"
Cohesion: 0.04
Nodes (45): dependencies, @nexload-sdk/env, @nexload-sdk/healthcheck, @nexload-sdk/healthcheck-bun, @nexload-sdk/jwt, @nexload-sdk/logger, @nexload-sdk/payload-operations, @orpc/openapi (+37 more)

### Community 4 - "rpc.ts"
Cohesion: 0.07
Nodes (47): healthRoutes, server, baseURL, cms, apiEnv, manager, ApiHealthRoute, ApiHealthRouteHandler (+39 more)

### Community 5 - "discount-scope.hooks.ts"
Cohesion: 0.17
Nodes (13): DiscountCategories, Discounts, DiscountProducts, countTargets(), effectiveValue(), preventActiveDiscountTargetDelete(), relationId(), targetCollection() (+5 more)

### Community 6 - "api/index.ts"
Cohesion: 0.08
Nodes (24): auth, cart, catalog, checkout, content, customers, emptyInput, notifications (+16 more)

### Community 7 - "contracts/package.json"
Cohesion: 0.05
Nodes (42): default, import, types, default, import, types, default, import (+34 more)

### Community 9 - "devDependencies"
Cohesion: 0.05
Nodes (37): devDependencies, eslint, @nexload-sdk/eslint-config, @nexload-sdk/typescript-config, postcss, tailwindcss, @tailwindcss/postcss, @types/node (+29 more)

### Community 10 - "include"
Cohesion: 0.06
Nodes (35): compilerOptions, baseUrl, declaration, declarationMap, ignoreDeprecations, incremental, lib, paths (+27 more)

### Community 11 - "tasks"
Cohesion: 0.06
Nodes (31): ^build, ^check-types, .env*, HOSTNAME, ^lint, ^lint:fix, LOG_LEVEL, !.next/cache/** (+23 more)

### Community 12 - "Complete base icon catalog"
Cohesion: 0.07
Nodes (27): Aliases, Available styles, Business, analytics & education (28), Category index, Communication (75), Complete base icon catalog, Devices & technology (63), Editor, design & formatting (63) (+19 more)

### Community 13 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowImportingTsExtensions, baseUrl, declaration, declarationMap, ignoreDeprecations, lib, module (+16 more)

### Community 14 - "scripts"
Cohesion: 0.04
Nodes (48): devDependencies, prettier, prettier-plugin-tailwindcss, turbo, typescript, engines, node, turbo (+40 more)

### Community 15 - "payload.config.ts"
Cohesion: 0.09
Nodes (21): publicRead(), Customers, CartItems, Media, ProductCategories, ProductMedia, ProductTags, Tags (+13 more)

### Community 16 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, baseUrl, ignoreDeprecations, incremental, lib, paths, plugins, exclude (+12 more)

### Community 17 - "access.ts"
Cohesion: 0.20
Nodes (14): authenticated(), CommercePrincipal, isCustomer(), isStaff(), ownCustomerRecord(), ownerOrPrivileged(), ownerThroughOrPrivileged(), principal() (+6 more)

### Community 18 - "service-account.collection.ts"
Cohesion: 0.28
Nodes (5): adminOnly(), ServiceAccounts, StoreSettings, serviceAccountEntity, storeSettingsEntity

### Community 19 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 20 - "payment-refund.entity.ts"
Cohesion: 0.50
Nodes (3): PaymentRefunds, paymentRefundEntity, paymentRefundProjectionSchema

### Community 21 - "cart.operations.ts"
Cohesion: 0.36
Nodes (6): CartHandlers, findActiveCart(), renderCart(), requireCart(), resolveCartPricing(), quotePricingItems()

### Community 22 - "staffOnly"
Cohesion: 0.11
Nodes (17): publishedOrStaff(), staffOnly(), Categories, PricingTiers, Products, ShippingMethods, articleFields, Articles (+9 more)

### Community 23 - "cn"
Cohesion: 0.23
Nodes (12): Button(), buttonVariants, Card(), CardAction(), CardContent(), CardDescription(), CardFooter(), CardHeader() (+4 more)

### Community 25 - "devDependencies"
Cohesion: 0.13
Nodes (15): devDependencies, canvas-confetti, embla-carousel-autoplay, embla-carousel-react, monaco-editor, @payloadcms/richtext-lexical, @types/react-dom, typescript (+7 more)

### Community 26 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, declaration, declarationMap, noEmit, outDir, paths, exclude, extends (+6 more)

### Community 27 - "operations.ts"
Cohesion: 0.15
Nodes (14): AuthHandlers, constantTimeEqual(), hasValidCustomerAssertion(), addressData(), CustomerHandlers, recipientNames(), NotificationHandlers, relationId() (+6 more)

### Community 28 - "schema/tsconfig.json"
Cohesion: 0.17
Nodes (11): compilerOptions, declaration, declarationMap, noEmit, exclude, extends, include, dist (+3 more)

### Community 29 - "auth.operations.ts"
Cohesion: 0.05
Nodes (43): dynamic, fetchCache, { GET, HEAD }, revalidate, runtime, dynamic, fetchCache, { GET, HEAD } (+35 more)

### Community 30 - "checkout.operations.ts"
Cohesion: 0.15
Nodes (16): lockDiscountForUpdate(), lockProductsForPricing(), CheckoutHandlers, nextOrderNumber(), relationId(), reserveStock(), resolveCheckout(), ResolvedCheckout (+8 more)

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
Nodes (9): dependencies, @faceless-ui/modal, @radix-ui/react-label, react-dom, sharp, react-dom, @faceless-ui/modal, @radix-ui/react-label (+1 more)

### Community 38 - "semantic-fields.ts"
Cohesion: 0.17
Nodes (13): categoryEntity, { slug, slugLock, }, pageEntity, { slug, slugLock, }, canonicalSlug(), JalaliOptions, latinDigits(), MoneyOptions (+5 more)

### Community 39 - "notification-projector.task.ts"
Cohesion: 0.21
Nodes (13): markProjectionDelivered(), markProjectionFailure(), NOTIFICATION_EVENT_TYPES, NotificationProjectorTaskContract, projectClaimedNotificationEvent(), relationId(), classifyNotificationEvent(), MESSAGE_COPY (+5 more)

### Community 40 - "pricing-resolver.ts"
Cohesion: 0.18
Nodes (13): CatalogHandlers, toMedia(), toProductCard(), CommercePricingQuote, LoadedProductPricing, loadProductPricing(), relationId(), toDomainPrice() (+5 more)

### Community 41 - "discount-evaluation.ts"
Cohesion: 0.13
Nodes (17): dateTimeSchema, discountDefinitionSchema, discountEvaluationAmounts, DiscountEvaluationInput, discountEvaluationInputSchema, discountEvaluationItemSchema, discountEvaluationResultSchema, DiscountRejectionReason (+9 more)

### Community 42 - "[...slug]/route.ts"
Cohesion: 0.29
Nodes (6): DELETE, GET, OPTIONS, PATCH, POST, PUT

### Community 43 - "dependencies"
Cohesion: 0.29
Nodes (7): dependencies, babel-plugin-react-compiler, client-only, @rpldy/upload-button, babel-plugin-react-compiler, client-only, @rpldy/upload-button

### Community 44 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, check-types, dev, lint, lint:fix, start

### Community 45 - "pricing-tier.hooks.ts"
Cohesion: 0.30
Nodes (10): effectiveValue(), preventActiveTierPriceDelete(), pricingError(), relationId(), requireCompatibleTierPrice(), validateActiveVariantPricing(), validatePricingTierChange(), validatePricingTierPriceChange() (+2 more)

### Community 46 - "cms/index.ts"
Cohesion: 0.10
Nodes (19): addressProjectionSchema, articleCategoryProjectionSchema, articleDetailProjectionSchema, canonicalPhone, checkoutPreviewSchema, commerceOperationErrors, mediaProjectionSchema, money (+11 more)

### Community 47 - "sms-delivery.task.ts"
Cohesion: 0.24
Nodes (14): BacklogRow, CommerceQueueBacklog, commerceQueueBacklogLog(), readCommerceQueueBacklog(), claimNotificationEvents(), claimSmsDeliveries(), deliveryNotification(), markSmsDeliverySent() (+6 more)

### Community 49 - "product-pricing.ts"
Cohesion: 0.29
Nodes (11): assertIdentifier(), assertMoney(), assertQuantity(), findNextTier(), findSelectedTier(), priceForVariant(), PricingConfigurationErrorCode, PricingSource (+3 more)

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
Cohesion: 0.16
Nodes (15): isAdmin(), isService(), fields, notificationStorageAccess(), readOwnNotification(), notificationDeliveryAccess(), cmsOperationAccess, commerceOperationAccess() (+7 more)

### Community 55 - "payment-verification.collection.ts"
Cohesion: 0.25
Nodes (5): PaymentVerifications, WishlistItems, paymentVerificationEntity, wishlistItemEntity, wishlistToggleSchema

### Community 59 - "content.operations.ts"
Cohesion: 0.43
Nodes (7): articleCardProjection(), articleCategoryProjection(), articleDetailProjection(), articleMediaProjection(), ContentHandlers, listPublishedArticles(), populatedCategory()

### Community 93 - "order.operations.ts"
Cohesion: 0.40
Nodes (3): findCustomerOrder(), OrderHandlers, relationId()

### Community 95 - "exports"
Cohesion: 0.04
Nodes (48): dependencies, @nexload-sdk/payload-fields, @nexload-sdk/payload-schema, payload, zod, devDependencies, eslint, @nexload-sdk/eslint-config (+40 more)

### Community 118 - "postgres-transaction.ts"
Cohesion: 0.17
Nodes (10): expireOrder(), OrderExpiryTaskContract, relationId(), LockedOrder, lockOrderForUpdate(), QueryResult, TransactionSession, PaymentHandlers (+2 more)

### Community 146 - "sms-delivery.ts"
Cohesion: 0.50
Nodes (4): sendSmsDelivery(), SmsDeliveryInput, SmsDeliveryResult, smsDeliveryUrl()

### Community 151 - "article-publication.hooks.ts"
Cohesion: 0.27
Nodes (9): articlePublicationHooks, enqueuePublicInvalidation(), prepareArticlePublication(), PublicationActor, PublicationDocument, relationId(), resolveArticleInvalidation(), stampPublication() (+1 more)

### Community 152 - "notification-delivery.entity.ts"
Cohesion: 0.20
Nodes (9): AuthChallenges, authChallengeEntity, requestAuthChallengeSchema, verifyAuthChallengeSchema, notificationDeliveryEntity, NotificationDeliveryStatus, notificationDeliveryStatusSchema, iranianMobileField() (+1 more)

### Community 153 - "order.entity.ts"
Cohesion: 0.15
Nodes (13): discountPreviewSchema, DiscountScope, discountScopeSchema, normalizedDiscountCodeSchema, addressSnapshotFields, addressSnapshotSchema, createAddressInput, legacyAddressProjectionFields (+5 more)

### Community 154 - "navigation.global.ts"
Cohesion: 0.50
Nodes (3): Navigation, navigationEntity, navigationItemFields

### Community 156 - "contracts/src/index.ts"
Cohesion: 0.22
Nodes (8): matches(), POST(), replayCache, CacheInvalidationEvent, cacheInvalidationEventSchema, NotificationOutboxEvent, notificationOutboxEventSchema, OutboxEvent

### Community 157 - "product.entity.ts"
Cohesion: 0.18
Nodes (8): customerProfileSchema, publicCustomerSchema, createProductInput, publicProductSchema, { slug, slugLock, }, updateProductInput, paymentEntity, inverseJoinField()

### Community 162 - "canonicalMoney"
Cohesion: 0.19
Nodes (9): ProductVariants, pricingTierPriceEntity, productVariantEntity, productVariantMutationSchema, variantOptionFields, orderItemEntity, pricingSnapshotFields, productSnapshotFields (+1 more)

### Community 168 - "outbox-event.collection.ts"
Cohesion: 0.33
Nodes (4): OutboxEventInput, OutboxEvents, outboxEventSchema, outboxEventEntity

### Community 176 - "article-category.entity.ts"
Cohesion: 0.50
Nodes (3): ArticleCategories, articleCategoryEntity, { slug, slugLock, }

### Community 177 - "schema/src/index.ts"
Cohesion: 0.17
Nodes (7): publicTagSchema, { slug, slugLock, }, tagEntity, faqEntity, NotificationType, notificationTypeSchema, submitReviewInput

## Knowledge Gaps
- **621 isolated node(s):** `name`, `type`, `dev`, `build`, `lint` (+616 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **89 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `outputs` connect `tasks` to `health-routes.server.ts`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **What connects `name`, `type`, `dev` to the rest of the system?**
  _621 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `api.client.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05868118572292801 - nodes in this community are weakly interconnected._
- **Should `health-routes.server.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0595959595959596 - nodes in this community are weakly interconnected._
- **Should `dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.043478260869565216 - nodes in this community are weakly interconnected._
- **Should `rpc.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06545879602571596 - nodes in this community are weakly interconnected._
- **Should `api/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._