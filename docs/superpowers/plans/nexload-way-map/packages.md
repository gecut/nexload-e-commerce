# nexload-way map: `packages/schema`, `packages/contracts`, `packages/observability`

## Moves

Scope: `git ls-files packages/schema packages/contracts packages/observability` = 88 files (schema 61, contracts 19, observability 8; measured 2026-12-06). Every tracked file has one row below (88 rows), config files included. Rows with `(new)` as current path are files the lane creates (96): split units, module doors and the tests Tasks 3.1–3.3 add. All paths are repo-relative. Specifier-visible names of the three packages do not change; only `exports` targets do.

Layout decisions:

- Every `src/<domain>/` of `schema` moves to `src/modules/<domain>/` (15 modules). Entities keep their `<what>.entity.ts` name unless `<what>` starts with the folder name (`payment-attempt` in `payments/`, `cart-item` in `carts/`, ...): `doctrine.mjs names` rejects those (ST-06), so nine entity files lose the repeated prefix and get an explicit `exports` entry that keeps the old specifier.
- Each module gets an `index.ts` door (ST-04: another module imports a module only through its `index.ts`). Schema doors mirror the old root `src/index.ts` surface, so the package root exports exactly the same names. Contracts doors also carry the new per-domain contracts.
- `contracts` keeps one `modules/<domain>/` per cms/api domain with up to three files: `projection.schema.ts` (output schemas used by both sides), `cms.contract.ts` (the domain's group of `cmsOperations`) and `api.contract.ts` (the domain's route group of `apiContract`). `modules/cms/cms.contract.ts` and `modules/api/api.contract.ts` only compose them; `modules/cms/index.ts` and `modules/api/index.ts` re-export exactly the names the two subpaths export today.
- Values used by two or more contract modules (money, page inputs, phone, timestamp, the operation error map, the empty input) go to `shared/lib/` (rung 3).
- `observability` splits `src/index.ts` into `modules/logging/`, keeps the trace helpers in `modules/tracing/` and the test helper in `modules/testing/`.
- Tests that the plan names `src/*.test.ts` get role-valid names (see `## Unclear role`).

### `packages/schema`

