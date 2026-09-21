# Graph Report - nexload-e-commerce  (2026-09-21)

## Corpus Check
- 383 files · ~1,208,596 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 2159 nodes · 4062 edges · 200 communities (110 shown, 90 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 91 edges (avg confidence: 0.67)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `11afa134`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- landing/page.tsx
- commerce.ts
- [[...segments]]/not-found.tsx
- dependencies
- rpc.ts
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
- payload.config.ts
- compilerOptions
- payment.operations.ts
- CheckIcon
- components.json
- auth/index.ts
- icons.tsx
- staffOnly
- cn
- product-page.tsx
- devDependencies
- compilerOptions
- operations.ts
- schema/tsconfig.json
- health/route.ts
- @nexload-sdk/payload-operations
- Contributing to `apps/web`
- browserslist
- checkout-panel.tsx
- admin-localization.ts
- AGENTS Guide (`apps/web`)
- dependencies
- cms/src/lib/health-routes.ts
- semantic-fields.ts
- shop-page.tsx
- product-purchase-panel.tsx
- observability/src/index.ts
- cms/src/lib/logging.ts
- dependencies
- scripts
- @nexload-sdk/healthcheck
- .next/**
- schema/src/index.ts
- 20260830_104106_commerce_baseline.ts
- product-pricing.ts
- order-policy.ts
- catalog.operations.ts
- common.ts
- discount-evaluation.ts
- content.server.ts
- error.ts
- (frontend)/layout.tsx
- images.d.ts
- AGENTS.md
- media-chrome
- api/README.md
- next.config.js
- sms-delivery.task.ts
- isService
- lucide-react
- [...slug]/route.ts
- @nexload-sdk/healthcheck
- @nexload-sdk/healthcheck-next
- @nexload-sdk/healthcheck-node
- @nexload-sdk/healthcheck-payload
- class-variance-authority
- @nexload-sdk/payload-editor
- @nexload-sdk/payload-fields
- @nexload-sdk/payload-hooks
- @next/env
- cart.operations.ts
- next
- payload
- @nexload-sdk/payload-schema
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
- client-only
- embla-carousel
- publicRead
- shared/lib/logging.ts
- order.entity.ts
- @nexload-sdk/healthcheck-node
- _catalog-hidden-fields.tsx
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
- @nexload-sdk/env
- @rpldy/uploady
- server-only
- @solar-icons/react-perf
- @uidotdev/usehooks
- staff.collection.ts
- blog-post-page.tsx
- product.entity.ts
- eslint
- site.ts
- _catalog-mobile-filter-summary.ts
- @nexload-sdk/typescript-config
- notification-projector.ts
- cms/src/app/api/health/livez/route.ts
- postcss
- tailwindcss
- readableApiError
- @tanstack/react-query
- @types/canvas-confetti
- auth.operations.ts
- order.operations.ts
- @base-ui/react
- notification-delivery-retry.ts
- web/README.md
- PAYLOAD-SCHEMA-EXCEPTIONS.md
- SERVICE-BOUNDARIES.md
- REFERENCE-KIT-CUTOVER.md
- Health and invalidation
- drawer.tsx
- article-publication.hooks.ts
- devDependencies
- embla-carousel-react
- observability/tsconfig.json
- outbox-event.collection.ts
- @fontsource-variable/vazirmatn
- dependencies
- zod
- product-reviews.tsx
- product-variant.collection.ts
- Service Logging Design
- web/package.json
- catalog.server.ts
- clsx
- schema/package.json
- scripts
- _hat-scroll-sequence.tsx
- @rpldy/upload-drop-zone
- Service Logging Implementation Plan
- @types/react-dom
- address.entity.ts
- @orpc/tanstack-query
- @orpc/contract
- @payloadcms/richtext-lexical
- inquiry.entity.ts
- monaco-editor
- product-media.collection.ts
- typescript
- cms/src/app/api/health/diagnostics/route.ts
- cms/src/app/api/health/readyz/route.ts
- access.ts
- @radix-ui/react-label
- react-dom
- @repo/observability
- @repo/observability
- customer-profile.ts
- embla-carousel-fade
- product-category.collection.ts
- wishlist-item.collection.ts
- order-event.collection.ts
- @payloadcms/db-postgres
- canvas-confetti
- cart-item.entity.ts
- @heroui/react
- embla-carousel-autoplay
- profile/layout.tsx

## God Nodes (most connected - your core abstractions)
1. `readableApiError()` - 35 edges
2. `.next/**` - 26 edges
3. `scripts` - 24 edges
4. `upsert()` - 23 edges
5. `postgresTransaction` - 22 edges
6. `staffOnly()` - 22 edges
7. `resolveTraceId()` - 22 edges
8. `isStaff()` - 21 edges
9. `useCatalogStatus()` - 21 edges
10. `isService()` - 20 edges

## Surprising Connections (you probably didn't know these)
- `productPricingTiers()` --calls--> `quoteVariantPricing()`  [EXTRACTED]
  apps/cms/src/modules/catalog/catalog.operations.ts → packages/schema/src/catalog/product-pricing.ts
- `withApiRequestLogging()` --calls--> `safePath()`  [EXTRACTED]
  apps/api/src/lib/logging.ts → packages/observability/src/trace.ts
- `logApiTrace()` --calls--> `writeTrace()`  [EXTRACTED]
  apps/api/src/lib/logging.ts → packages/observability/src/index.ts
- `logApiError()` --calls--> `writeError()`  [EXTRACTED]
  apps/api/src/lib/logging.ts → packages/observability/src/index.ts
- `logApiError()` --calls--> `resolveTraceId()`  [EXTRACTED]
  apps/api/src/lib/logging.ts → packages/observability/src/trace.ts

## Import Cycles
- None detected.

## Communities (200 total, 90 thin omitted)

### Community 0 - "landing/page.tsx"
Cohesion: 0.12
Nodes (17): metadata, AboutSection(), LatestArticlesSection(), LatestArticlesSectionProps, CategoriesSection(), CategoriesSectionProps, categoryColors, FaqSection() (+9 more)

### Community 1 - "commerce.ts"
Cohesion: 0.06
Nodes (73): commerceCollections, commerceGlobals, categoryMapKey(), productTagTitles(), requiredMapValue(), seedCatalog, seedCategories(), seedMedia() (+65 more)

### Community 2 - "[[...segments]]/not-found.tsx"
Cohesion: 0.14
Nodes (9): importMap, Args, Args, Args, fontSans, displayPercentage(), normalizeDigits(), PercentageDiscountField() (+1 more)

### Community 3 - "dependencies"
Cohesion: 0.04
Nodes (45): dependencies, @nexload-sdk/env, @nexload-sdk/healthcheck, @nexload-sdk/healthcheck-bun, @nexload-sdk/jwt, @nexload-sdk/payload-operations, @orpc/openapi, @orpc/server (+37 more)

### Community 4 - "rpc.ts"
Cohesion: 0.08
Nodes (47): handleZibalCallback(), healthRoutes, lifecycleLogger, paymentResultResponse(), server, shutdown(), baseURL, cms (+39 more)

### Community 5 - "checkout.operations.ts"
Cohesion: 0.14
Nodes (17): lockDiscountForUpdate(), lockProductsForPricing(), CheckoutHandlers, nextOrderNumber(), relationId(), reserveStock(), resolveCheckout(), ResolvedCheckout (+9 more)

### Community 6 - "cms/index.ts"
Cohesion: 0.05
Nodes (49): browserApiContract, ApiContract, auth, cart, catalog, checkout, content, customers (+41 more)

### Community 7 - "contracts/package.json"
Cohesion: 0.05
Nodes (42): default, import, types, default, import, types, default, import (+34 more)

### Community 8 - "discount-scope.hooks.ts"
Cohesion: 0.16
Nodes (15): serviceOrStaff(), DiscountCategories, Discounts, DiscountProducts, countTargets(), effectiveValue(), preventActiveDiscountTargetDelete(), relationId() (+7 more)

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

### Community 15 - "payload.config.ts"
Cohesion: 0.10
Nodes (19): adminOnly(), AuthChallenges, Customers, ServiceAccounts, Carts, CartItems, DiscountRedemptions, StoreSettings (+11 more)

### Community 16 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, baseUrl, ignoreDeprecations, incremental, lib, paths, plugins, exclude (+12 more)

### Community 17 - "payment.operations.ts"
Cohesion: 0.25
Nodes (4): LockedOrder, PaymentHandlers, classifySuccessfulVerification(), SuccessfulVerificationDecision

### Community 18 - "CheckIcon"
Cohesion: 0.17
Nodes (10): metadata, metadata, getLandingData(), ContactPage(), CooperationPage(), initialForm, SupplierForm(), CheckIcon() (+2 more)

### Community 19 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 20 - "auth/index.ts"
Cohesion: 0.09
Nodes (23): AuthChoice(), AuthChoiceProps, choices, AuthField(), AuthFieldProps, AuthShell(), AuthStatus(), AuthStatusProps (+15 more)

### Community 21 - "icons.tsx"
Cohesion: 0.09
Nodes (26): first(), metadata, PaymentResultPage(), PaymentResultPageProps, ProductGrid(), ProductGridProps, fetchAccountSnapshot(), getCartLabel() (+18 more)

### Community 22 - "staffOnly"
Cohesion: 0.10
Nodes (20): publishedOrStaff(), staffOnly(), Categories, availableProductFields, productFormFields, Products, [statusFieldCandidate], ShippingMethods (+12 more)

### Community 23 - "cn"
Cohesion: 0.23
Nodes (12): Button(), buttonVariants, Card(), CardAction(), CardContent(), CardDescription(), CardFooter(), CardHeader() (+4 more)

### Community 24 - "product-page.tsx"
Cohesion: 0.13
Nodes (19): generateMetadata(), ProductRouteProps, getCatalog(), getProduct(), ProductDetails(), ProductDetailsProps, Gallery, ProductGallery() (+11 more)

### Community 25 - "devDependencies"
Cohesion: 0.15
Nodes (13): devDependencies, baseline-browser-mapping, @nexload-sdk/eslint-config, @tailwindcss/postcss, @types/node, @types/react, vaul, @nexload-sdk/eslint-config (+5 more)

### Community 26 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, declaration, declarationMap, noEmit, outDir, paths, exclude, extends (+6 more)

### Community 27 - "operations.ts"
Cohesion: 0.14
Nodes (15): constantTimeEqual(), hasValidCustomerAssertion(), addressData(), CustomerHandlers, recipientNames(), InquiryHandlers, NotificationHandlers, relationId() (+7 more)

### Community 28 - "schema/tsconfig.json"
Cohesion: 0.17
Nodes (11): compilerOptions, declaration, declarationMap, noEmit, exclude, extends, include, dist (+3 more)

### Community 29 - "health/route.ts"
Cohesion: 0.25
Nodes (10): dynamic, fetchCache, GET(), HEAD(), invalidTypeResponse(), liveness, readiness, revalidate (+2 more)

### Community 31 - "Contributing to `apps/web`"
Cohesion: 0.18
Nodes (10): Adding a New Feature Module, Contributing to `apps/web`, Import Rules, Local Development, Naming Rules, Prerequisites, Project Structure Contract, Pull Request Checklist (+2 more)

### Community 32 - "browserslist"
Cohesion: 0.33
Nodes (6): browserslist, chrome >= 100, edge >= 100, firefox >= 100, ios >= 15.4, safari >= 15.4

### Community 33 - "checkout-panel.tsx"
Cohesion: 0.24
Nodes (7): metadata, Address, Cart, CheckoutPanel(), CheckoutState, fetchCheckoutState(), Preview

### Community 34 - "admin-localization.ts"
Cohesion: 0.27
Nodes (9): entityDescriptions, fieldDescriptions, fieldLabels, globalDescriptions, hasPersianLabel(), localizeCollection(), localizeField(), localizeGlobal() (+1 more)

### Community 35 - "AGENTS Guide (`apps/web`)"
Cohesion: 0.20
Nodes (9): AGENTS Guide (`apps/web`), Change Checklist (Required), Import Boundary Rules, Non-Negotiable Architecture Rules, Route Contract, Scope, Skill Selection Policy, Skills Registry (`.agents/skills`) (+1 more)

### Community 36 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, @faceless-ui/modal, @radix-ui/react-slot, sharp, tailwind-merge, @faceless-ui/modal, @radix-ui/react-slot, sharp (+1 more)

### Community 37 - "cms/src/lib/health-routes.ts"
Cohesion: 0.27
Nodes (8): cmsEnv, manager, createProtectedCmsHealthRoute(), missingTokenResponse(), protectedRouteHeaders, sanitizedHealthCheck, healthCheck, payloadClient

### Community 38 - "semantic-fields.ts"
Cohesion: 0.11
Nodes (20): authChallengeEntity, requestAuthChallengeSchema, verifyAuthChallengeSchema, serviceAccountEntity, pageEntity, { slug, slugLock, }, NotificationDeliveryStatus, notificationDeliveryStatusSchema (+12 more)

### Community 39 - "shop-page.tsx"
Cohesion: 0.06
Nodes (70): CatalogActionLink(), CatalogActionLinkProps, CatalogActiveFilters(), FilterChip, CatalogCategoryField(), CatalogCategoryFieldProps, CatalogCommands, CatalogCommandsContext (+62 more)

### Community 40 - "product-purchase-panel.tsx"
Cohesion: 0.09
Nodes (22): metadata, Cart, CartPage(), Quote, Order, OrderDetailPage(), statusColor(), OrderStatus (+14 more)

### Community 41 - "observability/src/index.ts"
Cohesion: 0.15
Nodes (24): ApiErrorFields, ApiTraceFields, durationSince(), requestStorage, rootLogger, traceIdFromHeaders(), withApiRequestLogging(), CMSLoggingTransport (+16 more)

### Community 42 - "cms/src/lib/logging.ts"
Cohesion: 0.12
Nodes (26): claimOutboxDeliveryEvents(), OutboxTaskContract, sendSmsDelivery(), SmsDeliveryInput, SmsDeliveryResult, smsDeliveryUrl(), jobSummary(), jobTraceId() (+18 more)

### Community 43 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, babel-plugin-react-compiler, @heroui/styles, @nexload-sdk/healthcheck-next, @rpldy/upload-button, @nexload-sdk/healthcheck-next, babel-plugin-react-compiler, @heroui/styles (+1 more)

### Community 44 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, check-types, dev, lint, lint:fix, start

### Community 46 - ".next/**"
Cohesion: 0.13
Nodes (11): nextConfig, metadata, collectPages(), publicRoutes, sitemap(), SitemapPage, BlogIndexContent(), getArticles() (+3 more)

### Community 47 - "schema/src/index.ts"
Cohesion: 0.12
Nodes (13): productVariantEntity, productVariantMutationSchema, variantPricingTierFields, discountRedemptionEntity, shippingMethodEntity, faqEntity, pricingSnapshotFields, productSnapshotFields (+5 more)

### Community 49 - "product-pricing.ts"
Cohesion: 0.18
Nodes (16): assertMoney(), assertQuantity(), discountedUnitPrice(), findNextTier(), findSelectedTier(), minimumVariantTierPrice(), PricingConfigurationError, PricingConfigurationErrorCode (+8 more)

### Community 51 - "catalog.operations.ts"
Cohesion: 0.18
Nodes (12): CatalogHandlers, productPricingTiers(), toCategory(), toMedia(), toProductCard(), articleCardProjection(), articleCategoryProjection(), articleDetailProjection() (+4 more)

### Community 52 - "common.ts"
Cohesion: 0.33
Nodes (5): CoercedIDSchema, IDSchema, PaginationQuerySchema, PaginationSchema, SlugSchema

### Community 53 - "discount-evaluation.ts"
Cohesion: 0.13
Nodes (17): dateTimeSchema, discountDefinitionSchema, discountEvaluationAmounts, DiscountEvaluationInput, discountEvaluationInputSchema, discountEvaluationItemSchema, discountEvaluationResultSchema, DiscountRejectionReason (+9 more)

### Community 54 - "content.server.ts"
Cohesion: 0.18
Nodes (10): metadata, metadata, AboutPage(), getContentPage(), PortfolioPage(), CmsRichText(), isSerializedEditorState(), !.next/cache/** (+2 more)

### Community 55 - "error.ts"
Cohesion: 0.36
Nodes (8): recordValue(), redactText(), SENSITIVE_VALUE_KEYS, SENSITIVE_VALUE_PATTERN, serialize(), SerializedLogError, serializeLogError(), text()

### Community 62 - "sms-delivery.task.ts"
Cohesion: 0.10
Nodes (35): BacklogRow, CommerceQueueBacklog, commerceQueueBacklogLog(), readCommerceQueueBacklog(), jobs, claimNotificationEvents(), markProjectionDelivered(), markProjectionFailure() (+27 more)

### Community 63 - "isService"
Cohesion: 0.17
Nodes (14): isAdmin(), isService(), notificationStorageAccess(), NotificationDeliveries, notificationDeliveryAccess(), cmsOperationAccess, commerceOperationAccess(), paymentVerificationOperationAccess() (+6 more)

### Community 65 - "[...slug]/route.ts"
Cohesion: 0.20
Nodes (9): DELETE, GET, instrumentRoute(), OPTIONS, PATCH, POST, PUT, RouteArgs (+1 more)

### Community 75 - "cart.operations.ts"
Cohesion: 0.36
Nodes (6): CartHandlers, findActiveCart(), renderCart(), requireCart(), resolveCartPricing(), quotePricingItems()

### Community 85 - "observability/package.json"
Cohesion: 0.09
Nodes (22): @nexload-sdk/logger, dependencies, @nexload-sdk/logger, devDependencies, eslint, @nexload-sdk/eslint-config, @nexload-sdk/typescript-config, typescript (+14 more)

### Community 89 - "api/src/lib/health-routes.ts"
Cohesion: 0.23
Nodes (15): ApiHealthRoute, ApiHealthRouteHandler, ApiHealthRouteOptions, constantTimeEquals(), createApiHealthRouteHandlers(), extractBearerToken(), HealthResponseOptions, healthRoute() (+7 more)

### Community 95 - "exports"
Cohesion: 0.11
Nodes (18): exports, ./auth/*, ./carts/*, ./catalog/*, ./catalog/product-pricing, ./checkout/*, ./checkout/discount-evaluation, ./content/* (+10 more)

### Community 98 - "publicRead"
Cohesion: 0.12
Nodes (12): publicRead(), Media, ProductTags, Tags, Navigation, mediaEntity, productTagEntity, publicTagSchema (+4 more)

### Community 99 - "shared/lib/logging.ts"
Cohesion: 0.16
Nodes (20): matches(), POST(), replayCache, ErrorPage(), OnRequestError, ShopError(), ShopErrorProps, link (+12 more)

### Community 100 - "order.entity.ts"
Cohesion: 0.15
Nodes (11): discountEntity, discountPreviewSchema, discountScopeSchema, notificationEntity, customerSnapshotFields, discountSnapshotFields, orderEntity, shippingMethodSnapshotFields (+3 more)

### Community 107 - "health-routes.server.ts"
Cohesion: 0.20
Nodes (9): { GET, HEAD }, { GET, HEAD }, { GET, HEAD }, createProtectedWebHealthRoute(), createWebHealthRoute(), missingTokenResponse(), protectedRouteHeaders, sanitizedHealthCheck (+1 more)

### Community 118 - "staff.collection.ts"
Cohesion: 0.27
Nodes (9): adminOrFirstStaff(), normalizePhoneLogin(), normalizeStaffLoginData(), Staff, syncPhoneIdentity(), syncStaffPhoneIdentity(), staffEntity, normalizeIranianMobile() (+1 more)

### Community 119 - "blog-post-page.tsx"
Cohesion: 0.18
Nodes (12): BlogRouteProps, BlogRouteProps, generateMetadata(), ArticleCard, BlogCard(), BlogIndexPage(), BlogIndexProps, BlogPostContent() (+4 more)

### Community 120 - "product.entity.ts"
Cohesion: 0.12
Nodes (13): customerEntity, customerProfileSchema, publicCustomerSchema, cartEntity, categoryEntity, { slug, slugLock, }, createProductInput, lexicalDocumentSchema (+5 more)

### Community 122 - "site.ts"
Cohesion: 0.10
Nodes (20): metadata, viewport, allowedNavigationPaths, StorefrontLayout(), AuthShellProps, BrandsSection(), HeroArtwork(), PortfolioSection() (+12 more)

### Community 123 - "_catalog-mobile-filter-summary.ts"
Cohesion: 0.29
Nodes (8): allMobileCatalogCategoriesValue, clearMobileCatalogFiltersHref(), MobileCatalogFilterSelection, mobileCatalogFilterSelectionCount(), mobileCatalogFormHref(), mobileFilterKeys, ShopContent(), value()

### Community 125 - "notification-projector.ts"
Cohesion: 0.29
Nodes (7): classifyNotificationEvent(), MESSAGE_COPY, NotificationClassification, NotificationMessage, numericOrderId(), ORDER_EVENT_TYPES, NotificationType

### Community 126 - "cms/src/app/api/health/livez/route.ts"
Cohesion: 0.29
Nodes (6): dynamic, fetchCache, { GET, HEAD }, revalidate, runtime, createCmsHealthRoute()

### Community 129 - "readableApiError"
Cohesion: 0.12
Nodes (24): Result, AccountAsyncState(), AccountEmptyState(), AccountPageHeader(), AccountSurface(), ConfirmActionDialog(), ConfirmActionDialogProps, ProfilePagination() (+16 more)

### Community 132 - "auth.operations.ts"
Cohesion: 0.21
Nodes (10): AuthHandlers, digest(), matchesDigest(), readVerificationToken(), signVerificationToken(), VerificationPayload, hashCustomerPassword(), passwordAttemptState() (+2 more)

### Community 133 - "order.operations.ts"
Cohesion: 0.33
Nodes (4): findCustomerOrder(), OrderHandlers, relationId(), orderItemEntity

### Community 135 - "notification-delivery-retry.ts"
Cohesion: 0.20
Nodes (10): DEFAULT_NOTIFICATION_DELIVERY_RETRY_POLICY, durationSchema, NotificationDeliveryRetryDecision, notificationDeliveryRetryDecisionSchema, NotificationDeliveryRetryInput, notificationDeliveryRetryInputSchema, NotificationDeliveryRetryPolicy, notificationDeliveryRetryPolicySchema (+2 more)

### Community 146 - "drawer.tsx"
Cohesion: 0.31
Nodes (3): Drawer, DrawerSheet(), DrawerSheetProps

### Community 151 - "article-publication.hooks.ts"
Cohesion: 0.27
Nodes (9): articlePublicationHooks, enqueuePublicInvalidation(), prepareArticlePublication(), PublicationActor, PublicationDocument, relationId(), resolveArticleInvalidation(), stampPublication() (+1 more)

### Community 152 - "devDependencies"
Cohesion: 0.15
Nodes (13): devDependencies, eslint, @nexload-sdk/eslint-config, @nexload-sdk/typescript-config, @types/node, @types/react, typescript, eslint (+5 more)

### Community 154 - "observability/tsconfig.json"
Cohesion: 0.15
Nodes (12): compilerOptions, declaration, declarationMap, noEmit, outDir, exclude, extends, include (+4 more)

### Community 155 - "outbox-event.collection.ts"
Cohesion: 0.33
Nodes (4): OutboxEventInput, OutboxEvents, outboxEventSchema, outboxEventEntity

### Community 157 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, @nexload-sdk/payload-fields, @nexload-sdk/payload-schema, payload, zod, @nexload-sdk/payload-fields, @nexload-sdk/payload-schema, payload (+1 more)

### Community 159 - "product-reviews.tsx"
Cohesion: 0.20
Nodes (12): ContactForm(), initialForm, ProductReviews(), Review, FormField(), FormFieldProps, FormInput(), FormInputProps (+4 more)

### Community 160 - "product-variant.collection.ts"
Cohesion: 0.43
Nodes (6): hasOwn(), isPricingTierInput(), PricingTierInput, pricingValue(), ProductVariants, validateVariantPricing()

### Community 161 - "Service Logging Design"
Cohesion: 0.17
Nodes (11): API, CMS, Compatibility and safety, Goal, Instrumentation owners, Noise and level policy, Scope, Service Logging Design (+3 more)

### Community 162 - "web/package.json"
Cohesion: 0.40
Nodes (4): name, private, type, version

### Community 163 - "catalog.server.ts"
Cohesion: 0.14
Nodes (13): CategoryPageProps, generateMetadata(), CategoryPagedProps, generateMetadata(), ShopRouteProps, categoryPageMetadata(), hasCatalogFilters(), requestedPage() (+5 more)

### Community 165 - "schema/package.json"
Cohesion: 0.40
Nodes (4): name, private, type, version

### Community 166 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, check-types, lint, lint:fix

### Community 167 - "_hat-scroll-sequence.tsx"
Cohesion: 0.28
Nodes (10): HatScrollSequence(), readReducedMotion(), readReducedMotionServerSnapshot(), clamp(), clampFrame(), createHatScrollSequence(), frameSource(), PendingFrame (+2 more)

### Community 169 - "Service Logging Implementation Plan"
Cohesion: 0.29
Nodes (6): Service Logging Implementation Plan, Task 1: Add the shared observability policy, Task 2: Instrument API request, procedure, and provider boundaries, Task 3: Instrument CMS operations and jobs, Task 4: Instrument Web server and browser boundaries, Task 5: Cross-service verification and graph refresh

### Community 171 - "address.entity.ts"
Cohesion: 0.29
Nodes (6): addressEntity, addressSnapshotFields, addressSnapshotSchema, createAddressInput, legacyAddressProjectionFields, updateAddressInput

### Community 175 - "inquiry.entity.ts"
Cohesion: 0.29
Nodes (6): commonInquiryInputSchema, contactInquiryInputSchema, inquiryEntity, iranianPhoneSchema, optionalEmailSchema, supplierInquiryInputSchema

### Community 177 - "product-media.collection.ts"
Cohesion: 0.47
Nodes (4): ProductMedia, relationId(), synchronizePrimaryProductMedia(), productMediaEntity

### Community 179 - "cms/src/app/api/health/diagnostics/route.ts"
Cohesion: 0.33
Nodes (5): dynamic, fetchCache, { GET, HEAD }, revalidate, runtime

### Community 182 - "cms/src/app/api/health/readyz/route.ts"
Cohesion: 0.33
Nodes (5): dynamic, fetchCache, { GET, HEAD }, revalidate, runtime

### Community 183 - "access.ts"
Cohesion: 0.26
Nodes (11): authenticated(), CommercePrincipal, isCustomer(), isStaff(), ownCustomerRecord(), ownerOrPrivileged(), ownerThroughOrPrivileged(), principal() (+3 more)

### Community 192 - "wishlist-item.collection.ts"
Cohesion: 0.50
Nodes (3): WishlistItems, wishlistItemEntity, wishlistToggleSchema

### Community 196 - "cart-item.entity.ts"
Cohesion: 0.67
Nodes (3): cartItemEntity, cartItemMutationSchema, productId()

### Community 201 - "profile/layout.tsx"
Cohesion: 0.33
Nodes (3): metadata, links, ProfileShell()

## Knowledge Gaps
- **794 isolated node(s):** `name`, `type`, `dev`, `build`, `lint` (+789 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **90 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `.next/**` connect `.next/**` to `landing/page.tsx`, `checkout-panel.tsx`, `[[...segments]]/not-found.tsx`, `catalog.server.ts`, `shared/lib/logging.ts`, `product-purchase-panel.tsx`, `profile/layout.tsx`, `CheckIcon`, `icons.tsx`, `content.server.ts`, `blog-post-page.tsx`, `product-page.tsx`, `site.ts`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Why does `outputs` connect `content.server.ts` to `globalEnv`, `.next/**`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Why does `build` connect `globalEnv` to `content.server.ts`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **What connects `name`, `type`, `dev` to the rest of the system?**
  _794 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `landing/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12169312169312169 - nodes in this community are weakly interconnected._
- **Should `commerce.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05671466353217749 - nodes in this community are weakly interconnected._
- **Should `[[...segments]]/not-found.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1368421052631579 - nodes in this community are weakly interconnected._