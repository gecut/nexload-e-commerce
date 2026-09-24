# Graph Report - nexload-e-commerce  (2026-09-24)

## Corpus Check
- 426 files · ~3,225,703 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 2427 nodes · 4431 edges · 222 communities (136 shown, 86 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 86 edges (avg confidence: 0.68)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f4f1db79`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- format.ts
- commerce.ts
- [[...segments]]/not-found.tsx
- dependencies
- custom-order-demo.tsx
- checkout.operations.ts
- cms/index.ts
- contracts/package.json
- discount-scope.hooks.ts
- devDependencies
- compilerOptions
- globalEnv
- Complete base icon catalog
- compilerOptions
- scripts
- api/src/lib/health-routes.ts
- compilerOptions
- observability/src/index.ts
- site.ts
- components.json
- auth/index.ts
- مشخصات محصول: استودیو سفارش اختصاصی کلاه
- staffOnly
- cn
- drawer/index.ts
- devDependencies
- compilerOptions
- operations.ts
- schema/tsconfig.json
- health/route.ts
- @nexload-sdk/payload-operations
- Contributing to `apps/web`
- web/package.json
- discount-evaluation.ts
- admin-localization.ts
- AGENTS Guide (`apps/web`)
- dependencies
- api/src/index.ts
- sms-delivery.task.ts
- api/src/lib/logging.ts
- orders-page.tsx
- isService
- 2. Component Specifications
- babel-plugin-react-compiler
- scripts
- @nexload-sdk/healthcheck
- rpc.ts
- notification-delivery-retry.ts
- 20260924_085351_baseline.ts
- product-pricing.ts
- order-policy.ts
- job-logging.ts
- common.ts
- .next/**
- catalog.operations.ts
- cart-provider.tsx
- (frontend)/layout.tsx
- images.d.ts
- AGENTS Guide
- Big Bang Cleanup & Kolahat Data Migration Implementation Plan
- api/README.md
- next.config.js
- product-card.tsx
- access.ts
- readableApiError
- Catalog Filters Redesign & Usability Implementation Plan
- _brands.tsx
- cdn-image.tsx
- @nexload-sdk/healthcheck-node
- @nexload-sdk/healthcheck-next
- devDependencies
- @nexload-sdk/payload-editor
- @nexload-sdk/payload-fields
- staff.collection.ts
- @next/env
- product-variant.entity.ts
- next
- profile/layout.tsx
- product-page.tsx
- @payloadcms/drizzle
- _header-client.tsx
- @payloadcms/richtext-lexical
- outbox-event.collection.ts
- kolahat-importer.ts
- overrides
- observability/package.json
- publicRead
- Image Architecture & Delivery Guidelines
- @repo/schema
- cms/src/lib/health-routes.ts
- package.json
- notification-projector.task.ts
- Nexload Commerce CMS
- @nexload-sdk/env
- payload-next-css.d.ts
- exports
- product.entity.ts
- _faq-hub.tsx
- payload.config.ts
- shared/lib/logging.ts
- outbox-delivery.task.ts
- types.ts
- _catalog-hidden-fields.tsx
- @nexload-sdk/payload-operations
- _catalog-mobile-filter-summary.ts
- nuqs
- dependencies
- health-routes.server.ts
- @orpc/openapi-client
- @payloadcms/sdk
- react
- react-dom
- cms/src/lib/logging.ts
- order.operations.ts
- @rpldy/uploady
- server-only
- @solar-icons/react-perf
- landing/page.tsx
- schema/src/index.ts
- blog-post-page.tsx
- content.operations.ts
- eslint
- cms/src/app/api/health/livez/route.ts
- cms/src/app/api/health/diagnostics/route.ts
- @nexload-sdk/typescript-config
- Custom Hat Studio Demo Implementation Plan
- clsx
- postgres-transaction.ts
- tailwindcss
- profile/index.ts
- @nexload-sdk/payload-schema
- @nexload-sdk/healthcheck-next
- auth.operations.ts
- cms/src/app/api/health/readyz/route.ts
- shop-page.tsx
- navigation.global.ts
- web/README.md
- PAYLOAD-SCHEMA-EXCEPTIONS.md
- cart-item.entity.ts
- REFERENCE-KIT-CUTOVER.md
- Project knowledge base
- Currency and Pricing Architecture
- article-publication.hooks.ts
- devDependencies
- payload
- observability/tsconfig.json
- embla-carousel
- wishlist-item.collection.ts
- dependencies
- zod
- checkout-panel.tsx
- product-variant.collection.ts
- Service Logging Design
- @payloadcms/ui
- customer-profile.ts
- pg
- schema/package.json
- scripts
- _hat-scroll-sequence-runtime.ts
- @rpldy/upload-drop-zone
- Service Logging Implementation Plan
- cart.operations.ts
- faq.entity.ts
- @orpc/tanstack-query
- @orpc/contract
- @heroui/styles
- @repo/contracts
- monaco-editor
- @reactuses/core
- typescript
- @nexload-sdk/healthcheck-node
- media-chrome
- @nexload-sdk/eslint-config
- @nexload-sdk/env
- @payloadcms/richtext-lexical
- reset-db.ts
- @repo/observability
- @tailwindcss/postcss
- embla-carousel-fade
- vaul
- _otp-session.ts
- order.entity.ts
- @payloadcms/db-postgres
- landing/_types.ts
- auth/layout.tsx
- notification.entity.ts
- @heroui/react
- lucide-react
- embla-carousel-autoplay
- @nexload-sdk/healthcheck
- @nexload-sdk/healthcheck-payload
- @nexload-sdk/payload-hooks
- @payloadcms/next
- product-media.collection.ts
- result/page.tsx
- @payloadcms/translations
- @faceless-ui/modal
- client-only
- react
- embla-carousel-react
- @types/canvas-confetti
- next
- @radix-ui/react-label
- react-dom
- @repo/observability
- tw-animate-css
- @types/pg

## God Nodes (most connected - your core abstractions)
1. `readableApiError()` - 33 edges
2. `scripts` - 32 edges
3. `.next/**` - 26 edges
4. `upsert()` - 23 edges
5. `postgresTransaction` - 22 edges
6. `staffOnly()` - 22 edges
7. `CdnImage()` - 22 edges
8. `resolveTraceId()` - 22 edges
9. `isStaff()` - 21 edges
10. `useCatalogStatus()` - 21 edges

## Surprising Connections (you probably didn't know these)
- `productPricingTiers()` --calls--> `quoteVariantPricing()`  [EXTRACTED]
  apps/cms/src/modules/catalog/catalog.operations.ts → packages/schema/src/catalog/product-pricing.ts
- `traceIdFromHeaders()` --calls--> `resolveTraceId()`  [EXTRACTED]
  apps/api/src/lib/logging.ts → packages/observability/src/trace.ts
- `withApiRequestLogging()` --calls--> `writeError()`  [EXTRACTED]
  apps/api/src/lib/logging.ts → packages/observability/src/index.ts
- `withApiRequestLogging()` --calls--> `writeTrace()`  [EXTRACTED]
  apps/api/src/lib/logging.ts → packages/observability/src/index.ts
- `withApiRequestLogging()` --calls--> `attachTraceHeader()`  [EXTRACTED]
  apps/api/src/lib/logging.ts → packages/observability/src/trace.ts

## Import Cycles
- 3-file cycle: `apps/web/src/shared/layout/_header-client.tsx -> apps/web/src/shared/layout/_mobile-navigation-drawer.tsx -> apps/web/src/shared/layout/header.tsx -> apps/web/src/shared/layout/_header-client.tsx`

## Communities (222 total, 86 thin omitted)

### Community 0 - "format.ts"
Cohesion: 0.12
Nodes (23): metadata, CartClearDialog(), CartClearDialogProps, CartDrawer(), CartEmptyState(), POPULAR_CATEGORIES, CartItemRow(), CartItemRowProps (+15 more)

### Community 1 - "commerce.ts"
Cohesion: 0.06
Nodes (73): commerceCollections, commerceGlobals, categoryMapKey(), productTagTitles(), requiredMapValue(), seedCatalog, seedCategories(), seedMedia() (+65 more)

### Community 2 - "[[...segments]]/not-found.tsx"
Cohesion: 0.14
Nodes (9): importMap, Args, Args, Args, fontSans, displayPercentage(), normalizeDigits(), PercentageDiscountField() (+1 more)

### Community 3 - "dependencies"
Cohesion: 0.04
Nodes (46): dependencies, @nexload-sdk/env, @nexload-sdk/healthcheck, @nexload-sdk/healthcheck-bun, @nexload-sdk/jwt, @nexload-sdk/payload-operations, @orpc/openapi, @orpc/server (+38 more)

### Community 4 - "custom-order-demo.tsx"
Cohesion: 0.07
Nodes (37): metadata, metadata, metadata, colors, demoOptions, LogoPlacement, materials, models (+29 more)

### Community 5 - "checkout.operations.ts"
Cohesion: 0.14
Nodes (17): lockDiscountForUpdate(), lockProductsForPricing(), CheckoutHandlers, nextOrderNumber(), relationId(), reserveStock(), resolveCheckout(), ResolvedCheckout (+9 more)

### Community 6 - "cms/index.ts"
Cohesion: 0.05
Nodes (56): auth, cart, catalog, checkout, content, customers, emptyInput, inquiries (+48 more)

### Community 7 - "contracts/package.json"
Cohesion: 0.05
Nodes (42): default, import, types, default, import, types, default, import (+34 more)

### Community 8 - "discount-scope.hooks.ts"
Cohesion: 0.17
Nodes (13): DiscountCategories, Discounts, DiscountProducts, countTargets(), effectiveValue(), preventActiveDiscountTargetDelete(), relationId(), targetCollection() (+5 more)

### Community 9 - "devDependencies"
Cohesion: 0.05
Nodes (39): devDependencies, eslint, @nexload-sdk/eslint-config, @nexload-sdk/typescript-config, postcss, tailwindcss, @tailwindcss/postcss, @types/node (+31 more)

### Community 10 - "compilerOptions"
Cohesion: 0.09
Nodes (22): compilerOptions, baseUrl, declaration, declarationMap, ignoreDeprecations, incremental, lib, paths (+14 more)

### Community 11 - "globalEnv"
Cohesion: 0.05
Nodes (40): ^build, ^check-types, CMS_SEED_ADMIN_PASSWORD, CMS_SEED_ALLOW_PRODUCTION, CMS_SEED_SERVICE_API_KEY, CMS_URL, .env*, HOSTNAME (+32 more)

### Community 12 - "Complete base icon catalog"
Cohesion: 0.07
Nodes (27): Aliases, Available styles, Business, analytics & education (28), Category index, Communication (75), Complete base icon catalog, Devices & technology (63), Editor, design & formatting (63) (+19 more)

### Community 13 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowImportingTsExtensions, baseUrl, declaration, declarationMap, ignoreDeprecations, lib, module (+16 more)

### Community 14 - "scripts"
Cohesion: 0.06
Nodes (32): scripts, build, build:ci, build:deps, check-boundaries, check-cycles, check-nexload-adoption, check-payload-schema-coverage (+24 more)

### Community 15 - "api/src/lib/health-routes.ts"
Cohesion: 0.23
Nodes (15): ApiHealthRoute, ApiHealthRouteHandler, ApiHealthRouteOptions, constantTimeEquals(), createApiHealthRouteHandlers(), extractBearerToken(), HealthResponseOptions, healthRoute() (+7 more)

### Community 16 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, baseUrl, ignoreDeprecations, incremental, lib, paths, plugins, exclude (+12 more)

### Community 17 - "observability/src/index.ts"
Cohesion: 0.14
Nodes (23): recordValue(), redactText(), SENSITIVE_VALUE_KEYS, SENSITIVE_VALUE_PATTERN, serialize(), SerializedLogError, serializeLogError(), text() (+15 more)

### Community 18 - "site.ts"
Cohesion: 0.15
Nodes (14): metadata, vazirmatn, viewport, allowedNavigationPaths, StorefrontLayout(), AuthShellProps, getLandingData(), defaultStoreName (+6 more)

### Community 19 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 20 - "auth/index.ts"
Cohesion: 0.16
Nodes (16): AuthField(), AuthFieldProps, getSafeReturnUrl(), AuthShell(), AuthStatus(), AuthStatusProps, AuthSubmitButton(), AuthSubmitButtonProps (+8 more)

### Community 21 - "مشخصات محصول: استودیو سفارش اختصاصی کلاه"
Cohesion: 0.09
Nodes (21): اصلاحات، snapshot و هم‌زمانی, الزامات داشبورد مشتری, الزامات موتور شخصی‌سازی, الزامات پنل کارکنان, امنیت، دسترسی و کارایی, اولویت تصمیم‌های مشتری, تصمیم‌های باز, تصمیم‌های تأییدشده و محدودهٔ MVP (+13 more)

### Community 22 - "staffOnly"
Cohesion: 0.10
Nodes (20): publishedOrStaff(), staffOnly(), Categories, availableProductFields, productFormFields, Products, [statusFieldCandidate], ShippingMethods (+12 more)

### Community 23 - "cn"
Cohesion: 0.23
Nodes (12): Button(), buttonVariants, Card(), CardAction(), CardContent(), CardDescription(), CardFooter(), CardHeader() (+4 more)

### Community 24 - "drawer/index.ts"
Cohesion: 0.24
Nodes (5): Drawer, DrawerSheet(), DrawerSheetProps, DrawerSide(), DrawerSideProps

### Community 25 - "devDependencies"
Cohesion: 0.13
Nodes (15): devDependencies, baseline-browser-mapping, canvas-confetti, postcss, @tanstack/react-query, @types/node, @types/react, @types/react-dom (+7 more)

### Community 26 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, declaration, declarationMap, noEmit, outDir, paths, exclude, extends (+6 more)

### Community 27 - "operations.ts"
Cohesion: 0.11
Nodes (18): constantTimeEqual(), hasValidCartOwnerAssertion(), hasValidCustomerAssertion(), addressData(), CustomerHandlers, recipientNames(), InquiryHandlers, NotificationHandlers (+10 more)

### Community 28 - "schema/tsconfig.json"
Cohesion: 0.17
Nodes (11): compilerOptions, declaration, declarationMap, noEmit, exclude, extends, include, dist (+3 more)

### Community 29 - "health/route.ts"
Cohesion: 0.25
Nodes (10): dynamic, fetchCache, GET(), HEAD(), invalidTypeResponse(), liveness, readiness, revalidate (+2 more)

### Community 31 - "Contributing to `apps/web`"
Cohesion: 0.18
Nodes (10): Adding a New Feature Module, Contributing to `apps/web`, Import Rules, Local Development, Naming Rules, Prerequisites, Project Structure Contract, Pull Request Checklist (+2 more)

### Community 32 - "web/package.json"
Cohesion: 0.18
Nodes (10): browserslist, name, private, type, version, chrome >= 100, edge >= 100, firefox >= 100 (+2 more)

### Community 33 - "discount-evaluation.ts"
Cohesion: 0.12
Nodes (18): DiscountScope, dateTimeSchema, discountDefinitionSchema, discountEvaluationAmounts, DiscountEvaluationInput, discountEvaluationInputSchema, discountEvaluationItemSchema, discountEvaluationResultSchema (+10 more)

### Community 34 - "admin-localization.ts"
Cohesion: 0.27
Nodes (9): entityDescriptions, fieldDescriptions, fieldLabels, globalDescriptions, hasPersianLabel(), localizeCollection(), localizeField(), localizeGlobal() (+1 more)

### Community 35 - "AGENTS Guide (`apps/web`)"
Cohesion: 0.09
Nodes (21): Active Routes, AGENTS Guide (`apps/web`), Allowed dependency directions, Architecture, Default Decision Rules, Enforced invariants (ESLint), Forbidden patterns, HeroUI (+13 more)

### Community 36 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, class-variance-authority, @radix-ui/react-slot, sharp, tailwind-merge, class-variance-authority, @radix-ui/react-slot, sharp (+1 more)

### Community 37 - "api/src/index.ts"
Cohesion: 0.12
Nodes (28): handleZibalCallback(), healthRoutes, lifecycleLogger, paymentResultResponse(), shutdown(), cms, apiEnv, manager (+20 more)

### Community 38 - "sms-delivery.task.ts"
Cohesion: 0.21
Nodes (16): BacklogRow, CommerceQueueBacklog, commerceQueueBacklogLog(), readCommerceQueueBacklog(), claimNotificationEvents(), claimSmsDeliveries(), deliveryNotification(), logQueueBacklog() (+8 more)

### Community 39 - "api/src/lib/logging.ts"
Cohesion: 0.21
Nodes (10): server, baseURL, ApiErrorFields, ApiTraceFields, currentTraceId(), durationSince(), requestStorage, rootLogger (+2 more)

### Community 40 - "orders-page.tsx"
Cohesion: 0.18
Nodes (8): Order, OrderDetailPage(), statusColor(), OrderStatus, orderStatusLabels, OrdersPage(), Result, statusColor()

### Community 41 - "isService"
Cohesion: 0.14
Nodes (17): isAdmin(), isService(), fields, Notifications, notificationStorageAccess(), readOwnNotification(), NotificationDeliveries, notificationDeliveryAccess() (+9 more)

### Community 42 - "2. Component Specifications"
Cohesion: 0.22
Nodes (8): 1. Objectives & Overview, 2.1 Header & Brand Outer Shell (`_auth-shell.tsx`), 2.2 Phone Field (`_phone-field.tsx`), 2.3 Password Field (`_auth-field.tsx`), 2.4 Unified Auth Card (`unified-auth-card.tsx`), 2. Component Specifications, 3. Verification & Safety, Auth Visual Design Spec: Typography, Icons & Alignment

### Community 44 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, build, check-types, dev, lint, lint:fix, preview, start

### Community 46 - "rpc.ts"
Cohesion: 0.14
Nodes (24): anonymousAssertionHeaders(), CartOwner, cartOwnerAssertionHeaders(), customerAssertionHeaders(), Session, sessionJwt, signSession(), verifySession() (+16 more)

### Community 47 - "notification-delivery-retry.ts"
Cohesion: 0.20
Nodes (10): DEFAULT_NOTIFICATION_DELIVERY_RETRY_POLICY, durationSchema, NotificationDeliveryRetryDecision, notificationDeliveryRetryDecisionSchema, NotificationDeliveryRetryInput, notificationDeliveryRetryInputSchema, NotificationDeliveryRetryPolicy, notificationDeliveryRetryPolicySchema (+2 more)

### Community 49 - "product-pricing.ts"
Cohesion: 0.18
Nodes (16): assertMoney(), assertQuantity(), discountedUnitPrice(), findNextTier(), findSelectedTier(), minimumVariantTierPrice(), PricingConfigurationError, PricingConfigurationErrorCode (+8 more)

### Community 51 - "job-logging.ts"
Cohesion: 0.29
Nodes (10): sendSmsDelivery(), SmsDeliveryInput, SmsDeliveryResult, smsDeliveryUrl(), jobSummary(), jobTraceId(), SUMMARY_KEYS, withCmsJob() (+2 more)

### Community 52 - "common.ts"
Cohesion: 0.33
Nodes (5): CoercedIDSchema, IDSchema, PaginationQuerySchema, PaginationSchema, SlugSchema

### Community 53 - ".next/**"
Cohesion: 0.12
Nodes (14): nextConfig, CategoryPageProps, generateMetadata(), CategoryPagedProps, generateMetadata(), ShopRouteProps, categoryPageMetadata(), hasCatalogFilters() (+6 more)

### Community 54 - "catalog.operations.ts"
Cohesion: 0.28
Nodes (5): CatalogHandlers, productPricingTiers(), toCategory(), toMedia(), toProductCard()

### Community 55 - "cart-provider.tsx"
Cohesion: 0.13
Nodes (18): AddItemInput, CartContext, CartContextValue, CartData, CartItemData, CartItemId, CartProvider(), CartProviderProps (+10 more)

### Community 58 - "AGENTS Guide"
Cohesion: 0.15
Nodes (12): 1. Source of Truth, 2. Understand the Repository First, 3. Architecture Invariants, 4. Graphify, 5. Change Strategy, 6. Validation, 7. Caveman, 8. Agent Output (+4 more)

### Community 59 - "Big Bang Cleanup & Kolahat Data Migration Implementation Plan"
Cohesion: 0.12
Nodes (16): Big Bang Cleanup & Kolahat Data Migration Implementation Plan, Global Constraints, Phase 1: Unified Image Pipeline & Standards Documentation, Phase 2: Database & Migration Reset (Clean Baseline), Phase 3: Kolahat.com ETL Importer & Data Normalization, Phase 4: Seed Orchestration & System Verification, Review Focus, Task 1: Enhance Payload CMS Media Collection Upload Pipeline (+8 more)

### Community 62 - "product-card.tsx"
Cohesion: 0.24
Nodes (8): ProductGrid(), ProductGridProps, RelatedProducts(), RelatedProductsProps, AwaitedCatalog, ProductCard(), ProductCardProduct, ProductCardProps

### Community 63 - "access.ts"
Cohesion: 0.23
Nodes (12): authenticated(), CommercePrincipal, isCustomer(), isStaff(), ownCustomerRecord(), ownerOrPrivileged(), ownerThroughOrPrivileged(), principal() (+4 more)

### Community 64 - "readableApiError"
Cohesion: 0.27
Nodes (5): initialForm, SupplierForm(), readableApiError(), browserApiContract, ApiContract

### Community 65 - "Catalog Filters Redesign & Usability Implementation Plan"
Cohesion: 0.20
Nodes (9): Catalog Filters Redesign & Usability Implementation Plan, Task 1: Fix Category 404 Routing & Slug Normalization, Task 2: Price Dynamic Step, Exact Bounds Calculation & Separated Numeric Inputs, Task 3: Compact & Aligned Attribute Tag Chips, Task 4: Compact Category List Spacing & Ergonomics, Task 5: Desktop Collapsible Multi-Expandable Accordions with Active Badges, Task 6: Desktop Real-time Debounced Auto-Filtering & Header Reset Button, Task 7: Sticky Desktop Sidebar & Zero Layout-Shift Loading (+1 more)

### Community 66 - "_brands.tsx"
Cohesion: 0.33
Nodes (4): BrandsSection(), brandLogos, Marquee(), MarqueeProps

### Community 67 - "cdn-image.tsx"
Cohesion: 0.14
Nodes (14): metadata, metadata, ArticleCard, BlogCard(), AboutPage(), getContentPage(), PortfolioPage(), AppImage (+6 more)

### Community 70 - "devDependencies"
Cohesion: 0.22
Nodes (9): devDependencies, prettier, prettier-plugin-tailwindcss, turbo, typescript, turbo, typescript, prettier (+1 more)

### Community 73 - "staff.collection.ts"
Cohesion: 0.38
Nodes (6): adminOrFirstStaff(), normalizePhoneLogin(), normalizeStaffLoginData(), Staff, syncPhoneIdentity(), syncStaffPhoneIdentity()

### Community 75 - "product-variant.entity.ts"
Cohesion: 0.50
Nodes (3): productVariantEntity, productVariantMutationSchema, variantPricingTierFields

### Community 77 - "profile/layout.tsx"
Cohesion: 0.33
Nodes (3): metadata, links, ProfileShell()

### Community 78 - "product-page.tsx"
Cohesion: 0.14
Nodes (13): ProductReviews(), ProductBreadcrumbItem, ProductBreadcrumbs(), ProductBreadcrumbsProps, ProductDetails(), ProductDetailsProps, Gallery, ProductGallery() (+5 more)

### Community 80 - "_header-client.tsx"
Cohesion: 0.24
Nodes (11): fetchAccountSnapshot(), getCartLabel(), HeaderClient(), HeaderClientProps, isDesktopNavigationItemCurrent(), Header(), HeaderProps, NavigationItem (+3 more)

### Community 82 - "outbox-event.collection.ts"
Cohesion: 0.33
Nodes (4): OutboxEventInput, OutboxEvents, outboxEventSchema, outboxEventEntity

### Community 83 - "kolahat-importer.ts"
Cohesion: 0.24
Nodes (11): assetsDir, blogAssetsDir, categorizeProduct(), cmsRoot, dataDir, __dirname, downloadAndOptimize(), parseHtmlToBlocks() (+3 more)

### Community 84 - "overrides"
Cohesion: 0.22
Nodes (9): fast-uri@<=3.1.3, immutable@<4.3.9, immutable@>=5.0.0-beta.1 <5.1.8, js-yaml@>=4.0.0 <4.3.0, next@>=16.0.0 <16.2.11, postcss@<=8.5.17, sharp@<0.35.0, undici@>=7.0.0 <7.28.0 (+1 more)

### Community 85 - "observability/package.json"
Cohesion: 0.09
Nodes (22): @nexload-sdk/logger, dependencies, @nexload-sdk/logger, devDependencies, eslint, @nexload-sdk/eslint-config, @nexload-sdk/typescript-config, typescript (+14 more)

### Community 86 - "publicRead"
Cohesion: 0.13
Nodes (11): publicRead(), Media, ProductCategories, ProductTags, Tags, mediaEntity, productCategoryEntity, productTagEntity (+3 more)

### Community 87 - "Image Architecture & Delivery Guidelines"
Cohesion: 0.17
Nodes (11): 1.1 Why `unoptimized: true` on Storefront, 1. Architectural Principles, 2.1 Media Collection Upload Rules, 2.2 Standard Image Sizes, 2. Upload-Time Optimization (CMS Layer), 3. Projection & Contracts, 4.1 Preferred Component, 4.2 Component Features (+3 more)

### Community 89 - "cms/src/lib/health-routes.ts"
Cohesion: 0.27
Nodes (8): cmsEnv, manager, createProtectedCmsHealthRoute(), missingTokenResponse(), protectedRouteHeaders, sanitizedHealthCheck, healthCheck, payloadClient

### Community 90 - "package.json"
Cohesion: 0.29
Nodes (6): engines, node, name, packageManager, pnpm, private

### Community 91 - "notification-projector.task.ts"
Cohesion: 0.18
Nodes (15): markProjectionDelivered(), markProjectionFailure(), NOTIFICATION_EVENT_TYPES, NotificationProjectorTaskContract, projectClaimedNotificationEvent(), relationId(), logCmsJobItemError(), classifyNotificationEvent() (+7 more)

### Community 95 - "exports"
Cohesion: 0.11
Nodes (18): exports, ./auth/*, ./carts/*, ./catalog/*, ./catalog/product-pricing, ./checkout/*, ./checkout/discount-evaluation, ./content/* (+10 more)

### Community 96 - "product.entity.ts"
Cohesion: 0.12
Nodes (13): categoryEntity, { slug, slugLock, }, createProductInput, lexicalDocumentSchema, productEntity, publicProductSchema, { slug, slugLock, }, updateProductInput (+5 more)

### Community 97 - "_faq-hub.tsx"
Cohesion: 0.19
Nodes (9): FaqSection(), FaqSectionProps, FAQ_CATEGORIES, FaqCategory, FaqHub(), FaqHubProps, SupportCardProps, CmsRichText() (+1 more)

### Community 98 - "payload.config.ts"
Cohesion: 0.10
Nodes (18): adminOnly(), AuthChallenges, Customers, ServiceAccounts, Carts, CartItems, DiscountRedemptions, StoreSettings (+10 more)

### Community 99 - "shared/lib/logging.ts"
Cohesion: 0.16
Nodes (21): matches(), POST(), replayCache, ErrorPage(), OnRequestError, ShopError(), ShopErrorProps, link (+13 more)

### Community 100 - "outbox-delivery.task.ts"
Cohesion: 0.18
Nodes (8): jobs, notificationProjectorTask, orderExpiryTask, claimOutboxDeliveryEvents(), outboxDeliveryTask, OutboxTaskContract, smsDeliveryTask, currentCmsTraceId()

### Community 101 - "types.ts"
Cohesion: 0.18
Nodes (15): collectPages(), publicRoutes, sitemap(), SitemapPage, generateMetadata(), ProductRouteProps, CatalogQuery, getCatalog() (+7 more)

### Community 104 - "_catalog-mobile-filter-summary.ts"
Cohesion: 0.33
Nodes (7): allMobileCatalogCategoriesValue, clearMobileCatalogFiltersHref(), MobileCatalogFilterSelection, mobileCatalogFilterSelectionCount(), mobileCatalogFormHref(), mobileFilterKeys, value()

### Community 106 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, @base-ui/react, @orpc/client, @repo/contracts, @rpldy/upload-button, @repo/contracts, @base-ui/react, @orpc/client (+1 more)

### Community 107 - "health-routes.server.ts"
Cohesion: 0.16
Nodes (11): { GET, HEAD }, { GET, HEAD }, { GET, HEAD }, manager, webEnv, createProtectedWebHealthRoute(), createWebHealthRoute(), missingTokenResponse() (+3 more)

### Community 112 - "cms/src/lib/logging.ts"
Cohesion: 0.11
Nodes (23): DELETE, GET, instrumentRoute(), OPTIONS, PATCH, POST, PUT, RouteArgs (+15 more)

### Community 113 - "order.operations.ts"
Cohesion: 0.24
Nodes (6): findCustomerOrder(), relationId(), orderEntity, orderItemEntity, pricingSnapshotFields, productSnapshotFields

### Community 117 - "landing/page.tsx"
Cohesion: 0.17
Nodes (9): metadata, AboutSection(), CategoriesSection(), HeroArtwork(), HeroContent(), HeroSection(), LandingPage(), PortfolioSection() (+1 more)

### Community 118 - "schema/src/index.ts"
Cohesion: 0.09
Nodes (30): authChallengeEntity, requestAuthChallengeSchema, verifyAuthChallengeSchema, customerProfileSchema, publicCustomerSchema, serviceAccountEntity, cartEntity, discountRedemptionEntity (+22 more)

### Community 119 - "blog-post-page.tsx"
Cohesion: 0.15
Nodes (15): BlogRouteProps, BlogRouteProps, generateMetadata(), BlogIndexContent(), BlogIndexPage(), BlogIndexProps, BlogPostContent(), BlogPostPage() (+7 more)

### Community 120 - "content.operations.ts"
Cohesion: 0.43
Nodes (7): articleCardProjection(), articleCategoryProjection(), articleDetailProjection(), articleMediaProjection(), ContentHandlers, listPublishedArticles(), populatedCategory()

### Community 122 - "cms/src/app/api/health/livez/route.ts"
Cohesion: 0.29
Nodes (6): dynamic, fetchCache, { GET, HEAD }, revalidate, runtime, createCmsHealthRoute()

### Community 123 - "cms/src/app/api/health/diagnostics/route.ts"
Cohesion: 0.33
Nodes (5): dynamic, fetchCache, { GET, HEAD }, revalidate, runtime

### Community 125 - "Custom Hat Studio Demo Implementation Plan"
Cohesion: 0.50
Nodes (3): Custom Hat Studio Demo Implementation Plan, Tasks, Verification notes

### Community 127 - "postgres-transaction.ts"
Cohesion: 0.25
Nodes (8): expireOrder(), OrderExpiryTaskContract, relationId(), LockedOrder, lockOrderForUpdate(), QueryResult, TransactionSession, SuccessfulVerificationDecision

### Community 129 - "profile/index.ts"
Cohesion: 0.12
Nodes (21): AccountAsyncState(), AccountEmptyState(), AccountPageHeader(), AccountSurface(), ConfirmActionDialog(), ConfirmActionDialogProps, ProfilePagination(), StatusChip() (+13 more)

### Community 132 - "auth.operations.ts"
Cohesion: 0.23
Nodes (10): AuthHandlers, digest(), matchesDigest(), readVerificationToken(), signVerificationToken(), VerificationPayload, hashCustomerPassword(), passwordAttemptState() (+2 more)

### Community 133 - "cms/src/app/api/health/readyz/route.ts"
Cohesion: 0.33
Nodes (5): dynamic, fetchCache, { GET, HEAD }, revalidate, runtime

### Community 134 - "shop-page.tsx"
Cohesion: 0.05
Nodes (74): CatalogActionLink(), CatalogActionLinkProps, CatalogActiveFilters(), FilterChip, CatalogCategoryField(), CatalogCategoryFieldProps, CatalogCommands, CatalogCommandsContext (+66 more)

### Community 135 - "navigation.global.ts"
Cohesion: 0.50
Nodes (3): Navigation, navigationEntity, navigationItemFields

### Community 138 - "cart-item.entity.ts"
Cohesion: 0.67
Nodes (3): cartItemEntity, cartItemMutationSchema, productId()

### Community 140 - "Project knowledge base"
Cohesion: 0.10
Nodes (18): Authentication and customer access, Cart, checkout and order, Catalog and pricing, Custom Order boundary, Domain model, Frontend routes and content, Implemented flows, Payment (+10 more)

### Community 146 - "Currency and Pricing Architecture"
Cohesion: 0.40
Nodes (4): Core Contract, Currency and Pricing Architecture, Quantity-based pricing, System Rules

### Community 151 - "article-publication.hooks.ts"
Cohesion: 0.27
Nodes (9): articlePublicationHooks, enqueuePublicInvalidation(), prepareArticlePublication(), PublicationActor, PublicationDocument, relationId(), resolveArticleInvalidation(), stampPublication() (+1 more)

### Community 152 - "devDependencies"
Cohesion: 0.15
Nodes (13): devDependencies, eslint, @nexload-sdk/eslint-config, @nexload-sdk/typescript-config, @types/node, @types/react, typescript, eslint (+5 more)

### Community 154 - "observability/tsconfig.json"
Cohesion: 0.15
Nodes (12): compilerOptions, declaration, declarationMap, noEmit, outDir, exclude, extends, include (+4 more)

### Community 156 - "wishlist-item.collection.ts"
Cohesion: 0.50
Nodes (3): WishlistItems, wishlistItemEntity, wishlistToggleSchema

### Community 157 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, @nexload-sdk/payload-fields, @nexload-sdk/payload-schema, payload, zod, @nexload-sdk/payload-fields, @nexload-sdk/payload-schema, payload (+1 more)

### Community 159 - "checkout-panel.tsx"
Cohesion: 0.24
Nodes (7): metadata, Address, Cart, CheckoutPanel(), CheckoutState, fetchCheckoutState(), Preview

### Community 160 - "product-variant.collection.ts"
Cohesion: 0.43
Nodes (6): hasOwn(), isPricingTierInput(), PricingTierInput, pricingValue(), ProductVariants, validateVariantPricing()

### Community 161 - "Service Logging Design"
Cohesion: 0.17
Nodes (11): API, CMS, Compatibility and safety, Goal, Instrumentation owners, Noise and level policy, Scope, Service Logging Design (+3 more)

### Community 165 - "schema/package.json"
Cohesion: 0.40
Nodes (4): name, private, type, version

### Community 166 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, check-types, lint, lint:fix

### Community 167 - "_hat-scroll-sequence-runtime.ts"
Cohesion: 0.23
Nodes (10): HatScrollSequence(), clamp(), clampFrame(), createHatScrollSequence(), frameSource(), PendingFrame, QUALITY_SPECS, QualityAccordion() (+2 more)

### Community 169 - "Service Logging Implementation Plan"
Cohesion: 0.29
Nodes (6): Service Logging Implementation Plan, Task 1: Add the shared observability policy, Task 2: Instrument API request, procedure, and provider boundaries, Task 3: Instrument CMS operations and jobs, Task 4: Instrument Web server and browser boundaries, Task 5: Cross-service verification and graph refresh

### Community 170 - "cart.operations.ts"
Cohesion: 0.31
Nodes (7): CartHandlers, findActiveCart(), renderCart(), requireCart(), resolveCartPricing(), quotePricingItems(), CartOwner

### Community 171 - "faq.entity.ts"
Cohesion: 0.50
Nodes (3): FaqCategoryValue, faqCategoryValues, faqEntity

### Community 192 - "_otp-session.ts"
Cohesion: 0.50
Nodes (3): OtpSession, otpSessionStorageKey, parseOtpSession()

### Community 193 - "order.entity.ts"
Cohesion: 0.15
Nodes (12): discountEntity, discountPreviewSchema, discountScopeSchema, addressEntity, addressSnapshotFields, addressSnapshotSchema, createAddressInput, legacyAddressProjectionFields (+4 more)

### Community 195 - "landing/_types.ts"
Cohesion: 0.09
Nodes (22): ArticlesCarouselProps, LazyArticlesCarousel, ArticlesCarouselSkeleton(), LatestArticlesSection(), LatestArticlesSectionProps, BleedCarousel(), BleedCarouselProps, CategoriesSectionProps (+14 more)

### Community 205 - "product-media.collection.ts"
Cohesion: 0.47
Nodes (4): ProductMedia, relationId(), synchronizePrimaryProductMedia(), productMediaEntity

### Community 206 - "result/page.tsx"
Cohesion: 0.50
Nodes (4): first(), metadata, PaymentResultPage(), PaymentResultPageProps

## Knowledge Gaps
- **946 isolated node(s):** `name`, `type`, `dev`, `build`, `start` (+941 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **86 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `.next/**` connect `.next/**` to `format.ts`, `[[...segments]]/not-found.tsx`, `cdn-image.tsx`, `auth/layout.tsx`, `types.ts`, `custom-order-demo.tsx`, `shared/lib/logging.ts`, `health-routes.server.ts`, `profile/layout.tsx`, `result/page.tsx`, `site.ts`, `landing/page.tsx`, `blog-post-page.tsx`, `checkout-panel.tsx`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Why does `outputs` connect `.next/**` to `globalEnv`, `types.ts`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Why does `build` connect `globalEnv` to `.next/**`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **What connects `name`, `type`, `dev` to the rest of the system?**
  _946 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `format.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._
- **Should `commerce.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05700852189244784 - nodes in this community are weakly interconnected._
- **Should `[[...segments]]/not-found.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1368421052631579 - nodes in this community are weakly interconnected._