| current path | new path | role | exported symbols old → new | notes |
| --- | --- | --- | --- | --- |
| `packages/schema/eslint.config.mjs` | — | config | none | No change. |
| `packages/schema/package.json` | — | config | none | Only `exports` targets change: see `### Exports targets (schema)` below. `scripts` and dependencies unchanged. |
| `packages/schema/src/auth/auth-challenge.entity.ts` | `packages/schema/src/modules/auth/challenge.entity.ts` | entity | `authChallengeEntity` → unchanged | Renamed: `<what>` may not start with the folder name (ST-06). Specifier `@repo/schema/auth/auth-challenge` stays; it needs an explicit `exports` entry (see Exports targets). Symbol names stay. Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/auth/customer.entity.ts` | `packages/schema/src/modules/auth/customer.entity.ts` | entity | `customerEntity` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/auth/service-account.entity.ts` | `packages/schema/src/modules/auth/service-account.entity.ts` | entity | `serviceAccountEntity` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/auth/staff.entity.ts` | `packages/schema/src/modules/auth/staff.entity.ts` | entity | `staffEntity` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/carts/cart-item.entity.ts` | `packages/schema/src/modules/carts/item.entity.ts` | entity | `cartItemEntity`, `cartItemMutationSchema` → unchanged | Renamed: `<what>` may not start with the folder name (ST-06). Specifier `@repo/schema/carts/cart-item` stays; it needs an explicit `exports` entry (see Exports targets). Symbol names stay. |
| `packages/schema/src/carts/cart.entity.ts` | `packages/schema/src/modules/carts/cart.entity.ts` | entity | `cartStatuses`, `cartEntity` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/catalog/category.entity.ts` | `packages/schema/src/modules/catalog/category.entity.ts` | entity | `categoryEntity` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/catalog/media.entity.ts` | `packages/schema/src/modules/catalog/media.entity.ts` | entity | `mediaEntity` → unchanged | `git mv` only; content unchanged. |
| `packages/schema/src/catalog/product-category.entity.ts` | `packages/schema/src/modules/catalog/product-category.entity.ts` | entity | `productCategoryEntity` → unchanged | `git mv` only; content unchanged. |
| `packages/schema/src/catalog/product-media.entity.ts` | `packages/schema/src/modules/catalog/product-media.entity.ts` | entity | `productMediaEntity` → unchanged | `git mv` only; content unchanged. |
| `packages/schema/src/catalog/product-pricing.ts` | `packages/schema/src/modules/catalog/product-pricing.service.ts` | service | `PricingSource`, `VariantPricingTier`, `ProductPricingItem`, `ProductPricingLineQuote`, `ProductPricingQuote`, `PricingConfigurationErrorCode`, `PricingConfigurationError`, `validateVariantPricingTiers`, `minimumVariantTierPrice`, `quoteVariantPricing` → unchanged | Pure pricing rules (tier validation, quote). 194 lines, no split. |
| `packages/schema/src/catalog/product-tag.entity.ts` | `packages/schema/src/modules/catalog/product-tag.entity.ts` | entity | `productTagEntity` → unchanged | `git mv` only; content unchanged. |
| `packages/schema/src/catalog/product-variant.entity.ts` | `packages/schema/src/modules/catalog/product-variant.entity.ts` | entity | `variantPricingTierFields`, `productVariantEntity`, `productVariantMutationSchema` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/catalog/product.entity.ts` | `packages/schema/src/modules/catalog/product.entity.ts` | entity | `productEntity`, `createProductInput`, `updateProductInput`, `publicProductSchema` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/catalog/tag.entity.ts` | `packages/schema/src/modules/catalog/tag.entity.ts` | entity | `tagEntity`, `publicTagSchema` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/checkout/discount-category.entity.ts` | `packages/schema/src/modules/checkout/discount-category.entity.ts` | entity | `discountCategoryEntity` → unchanged | `git mv` only; content unchanged. |
| `packages/schema/src/checkout/discount-evaluation.ts` | `packages/schema/src/modules/checkout/discount-evaluation.service.ts` | service | `discountEvaluationInputSchema`, `DiscountEvaluationInput`, `discountRejectionReasonSchema`, `DiscountRejectionReason`, `discountEvaluationResultSchema`, `DiscountEvaluationResult`, `evaluateDiscount` → unchanged | Pure discount evaluation with its Zod schemas. 224 lines, no split. |
| `packages/schema/src/checkout/discount-product.entity.ts` | `packages/schema/src/modules/checkout/discount-product.entity.ts` | entity | `discountProductEntity` → unchanged | `git mv` only; content unchanged. |
| `packages/schema/src/checkout/discount-redemption.entity.ts` | `packages/schema/src/modules/checkout/discount-redemption.entity.ts` | entity | `discountRedemptionEntity` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/checkout/discount.entity.ts` | `packages/schema/src/modules/checkout/discount.entity.ts` | entity | `discountScopeSchema`, `DiscountScope`, `discountEntity`, `discountPreviewSchema`, `normalizedDiscountCodeSchema` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/checkout/shipping-method.entity.ts` | `packages/schema/src/modules/checkout/shipping-method.entity.ts` | entity | `shippingProviders`, `shippingPaymentModes`, `shippingProviderLabels`, `shippingPaymentModeLabels`, `trackingUrlTemplateField`, `shippingMethodEntity` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/checkout/shipping-method.test.ts` | `packages/schema/src/modules/checkout/shipping-method.entity.test.ts` | entity (test) | none | Tests `shipping-method.entity`; takes the full file name (ST-10). Import edits: `../orders/order.entity` → `../orders/index`. |
| `packages/schema/src/content/article-category.entity.ts` | `packages/schema/src/modules/content/article-category.entity.ts` | entity | `articleCategoryEntity` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/content/article.entity.ts` | `packages/schema/src/modules/content/article.entity.ts` | entity | `articleEntity` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/content/faq.entity.ts` | `packages/schema/src/modules/content/faq.entity.ts` | entity | `faqCategoryValues`, `faqEntity` → unchanged | `git mv` only; content unchanged. |
| `packages/schema/src/content/legal-pages.entity.ts` | `packages/schema/src/modules/content/legal-pages.entity.ts` | entity | `legalPageKeys`, `LegalPageKey`, `legalPageDefaultTitles`, `legalPageFields`, `legalPagesEntity` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`; `./page-kit` → `./page-kit.util`. |
| `packages/schema/src/content/navigation.entity.ts` | `packages/schema/src/modules/content/navigation.entity.ts` | entity | `navigationItemFields`, `navigationEntity` → unchanged | `git mv` only; content unchanged. |
| `packages/schema/src/content/page-kit.test.ts` | `packages/schema/src/modules/content/page-kit.util.test.ts` | util (test) | none | Tests `page-kit.util`. Import edits: `./page-kit` → `./page-kit.util`. |
| `packages/schema/src/content/page-kit.ts` | `packages/schema/src/modules/content/page-kit.util.ts` | util | `seoFields`, `limitedText`, `limitedTextarea`, `imageField` → unchanged | Field factories (`seoFields`, `limitedText`, `limitedTextarea`, `imageField`): role is a D7 proposal, see `## Unclear role`. |
| `packages/schema/src/content/page.entity.ts` | `packages/schema/src/modules/content/page.entity.ts` | entity | `pageEntity` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/content/store-settings.entity.ts` | `packages/schema/src/modules/content/store-settings.entity.ts` | entity | `storeSettingsTaxDefaults`, `storeSettingsDefaults`, `storeSettingsBounds`, `storeSettingsTrustCode`, `storeSettingsTrustPairs`, `trustBadgePairError`, `storeSettingsEntity` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/customers/address-bounds.ts` | `packages/schema/src/modules/customers/address-bounds.constants.ts` | constants | `addressBounds` → unchanged | Constant object; the contracts package re-exports it. |
| `packages/schema/src/customers/address.entity.test.ts` | `packages/schema/src/modules/customers/address.entity.test.ts` | entity (test) | none | `git mv` only; content unchanged. |
| `packages/schema/src/customers/address.entity.ts` | `packages/schema/src/modules/customers/address.entity.ts` | entity | `addressSnapshotFields`, `addressEntity`, `createAddressInput`, `updateAddressInput`, `addressSnapshotSchema`, `legacyAddressProjectionFields`, `addressBounds` (re-export of `./address-bounds`, line 8) → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`; `./address-bounds` → `./address-bounds.constants`. |
| `packages/schema/src/fields/semantic-fields.payload.test.ts` | `packages/schema/src/modules/fields/semantic-fields.util.integration.test.ts` | util (integration test) | none | The `.payload` marker is not a role (ST-07). The file compiles several factories through `payloadFields`, so it is an integration test of the field utils. Imports: `canonicalJalaliDate`, `iranianMobileField`, `postalCodeField` from `./semantic-fields.util`; `canonicalMoney` from `./canonical-money.util`; `canonicalSlug` from `./canonical-slug.util`. 297 lines (test, exempt from the 250 limit). |
| `packages/schema/src/fields/semantic-fields.test.ts` | `packages/schema/src/modules/fields/semantic-fields.util.test.ts` | util (test) | none | Keep tests of `normalizeIranianMobile`, `normalizePostalCode`, `canonicalSheba`, `canonicalCardNumber` (lines 1–67 and 111–129, incl. the file header). Carve the nine `ltrTextField` tests (lines 68–109) into the `(new)` row `ltr-text.util.test.ts`. Import `./semantic-fields.util`. |
| `packages/schema/src/fields/semantic-fields.ts` | `packages/schema/src/modules/fields/semantic-fields.util.ts` | util | `normalizeIranianMobile`, `normalizePostalCode`, `canonicalJalaliDate`, `canonicalSheba`, `canonicalCardNumber`, `iranianMobileField`, `postalCodeField`, `inverseJoinField` → unchanged (others move: see `## Splits`) | 391 lines now; split by CD-08 (see `## Splits`). Role `util` is a D7 proposal. The residual file keeps `@nexload-sdk/payload-fields` and `@nexload-sdk/persian` imports (the adoption script needles). Imports: `./_native-payload.types` (`NativePayload`, `SemanticTextOptions`), `./_payload-config.util` (`withoutReserved`, `resolvePresence`). ~200 lines after the split; measure. |
| `packages/schema/src/index.ts` | — | exempt (`index.ts`) | none (re-exports) | Package root entry stays at `src/index.ts`. Replace the 45 `export * from "./<domain>/<file>"` lines with 15 lines `export * from "./modules/<domain>/index";` for `auth`, `carts`, `catalog`, `checkout`, `content`, `customers`, `fields`, `inquiries`, `integration`, `notifications`, `orders`, `payments`, `reviews`, `settings`, `wishlist` (in that order). The root surface stays identical: each door re-exports exactly what the old root lines exported (see the `(new)` door rows). |
| `packages/schema/src/inquiries/inquiry.entity.ts` | `packages/schema/src/modules/inquiries/inquiry.entity.ts` | entity | `inquiryEntity`, `contactInquiryInputSchema`, `supplierInquiryInputSchema` → unchanged | `git mv` only; content unchanged. |
| `packages/schema/src/integration/outbox-event.entity.ts` | `packages/schema/src/modules/integration/outbox-event.entity.ts` | entity | `outboxEventEntity` → unchanged | `git mv` only; content unchanged. |
| `packages/schema/src/notifications/notification-delivery-retry.test.ts` | `packages/schema/src/modules/notifications/delivery-retry.service.test.ts` | service (test) | none | Tests the retry service. Import edits: `./notification-delivery-retry` → `./delivery-retry.service`. |
| `packages/schema/src/notifications/notification-delivery-retry.ts` | `packages/schema/src/modules/notifications/delivery-retry.service.ts` | service | `DEFAULT_NOTIFICATION_DELIVERY_RETRY_POLICY`, `NotificationDeliveryRetryInput`, `NotificationDeliveryRetryDecision`, `planNotificationDeliveryRetry` → unchanged | Retry planning is pure domain logic. Renamed: `<what>` may not start with `notification-` in `modules/notifications/`. |
| `packages/schema/src/notifications/notification-delivery.entity.ts` | `packages/schema/src/modules/notifications/delivery.entity.ts` | entity | `notificationDeliveryEntity` → unchanged | Renamed: `<what>` may not start with the folder name (ST-06). Specifier `@repo/schema/notifications/notification-delivery` stays; it needs an explicit `exports` entry (see Exports targets). Symbol names stay. Import edits: `../fields/semantic-fields` → `../fields/index`; `./sms-template` → `./sms-template.schema`. |
| `packages/schema/src/notifications/notification.entity.ts` | `packages/schema/src/modules/notifications/notification.entity.ts` | entity | `notificationTypeSchema`, `NotificationType`, `notificationRouteKeySchema`, `notificationEntity` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/notifications/sms-template.ts` | `packages/schema/src/modules/notifications/sms-template.schema.ts` | schema | `SMS_TEMPLATE_KEYS`, `SmsTemplateKey`, `smsTemplateKeySchema`, `smsTemplateLabels`, `smsTokensSchema`, `SmsTokens`, `SmsSendResultKind`, `smsSendResultKindSchema` → unchanged | Template keys, labels and token schemas: a Zod schema file. |
| `packages/schema/src/orders/order-core.test.ts` | `packages/schema/src/modules/orders/order.entity.test.ts` | entity (test) | none | `order-core` names no file; the test covers `order.entity` (plus `cart.entity` and `payment-attempt.entity` fixtures), so it takes the owner's name. Import edits: `../carts/cart.entity` → `../carts/index`; `../payments/payment-attempt.entity` → `../payments/index`. |
| `packages/schema/src/orders/order-event.entity.ts` | `packages/schema/src/modules/orders/event.entity.ts` | entity | `orderEventEntity` → unchanged | Renamed: `<what>` may not start with the folder name (ST-06). Specifier `@repo/schema/orders/order-event` stays; it needs an explicit `exports` entry (see Exports targets). Symbol names stay. |
| `packages/schema/src/orders/order-item.entity.ts` | `packages/schema/src/modules/orders/item.entity.ts` | entity | `productSnapshotFields`, `pricingSnapshotFields`, `orderItemEntity` → unchanged | Renamed: `<what>` may not start with the folder name (ST-06). Specifier `@repo/schema/orders/order-item` stays; it needs an explicit `exports` entry (see Exports targets). Symbol names stay. Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/orders/order.entity.ts` | `packages/schema/src/modules/orders/order.entity.ts` | entity | `shippingMethodSnapshotFields`, `discountSnapshotFields`, `customerSnapshotFields`, `orderStatuses`, `orderCustomerActions`, `orderBounds`, `orderEntity` → unchanged | Import edits: `../checkout/discount.entity` → `../checkout/index`; `../checkout/shipping-method.entity` → `../checkout/index`; `../content/store-settings.entity` → `../content/index`; `../customers/address.entity` → `../customers/index`; `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/payments/payment-attempt.entity.ts` | `packages/schema/src/modules/payments/attempt.entity.ts` | entity | `paymentAttemptStatuses`, `PaymentAttemptStatus`, `paymentRejectionReasons`, `paymentRejectionReasonSchema`, `PaymentRejectionReason`, `paymentAttemptEntity` → unchanged | Renamed: `<what>` may not start with the folder name (ST-06). Specifier `@repo/schema/payments/payment-attempt` stays; it needs an explicit `exports` entry (see Exports targets). Symbol names stay. Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/payments/payment-refund.entity.ts` | `packages/schema/src/modules/payments/refund.entity.ts` | entity | `paymentRefundEntity`, `refundProjectionSchema` → unchanged | Renamed: `<what>` may not start with the folder name (ST-06). Specifier `@repo/schema/payments/payment-refund` stays; it needs an explicit `exports` entry (see Exports targets). Symbol names stay. Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/payments/payment-verification.entity.ts` | `packages/schema/src/modules/payments/verification.entity.ts` | entity | `paymentVerificationEntity` → unchanged | Renamed: `<what>` may not start with the folder name (ST-06). Specifier `@repo/schema/payments/payment-verification` stays; it needs an explicit `exports` entry (see Exports targets). Symbol names stay. Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/payments/payment.entity.ts` | `packages/schema/src/modules/payments/payment.entity.ts` | entity | `paymentEntity` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/reviews/review.entity.ts` | `packages/schema/src/modules/reviews/review.entity.ts` | entity | `reviewEntity`, `submitReviewInput` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/settings/commerce-policy.entity.ts` | `packages/schema/src/modules/settings/commerce-policy.entity.ts` | entity | `returnReasons`, `returnWindowStarts`, `shippingPayers`, `customerCancelStages`, `commercePolicyBounds`, `commercePolicyDefaults`, `commercePolicyEntity` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`. |
| `packages/schema/src/settings/commerce-policy.test.ts` | `packages/schema/src/modules/settings/commerce-policy.entity.test.ts` | entity (test) | none | Tests `commerce-policy.entity`. Keep lines 1–3, 6–108 and 180–215 (drop the two `../content/store-settings.entity` imports on lines 4–5; import only `commercePolicyDefaults`, `commercePolicyEntity` from `./commerce-policy.entity`). Carve the store-settings tests (lines 109–178 and 217–223) into the `(new)` row `modules/content/store-settings.entity.test.ts` (ST-10). |
| `packages/schema/src/settings/sms-settings.entity.ts` | `packages/schema/src/modules/settings/sms-settings.entity.ts` | entity | `smsSettingsBounds`, `smsSettingsDefaults`, `smsEventFieldName`, `smsSettingsEntity` → unchanged | Import edits: `../fields/semantic-fields` → `../fields/index`; `../notifications/sms-template` → `../notifications/index`. |
| `packages/schema/src/wishlist/wishlist-item.entity.ts` | `packages/schema/src/modules/wishlist/item.entity.ts` | entity | `wishlistItemEntity`, `wishlistToggleSchema` → unchanged | Renamed: `<what>` may not start with the folder name (ST-06). Specifier `@repo/schema/wishlist/wishlist-item` stays; it needs an explicit `exports` entry (see Exports targets). Symbol names stay. |
| `packages/schema/tsconfig.json` | — | config | none | `include: ["src"]` still covers `src/modules`. |
| (new) | `packages/schema/src/modules/auth/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door (ST-04): `export * from "./challenge.entity";` `export * from "./customer.entity";` `export * from "./service-account.entity";` `export * from "./staff.entity";` No `_` file is exported (ST-05). Mirrors the old root-index lines of `auth/`; other modules and the root `src/index.ts` import this door. |
| (new) | `packages/schema/src/modules/carts/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door (ST-04): `export * from "./item.entity";` `export * from "./cart.entity";` No `_` file is exported (ST-05). Mirrors the old root-index lines of `carts/`; other modules and the root `src/index.ts` import this door. |
| (new) | `packages/schema/src/modules/catalog/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door (ST-04): `export * from "./category.entity";` `export * from "./media.entity";` `export * from "./product-category.entity";` `export * from "./product-media.entity";` `export * from "./product-pricing.service";` `export * from "./product-tag.entity";` `export * from "./product-variant.entity";` `export * from "./product.entity";` `export * from "./tag.entity";` No `_` file is exported (ST-05). Mirrors the old root-index lines of `catalog/`; other modules and the root `src/index.ts` import this door. |
| (new) | `packages/schema/src/modules/checkout/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door (ST-04): `export * from "./discount-category.entity";` `export * from "./discount-evaluation.service";` `export * from "./discount-product.entity";` `export * from "./discount-redemption.entity";` `export * from "./discount.entity";` `export * from "./shipping-method.entity";` No `_` file is exported (ST-05). Mirrors the old root-index lines of `checkout/`; other modules and the root `src/index.ts` import this door. |
| (new) | `packages/schema/src/modules/content/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door (ST-04): `export * from "./article-category.entity";` `export * from "./article.entity";` `export * from "./faq.entity";` `export * from "./navigation.entity";` `export * from "./page.entity";` `export * from "./store-settings.entity";` No `_` file is exported (ST-05). Mirrors the old root-index lines of `content/`; other modules and the root `src/index.ts` import this door. |
| (new) | `packages/schema/src/modules/customers/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door (ST-04): `export * from "./address.entity";` No `_` file is exported (ST-05). Mirrors the old root-index lines of `customers/`; other modules and the root `src/index.ts` import this door. |
| (new) | `packages/schema/src/modules/fields/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door (ST-04): `export * from "./semantic-fields.util";` `export * from "./canonical-money.util";` `export * from "./canonical-slug.util";` `export * from "./ltr-text.util";` `export * from "./virtual-full-name.util";` No `_` file is exported (ST-05). Mirrors the old root-index lines of `fields/`; other modules and the root `src/index.ts` import this door. |
| (new) | `packages/schema/src/modules/inquiries/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door (ST-04): `export * from "./inquiry.entity";` No `_` file is exported (ST-05). Mirrors the old root-index lines of `inquiries/`; other modules and the root `src/index.ts` import this door. |
| (new) | `packages/schema/src/modules/integration/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door (ST-04): `export * from "./outbox-event.entity";` No `_` file is exported (ST-05). Mirrors the old root-index lines of `integration/`; other modules and the root `src/index.ts` import this door. |
| (new) | `packages/schema/src/modules/notifications/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door (ST-04): `export * from "./delivery-retry.service";` `export * from "./delivery.entity";` `export * from "./notification.entity";` `export * from "./sms-template.schema";` No `_` file is exported (ST-05). Mirrors the old root-index lines of `notifications/`; other modules and the root `src/index.ts` import this door. |
| (new) | `packages/schema/src/modules/orders/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door (ST-04): `export * from "./event.entity";` `export * from "./item.entity";` `export * from "./order.entity";` No `_` file is exported (ST-05). Mirrors the old root-index lines of `orders/`; other modules and the root `src/index.ts` import this door. |
| (new) | `packages/schema/src/modules/payments/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door (ST-04): `export * from "./attempt.entity";` `export * from "./refund.entity";` `export * from "./verification.entity";` `export * from "./payment.entity";` No `_` file is exported (ST-05). Mirrors the old root-index lines of `payments/`; other modules and the root `src/index.ts` import this door. |
| (new) | `packages/schema/src/modules/reviews/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door (ST-04): `export * from "./review.entity";` No `_` file is exported (ST-05). Mirrors the old root-index lines of `reviews/`; other modules and the root `src/index.ts` import this door. |
| (new) | `packages/schema/src/modules/settings/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door (ST-04): `export * from "./commerce-policy.entity";` No `_` file is exported (ST-05). Mirrors the old root-index lines of `settings/`; other modules and the root `src/index.ts` import this door. |
| (new) | `packages/schema/src/modules/wishlist/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door (ST-04): `export * from "./item.entity";` No `_` file is exported (ST-05). Mirrors the old root-index lines of `wishlist/`; other modules and the root `src/index.ts` import this door. |
| (new) | `packages/schema/src/modules/fields/_native-payload.types.ts` | types | `NativePayload` → `NativeFieldPayload`, `SemanticTextOptions` → unchanged (both were unexported types; now exported; NM-05) | Private (`_`): types shared by the field util files. Source: `semantic-fields.ts` lines 29–34 and 48–57. |
| (new) | `packages/schema/src/modules/fields/_payload-config.util.ts` | util | `withoutReserved` → `splitReservedFieldProps`, `resolvePresence` → `resolveFieldPresence` (were unexported functions; now exported; NM-05) | Private. Source: lines 120–148. Used by `canonical-money.util.ts` and `semantic-fields.util.ts`. |
| (new) | `packages/schema/src/modules/fields/canonical-money.util.ts` | util | `canonicalMoney` | Source: lines 36–39 (`MoneyOptions`, stays local and unexported) and 150–178. Imports `./_payload-config.util`, `./_native-payload.types`. Contains the `@nexload-sdk/payload-fields` `moneyField` import. |
| (new) | `packages/schema/src/modules/fields/canonical-slug.util.ts` | util | `canonicalSlug` | Source: lines 233–258. Imports `./_payload-config.util`, `./_native-payload.types`. Contains the `slugField` import. |
| (new) | `packages/schema/src/modules/fields/ltr-text.util.ts` | util | `ltrTextField` | Source: lines 298–344 plus `INVALID_PATTERN_MESSAGE` (line 62). Imports `./_native-payload.types`. |
| (new) | `packages/schema/src/modules/fields/virtual-full-name.util.ts` | util | `virtualFullNameField` | Source: lines 346–377. Imports `./_native-payload.types`. |
| (new) | `packages/schema/src/modules/fields/ltr-text.util.test.ts` | util (test) | none | The nine `ltrTextField` tests carved from `semantic-fields.test.ts` lines 68–109. Imports `./ltr-text.util`. |
| (new) | `packages/schema/src/modules/content/store-settings.entity.test.ts` | entity (test) | none | Carved from `settings/commerce-policy.test.ts` (ST-10: a test repeats the name of the file it tests). Takes the 16 tests that import `store-settings.entity`: "store settings tax group …", "store settings trust group …" and "trust badge pairs …" (lines 109–178), plus "shipped tax rate is 1000 basis points" and "shipped payment timeout is 15 minutes" (lines 217–223). Header: `node:assert/strict`, `node:test`, and `storeSettingsEntity`, `trustBadgePairError`, `storeSettingsDefaults`, `storeSettingsTaxDefaults` from `./store-settings.entity`. No test in the carved range uses `returnsDefaults`. |
| (new) | `packages/schema/src/shared/lib/package-exports.util.test.ts` | util (test) | none | Task 3.1 test: every `exports` target of `package.json` resolves to a file (wildcards: at least one match). The plan names it `packages/schema/src/package-exports.test.ts`, which is invalid (file directly in `src/` is ST-01; no role is ST-06). Role and location are a D7 proposal, see `## Unclear role`. Create it at this path directly: it reads `package.json`, so its location does not matter before the move. |

