# Graph Report - nexload-e-commerce  (2026-09-06)

## Corpus Check
- 324 files · ~1,200,872 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1976 nodes · 3578 edges · 193 communities (107 shown, 86 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 85 edges (avg confidence: 0.68)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f59a283b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- product-variant.collection.ts
- commerce.ts
- [[...segments]]/not-found.tsx
- dependencies
- rpc.ts
- checkout.operations.ts
- cms/index.ts
- contracts/package.json
- product-media.collection.ts
- devDependencies
- compilerOptions
- globalEnv
- Complete base icon catalog
- compilerOptions
- scripts
- publicRead
- compilerOptions
- auth-challenge.entity.ts
- payload.config.ts
- components.json
- auth-page.tsx
- product-page.tsx
- staffOnly
- cn
- postgres-transaction.ts
- devDependencies
- compilerOptions
- operations.ts
- schema/tsconfig.json
- cms/src/lib/health-routes.ts
- @nexload-sdk/payload-operations
- Contributing to `apps/web`
- browserslist
- service-account.collection.ts
- admin-localization.ts
- AGENTS Guide (`apps/web`)
- dependencies
- profile/index.ts
- semantic-fields.ts
- cart-item.entity.ts
- error.ts
- discount-evaluation.ts
- [...slug]/route.ts
- dependencies
- scripts
- @nexload-sdk/healthcheck
- canvas-confetti
- catalog.operations.ts
- 20260830_104106_commerce_baseline.ts
- product-pricing.ts
- order-policy.ts
- app/layout.tsx
- common.ts
- discount-scope.hooks.ts
- access.ts
- api.client.ts
- (frontend)/layout.tsx
- images.d.ts
- AGENTS.md
- media-chrome
- api/README.md
- next.config.js
- shop/index.ts
- class-variance-authority
- lucide-react
- @nexload-sdk/env
- @nexload-sdk/healthcheck
- @nexload-sdk/healthcheck-next
- @nexload-sdk/healthcheck-node
- @nexload-sdk/healthcheck-payload
- cms/src/lib/logging.ts
- @nexload-sdk/payload-editor
- @nexload-sdk/payload-fields
- @nexload-sdk/payload-hooks
- @next/env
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
- observability/package.json
- react
- @repo/contracts
- @repo/schema
- api/src/lib/health-routes.ts
- tw-animate-css
- @types/pg
- Nexload Commerce CMS
- @nexload-sdk/env
- payload-next-css.d.ts
- exports
- auth/index.ts
- sms-delivery.task.ts
- cart.operations.ts
- shared/lib/logging.ts
- @nexload-sdk/healthcheck-next
- @nexload-sdk/healthcheck-node
- product.entity.ts
- @nexload-sdk/payload-operations
- next
- nuqs
- @orpc/client
- health-routes.server.ts
- @orpc/openapi-client
- @payloadcms/sdk
- react
- react-dom
- @repo/contracts
- shop-page.tsx
- @rpldy/uploady
- server-only
- @solar-icons/react-perf
- @uidotdev/usehooks
- blog-post-page.tsx
- home-commerce-sections.tsx
- embla-carousel-fade
- eslint
- schema/src/index.ts
- notification-projector.task.ts
- @nexload-sdk/typescript-config
- auth.operations.ts
- @orpc/tanstack-query
- postcss
- tailwindcss
- icons.tsx
- @tanstack/react-query
- @types/canvas-confetti
- hat-scroll-sequence.tsx
- order.entity.ts
- categoryPageMetadata
- cms/src/app/api/health/livez/route.ts
- web/README.md
- PAYLOAD-SCHEMA-EXCEPTIONS.md
- SERVICE-BOUNDARIES.md
- REFERENCE-KIT-CUTOVER.md
- Health and invalidation
- observability/src/index.ts
- article-publication.hooks.ts
- devDependencies
- sitemap.ts
- observability/tsconfig.json
- @heroui/styles
- outbox-delivery.task.ts
- dependencies
- zod
- .next/**
- health/route.ts
- Service Logging Design
- web/package.json
- canonicalJalaliDate
- clsx
- schema/package.json
- scripts
- order.operations.ts
- outbox-event.collection.ts
- Service Logging Implementation Plan
- @types/react-dom
- babel-plugin-react-compiler
- notification-delivery-retry.ts
- @orpc/contract
- @payloadcms/richtext-lexical
- embla-carousel-autoplay
- monaco-editor
- @fontsource-variable/vazirmatn
- typescript
- embla-carousel
- catalog.server.ts
- header.tsx
- @radix-ui/react-label
- react-dom
- @repo/observability
- @repo/observability
- @heroui/react
- staff.collection.ts
- content.operations.ts
- wishlist-item.collection.ts

## God Nodes (most connected - your core abstractions)
1. `readableApiError()` - 31 edges
2. `.next/**` - 26 edges
3. `scripts` - 24 edges
4. `upsert()` - 23 edges
5. `postgresTransaction` - 22 edges
6. `staffOnly()` - 22 edges
7. `resolveTraceId()` - 22 edges
8. `isStaff()` - 21 edges
9. `isService()` - 20 edges
10. `Complete base icon catalog` - 20 edges

## Surprising Connections (you probably didn't know these)
- `productPricingTiers()` --calls--> `quoteVariantPricing()`  [EXTRACTED]
  apps/cms/src/modules/catalog/catalog.operations.ts → packages/schema/src/catalog/product-pricing.ts
- `shutdown()` --calls--> `writeSuccess()`  [EXTRACTED]
  apps/api/src/index.ts → packages/observability/src/index.ts
- `traceIdFromHeaders()` --calls--> `resolveTraceId()`  [EXTRACTED]
  apps/api/src/lib/logging.ts → packages/observability/src/trace.ts
- `withApiRequestLogging()` --calls--> `safePath()`  [EXTRACTED]
  apps/api/src/lib/logging.ts → packages/observability/src/trace.ts
- `logApiTrace()` --calls--> `writeTrace()`  [EXTRACTED]
  apps/api/src/lib/logging.ts → packages/observability/src/index.ts

## Import Cycles
- None detected.

## Communities (193 total, 86 thin omitted)

### Community 0 - "product-variant.collection.ts"
Cohesion: 0.43
Nodes (6): hasOwn(), isPricingTierInput(), PricingTierInput, pricingValue(), ProductVariants, validateVariantPricing()

### Community 1 - "commerce.ts"
Cohesion: 0.06
Nodes (70): categoryMapKey(), productTagTitles(), requiredMapValue(), seedCatalog, seedCategories(), seedMedia(), seedProductVariants(), seedTags() (+62 more)

### Community 2 - "[[...segments]]/not-found.tsx"
Cohesion: 0.14
Nodes (9): importMap, Args, Args, Args, fontSans, displayPercentage(), normalizeDigits(), PercentageDiscountField() (+1 more)

### Community 3 - "dependencies"
Cohesion: 0.04
Nodes (45): dependencies, @nexload-sdk/env, @nexload-sdk/healthcheck, @nexload-sdk/healthcheck-bun, @nexload-sdk/jwt, @nexload-sdk/payload-operations, @orpc/openapi, @orpc/server (+37 more)

### Community 4 - "rpc.ts"
Cohesion: 0.09
Nodes (45): handleZibalCallback(), healthRoutes, lifecycleLogger, paymentResultResponse(), server, shutdown(), baseURL, cms (+37 more)

### Community 5 - "checkout.operations.ts"
Cohesion: 0.14
Nodes (17): lockDiscountForUpdate(), lockProductsForPricing(), CheckoutHandlers, nextOrderNumber(), relationId(), reserveStock(), resolveCheckout(), ResolvedCheckout (+9 more)

### Community 6 - "cms/index.ts"
Cohesion: 0.05
Nodes (54): browserApiContract, ApiContract, auth, cart, catalog, checkout, content, customers (+46 more)

### Community 7 - "contracts/package.json"
Cohesion: 0.05
Nodes (42): default, import, types, default, import, types, default, import (+34 more)

### Community 8 - "product-media.collection.ts"
Cohesion: 0.47
Nodes (4): ProductMedia, relationId(), synchronizePrimaryProductMedia(), productMediaEntity

### Community 9 - "devDependencies"
Cohesion: 0.05
Nodes (38): devDependencies, eslint, @nexload-sdk/eslint-config, @nexload-sdk/typescript-config, postcss, tailwindcss, @tailwindcss/postcss, @types/node (+30 more)

### Community 10 - "compilerOptions"
Cohesion: 0.09
Nodes (22): compilerOptions, baseUrl, declaration, declarationMap, ignoreDeprecations, incremental, lib, paths (+14 more)

### Community 11 - "globalEnv"
Cohesion: 0.06
Nodes (31): ^build, ^check-types, CMS_SEED_ADMIN_PASSWORD, CMS_SEED_ALLOW_PRODUCTION, CMS_SEED_SERVICE_API_KEY, .env*, HOSTNAME, ^lint (+23 more)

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
Cohesion: 0.12
Nodes (11): publicRead(), Media, ProductCategories, ProductTags, Tags, Navigation, mediaEntity, productCategoryEntity (+3 more)

### Community 16 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, baseUrl, ignoreDeprecations, incremental, lib, paths, plugins, exclude (+12 more)

### Community 17 - "auth-challenge.entity.ts"
Cohesion: 0.40
Nodes (4): AuthChallenges, authChallengeEntity, requestAuthChallengeSchema, verifyAuthChallengeSchema

### Community 18 - "payload.config.ts"
Cohesion: 0.10
Nodes (18): Customers, CartItems, DiscountRedemptions, Addresses, Inquiries, Orders, OrderEvents, OrderItems (+10 more)

### Community 19 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 20 - "auth-page.tsx"
Cohesion: 0.07
Nodes (30): metadata, CompleteProfile(), OtpRequest(), OtpState, OtpVerify(), parseOtpState(), PasswordLogin(), readOtpServerSnapshot() (+22 more)

### Community 21 - "product-page.tsx"
Cohesion: 0.11
Nodes (22): metadata, Cart, CartPage(), Quote, Gallery, ProductGallery(), ProductPageProps, ProductPurchasePanel() (+14 more)

### Community 22 - "staffOnly"
Cohesion: 0.11
Nodes (19): publishedOrStaff(), staffOnly(), Categories, availableProductFields, productFormFields, Products, [statusFieldCandidate], ShippingMethods (+11 more)

### Community 23 - "cn"
Cohesion: 0.23
Nodes (12): Button(), buttonVariants, Card(), CardAction(), CardContent(), CardDescription(), CardFooter(), CardHeader() (+4 more)

### Community 24 - "postgres-transaction.ts"
Cohesion: 0.17
Nodes (10): expireOrder(), OrderExpiryTaskContract, relationId(), LockedOrder, lockOrderForUpdate(), QueryResult, TransactionSession, PaymentHandlers (+2 more)

### Community 25 - "devDependencies"
Cohesion: 0.15
Nodes (13): devDependencies, baseline-browser-mapping, @nexload-sdk/eslint-config, @tailwindcss/postcss, @types/node, @types/react, vaul, @nexload-sdk/eslint-config (+5 more)

### Community 26 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, declaration, declarationMap, noEmit, outDir, paths, exclude, extends (+6 more)

### Community 27 - "operations.ts"
Cohesion: 0.13
Nodes (16): ContentHandlers, constantTimeEqual(), hasValidCustomerAssertion(), addressData(), CustomerHandlers, recipientNames(), InquiryHandlers, NotificationHandlers (+8 more)

### Community 28 - "schema/tsconfig.json"
Cohesion: 0.17
Nodes (11): compilerOptions, declaration, declarationMap, noEmit, exclude, extends, include, dist (+3 more)

### Community 29 - "cms/src/lib/health-routes.ts"
Cohesion: 0.16
Nodes (13): dynamic, fetchCache, { GET, HEAD }, revalidate, runtime, cmsEnv, manager, createProtectedCmsHealthRoute() (+5 more)

### Community 31 - "Contributing to `apps/web`"
Cohesion: 0.18
Nodes (10): Adding a New Feature Module, Contributing to `apps/web`, Import Rules, Local Development, Naming Rules, Prerequisites, Project Structure Contract, Pull Request Checklist (+2 more)

### Community 32 - "browserslist"
Cohesion: 0.33
Nodes (6): browserslist, chrome >= 100, edge >= 100, firefox >= 100, ios >= 15.4, safari >= 15.4

### Community 33 - "service-account.collection.ts"
Cohesion: 0.20
Nodes (7): adminOnly(), ServiceAccounts, StoreSettings, PaymentRefunds, serviceAccountEntity, storeSettingsEntity, paymentRefundEntity

### Community 34 - "admin-localization.ts"
Cohesion: 0.27
Nodes (9): entityDescriptions, fieldDescriptions, fieldLabels, globalDescriptions, hasPersianLabel(), localizeCollection(), localizeField(), localizeGlobal() (+1 more)

### Community 35 - "AGENTS Guide (`apps/web`)"
Cohesion: 0.20
Nodes (9): AGENTS Guide (`apps/web`), Change Checklist (Required), Import Boundary Rules, Non-Negotiable Architecture Rules, Route Contract, Scope, Skill Selection Policy, Skills Registry (`.agents/skills`) (+1 more)

### Community 36 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, @faceless-ui/modal, @radix-ui/react-slot, sharp, tailwind-merge, @faceless-ui/modal, @radix-ui/react-slot, sharp (+1 more)

### Community 37 - "profile/index.ts"
Cohesion: 0.11
Nodes (9): metadata, Address, AddressesPage(), emptyForm, NotificationsPage(), ProfileOverview(), links, ProfileShell() (+1 more)

### Community 38 - "semantic-fields.ts"
Cohesion: 0.18
Nodes (14): customerEntity, customerProfileSchema, publicCustomerSchema, staffEntity, iranianMobileField(), JalaliOptions, latinDigits(), MoneyOptions (+6 more)

### Community 39 - "cart-item.entity.ts"
Cohesion: 0.67
Nodes (3): cartItemEntity, cartItemMutationSchema, productId()

### Community 40 - "error.ts"
Cohesion: 0.36
Nodes (8): recordValue(), redactText(), SENSITIVE_VALUE_KEYS, SENSITIVE_VALUE_PATTERN, serialize(), SerializedLogError, serializeLogError(), text()

### Community 41 - "discount-evaluation.ts"
Cohesion: 0.12
Nodes (18): DiscountScope, dateTimeSchema, discountDefinitionSchema, discountEvaluationAmounts, DiscountEvaluationInput, discountEvaluationInputSchema, discountEvaluationItemSchema, discountEvaluationResultSchema (+10 more)

### Community 42 - "[...slug]/route.ts"
Cohesion: 0.22
Nodes (8): DELETE, GET, OPTIONS, PATCH, POST, PUT, RouteArgs, RouteHandler

### Community 43 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, client-only, embla-carousel-react, @rpldy/upload-button, @rpldy/upload-drop-zone, client-only, embla-carousel-react, @rpldy/upload-button (+1 more)

### Community 44 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, check-types, dev, lint, lint:fix, start

### Community 47 - "catalog.operations.ts"
Cohesion: 0.28
Nodes (5): CatalogHandlers, productPricingTiers(), toCategory(), toMedia(), toProductCard()

### Community 49 - "product-pricing.ts"
Cohesion: 0.18
Nodes (16): assertMoney(), assertQuantity(), discountedUnitPrice(), findNextTier(), findSelectedTier(), minimumVariantTierPrice(), PricingConfigurationError, PricingConfigurationErrorCode (+8 more)

### Community 51 - "app/layout.tsx"
Cohesion: 0.10
Nodes (20): metadata, allowedNavigationPaths, metadata, RootLayout(), viewport, metadata, AboutPage(), getContentPage() (+12 more)

### Community 52 - "common.ts"
Cohesion: 0.33
Nodes (5): CoercedIDSchema, IDSchema, PaginationQuerySchema, PaginationSchema, SlugSchema

### Community 53 - "discount-scope.hooks.ts"
Cohesion: 0.17
Nodes (13): DiscountCategories, Discounts, DiscountProducts, countTargets(), effectiveValue(), preventActiveDiscountTargetDelete(), relationId(), targetCollection() (+5 more)

### Community 54 - "access.ts"
Cohesion: 0.11
Nodes (30): authenticated(), CommercePrincipal, isAdmin(), isCustomer(), isService(), isStaff(), ownCustomerRecord(), ownerOrPrivileged() (+22 more)

### Community 55 - "api.client.ts"
Cohesion: 0.16
Nodes (12): Order, OrderDetailPage(), OrderStatus, orderStatusClass(), orderStatusLabels, OrdersPage(), Result, Notification (+4 more)

### Community 62 - "shop/index.ts"
Cohesion: 0.20
Nodes (7): CategoryPagedProps, generateMetadata(), ShopRouteProps, ProductGridProps, ShopPage(), AwaitedCatalog, AwaitedCatalogFacets

### Community 70 - "cms/src/lib/logging.ts"
Cohesion: 0.14
Nodes (24): instrumentRoute(), sendSmsDelivery(), SmsDeliveryInput, SmsDeliveryResult, smsDeliveryUrl(), jobSummary(), jobTraceId(), SUMMARY_KEYS (+16 more)

### Community 85 - "observability/package.json"
Cohesion: 0.09
Nodes (22): @nexload-sdk/logger, dependencies, @nexload-sdk/logger, devDependencies, eslint, @nexload-sdk/eslint-config, @nexload-sdk/typescript-config, typescript (+14 more)

### Community 89 - "api/src/lib/health-routes.ts"
Cohesion: 0.23
Nodes (15): ApiHealthRoute, ApiHealthRouteHandler, ApiHealthRouteOptions, constantTimeEquals(), createApiHealthRouteHandlers(), extractBearerToken(), HealthResponseOptions, healthRoute() (+7 more)

### Community 95 - "exports"
Cohesion: 0.11
Nodes (18): exports, ./auth/*, ./carts/*, ./catalog/*, ./catalog/product-pricing, ./checkout/*, ./checkout/discount-evaluation, ./content/* (+10 more)

### Community 97 - "sms-delivery.task.ts"
Cohesion: 0.21
Nodes (16): BacklogRow, CommerceQueueBacklog, commerceQueueBacklogLog(), readCommerceQueueBacklog(), claimNotificationEvents(), claimSmsDeliveries(), deliveryNotification(), logQueueBacklog() (+8 more)

### Community 98 - "cart.operations.ts"
Cohesion: 0.36
Nodes (6): CartHandlers, findActiveCart(), renderCart(), requireCart(), resolveCartPricing(), quotePricingItems()

### Community 99 - "shared/lib/logging.ts"
Cohesion: 0.21
Nodes (19): matches(), POST(), replayCache, ErrorPage(), OnRequestError, link, logBrowserError(), logBrowserTrace() (+11 more)

### Community 102 - "product.entity.ts"
Cohesion: 0.17
Nodes (9): categoryEntity, { slug, slugLock, }, createProductInput, lexicalDocumentSchema, productEntity, publicProductSchema, { slug, slugLock, }, updateProductInput (+1 more)

### Community 107 - "health-routes.server.ts"
Cohesion: 0.16
Nodes (11): { GET, HEAD }, { GET, HEAD }, { GET, HEAD }, manager, webEnv, createProtectedWebHealthRoute(), createWebHealthRoute(), missingTokenResponse() (+3 more)

### Community 113 - "shop-page.tsx"
Cohesion: 0.31
Nodes (7): ProductGrid(), numberValue(), SearchParams, ShopContent(), ShopPageProps, value(), SearchIcon()

### Community 118 - "blog-post-page.tsx"
Cohesion: 0.18
Nodes (12): BlogRouteProps, BlogRouteProps, generateMetadata(), ArticleCard, BlogCard(), BlogIndexPage(), BlogIndexProps, BlogPostContent() (+4 more)

### Community 119 - "home-commerce-sections.tsx"
Cohesion: 0.12
Nodes (12): metadata, getLandingData(), HomeCommerceSections(), HomeCommerceSectionsProps, categoryColors, HomeDiscoverySections(), HomeDiscoverySectionsProps, HomePage() (+4 more)

### Community 122 - "schema/src/index.ts"
Cohesion: 0.15
Nodes (10): productVariantEntity, productVariantMutationSchema, variantPricingTierFields, shippingMethodEntity, NotificationDeliveryStatus, notificationDeliveryStatusSchema, paymentAttemptEntity, paymentRefundProjectionSchema (+2 more)

### Community 123 - "notification-projector.task.ts"
Cohesion: 0.18
Nodes (15): markProjectionDelivered(), markProjectionFailure(), NOTIFICATION_EVENT_TYPES, NotificationProjectorTaskContract, projectClaimedNotificationEvent(), relationId(), logCmsJobItemError(), classifyNotificationEvent() (+7 more)

### Community 125 - "auth.operations.ts"
Cohesion: 0.23
Nodes (10): AuthHandlers, digest(), matchesDigest(), readVerificationToken(), signVerificationToken(), VerificationPayload, hashCustomerPassword(), passwordAttemptState() (+2 more)

### Community 129 - "icons.tsx"
Cohesion: 0.09
Nodes (23): metadata, metadata, first(), metadata, PaymentResultPage(), PaymentResultPageProps, ContactPage(), CooperationPage() (+15 more)

### Community 132 - "hat-scroll-sequence.tsx"
Cohesion: 0.60
Nodes (5): frameSource(), HatScrollSequence(), readReducedMotion(), readReducedMotionServerSnapshot(), subscribeToReducedMotion()

### Community 133 - "order.entity.ts"
Cohesion: 0.15
Nodes (12): discountEntity, discountPreviewSchema, discountScopeSchema, addressEntity, addressSnapshotFields, addressSnapshotSchema, createAddressInput, legacyAddressProjectionFields (+4 more)

### Community 134 - "categoryPageMetadata"
Cohesion: 0.29
Nodes (7): CategoryPageProps, generateMetadata(), categoryPageMetadata(), hasCatalogFilters(), requestedPage(), SearchParams, getCatalogFacets()

### Community 135 - "cms/src/app/api/health/livez/route.ts"
Cohesion: 0.15
Nodes (11): dynamic, fetchCache, { GET, HEAD }, revalidate, runtime, dynamic, fetchCache, { GET, HEAD } (+3 more)

### Community 146 - "observability/src/index.ts"
Cohesion: 0.13
Nodes (25): ApiErrorFields, ApiTraceFields, currentTraceId(), durationSince(), requestStorage, rootLogger, traceIdFromHeaders(), withApiRequestLogging() (+17 more)

### Community 151 - "article-publication.hooks.ts"
Cohesion: 0.27
Nodes (9): articlePublicationHooks, enqueuePublicInvalidation(), prepareArticlePublication(), PublicationActor, PublicationDocument, relationId(), resolveArticleInvalidation(), stampPublication() (+1 more)

### Community 152 - "devDependencies"
Cohesion: 0.15
Nodes (13): devDependencies, eslint, @nexload-sdk/eslint-config, @nexload-sdk/typescript-config, @types/node, @types/react, typescript, eslint (+5 more)

### Community 153 - "sitemap.ts"
Cohesion: 0.38
Nodes (6): collectPages(), publicRoutes, sitemap(), SitemapPage, BlogIndexContent(), getArticles()

### Community 154 - "observability/tsconfig.json"
Cohesion: 0.15
Nodes (12): compilerOptions, declaration, declarationMap, noEmit, outDir, exclude, extends, include (+4 more)

### Community 156 - "outbox-delivery.task.ts"
Cohesion: 0.18
Nodes (8): jobs, notificationProjectorTask, orderExpiryTask, claimOutboxDeliveryEvents(), outboxDeliveryTask, OutboxTaskContract, smsDeliveryTask, currentCmsTraceId()

### Community 157 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, @nexload-sdk/payload-fields, @nexload-sdk/payload-schema, payload, zod, @nexload-sdk/payload-fields, @nexload-sdk/payload-schema, payload (+1 more)

### Community 159 - ".next/**"
Cohesion: 0.18
Nodes (6): nextConfig, metadata, .next/**, !.next/cache/**, outputs, dist/**

### Community 160 - "health/route.ts"
Cohesion: 0.25
Nodes (10): dynamic, fetchCache, GET(), HEAD(), invalidTypeResponse(), liveness, readiness, revalidate (+2 more)

### Community 161 - "Service Logging Design"
Cohesion: 0.17
Nodes (11): API, CMS, Compatibility and safety, Goal, Instrumentation owners, Noise and level policy, Scope, Service Logging Design (+3 more)

### Community 162 - "web/package.json"
Cohesion: 0.40
Nodes (4): name, private, type, version

### Community 163 - "canonicalJalaliDate"
Cohesion: 0.10
Nodes (15): publicTagSchema, { slug, slugLock, }, tagEntity, articleEntity, { slug, slugLock, }, pageEntity, { slug, slugLock, }, notificationEntity (+7 more)

### Community 165 - "schema/package.json"
Cohesion: 0.40
Nodes (4): name, private, type, version

### Community 166 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, check-types, lint, lint:fix

### Community 167 - "order.operations.ts"
Cohesion: 0.24
Nodes (6): findCustomerOrder(), relationId(), orderEntity, orderItemEntity, pricingSnapshotFields, productSnapshotFields

### Community 168 - "outbox-event.collection.ts"
Cohesion: 0.33
Nodes (4): OutboxEventInput, OutboxEvents, outboxEventSchema, outboxEventEntity

### Community 169 - "Service Logging Implementation Plan"
Cohesion: 0.29
Nodes (6): Service Logging Implementation Plan, Task 1: Add the shared observability policy, Task 2: Instrument API request, procedure, and provider boundaries, Task 3: Instrument CMS operations and jobs, Task 4: Instrument Web server and browser boundaries, Task 5: Cross-service verification and graph refresh

### Community 172 - "notification-delivery-retry.ts"
Cohesion: 0.20
Nodes (10): DEFAULT_NOTIFICATION_DELIVERY_RETRY_POLICY, durationSchema, NotificationDeliveryRetryDecision, notificationDeliveryRetryDecisionSchema, NotificationDeliveryRetryInput, notificationDeliveryRetryInputSchema, NotificationDeliveryRetryPolicy, notificationDeliveryRetryPolicySchema (+2 more)

### Community 182 - "catalog.server.ts"
Cohesion: 0.33
Nodes (7): generateMetadata(), ProductRouteProps, CatalogQuery, getCatalog(), getProduct(), ProductContent(), ProductPage()

### Community 183 - "header.tsx"
Cohesion: 0.28
Nodes (7): fetchAccountSnapshot(), Header(), HeaderProps, NavigationItem, cartUpdatedEvent, MenuIcon(), UserIcon()

### Community 190 - "staff.collection.ts"
Cohesion: 0.38
Nodes (6): adminOrFirstStaff(), normalizePhoneLogin(), normalizeStaffLoginData(), Staff, syncPhoneIdentity(), syncStaffPhoneIdentity()

### Community 191 - "content.operations.ts"
Cohesion: 0.52
Nodes (6): articleCardProjection(), articleCategoryProjection(), articleDetailProjection(), articleMediaProjection(), listPublishedArticles(), populatedCategory()

### Community 192 - "wishlist-item.collection.ts"
Cohesion: 0.50
Nodes (3): WishlistItems, wishlistItemEntity, wishlistToggleSchema

## Knowledge Gaps
- **756 isolated node(s):** `name`, `type`, `dev`, `build`, `lint` (+751 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **86 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `.next/**` connect `.next/**` to `icons.tsx`, `[[...segments]]/not-found.tsx`, `shared/lib/logging.ts`, `profile/index.ts`, `categoryPageMetadata`, `health-routes.server.ts`, `app/layout.tsx`, `auth-page.tsx`, `product-page.tsx`, `blog-post-page.tsx`, `home-commerce-sections.tsx`, `catalog.server.ts`, `sitemap.ts`, `shop/index.ts`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Why does `cmsOperations` connect `operations.ts` to `cart.operations.ts`, `rpc.ts`, `checkout.operations.ts`, `cms/index.ts`, `order.operations.ts`, `catalog.operations.ts`, `payload.config.ts`, `app/layout.tsx`, `access.ts`, `postgres-transaction.ts`, `auth.operations.ts`, `content.operations.ts`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Why does `outputs` connect `.next/**` to `globalEnv`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **What connects `name`, `type`, `dev` to the rest of the system?**
  _756 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `commerce.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.058941058941058944 - nodes in this community are weakly interconnected._
- **Should `[[...segments]]/not-found.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1368421052631579 - nodes in this community are weakly interconnected._
- **Should `dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.043478260869565216 - nodes in this community are weakly interconnected._