### `packages/contracts`

| current path | new path | role | exported symbols old → new | notes |
| --- | --- | --- | --- | --- |
| `packages/contracts/eslint.config.mjs` | — | config | none | No change. |
| `packages/contracts/package.json` | — | config | none | Only `exports` targets change: see `### Exports targets (contracts)` below. |
| `packages/contracts/src/api/client.test.ts` | `packages/contracts/src/modules/api/browser.contract.test.ts` | contract (test) | none | Tests `browserApiContract` against `apiContract`. Imports `./browser.contract`, `./api.contract` (was `./index`). |
| `packages/contracts/src/api/client.ts` | `packages/contracts/src/modules/api/browser.contract.ts` | contract | `browserApiContract` → unchanged | Route-only browser contract, subpath `./api/client`. Named `browser.contract.ts`: a `client.ts` door would fail `doctrine.mjs names` (ST-06) and is meant for a module's client-only door (D2), not a contract. Import `type ApiContract` from `./api.contract` (was `./index`). 165 lines, no split. |
| `packages/contracts/src/api/index.ts` | `packages/contracts/src/modules/api/api.contract.ts` | contract | `apiContract`, `ApiContract` → unchanged | Becomes the composer: keeps only `apiContract` (the `oc.errors({...}).router({...})` block, lines 442–466) and `type ApiContract` (468). The 12 route groups and 5 shared inputs leave (see `## Splits`). Route group keys stay `auth, cart, catalog, checkout, content, customers, inquiries, notifications, orders, payments, reviews, wishlist`, in that order. Subpath `./api` points at the new door `modules/api/index.ts`. |
| `packages/contracts/src/api/reviews-list.test.ts` | `packages/contracts/src/modules/api/api.contract.test.ts` | contract (test) | none | Tests the public reviews list of `apiContract` against `cmsOperations`. Imports `apiContract` from `./api.contract` (was `./index`); `cmsOperations` from `../cms/index` (path text unchanged: the cms door). |
| `packages/contracts/src/cache-tags.test.ts` | `packages/contracts/src/modules/cache/tags.constants.test.ts` | constants (test) | none | Imports `./tags.constants` (was `./cache-tags`). |
| `packages/contracts/src/cache-tags.ts` | `packages/contracts/src/modules/cache/tags.constants.ts` | constants | `CACHE_TAGS` → unchanged | `<what>` cannot be `cache-tags` in `modules/cache/` (starts with `cache-`, ST-06), so `tags`. Subpath `./cache-tags` points here directly (no door: no other module imports it). `CACHE_TAGS` keeps its tag strings byte-identical. |
| `packages/contracts/src/cms/address-projection.test.ts` | `packages/contracts/src/modules/cms/cms.contract.test.ts` | contract (test) | none | Tests `cmsOperations` and `orderDetailSchema`. Takes the composer's name so a leaf test does not import the composers from a domain module. Imports `cmsOperations` from `./cms.contract`, `orderDetailSchema` from `../orders/index`. |
| `packages/contracts/src/cms/index.ts` | `packages/contracts/src/modules/cms/cms.contract.ts` | contract | `cmsOperations` → unchanged; the other 35 exported names move and stay exported from the `./cms` door (see door row `modules/cms/index.ts`) | Becomes the composer: keeps only `cmsOperations = defineCMSOperations({ auth: authCmsContract, carts: cartsCmsContract, catalog: catalogCmsContract, checkout: checkoutCmsContract, content: contentCmsContract, customers: customersCmsContract, inquiries: inquiriesCmsContract, orders: ordersCmsContract, notifications: notificationsCmsContract, payments: paymentsCmsContract, reviews: reviewsCmsContract, sms: smsCmsContract, wishlist: wishlistCmsContract })`. Group key order stays exactly this (the cms endpoint paths derive from it). Everything else leaves (see `## Splits`). Subpath `./cms` points at the new door `modules/cms/index.ts`. |
| `packages/contracts/src/cms/payment-result.test.ts` | `packages/contracts/src/modules/payments/result.schema.test.ts` | schema (test) | none | Imports `./result.schema` (was `./index`). |
| `packages/contracts/src/cms/skipped-cart-item.test.ts` | `packages/contracts/src/modules/carts/projection.schema.test.ts` | schema (test) | none | Imports `./projection.schema` (was `./index`). |
| `packages/contracts/src/common.ts` | `packages/contracts/src/shared/lib/request-params.schema.ts` | schema | `IDSchema`, `CoercedIDSchema`, `SlugSchema`, `PaginationSchema`, `PaginationQuerySchema` → unchanged | Dead code: `rg` finds no importer of `IDSchema`, `CoercedIDSchema`, `SlugSchema`, `PaginationSchema` or `PaginationQuerySchema` outside this file, and no export or subpath exposes it. `shared/` needs a second consumer (rule 6), so the better move is deletion: a user decision. Fallback if kept: this path (the name `common` is banned by ST-11). |
| `packages/contracts/src/customers/address-bounds.ts` | `packages/contracts/src/modules/customers/address-bounds.constants.ts` | constants | `addressBounds` → unchanged | Browser-safe re-export of `@repo/schema/customers/address-bounds`. Subpath `./address-bounds` points here directly. Keep the doc comment. |
| `packages/contracts/src/index.ts` | — | exempt (`index.ts`) | none (re-exports) | Root entry stays. Import edits only: `./api` → `./modules/api/index`; `./cms` → `./modules/cms/index`. Re-exported names stay `apiContract`, `ApiContract`, `cmsOperations`, `notificationOutboxEventSchema`, `outboxEventSchema`, `NotificationOutboxEvent`, `OutboxEvent`. |
| `packages/contracts/src/phone.test.ts` | `packages/contracts/src/modules/api/api.contract.integration.test.ts` | contract (integration test) | none | Checks phone handling in both `apiContract` and `cmsOperations`, so it is an integration test of the composed contracts. Imports `apiContract` from `./api.contract`, `cmsOperations` from `../cms/index` (were `./api/index`, `./cms/index`). |
| `packages/contracts/src/refunds/refund-destination.test.ts` | `packages/contracts/src/modules/refunds/destination.schema.test.ts` | schema (test) | none | Imports `./destination.schema`. |
| `packages/contracts/src/refunds/refund-destination.ts` | `packages/contracts/src/modules/refunds/destination.schema.ts` | schema | `refundHolderNameBounds`, `refundDestinationInputSchema` → unchanged | `<what>` cannot be `refund-destination` in `modules/refunds/` (starts with `refund-`, ST-06). Subpath `./refund-destination` points here directly. The new door `modules/refunds/index.ts` re-exports it for `orders`. |
| `packages/contracts/tsconfig.json` | — | config | none | `include: ["src", "contracts"]` still covers `src/modules`. The `@/*` path alias is unused by the contracts sources. |
| (new) | `packages/contracts/src/modules/auth/cms.contract.ts` | contract | `authCmsContract` (new: the `auth` group object of `cmsOperations`) | Source: `cms/index.ts` lines 437–515 (the value of key `auth`). Imports `canonicalPhoneSchema` from `../../shared/lib/index`. Imports `commerceOperationErrors` from `../../shared/lib/index`. |
| (new) | `packages/contracts/src/modules/auth/api.contract.ts` | contract | `authApiContract` (new: the `auth` route group of `apiContract`) | Source: `api/index.ts` lines 68–148 (const `auth`). Plus `loginCartOutput` (lines 68–69, local). Imports `skippedCartItemSchema` from `../carts/index`; `emptyInputSchema` from shared. |
| (new) | `packages/contracts/src/modules/carts/projection.schema.ts` | schema | `cartProjectionSchema`, `cartQuoteSchema`, `skippedCartItemSchema`, `SkippedCartItem` → unchanged (moved from `cms/index.ts`) | Source: `cms/index.ts` lines 250–290. Imports `variantPricingTierProjectionSchema`, `pricingSnapshotSchema`, `productCardSchema`, `productVariantProjectionSchema` from `../catalog/index`; `moneyAmountSchema` from `../../shared/lib/index`. |
| (new) | `packages/contracts/src/modules/carts/cms.contract.ts` | contract | `cartsCmsContract` (new: the `carts` group object of `cmsOperations`) | Source: `cms/index.ts` lines 516–574 (the value of key `carts`). Imports `cartProjectionSchema`, `cartQuoteSchema`, `skippedCartItemSchema` from `./projection.schema`. Imports `commerceOperationErrors` from `../../shared/lib/index`. |
| (new) | `packages/contracts/src/modules/carts/api.contract.ts` | contract | `cartsApiContract` (new: the `cart` route group of `apiContract`) | Source: `api/index.ts` lines 290–309 (const `cart`). Route group key stays `cart`. Imports `cartProjectionSchema`, `cartQuoteSchema` from `./projection.schema`; `emptyInputSchema` from shared. |
| (new) | `packages/contracts/src/modules/catalog/projection.schema.ts` | schema | `variantPricingTierProjectionSchema`, `productPricingTierProjectionSchema`, `pricingSnapshotSchema`, `mediaProjectionSchema`, `productCardSchema`, `categoryProjectionSchema`, `tagProjectionSchema`, `productVariantProjectionSchema` → unchanged (moved from `cms/index.ts`) | Source: lines 85–101, 112–131, 182–217. Imports `ratingSummarySchema` from `../reviews/index`; `moneyAmountSchema` from `../../shared/lib/index`. ~110 lines. |
| (new) | `packages/contracts/src/modules/catalog/cms.contract.ts` | contract | `catalogCmsContract` (new: the `catalog` group object of `cmsOperations`) | Source: `cms/index.ts` lines 575–661 (the value of key `catalog`). Imports `productCardSchema`, `categoryProjectionSchema`, `tagProjectionSchema`, `mediaProjectionSchema`, `productVariantProjectionSchema` from `./projection.schema`; `moneyAmountSchema`, `pageNumberSchema`, `pageSizeSchema` from shared. Imports `commerceOperationErrors` from `../../shared/lib/index`. |
| (new) | `packages/contracts/src/modules/catalog/api.contract.ts` | contract | `catalogApiContract` (new: the `catalog` route group of `apiContract`) | Source: `api/index.ts` lines 150–200 (const `catalog`). Imports `productCardSchema`, `categoryProjectionSchema`, `tagProjectionSchema`, `productVariantProjectionSchema` from `./projection.schema`; `pageInputSchema` from shared. |
| (new) | `packages/contracts/src/modules/checkout/projection.schema.ts` | schema | `checkoutPreviewSchema` → unchanged (moved from `cms/index.ts`) | Source: lines 292–320. Imports `addressOutputSchema` from `../customers/index`; `moneyAmountSchema` from shared. |
| (new) | `packages/contracts/src/modules/checkout/cms.contract.ts` | contract | `checkoutCmsContract` (new: the `checkout` group object of `cmsOperations`) | Source: `cms/index.ts` lines 662–685 (the value of key `checkout`). Imports `checkoutPreviewSchema` from `./projection.schema`; `orderSummarySchema` from `../orders/index`. Imports `commerceOperationErrors` from `../../shared/lib/index`. |
| (new) | `packages/contracts/src/modules/checkout/api.contract.ts` | contract | `checkoutApiContract` (new: the `checkout` route group of `apiContract`) | Source: `api/index.ts` lines 320–337 (const `checkout`). Imports `checkoutPreviewSchema` from `./projection.schema`; `orderSummarySchema` from `../orders/index`. |
| (new) | `packages/contracts/src/modules/content/projection.schema.ts` | schema | `articleCategoryProjectionSchema`, `articleCardProjectionSchema`, `articleDetailProjectionSchema` → unchanged (moved from `cms/index.ts`) | Source: lines 133–159. Imports `mediaProjectionSchema` from `../catalog/index`. The locals `navigationItemSchema`, `trustBadgeSchema`, `legalPageKeySchema` (lines 161–172) only serve the content cms operations: they go to `cms.contract.ts` of this module, not here. |
| (new) | `packages/contracts/src/modules/content/cms.contract.ts` | contract | `contentCmsContract` (new: the `content` group object of `cmsOperations`) | Source: `cms/index.ts` lines 686–776 (the value of key `content`). Plus the locals `navigationItemSchema`, `trustBadgeSchema`, `legalPageKeySchema` (lines 161–172). Imports projections from `./projection.schema`; `productCardSchema`, `categoryProjectionSchema` from `../catalog/index`; `pageNumberSchema`, `pageSizeSchema` from shared. Imports `commerceOperationErrors` from `../../shared/lib/index`. |
| (new) | `packages/contracts/src/modules/content/api.contract.ts` | contract | `contentApiContract` (new: the `content` route group of `apiContract`) | Source: `api/index.ts` lines 202–224 (const `content`). Imports `articleCardProjectionSchema`, `articleDetailProjectionSchema` from `./projection.schema`; `pageInputSchema` from shared. |
| (new) | `packages/contracts/src/modules/customers/projection.schema.ts` | schema | `addressProjectionSchema`, `addressOutputSchema` → unchanged (moved from `cms/index.ts`) | Source: lines 79–83 (`canonicalPostalCode`, stays local and unexported, doc comment kept) and 219–248. Imports `canonicalPhoneSchema` from `../../shared/lib/index`. |
| (new) | `packages/contracts/src/modules/customers/cms.contract.ts` | contract | `customersCmsContract` (new: the `customers` group object of `cmsOperations`) | Source: `cms/index.ts` lines 777–842 (the value of key `customers`). Imports `addressOutputSchema` from `./projection.schema`; `canonicalPhoneSchema` from shared. Imports `commerceOperationErrors` from `../../shared/lib/index`. |
| (new) | `packages/contracts/src/modules/customers/api.contract.ts` | contract | `customersApiContract` (new: the `customers` route group of `apiContract`) | Source: `api/index.ts` lines 226–267 (const `customers`). Plus the locals `profileNameInputSchema`, `profileNameOutputSchema` (lines 226–239). Imports `addressProjectionSchema`, `addressOutputSchema` from `./projection.schema`; `emptyInputSchema` from shared. |
| (new) | `packages/contracts/src/modules/inquiries/cms.contract.ts` | contract | `inquiriesCmsContract` (new: the `inquiries` group object of `cmsOperations`) | Source: `cms/index.ts` lines 843–860 (the value of key `inquiries`). Imports the inquiry input schemas from `@repo/schema`. Imports `commerceOperationErrors` from `../../shared/lib/index`. |
| (new) | `packages/contracts/src/modules/inquiries/api.contract.ts` | contract | `inquiriesApiContract` (new: the `inquiries` route group of `apiContract`) | Source: `api/index.ts` lines 269–288 (const `inquiries`). Imports the inquiry input schemas from `@repo/schema`. |
| (new) | `packages/contracts/src/modules/notifications/projection.schema.ts` | schema | `notificationProjectionSchema` → unchanged (moved from `cms/index.ts`) | Source: lines 423–434. Imports `isoTimestampSchema` from shared. |
| (new) | `packages/contracts/src/modules/notifications/cms.contract.ts` | contract | `notificationsCmsContract` (new: the `notifications` group object of `cmsOperations`) | Source: `cms/index.ts` lines 937–977 (the value of key `notifications`). Imports `notificationProjectionSchema` from `./projection.schema`; `pageNumberSchema`, `pageSizeSchema` from shared. Imports `commerceOperationErrors` from `../../shared/lib/index`. |
| (new) | `packages/contracts/src/modules/notifications/api.contract.ts` | contract | `notificationsApiContract` (new: the `notifications` route group of `apiContract`) | Source: `api/index.ts` lines 370–399 (const `notifications`). Imports `notificationProjectionSchema` from `./projection.schema`; `pageInputSchema`, `emptyInputSchema` from shared. |
| (new) | `packages/contracts/src/modules/orders/projection.schema.ts` | schema | `orderSummarySchema`, `orderDetailSchema`, `staffOrderActions`, `staffOrderViewSchema` → unchanged (moved from `cms/index.ts`) | Source: lines 336–407. Imports `addressOutputSchema` from `../customers/index`; `pricingSnapshotSchema` from `../catalog/index`; `moneyAmountSchema`, `isoTimestampSchema` from shared. ~100 lines. `trackingCodeSchema` (lines 322–331) does not come here: it goes to `cms.contract.ts` of this module. |
| (new) | `packages/contracts/src/modules/orders/cms.contract.ts` | contract | `ordersCmsContract` (new: the `orders` group object of `cmsOperations`) | Source: `cms/index.ts` lines 861–936 (the value of key `orders`). Plus the local `trackingCodeSchema` (lines 322–331, doc comment kept). Imports projections from `./projection.schema`; `refundDestinationInputSchema` from `../refunds/index`; `pageNumberSchema`, `pageSizeSchema` from shared. Imports `commerceOperationErrors` from `../../shared/lib/index`. |
| (new) | `packages/contracts/src/modules/orders/api.contract.ts` | contract | `ordersApiContract` (new: the `orders` route group of `apiContract`) | Source: `api/index.ts` lines 339–368 (const `orders`). Imports `orderSummarySchema`, `orderDetailSchema` from `./projection.schema`; `refundDestinationInputSchema` from `../refunds/index`; `pageInputSchema` from shared. |
| (new) | `packages/contracts/src/modules/payments/cms.contract.ts` | contract | `paymentsCmsContract` (new: the `payments` group object of `cmsOperations`) | Source: `cms/index.ts` lines 978–1087 (the value of key `payments`). Plus the local `verificationReferenceInput` (lines 72–77, doc comment kept). Imports `moneyAmountSchema` from shared; `paymentResultOutcomeSchema` is not used here. Imports `commerceOperationErrors` from `../../shared/lib/index`. |
| (new) | `packages/contracts/src/modules/payments/api.contract.ts` | contract | `paymentsApiContract` (new: the `payments` route group of `apiContract`) | Source: `api/index.ts` lines 401–417 (const `payments`). Needs no cross-module import. |
| (new) | `packages/contracts/src/modules/reviews/projection.schema.ts` | schema | `ratingSummarySchema`, `reviewProjectionSchema` → unchanged (moved from `cms/index.ts`) | Source: lines 174–180 and 409–421. `ratingSummarySchema` is used by `catalog/projection.schema.ts` through this door. |
| (new) | `packages/contracts/src/modules/reviews/cms.contract.ts` | contract | `reviewsCmsContract` (new: the `reviews` group object of `cmsOperations`) | Source: `cms/index.ts` lines 1088–1131 (the value of key `reviews`). Imports `ratingSummarySchema`, `reviewProjectionSchema` from `./projection.schema`; `pageNumberSchema`, `pageSizeSchema` from shared. Imports `commerceOperationErrors` from `../../shared/lib/index`. |
| (new) | `packages/contracts/src/modules/reviews/api.contract.ts` | contract | `reviewsApiContract` (new: the `reviews` route group of `apiContract`) | Source: `api/index.ts` lines 419–440 (const `reviews`). Plus `reviewsPageInput` (lines 54–64, doc comment kept; becomes local `reviewsPageInputSchema`). Imports `ratingSummarySchema`, `reviewProjectionSchema` from `./projection.schema`; `pageInputSchema` from shared. |
| (new) | `packages/contracts/src/modules/sms/cms.contract.ts` | contract | `smsCmsContract` (new: the `sms` group object of `cmsOperations`) | Source: `cms/index.ts` lines 1132–1143 (the value of key `sms`). 12 lines; its own file so the composer only composes. Imports `smsSendResultKindSchema` from `@repo/schema/notifications/sms-template`; `canonicalPhoneSchema` from shared. |
| (new) | `packages/contracts/src/modules/wishlist/cms.contract.ts` | contract | `wishlistCmsContract` (new: the `wishlist` group object of `cmsOperations`) | Source: `cms/index.ts` lines 1144–1158 (the value of key `wishlist`). Imports `productCardSchema` from `../catalog/index`. Imports `commerceOperationErrors` from `../../shared/lib/index`. |
| (new) | `packages/contracts/src/modules/wishlist/api.contract.ts` | contract | `wishlistApiContract` (new: the `wishlist` route group of `apiContract`) | Source: `api/index.ts` lines 311–318 (const `wishlist`). Imports `productCardSchema` from `../catalog/index`; `emptyInputSchema` from shared. |
| (new) | `packages/contracts/src/modules/payments/result.schema.ts` | schema | `paymentResultOutcomes`, `paymentResultOutcomeSchema`, `PaymentResultOutcome` → unchanged (moved) | Source: `cms/index.ts` lines 53–61 (doc comment kept). `payment-result` would start with `payment-` (ST-06). |
| (new) | `packages/contracts/src/modules/integration/outbox-event.schema.ts` | schema | `notificationOutboxEventSchema`, `outboxEventSchema`, `NotificationOutboxEvent`, `OutboxEvent` → unchanged (moved); `orderEventPayloadSchema`, `refundOutboxPayloadSchema` stay local | Source: `cms/index.ts` lines 1161–1229. Imports `moneyAmountSchema` from shared; `paymentRejectionReasonSchema` from `@repo/schema`. |
| (new) | `packages/contracts/src/shared/lib/money.schema.ts` | schema | `moneyAmountSchema` (was local `money`) | Source: `cms/index.ts` lines 70–71. |
| (new) | `packages/contracts/src/shared/lib/pagination.schema.ts` | schema | `pageNumberSchema` (was local `page`), `pageSizeSchema` (was local `pageSize`), `pageInputSchema` (was `pageInput` in `api/index.ts`) | Source: `cms/index.ts` lines 63–69 and `api/index.ts` lines 44–52. Two schemas with different behaviour (strict numbers for cms, `z.coerce` for api); do not unify. |
| (new) | `packages/contracts/src/shared/lib/timestamp.schema.ts` | schema | `isoTimestampSchema` (was local `isoTimestamp`) | Source: `cms/index.ts` lines 333–334 (doc comment kept). |
| (new) | `packages/contracts/src/shared/lib/phone.schema.ts` | schema | `canonicalPhoneSchema` (was local `canonicalPhone`) | Source: `cms/index.ts` line 78. |
| (new) | `packages/contracts/src/shared/lib/operation.errors.ts` | errors | `commerceOperationErrors` → unchanged | Source: `cms/index.ts` lines 103–110. Still exported from the `./cms` entry (the cms door re-exports it from `../../shared/lib/index`). |
| (new) | `packages/contracts/src/shared/lib/empty-input.schema.ts` | schema | `emptyInputSchema` (was `emptyInput` in `api/index.ts`) | Source: `api/index.ts` line 66. |
| (new) | `packages/contracts/src/shared/lib/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: re-exports the six new files above. `request-params.schema.ts` (dead code) is not exported. Lines: `export { moneyAmountSchema } from "./money.schema"; export { pageInputSchema, pageNumberSchema, pageSizeSchema } from "./pagination.schema"; export { isoTimestampSchema } from "./timestamp.schema"; export { canonicalPhoneSchema } from "./phone.schema"; export { commerceOperationErrors } from "./operation.errors"; export { emptyInputSchema } from "./empty-input.schema";`. |
| (new) | `packages/contracts/src/modules/auth/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: `export { authApiContract } from "./api.contract"; export { authCmsContract } from "./cms.contract";` |
| (new) | `packages/contracts/src/modules/carts/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: `export { cartsApiContract } from "./api.contract"; export { cartsCmsContract } from "./cms.contract"; export { cartProjectionSchema, cartQuoteSchema, type SkippedCartItem, skippedCartItemSchema } from "./projection.schema";` |
| (new) | `packages/contracts/src/modules/catalog/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: `export { catalogApiContract } from "./api.contract"; export { catalogCmsContract } from "./cms.contract"; export { categoryProjectionSchema, mediaProjectionSchema, pricingSnapshotSchema, productCardSchema, productPricingTierProjectionSchema, productVariantProjectionSchema, tagProjectionSchema, variantPricingTierProjectionSchema } from "./projection.schema";` |
| (new) | `packages/contracts/src/modules/checkout/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: `export { checkoutApiContract } from "./api.contract"; export { checkoutCmsContract } from "./cms.contract"; export { checkoutPreviewSchema } from "./projection.schema";` |
| (new) | `packages/contracts/src/modules/content/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: `export { contentApiContract } from "./api.contract"; export { contentCmsContract } from "./cms.contract"; export { articleCardProjectionSchema, articleCategoryProjectionSchema, articleDetailProjectionSchema } from "./projection.schema";` |
| (new) | `packages/contracts/src/modules/customers/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: `export { customersApiContract } from "./api.contract"; export { customersCmsContract } from "./cms.contract"; export { addressOutputSchema, addressProjectionSchema } from "./projection.schema";` `address-bounds.constants.ts` stays out of the door: subpath `./address-bounds` points at the file directly. |
| (new) | `packages/contracts/src/modules/inquiries/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: `export { inquiriesApiContract } from "./api.contract"; export { inquiriesCmsContract } from "./cms.contract";` |
| (new) | `packages/contracts/src/modules/integration/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: `export { notificationOutboxEventSchema, type NotificationOutboxEvent, type OutboxEvent, outboxEventSchema } from "./outbox-event.schema";` |
| (new) | `packages/contracts/src/modules/notifications/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: `export { notificationsApiContract } from "./api.contract"; export { notificationsCmsContract } from "./cms.contract"; export { notificationProjectionSchema } from "./projection.schema";` |
| (new) | `packages/contracts/src/modules/orders/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: `export { ordersApiContract } from "./api.contract"; export { ordersCmsContract } from "./cms.contract"; export { orderDetailSchema, orderSummarySchema, staffOrderActions, staffOrderViewSchema } from "./projection.schema";` |
| (new) | `packages/contracts/src/modules/payments/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: `export { paymentsApiContract } from "./api.contract"; export { paymentsCmsContract } from "./cms.contract"; export { type PaymentResultOutcome, paymentResultOutcomeSchema, paymentResultOutcomes } from "./result.schema";` |
| (new) | `packages/contracts/src/modules/reviews/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: `export { reviewsApiContract } from "./api.contract"; export { reviewsCmsContract } from "./cms.contract"; export { ratingSummarySchema, reviewProjectionSchema } from "./projection.schema";` |
| (new) | `packages/contracts/src/modules/sms/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: `export { smsCmsContract } from "./cms.contract";` |
| (new) | `packages/contracts/src/modules/wishlist/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: `export { wishlistApiContract } from "./api.contract"; export { wishlistCmsContract } from "./cms.contract";` |
| (new) | `packages/contracts/src/modules/refunds/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: `export { refundDestinationInputSchema, refundHolderNameBounds } from "./destination.schema";` |
| (new) | `packages/contracts/src/modules/cms/index.ts` | exempt (door `index.ts`) | none (re-exports); exports exactly the 36 names the old `./cms` entry exported | Door and `./cms` subpath target. Only composes: `export { cmsOperations } from "./cms.contract"; export { commerceOperationErrors } from "../../shared/lib/index"; export { addressOutputSchema, addressProjectionSchema } from "../customers/index"; export { articleCardProjectionSchema, articleCategoryProjectionSchema, articleDetailProjectionSchema } from "../content/index"; export { cartProjectionSchema, cartQuoteSchema, type SkippedCartItem, skippedCartItemSchema } from "../carts/index"; export { categoryProjectionSchema, mediaProjectionSchema, pricingSnapshotSchema, productCardSchema, productPricingTierProjectionSchema, productVariantProjectionSchema, tagProjectionSchema, variantPricingTierProjectionSchema } from "../catalog/index"; export { checkoutPreviewSchema } from "../checkout/index"; export { notificationOutboxEventSchema, type NotificationOutboxEvent, type OutboxEvent, outboxEventSchema } from "../integration/index"; export { notificationProjectionSchema } from "../notifications/index"; export { orderDetailSchema, orderSummarySchema, staffOrderActions, staffOrderViewSchema } from "../orders/index"; export { type PaymentResultOutcome, paymentResultOutcomeSchema, paymentResultOutcomes } from "../payments/index"; export { ratingSummarySchema, reviewProjectionSchema } from "../reviews/index"; export { type PaymentRejectionReason, paymentRejectionReasonSchema } from "@repo/schema";`. Task 3.2's `public-surface` test pins the key list. |
| (new) | `packages/contracts/src/modules/api/index.ts` | exempt (door `index.ts`) | none (re-exports); exports exactly `apiContract`, `ApiContract` | Door and `./api` subpath target: `export { type ApiContract, apiContract } from "./api.contract";`. `browserApiContract` is not exported here (subpath `./api/client` points at `browser.contract.ts`). |
| (new) | `packages/contracts/src/shared/lib/package-exports.util.test.ts` | util (test) | none | Task 3.2 test: each `types` and `import` target of every `exports` entry resolves to a file. The plan names it `packages/contracts/src/package-exports.test.ts` (invalid, see `## Unclear role`). Create it at this path directly. |
| (new) | `packages/contracts/src/shared/lib/public-surface.util.test.ts` | util (test) | none | Task 3.2 test: imports each subpath entry (`.`, `./cms`, `./api`, `./api/client`, `./cache-tags`, `./refund-destination`, `./address-bounds`) through `@repo/contracts` and asserts `Object.keys(mod).sort()` against literals captured before the move. The plan names it `packages/contracts/src/public-surface.test.ts`. D7 proposal, see `## Unclear role`. |

### `packages/observability`

| current path | new path | role | exported symbols old → new | notes |
| --- | --- | --- | --- | --- |
| `packages/observability/eslint.config.mjs` | — | config | none | No change. |
| `packages/observability/package.json` | — | config | none | Only `exports` targets change: see `### Exports targets (observability)` below. |
| `packages/observability/src/error.ts` | `packages/observability/src/modules/logging/error-serialization.util.ts` | util | `serializeLogError`, `SerializedLogError` → unchanged | Pure redaction and serialization helper. 155 lines, no split. Only `log-writers.util.ts` and the root re-export use it; keep it public inside `modules/logging/` (the root `index.ts` re-exports `serializeLogError` and `type SerializedLogError` through the logging door). |
| `packages/observability/src/index.test.ts` | `packages/observability/src/modules/logging/logger.service.test.ts` | service (test) | none | `index.test.ts` has no role (ST-06). Keep the first five tests (lines 1–111: helpers `serviceKeyCount`, `onlyLine` and the logger-binding tests). Carve the four `safeLogFields` tests (lines 113–end) into the `(new)` row `safe-fields.util.test.ts`. Imports: `configureServiceLogger`, `createServiceLogger` from `./logger.service`; `captureLogs` from `../testing/index`. |
| `packages/observability/src/index.ts` | — | exempt (`index.ts`) | none (re-exports; every old export keeps its name) | Stays at `src/index.ts` (`scripts/check-doctrine-names.test.mjs:40` asserts it). 323 lines now; becomes re-exports only after the split (see `## Splits`): `export { configureServiceLogger, createCMSLoggingPlugin, type CMSLoggingTransport, type CMSLoggingTransportRequest, createServiceLogger, type Logger, safeLogFields, type SerializedLogError, serializeLogError, writeError, writeSuccess, writeTrace, writeWarn } from "./modules/logging/index";` and `export { attachTraceHeader, resolveTraceId, safePath, safeUrlOrigin, TRACE_HEADER, type TraceFields, traceHeaders, type TraceOutcome } from "./modules/tracing/index";`. Server-safe (ST-09): no React, no `./modules/testing`. `type Logger` re-exports from `@nexload-sdk/logger` via the logging door. |
| `packages/observability/src/testing.ts` | `packages/observability/src/modules/testing/log-capture.util.ts` | util | `CapturedLogRecord`, `LogCapture`, `captureLogs` → unchanged | Test helper that redirects the root logger into memory. Subpath `./testing` points at the new door `modules/testing/index.ts`. The root entry never imports it. |
| `packages/observability/src/trace.ts` | `packages/observability/src/modules/tracing/request-trace.util.ts` | util | `TRACE_HEADER`, `TraceOutcome`, `TraceFields`, `resolveTraceId`, `traceHeaders`, `attachTraceHeader`, `safePath`, `safeUrlOrigin` → unchanged | Trace id and request-header helpers. 93 lines, no split. New door `modules/tracing/index.ts` re-exports all eight names; `modules/logging` imports through it. |
| `packages/observability/tsconfig.json` | — | config | none | No change. |
| (new) | `packages/observability/src/modules/logging/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: `export { createCMSLoggingPlugin, type CMSLoggingTransport, type CMSLoggingTransportRequest } from "./cms-transport.adapter"; export { serializeLogError, type SerializedLogError } from "./error-serialization.util"; export { configureServiceLogger, createServiceLogger } from "./logger.service"; export { writeError, writeSuccess, writeTrace, writeWarn } from "./log-writers.util"; export { safeLogFields } from "./safe-fields.util"; export type { Logger } from "@nexload-sdk/logger";`. `_safe-fields.constants.ts` is not exported (ST-05). |
| (new) | `packages/observability/src/modules/logging/cms-transport.adapter.ts` | adapter | `createCMSLoggingPlugin`, `CMSLoggingTransport`, `CMSLoggingTransportRequest` → unchanged | Source: `index.ts` lines 10–22 and 234–313. Wraps the CMS HTTP transport with request logging (the largest unit, 93 lines). Role `adapter` is a D7 proposal, see `## Unclear role`. Imports `writeError`, `writeTrace` from `./log-writers.util`; `resolveTraceId`, `safeUrlOrigin`, `TRACE_HEADER` from `../tracing/index`; `type Logger` from `@nexload-sdk/logger`. The event string `cms.request` and the messages stay byte-identical. |
| (new) | `packages/observability/src/modules/logging/_safe-fields.constants.ts` | constants | `sensitiveKeyPattern` (was `SENSITIVE_KEY_PATTERN`), `safeKeySet` (was `SAFE_KEY_SET`), `maxNestedDepth` (was `MAX_NESTED_DEPTH`); all three were unexported consts | Private. Source: `index.ts` lines 24–80 (55-line key allow-list). The rename only follows NM-04; values stay identical. Imported only by `safe-fields.util.ts`. |
| (new) | `packages/observability/src/modules/logging/safe-fields.util.ts` | util | `safeLogFields` → unchanged; `SafeLogValue`, `sanitizeValue` stay unexported | Source: `index.ts` lines 82–122 (`SafeLogPrimitive`, `SafeLogValue`, `sanitizeValue`) and 164–172 (`safeLogFields`). Imports `./_safe-fields.constants`. |
| (new) | `packages/observability/src/modules/logging/log-writers.util.ts` | util | `writeTrace`, `writeError`, `writeWarn`, `writeSuccess` → unchanged | Source: `index.ts` lines 174–232. Imports `safeLogFields` from `./safe-fields.util`; `serializeLogError` from `./error-serialization.util`; `type TraceFields` from `../tracing/index`; `type Logger` from `@nexload-sdk/logger`. |
| (new) | `packages/observability/src/modules/logging/logger.service.ts` | service | `configureServiceLogger`, `createServiceLogger` → unchanged; `bindService` stays unexported | Source: `index.ts` lines 124–162 (doc comment of `configureServiceLogger` kept, including the `bindService` per-call binding comment). Holds the `@nexload-sdk/logger` imports (`configureLogger`, `getPayloadLoggerConfig`, `logger`). The adoption script needle `@nexload-sdk/logger` moves here. Role `service` is a D7 proposal. |
| (new) | `packages/observability/src/modules/tracing/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door: `export { attachTraceHeader, resolveTraceId, safePath, safeUrlOrigin, TRACE_HEADER, type TraceFields, traceHeaders, type TraceOutcome } from "./request-trace.util";`. |
| (new) | `packages/observability/src/modules/testing/index.ts` | exempt (door `index.ts`) | none (re-exports) | Door and `./testing` subpath target: `export { type CapturedLogRecord, captureLogs, type LogCapture } from "./log-capture.util";`. Task 3.3's `public-surface` test pins `captureLogs`. |
| (new) | `packages/observability/src/modules/logging/safe-fields.util.test.ts` | util (test) | none | The four `safeLogFields` tests carved from `index.test.ts` lines 113–end. Imports `safeLogFields` from `./safe-fields.util`. |
| (new) | `packages/observability/src/shared/lib/package-exports.util.test.ts` | util (test) | none | Task 3.3 test (as Task 3.2). The plan names it `packages/observability/src/package-exports.test.ts` (invalid). D7 proposal, see `## Unclear role`. |
| (new) | `packages/observability/src/shared/lib/public-surface.util.test.ts` | util (test) | none | Task 3.3 test for `.` and `./testing` with literal key arrays. The plan names it `packages/observability/src/public-surface.test.ts`. D7 proposal. |

### Exports targets (schema)

Specifiers stay. Targets change. In the JSON each explicit entry follows its wildcard; the order does not matter, because Node and TypeScript match an exact key before a pattern, so the explicit entry wins. The nine renamed entities need an explicit entry; the wildcard `./auth/*` etc. also makes `@repo/schema/auth/challenge` resolve, which nothing uses and nobody should.

```jsonc
"exports": {
  ".": "./src/index.ts",
  "./auth/*": "./src/modules/auth/*.entity.ts",
  "./auth/auth-challenge": "./src/modules/auth/challenge.entity.ts",
  "./carts/*": "./src/modules/carts/*.entity.ts",
  "./carts/cart-item": "./src/modules/carts/item.entity.ts",
  "./catalog/*": "./src/modules/catalog/*.entity.ts",
  "./catalog/product-pricing": "./src/modules/catalog/product-pricing.service.ts",
  "./checkout/*": "./src/modules/checkout/*.entity.ts",
  "./checkout/discount-evaluation": "./src/modules/checkout/discount-evaluation.service.ts",
  "./content/*": "./src/modules/content/*.entity.ts",
  "./customers/*": "./src/modules/customers/*.entity.ts",
  "./customers/address-bounds": "./src/modules/customers/address-bounds.constants.ts",
  "./integration/*": "./src/modules/integration/*.entity.ts",
  "./inquiries/*": "./src/modules/inquiries/*.entity.ts",
  "./notifications/*": "./src/modules/notifications/*.entity.ts",
  "./notifications/notification-delivery": "./src/modules/notifications/delivery.entity.ts",
  "./notifications/notification-delivery-retry": "./src/modules/notifications/delivery-retry.service.ts",
  "./notifications/sms-template": "./src/modules/notifications/sms-template.schema.ts",
  "./orders/*": "./src/modules/orders/*.entity.ts",
  "./orders/order-event": "./src/modules/orders/event.entity.ts",
  "./orders/order-item": "./src/modules/orders/item.entity.ts",
  "./payments/*": "./src/modules/payments/*.entity.ts",
  "./payments/payment-attempt": "./src/modules/payments/attempt.entity.ts",
  "./payments/payment-refund": "./src/modules/payments/refund.entity.ts",
  "./payments/payment-verification": "./src/modules/payments/verification.entity.ts",
  "./reviews/*": "./src/modules/reviews/*.entity.ts",
  "./settings/*": "./src/modules/settings/*.entity.ts",
  "./wishlist/*": "./src/modules/wishlist/*.entity.ts",
  "./wishlist/wishlist-item": "./src/modules/wishlist/item.entity.ts",
  "./semantic-fields": "./src/modules/fields/index.ts"
}
```

Check for Task 3.1: every wildcard still matches at least one file (`auth` 4, `carts` 2, `catalog` 8, `checkout` 5, `content` 7, `customers` 1, `integration` 1, `inquiries` 1, `notifications` 2, `orders` 3, `payments` 4, `reviews` 1, `settings` 2, `wishlist` 1 `*.entity.ts` files after the move; counts include renamed files). `./content/legal-pages`, `./settings/sms-settings` and `./content/navigation` resolve through the wildcards even though the root index does not export them.

### Exports targets (contracts)

Specifiers stay. Each entry keeps its three conditions; only the path changes (`.js` twins follow the `.ts` paths as today).

```jsonc
".":                    unchanged (./src/index.ts, ./src/index.js)
"./cms":                 { "types": "./src/modules/cms/index.ts", "import": "./src/modules/cms/index.ts", "default": "./src/modules/cms/index.js" }
"./cache-tags":          { "types": "./src/modules/cache/tags.constants.ts", "import": "./src/modules/cache/tags.constants.ts", "default": "./src/modules/cache/tags.constants.js" }
"./api":                 { "types": "./src/modules/api/index.ts", "import": "./src/modules/api/index.ts", "default": "./src/modules/api/index.js" }
"./api/client":          { "types": "./src/modules/api/browser.contract.ts", "import": "./src/modules/api/browser.contract.ts", "default": "./src/modules/api/browser.contract.js" }
"./refund-destination":  { "types": "./src/modules/refunds/destination.schema.ts", "import": "./src/modules/refunds/destination.schema.ts", "default": "./src/modules/refunds/destination.schema.js" }
"./address-bounds":      { "types": "./src/modules/customers/address-bounds.constants.ts", "import": "./src/modules/customers/address-bounds.constants.ts", "default": "./src/modules/customers/address-bounds.constants.js" }
```

### Exports targets (observability)

```jsonc
".":         unchanged (./src/index.ts, ./src/index.js)
"./testing":  { "types": "./src/modules/testing/index.ts", "import": "./src/modules/testing/index.ts", "default": "./src/modules/testing/index.js" }
```

## Module and folder renames

D4 (web) and D5 (cms) do not apply to the packages.

| old dir | new dir |
| --- | --- |
| `packages/schema/src/auth/` | `packages/schema/src/modules/auth/` |
| `packages/schema/src/carts/` | `packages/schema/src/modules/carts/` |
| `packages/schema/src/catalog/` | `packages/schema/src/modules/catalog/` |
| `packages/schema/src/checkout/` | `packages/schema/src/modules/checkout/` |
| `packages/schema/src/content/` | `packages/schema/src/modules/content/` |
| `packages/schema/src/customers/` | `packages/schema/src/modules/customers/` |
| `packages/schema/src/fields/` | `packages/schema/src/modules/fields/` |
| `packages/schema/src/inquiries/` | `packages/schema/src/modules/inquiries/` |
| `packages/schema/src/integration/` | `packages/schema/src/modules/integration/` |
| `packages/schema/src/notifications/` | `packages/schema/src/modules/notifications/` |
| `packages/schema/src/orders/` | `packages/schema/src/modules/orders/` |
| `packages/schema/src/payments/` | `packages/schema/src/modules/payments/` |
| `packages/schema/src/reviews/` | `packages/schema/src/modules/reviews/` |
| `packages/schema/src/settings/` | `packages/schema/src/modules/settings/` |
| `packages/schema/src/wishlist/` | `packages/schema/src/modules/wishlist/` |
| `packages/contracts/src/api/` | `packages/contracts/src/modules/api/` (`api.contract.ts`, `browser.contract.ts`, `index.ts`) |
| `packages/contracts/src/cms/` | `packages/contracts/src/modules/cms/` (`cms.contract.ts`, `index.ts`) |
| `packages/contracts/src/customers/` | `packages/contracts/src/modules/customers/` |
| `packages/contracts/src/refunds/` | `packages/contracts/src/modules/refunds/` |
| `packages/contracts/src/cache-tags.ts` | `packages/contracts/src/modules/cache/tags.constants.ts` (new module `cache`) |
| `packages/contracts/src/common.ts` | `packages/contracts/src/shared/lib/request-params.schema.ts` |
| (new) | `packages/contracts/src/modules/auth/`, `packages/contracts/src/modules/carts/`, `packages/contracts/src/modules/catalog/`, `packages/contracts/src/modules/checkout/`, `packages/contracts/src/modules/content/`, `packages/contracts/src/modules/inquiries/`, `packages/contracts/src/modules/integration/`, `packages/contracts/src/modules/notifications/`, `packages/contracts/src/modules/orders/`, `packages/contracts/src/modules/payments/`, `packages/contracts/src/modules/reviews/`, `packages/contracts/src/modules/sms/`, `packages/contracts/src/modules/wishlist/`, `packages/contracts/src/shared/lib/` |
| `packages/observability/src/error.ts`, `packages/observability/src/trace.ts`, `packages/observability/src/testing.ts` | `packages/observability/src/modules/logging/`, `packages/observability/src/modules/tracing/`, `packages/observability/src/modules/testing/` |
| (new) | `packages/schema/src/shared/lib/`, `packages/observability/src/shared/lib/` (tests only, no door) |

## Unclear role

| path | why no role fits | proposed role and path |
| --- | --- | --- |
| `packages/schema/src/fields/semantic-fields.ts` (391 lines), `packages/schema/src/content/page-kit.ts` | They build Payload field configs (`field.native({ payload, schema })`) and normalize Iranian mobile and postal values. No `field` or `factory` role exists. `util` means "pure helper function": the factories are pure and take options, but they return framework config, so the match is loose. | `modules/fields/*.util.ts` and `modules/content/page-kit.util.ts` (role `util`). The alternative is a new role `field`, which only the user can add. |
| `packages/schema/src/shared/lib/package-exports.util.test.ts`, `packages/contracts/src/shared/lib/package-exports.util.test.ts`, `packages/contracts/src/shared/lib/public-surface.util.test.ts`, `packages/observability/src/shared/lib/package-exports.util.test.ts`, `packages/observability/src/shared/lib/public-surface.util.test.ts` (all `(new)`) | The plan names them `src/package-exports.test.ts` and `src/public-surface.test.ts`. A file directly in `src/` is ST-01, and a name without a role is ST-06. These tests have no owner file (they read `package.json` or import every subpath), and ST-10 says a test repeats its file name. `index.test.ts` is no way out: `doctrine.mjs names` rejects it too. | Role `util`, placed in `shared/lib/` with the unchanged test names after the role. Valid for `names`; but `package-exports.util.ts` and `public-surface.util.ts` do not exist, so ST-10 ("tests repeat the full name of their file") is only formally met. If the user dislikes that, the choices are a `*.surface.test.ts` exemption, or a `test/` directory outside `src/` (which `names` skips). |
| `packages/observability/src/modules/logging/logger.service.ts` (from `index.ts` lines 124–162) | `configureServiceLogger` mutates the shared logger root and `createServiceLogger` returns a lazy binder. `service` ("runs domain logic or a use case") is the closest role; `util` is for pure helpers. | `modules/logging/logger.service.ts` (role `service`). |
| `packages/observability/src/modules/logging/cms-transport.adapter.ts` (from `index.ts` lines 10–22 and 234–313) | `createCMSLoggingPlugin` wraps a CMS HTTP transport and logs each request. `adapter` is "connects to an external service"; this decorates the connection rather than making it. No `plugin` or `decorator` role exists. | `modules/logging/cms-transport.adapter.ts` (role `adapter`). |
| `packages/contracts/src/common.ts` | Role is clear (`schema`), but the file is dead: no importer, no export, no subpath. `shared/` needs a second consumer (rule 6), so `shared/lib/request-params.schema.ts` has none. | User decision: delete the file, or keep it as `shared/lib/request-params.schema.ts` (the map's fallback; `common` is banned by ST-11). |
| `packages/contracts/src/modules/api/browser.contract.ts` (from `api/client.ts`) | D2 allows `client.ts` as a door file, but `doctrine.mjs names` rejects any `client.ts` (ST-06; only `scripts/check-doctrine-names.mjs` filters door files), and a route-only contract is not a client door. | `modules/api/browser.contract.ts` (role `contract`). |

## Splits

Four non-test files are over 250 lines (measured with `wc -l`): `packages/contracts/src/cms/index.ts` 1229, `packages/contracts/src/api/index.ts` 468, `packages/schema/src/fields/semantic-fields.ts` 391, `packages/observability/src/index.ts` 323. Test files over 250 (`semantic-fields.payload.test.ts`, 297) are not split. No schema entity is over 250 (largest: `commerce-policy.entity.ts` 235).

Line ranges are in the current file. Units are listed largest first (CD-08). Each unit keeps its doc comment, and every moved Zod schema keeps its definition byte-identical; only the local names `page`, `pageSize`, `money`, `canonicalPhone`, `isoTimestamp`, `pageInput`, `emptyInput` gain a `Schema` suffix.

### `packages/contracts/src/cms/index.ts` (1229 lines)

Largest unit: the `cmsOperations` object (lines 436–1159, 724 lines). It splits by its 13 top-level keys. The projection schemas (lines 85–434) and the outbox event block (1161–1229) move next. After all moves the file keeps `cmsOperations = defineCMSOperations({...})` with 13 lines of composition (about 40 lines with imports) and becomes `modules/cms/cms.contract.ts`. The 51-line import block (1–51) is rebuilt per target file; the `PaymentRejectionReason` re-export (line 51) moves to the `modules/cms/index.ts` door.

| unit | lines (size) | new file | symbol |
| --- | --- | --- | --- |
| `cmsOperations.payments` | 978–1087 (110) | `packages/contracts/src/modules/payments/cms.contract.ts` | `paymentsCmsContract` |
| `cmsOperations.content` + locals `navigationItemSchema`, `trustBadgeSchema`, `legalPageKeySchema` | 686–776, 161–172 (103) | `packages/contracts/src/modules/content/cms.contract.ts` | `contentCmsContract` |
| `cmsOperations.catalog` | 575–661 (87) | `packages/contracts/src/modules/catalog/cms.contract.ts` | `catalogCmsContract` |
| `cmsOperations.orders` + local `trackingCodeSchema` | 861–936, 322–331 (86) | `packages/contracts/src/modules/orders/cms.contract.ts` | `ordersCmsContract` |
| `cmsOperations.auth` | 437–515 (79) | `packages/contracts/src/modules/auth/cms.contract.ts` | `authCmsContract` |
| `orderEventPayloadSchema`, `refundOutboxPayloadSchema`, `notificationOutboxEventSchema`, `outboxEventSchema`, `NotificationOutboxEvent`, `OutboxEvent` | 1161–1229 (69) | `packages/contracts/src/modules/integration/outbox-event.schema.ts` | same names (the two payload schemas stay local) |
| `cmsOperations.customers` | 777–842 (66) | `packages/contracts/src/modules/customers/cms.contract.ts` | `customersCmsContract` |
| `cmsOperations.carts` | 516–574 (59) | `packages/contracts/src/modules/carts/cms.contract.ts` | `cartsCmsContract` |
| `cmsOperations.reviews` | 1088–1131 (44) | `packages/contracts/src/modules/reviews/cms.contract.ts` | `reviewsCmsContract` |
| `cmsOperations.notifications` | 937–977 (41) | `packages/contracts/src/modules/notifications/cms.contract.ts` | `notificationsCmsContract` |
| `addressProjectionSchema`, `addressOutputSchema`, local `canonicalPostalCode` | 219–248, 79–83 (34) | `packages/contracts/src/modules/customers/projection.schema.ts` | same names |
| `productCardSchema`, `categoryProjectionSchema`, `tagProjectionSchema`, `productVariantProjectionSchema` | 182–217 (33) | `packages/contracts/src/modules/catalog/projection.schema.ts` | same names |
| `checkoutPreviewSchema` | 292–320 (29) | `packages/contracts/src/modules/checkout/projection.schema.ts` | `checkoutPreviewSchema` |
| `orderDetailSchema` | 346–372 (27) | `packages/contracts/src/modules/orders/projection.schema.ts` | `orderDetailSchema` |
| `cartProjectionSchema` | 250–275 (26) | `packages/contracts/src/modules/carts/projection.schema.ts` | `cartProjectionSchema` |
| `staffOrderViewSchema` | 382–407 (26) | `packages/contracts/src/modules/orders/projection.schema.ts` | `staffOrderViewSchema` |
| `articleCategoryProjectionSchema`, `articleCardProjectionSchema`, `articleDetailProjectionSchema` | 133–159 (25) | `packages/contracts/src/modules/content/projection.schema.ts` | same names |
| `cmsOperations.checkout` | 662–685 (24) | `packages/contracts/src/modules/checkout/cms.contract.ts` | `checkoutCmsContract` |
| `mediaProjectionSchema` | 112–131 (20) | `packages/contracts/src/modules/catalog/projection.schema.ts` | `mediaProjectionSchema` |
| `reviewProjectionSchema`, `ratingSummarySchema` | 409–421, 174–180 (20) | `packages/contracts/src/modules/reviews/projection.schema.ts` | same names |
| `cmsOperations.inquiries` | 843–860 (18) | `packages/contracts/src/modules/inquiries/cms.contract.ts` | `inquiriesCmsContract` |
| `orderSummarySchema`, `staffOrderActions` | 336–344, 374–380 (16) | `packages/contracts/src/modules/orders/projection.schema.ts` | same names |
| `cmsOperations.wishlist` | 1144–1158 (15) | `packages/contracts/src/modules/wishlist/cms.contract.ts` | `wishlistCmsContract` |
| `variantPricingTierProjectionSchema`, `productPricingTierProjectionSchema`, `pricingSnapshotSchema` | 85–101 (15) | `packages/contracts/src/modules/catalog/projection.schema.ts` | same names |
| `notificationProjectionSchema` | 423–434 (12) | `packages/contracts/src/modules/notifications/projection.schema.ts` | `notificationProjectionSchema` |
| `cmsOperations.sms` | 1132–1143 (12) | `packages/contracts/src/modules/sms/cms.contract.ts` | `smsCmsContract` |
| `skippedCartItemSchema`, `SkippedCartItem`, `cartQuoteSchema` | 277–290 (12) | `packages/contracts/src/modules/carts/projection.schema.ts` | same names |
| `commerceOperationErrors` | 103–110 (8) | `packages/contracts/src/shared/lib/operation.errors.ts` | `commerceOperationErrors` |
| `paymentResultOutcomes`, `paymentResultOutcomeSchema`, `PaymentResultOutcome` | 53–61 (7) | `packages/contracts/src/modules/payments/result.schema.ts` | same names |
| `page`, `pageSize` | 63–69 (7) | `packages/contracts/src/shared/lib/pagination.schema.ts` | `pageNumberSchema`, `pageSizeSchema` |
| `verificationReferenceInput` | 72–77 (6) | `packages/contracts/src/modules/payments/cms.contract.ts` | local, unexported |
| `money` | 70–71 (2) | `packages/contracts/src/shared/lib/money.schema.ts` | `moneyAmountSchema` |
| `isoTimestamp` | 333–334 (2) | `packages/contracts/src/shared/lib/timestamp.schema.ts` | `isoTimestampSchema` |
| `canonicalPhone` | 78 (1) | `packages/contracts/src/shared/lib/phone.schema.ts` | `canonicalPhoneSchema` |

### `packages/contracts/src/api/index.ts` (468 lines)

Largest unit: route group `auth` (78 lines), then `catalog` (51). Each route group becomes `<domain>/api.contract.ts`. The file keeps `apiContract` and `ApiContract` (about 50 lines with imports) as `modules/api/api.contract.ts`. The import block (1–42) is rebuilt per target file: projections come from the domain doors instead of `../cms`.

| unit | lines (size) | new file | symbol |
| --- | --- | --- | --- |
| `auth` + `loginCartOutput` | 68–148 (80) | `packages/contracts/src/modules/auth/api.contract.ts` | `authApiContract` |
| `catalog` | 150–200 (51) | `packages/contracts/src/modules/catalog/api.contract.ts` | `catalogApiContract` |
| `customers` + `profileNameInputSchema`, `profileNameOutputSchema` | 226–267 (40) | `packages/contracts/src/modules/customers/api.contract.ts` | `customersApiContract` |
| `reviews` + `reviewsPageInput` | 54–64, 419–440 (33) | `packages/contracts/src/modules/reviews/api.contract.ts` | `reviewsApiContract`, local `reviewsPageInputSchema` |
| `orders` | 339–368 (30) | `packages/contracts/src/modules/orders/api.contract.ts` | `ordersApiContract` |
| `notifications` | 370–399 (30) | `packages/contracts/src/modules/notifications/api.contract.ts` | `notificationsApiContract` |
| `apiContract`, `ApiContract` (stay) | 442–468 (26) | `packages/contracts/src/modules/api/api.contract.ts` | `apiContract`, `ApiContract` |
| `content` | 202–224 (23) | `packages/contracts/src/modules/content/api.contract.ts` | `contentApiContract` |
| `inquiries` | 269–288 (20) | `packages/contracts/src/modules/inquiries/api.contract.ts` | `inquiriesApiContract` |
| `cart` | 290–309 (20) | `packages/contracts/src/modules/carts/api.contract.ts` | `cartsApiContract` (route key stays `cart`) |
| `checkout` | 320–337 (18) | `packages/contracts/src/modules/checkout/api.contract.ts` | `checkoutApiContract` |
| `payments` | 401–417 (17) | `packages/contracts/src/modules/payments/api.contract.ts` | `paymentsApiContract` |
| `pageInput` | 44–52 (9) | `packages/contracts/src/shared/lib/pagination.schema.ts` | `pageInputSchema` |
| `wishlist` | 311–318 (8) | `packages/contracts/src/modules/wishlist/api.contract.ts` | `wishlistApiContract` |
| `emptyInput` | 66 (1) | `packages/contracts/src/shared/lib/empty-input.schema.ts` | `emptyInputSchema` |

### `packages/schema/src/fields/semantic-fields.ts` (391 lines)

CD-08: move the largest local unit, then measure again. Four moves bring the file to about 200 lines; two private files carry what the moved units share (rung 2: another module file needs it).

| unit | lines (size) | new file | symbol |
| --- | --- | --- | --- |
| `ltrTextField` | 298–344 (+ line 62) (47) | `packages/schema/src/modules/fields/ltr-text.util.ts` | `ltrTextField` |
| `virtualFullNameField` | 346–377 (32) | `packages/schema/src/modules/fields/virtual-full-name.util.ts` | `virtualFullNameField` |
| `canonicalMoney` + `MoneyOptions` | 150–178, 36–39 (33) | `packages/schema/src/modules/fields/canonical-money.util.ts` | `canonicalMoney` |
| `canonicalSlug` | 233–258 (26) | `packages/schema/src/modules/fields/canonical-slug.util.ts` | `canonicalSlug` |
| `withoutReserved`, `resolvePresence` (needed by money, jalali, sheba, card) | 120–148 (29) | `packages/schema/src/modules/fields/_payload-config.util.ts` | `splitReservedFieldProps`, `resolveFieldPresence` |
| `NativePayload`, `SemanticTextOptions` (needed by text, ltr, virtual, money, slug) | 29–34, 48–57 (16) | `packages/schema/src/modules/fields/_native-payload.types.ts` | `NativeFieldPayload`, `SemanticTextOptions` |

Stays in `semantic-fields.util.ts` (about 200 lines): `normalizeIranianMobile`, `normalizePostalCode` (+ `compactMobile`, the two message constants), `semanticTextField` (local), `canonicalJalaliDate`, `canonicalSheba`, `canonicalCardNumber` (+ `JalaliOptions`, `BankFieldOptions`), `iranianMobileField`, `postalCodeField`, `inverseJoinField`. `modules/fields/index.ts` re-exports the five public files, so `@repo/schema/semantic-fields` and the package root export the same twelve names.

### `packages/observability/src/index.ts` (323 lines)

Largest unit: `createCMSLoggingPlugin` with its two transport types. Moving it alone gets the file to about 230 lines; the brief makes `src/index.ts` re-exports only, so the other units move too, one file each by concern.

| unit | lines (size) | new file | symbol |
| --- | --- | --- | --- |
| `createCMSLoggingPlugin` + `CMSLoggingTransport`, `CMSLoggingTransportRequest` | 10–22, 234–313 (93) | `packages/observability/src/modules/logging/cms-transport.adapter.ts` | same names |
| `writeTrace`, `writeError`, `writeWarn`, `writeSuccess` | 174–232 (59) | `packages/observability/src/modules/logging/log-writers.util.ts` | same names |
| `SAFE_KEY_SET`, `SENSITIVE_KEY_PATTERN`, `MAX_NESTED_DEPTH` | 24–80 (57) | `packages/observability/src/modules/logging/_safe-fields.constants.ts` | `safeKeySet`, `sensitiveKeyPattern`, `maxNestedDepth` |
| `SafeLogPrimitive`, `SafeLogValue`, `sanitizeValue`, `safeLogFields` | 82–122, 164–172 (51) | `packages/observability/src/modules/logging/safe-fields.util.ts` | `safeLogFields`; the rest stays local |
| `bindService`, `configureServiceLogger`, `createServiceLogger` | 124–162 (39) | `packages/observability/src/modules/logging/logger.service.ts` | `configureServiceLogger`, `createServiceLogger`; `bindService` stays local |

What remains in `src/index.ts`: only `export … from` lines (see the `src/index.ts` row). `type Logger` comes from `@nexload-sdk/logger` through the logging door; `serializeLogError`, `SerializedLogError` and the trace helpers re-export from the logging and tracing doors.

## Default exports

None. `rg "export default"` over the three `src/` trees finds no match, and `rg "switch \("` finds no `switch` statement.

## Mounts

Not applicable: the packages have no `app/` tree.

## Shared-file edits

`scripts/**`:

- `scripts/check-nexload-adoption.mjs:64`
  - before: `  ["packages/schema/src/fields/semantic-fields.ts", "@nexload-sdk/payload-fields"],`
  - after: `  ["packages/schema/src/modules/fields/semantic-fields.util.ts", "@nexload-sdk/payload-fields"],` (the residual file still imports `jalaliDateField`, `shebaField` and `bankCardField`).
- `scripts/check-nexload-adoption.mjs:70`
  - before: `  ["packages/observability/src/index.ts", "@nexload-sdk/logger"],`
  - after: `  ["packages/observability/src/modules/logging/logger.service.ts", "@nexload-sdk/logger"],` (`src/index.ts` no longer imports the SDK).
- `scripts/check-nexload-adoption.mjs:74`
  - before: `  ["packages/schema/src/fields/semantic-fields.ts", "@nexload-sdk/persian"],`
  - after: `  ["packages/schema/src/modules/fields/semantic-fields.util.ts", "@nexload-sdk/persian"],` (`normalizeIranianMobile` and `normalizePostalCode` stay there).
- `scripts/check-payload-schema-coverage.mjs:44-49` (the entity loop). After the move `relative(schemaRoot, path)` is `modules/<domain>/<file>.entity.ts`, and nine entity files are renamed, so the computed specifier no longer matches `@repo/schema/<domain>/<name>` and every entity reports "has no Collection or Global mapping". Derive the specifier from `packages/schema/package.json` `exports`:
  - before:
    ```js
    for (const path of entities) {
      const entityPath = relative(schemaRoot, path).replace(/\.entity\.ts$/u, "");
      if (!importedEntityPaths.has(entityPath)) {
    ```
  - after (add `const schemaExports = JSON.parse(await readFile(join(root, "packages/schema/package.json"), "utf8")).exports;` next to the other top-level constants):
    ```js
    // Specifier of a file under packages/schema: exact export keys first, then wildcards.
    function entitySpecifier(file) {
      const target = `./${relative(join(root, "packages/schema"), file)}`;
      const entries = Object.entries(schemaExports);
      const exact = entries.find(([key, value]) => !key.includes("*") && value === target);
      if (exact) return exact[0].slice(2);
      for (const [key, value] of entries) {
        if (!key.includes("*")) continue;
        const [head, tail] = value.split("*");
        if (target.startsWith(head) && target.endsWith(tail)) {
          return key.slice(2).replace("*", target.slice(head.length, target.length - tail.length));
        }
      }
      return undefined;
    }
    for (const path of entities) {
      const entityPath = path.startsWith(schemaRoot) ? entitySpecifier(path) : undefined;
      if (entityPath === undefined || !importedEntityPaths.has(entityPath)) {
    ```
    `apps/cms/src/modules` holds no `.entity.ts` file today (0), so `entities` receives only schema files. Dry run of `entitySpecifier` over the new paths and the exports block in this map returns the same 42 specifiers as the old `relative(...)` code.
- `scripts/check-doctrine-names.mjs`: no path edit. The integrate task (Task 3.4) appends `"packages/schema"`, `"packages/contracts"` and `"packages/observability"` to `enforcedWorkspaces` once their names are clean. `scripts/check-doctrine-names.test.mjs:40` asserts `packages/observability/src/index.ts`, which stays.

Root `package.json`, `AGENTS.md`: no package file path. No edit.

`docs/**` (path-only edits):

- `docs/architecture/PROJECT-KNOWLEDGE-BASE.md:34`: `` `packages/observability/src/index.ts` `` → `` `packages/observability/src/modules/logging/logger.service.ts` ``.
- `docs/architecture/PROJECT-KNOWLEDGE-BASE.md:35`: `` `packages/schema/src/*/*.entity.ts` `` → `` `packages/schema/src/modules/*/*.entity.ts` ``.
- `docs/architecture/PROJECT-KNOWLEDGE-BASE.md:37` and `:44`: `` `packages/schema/src/fields/semantic-fields.ts` `` → `` `packages/schema/src/modules/fields/semantic-fields.util.ts` ``.
- `docs/architecture/PROJECT-KNOWLEDGE-BASE.md:38`: `` `packages/contracts/src/cms/index.ts` `` → `` `packages/contracts/src/modules/cms/cms.contract.ts` ``.
- `docs/architecture/PROJECT-KNOWLEDGE-BASE.md:45` and `:96`: `` `packages/contracts/src/cache-tags.ts` `` → `` `packages/contracts/src/modules/cache/tags.constants.ts` ``.
- `docs/architecture/PROJECT-KNOWLEDGE-BASE.md:53`: `` `packages/schema/src` `` stays valid (the entities are below it).
- `docs/architecture/NEXLOAD-SDK-ADOPTION.md:17`: `` `packages/observability/src/index.ts` `` → `` `packages/observability/src/modules/logging/logger.service.ts` ``.
- `docs/architecture/NEXLOAD-SDK-ADOPTION.md:19`: `` `packages/schema/src/*/*.entity.ts`, `packages/schema/src/fields/semantic-fields.ts` `` → `` `packages/schema/src/modules/*/*.entity.ts`, `packages/schema/src/modules/fields/semantic-fields.util.ts` ``.
- `docs/architecture/NEXLOAD-SDK-ADOPTION.md:21`: `` `packages/schema/src/fields/semantic-fields.ts` `` → `` `packages/schema/src/modules/fields/canonical-money.util.ts`, `packages/schema/src/modules/fields/canonical-slug.util.ts`, `packages/schema/src/modules/fields/semantic-fields.util.ts` `` (`moneyField`, `slugField`, `jalaliDateField`).
- `docs/architecture/NEXLOAD-SDK-ADOPTION.md:23` and `:35`: `` `packages/schema/src/fields/semantic-fields.ts` `` → `` `packages/schema/src/modules/fields/semantic-fields.util.ts` ``.
- `docs/architecture/NEXLOAD-SDK-ADOPTION.md:25`: `` `packages/contracts/src/cms/index.ts` `` → `` `packages/contracts/src/modules/cms/cms.contract.ts` ``.
- `docs/architecture/CODING-STANDARDS.md:39`: `` `packages/schema/src/fields/semantic-fields.ts` `` → `` `packages/schema/src/modules/fields/semantic-fields.util.ts` ``.
- `docs/architecture/CODING-STANDARDS.md:45`: `` `packages/schema/src/fields/semantic-fields.ts` `` → `` `packages/schema/src/modules/fields/canonical-money.util.ts` ``.
- `docs/architecture/CODING-STANDARDS.md:52`: `` `packages/contracts/src/cache-tags.ts` `` → `` `packages/contracts/src/modules/cache/tags.constants.ts` ``.
- `docs/operations/HEALTH-AND-INVALIDATION.md:40`: `` `packages/contracts/src/cache-tags.ts` `` → `` `packages/contracts/src/modules/cache/tags.constants.ts` ``.
- `docs/architecture/CURRENCY-AND-PRICING.md:41`: `` `packages/schema/src/catalog/product-pricing.ts` `` → `` `packages/schema/src/modules/catalog/product-pricing.service.ts` ``.
- `docs/architecture/decisions/2026-12-admin-localization.md:42`: `` `packages/schema/src` `` stays valid.
- `docs/product/REMEDIATION-BACKLOG.md` (paths in the "Area" lines; the line suffixes are stale after the split, drop them):
  - `:193`: `` `packages/contracts/src/cms/index.ts:231-252` `` → `` `packages/contracts/src/modules/customers/projection.schema.ts` ``.
  - `:272`: `` `packages/schema/src/notifications/notification-delivery-retry.ts` `` → `` `packages/schema/src/modules/notifications/delivery-retry.service.ts` ``.
  - `:430`: `` `packages/schema/src/checkout/shipping-method.entity.ts` `` → `` `packages/schema/src/modules/checkout/shipping-method.entity.ts` ``.
  - `:563`: `` `packages/contracts/src/cms/index.ts` `` (`orderDetailSchema`) → `` `packages/contracts/src/modules/orders/projection.schema.ts` ``.
  - `:627`: `` `packages/schema/src/catalog/product-pricing.ts` `` → `` `packages/schema/src/modules/catalog/product-pricing.service.ts` ``.
  - `:634`: `` `packages/schema/src/reviews/review.entity.ts` `` → `` `packages/schema/src/modules/reviews/review.entity.ts` ``.
- `docs/superpowers/plans/2026-12-06-nexload-way-bigbang.md:325,330,341,342,351` (conductor, not this lane): the test names `packages/schema/src/package-exports.test.ts`, `packages/contracts/src/package-exports.test.ts`, `packages/contracts/src/public-surface.test.ts`, `packages/observability/src/package-exports.test.ts`, `packages/observability/src/public-surface.test.ts` → the `shared/lib/*.util.test.ts` paths in the `(new)` rows, once the user decides D7. Other `docs/superpowers/**` files are historical: no edit.
- `apps/web/AGENTS.md:152` is a "bad" example (`@repo/contracts/src/...`): no edit.

## Import fan-out

Empty. Every package specifier (`@repo/schema/<domain>/<name>`, `@repo/schema/semantic-fields`, `@repo/contracts/{cms,api,api/client,cache-tags,refund-destination,address-bounds}`, `@repo/observability`, `@repo/observability/testing`) is unchanged; only the `exports` targets move. `rg` for `packages/(schema|contracts|observability)/src`, `\.\./packages/`, `@repo/(schema|contracts|observability)/(src|dist)` and `mock.module("@repo/(schema|contracts|observability)` outside the three workspaces finds no import and no mock of a moved path. The only hits are the script and doc paths in `## Shared-file edits` and the "bad" example in `apps/web/AGENTS.md:152`.

The one runtime reader of schema file paths is `scripts/check-payload-schema-coverage.mjs` (see `## Shared-file edits`). The cms collections import entities by specifier (`@repo/schema/<domain>/<name>`), so renamed files do not touch `apps/cms`. Used specifiers that resolve through an explicit entry after the move: `@repo/schema/payments/payment-attempt` (4 uses), `payment-refund`, `payment-verification`, `orders/order-item`, `orders/order-event`, `carts/cart-item`, `notifications/notification-delivery`, `wishlist/wishlist-item`, `auth/auth-challenge`.
