# Map: apps/web modules A (auth, blog→articles, cart→carts, checkout, content, custom-order→custom-orders)

Task 2.4. Scope: `apps/web/src/modules/{auth,blog,cart,checkout,content,custom-order}`, 116 tracked files. Paths are repo-relative. A leading `_` is kept except on files a door re-exports: those drop it, with their tests (R-P2-2, ST-05). Doors `index.ts`, `server.ts`, `client.ts` stay; where their folder is renamed (D4) only the folder part of the path changes. A relative specifier in every moved file follows the new basename without extension. Test files repeat the full name of their subject, including the `.server`/`.client` marker.

Rules applied: `.client` only when the file holds `"use client"`; `.server` when the file imports `server-only`, a `.server` module, a `*/server` door, or `next/server`. New split files carry `"use client"` and `.client` only when they hold hooks. The folder name is dropped from `<what>` and `<what>` is never equal to it (R-P2-3: `carts/drawer.comp.client.tsx`, not `cart-drawer`; `content/document.page.tsx`, not `content.page`). `carts/cart.page.client.tsx` and `carts/cart.provider.client.tsx` use the singular of `carts`, as the doctrine example `carts/cart.provider.tsx` does; they are not an exact match.

R-P2-14 check: every page or component row in the six folders was checked for a `server-only` import, a `*/server` door, a `.server` file, `next/server` and `next/headers`. The only such rows are `blog-index-page`, `blog-post-page`, `about-page`, `legal-route` and `checkout.server`, and all already carry `.server` and are exported only from `server.ts` (`AboutPage` moves there from `index.ts`). No further row changes. `content-types.ts` imports `cms.server` as a type only, so it stays unmarked.

## Moves

| current path | new path | role | exported symbols old → new | notes |
| --- | --- | --- | --- | --- |
| `apps/web/src/modules/auth/_auth-card.test.tsx` | `apps/web/src/modules/auth/_password-form.comp.client.test.tsx` | comp (test) | — | Tests five subjects (AuthShell, PhoneField, AuthSubmitButton, OtpForm, PasswordForm); no single sibling. Named after PasswordForm, see Unclear role. Imports follow the map: `./_use-otp-sign-in`→`./_otp-sign-in.hook.client`, `./_use-password-sign-in`→`./_password-sign-in.hook.client`, `./_auth-shell`→`./shell.layout`, `./_otp-form`→`./_otp-form.comp.client`, `./_password-form`→`./_password-form.comp.client`. |
| `apps/web/src/modules/auth/_auth-destination.test.ts` | `apps/web/src/modules/auth/_destination.util.test.ts` | util (test) | — | Import `./_auth-destination`→`./_destination.util`. |
| `apps/web/src/modules/auth/_auth-destination.ts` | `apps/web/src/modules/auth/_destination.util.ts` | util | authDestination (kept) | Folder prefix `auth-` dropped. |
| `apps/web/src/modules/auth/_auth-field.tsx` | `apps/web/src/modules/auth/field.comp.client.tsx` | comp | AuthField (kept) | `"use client"`. Re-exported by door; `profile` imports it via `@/modules/auth`. R-P2-2: `_` dropped because a door re-exports this file. |
| `apps/web/src/modules/auth/_auth-shell.tsx` | `apps/web/src/modules/auth/shell.layout.tsx` | layout | AuthShell (kept) | Frame shared by the three auth pages, so role `layout`, not `comp`. Symbol kept: three `app/auth/**/page.tsx` mounts import `AuthShell`. R-P2-2: `_` dropped because a door re-exports this file. |
| `apps/web/src/modules/auth/_auth-submit-button.tsx` | `apps/web/src/modules/auth/submit-button.comp.client.tsx` | comp | AuthSubmitButton (kept) | `"use client"`. R-P2-2: `_` dropped because a door re-exports this file. |
| `apps/web/src/modules/auth/_auth-tabs.test.tsx` | `apps/web/src/modules/auth/_tabs.comp.client.test.tsx` | comp (test) | — | Import `./_auth-tabs`→`./_tabs.comp.client`. |
| `apps/web/src/modules/auth/_auth-tabs.tsx` | `apps/web/src/modules/auth/_tabs.comp.client.tsx` | comp | AuthTabs, AuthTabsProps (kept) | `"use client"`. |
| `apps/web/src/modules/auth/_name-fields.tsx` | `apps/web/src/modules/auth/name-fields.comp.client.tsx` | comp | NameFields (kept) | `"use client"`. Generic but unique in apps/web today; re-exported by door and used by `profile`. Flag for the conductor: renaming it needs a `profile` edit. R-P2-2: `_` dropped because a door re-exports this file. |
| `apps/web/src/modules/auth/_otp-form.tsx` | `apps/web/src/modules/auth/_otp-form.comp.client.tsx` | comp | OtpForm, OtpFormProps (kept) | `"use client"`. Imports follow the map. |
| `apps/web/src/modules/auth/_otp-length.ts` | `apps/web/src/modules/auth/_otp-length.constants.ts` | constants | OTP_LENGTH (kept) | Module constant. |
| `apps/web/src/modules/auth/_otp-slots.tsx` | `apps/web/src/modules/auth/_otp-slots.comp.tsx` | comp | OtpSlots (kept) | No directive, so no `.client`. |
| `apps/web/src/modules/auth/_password-form.tsx` | `apps/web/src/modules/auth/_password-form.comp.client.tsx` | comp | PasswordForm, PasswordFormProps (kept) | `"use client"`. Imports follow the map. |
| `apps/web/src/modules/auth/_phone-field.test.ts` | `apps/web/src/modules/auth/phone-field.comp.client.test.ts` | comp (test) | — | Tests only `sanitizePhoneNumber`; keeps its `.ts` extension. Import `./_phone-field`→`./phone-field.comp.client`. Renamed with its file (R-P2-2). |
| `apps/web/src/modules/auth/_phone-field.tsx` | `apps/web/src/modules/auth/phone-field.comp.client.tsx` | comp | PhoneField, sanitizePhoneNumber (kept) | `"use client"`. Door re-exports both; `profile/_address-form-dialog.tsx` uses `sanitizePhoneNumber` via `@/modules/auth`. Docs cite this path (see Shared-file edits). R-P2-2: `_` dropped because a door re-exports this file. |
| `apps/web/src/modules/auth/_skipped-cart-notice.tsx` | `apps/web/src/modules/auth/_skipped-cart-notice.comp.client.tsx` | comp | SkippedCartNotice, SkippedCartNoticeProps (kept) | `"use client"`. |
| `apps/web/src/modules/auth/_use-otp-sign-in.ts` | `apps/web/src/modules/auth/_otp-sign-in.hook.client.ts` | hook | useOtpSignIn, OtpSignIn (kept) | `"use client"`. `use-` prefix dropped (the role carries it). Imports follow the map. |
| `apps/web/src/modules/auth/_use-password-sign-in.ts` | `apps/web/src/modules/auth/_password-sign-in.hook.client.ts` | hook | usePasswordSignIn, PasswordSignIn (kept) | `"use client"`. |
| `apps/web/src/modules/auth/_use-sign-in-completion.tsx` | `apps/web/src/modules/auth/_sign-in-completion.hook.client.tsx` | hook | useSignInCompletion, SignInCompletion (kept) | `"use client"`. Hook returns JSX (`skippedCartNotice`), so it stays `.tsx` although the role table lists `ts`; see Unclear role. |
| `apps/web/src/modules/auth/complete-profile-form.tsx` | `apps/web/src/modules/auth/complete-profile-form.comp.client.tsx` | comp | CompleteProfileForm (kept) | `"use client"`. Mount `app/auth/complete-profile/page.tsx` imports it via the door. |
| `apps/web/src/modules/auth/index.ts` | — | door | — | Door stays. Edit the eight re-export specifiers: `./_auth-field`→`./field.comp.client`, `./_auth-shell`→`./shell.layout`, `./_auth-submit-button`→`./submit-button.comp.client`, `./_name-fields`→`./name-fields.comp.client`, `./_phone-field`→`./phone-field.comp.client`, `./complete-profile-form`→`./complete-profile-form.comp.client`, `./password-reset-form`→`./password-reset-form.comp.client`, `./unified-auth-card`→`./unified-auth-card.comp.client`. |
| `apps/web/src/modules/auth/password-reset-form.test.tsx` | `apps/web/src/modules/auth/password-reset-form.comp.client.test.tsx` | comp (test) | — | Import `./password-reset-form`→`./password-reset-form.comp.client`. |
| `apps/web/src/modules/auth/password-reset-form.tsx` | `apps/web/src/modules/auth/password-reset-form.comp.client.tsx` | comp | PasswordResetForm (kept) | `"use client"`, 172 lines. Imports follow the map (`./_auth-destination`→`./_destination.util`, `./_auth-field`→`./field.comp.client`, `./_auth-submit-button`→`./submit-button.comp.client`, `./_otp-length`→`./_otp-length.constants`, `./_otp-slots`→`./_otp-slots.comp`, `./_phone-field`→`./phone-field.comp.client`, `./_use-sign-in-completion`→`./_sign-in-completion.hook.client`). |
| `apps/web/src/modules/auth/unified-auth-card.tsx` | `apps/web/src/modules/auth/unified-auth-card.comp.client.tsx` | comp | UnifiedAuthCard (kept) | `"use client"`. Imports follow the map. |
| `apps/web/src/modules/blog/_blog-empty-state.test.tsx` | `apps/web/src/modules/articles/_empty-state.comp.test.tsx` | comp (test) | — | Import `./_blog-empty-state`→`./_empty-state.comp`. |
| `apps/web/src/modules/blog/_blog-empty-state.tsx` | `apps/web/src/modules/articles/_empty-state.comp.tsx` | comp | BlogEmptyState, BlogEmptyStateProps (kept) | `blog-` prefix dropped with the folder. Symbols keep `Blog`: renaming to `Article*` needs no outside edit but buys nothing (`ArticleCard` also exists as a local type). |
| `apps/web/src/modules/blog/_blog-filters.test.tsx` | `apps/web/src/modules/articles/_filters.comp.test.tsx` | comp (test) | — | Import `./_blog-filters`→`./_filters.comp`. |
| `apps/web/src/modules/blog/_blog-filters.tsx` | `apps/web/src/modules/articles/_filters.comp.tsx` | comp | BlogFilters, BlogFiltersProps (kept) | No directive. |
| `apps/web/src/modules/blog/_blog-search-params.test.ts` | `apps/web/src/modules/articles/_search-params.util.test.ts` | util (test) | — | Import `./_blog-search-params`→`./_search-params.util`. |
| `apps/web/src/modules/blog/_blog-search-params.ts` | `apps/web/src/modules/articles/_search-params.util.ts` | util | readBlogSearchParams, BlogSearchParams (kept) | Pure parser. |
| `apps/web/src/modules/blog/blog-card.tsx` | `apps/web/src/modules/articles/card.comp.tsx` | comp | BlogCard (kept) | Door `index.ts` re-exports it; `modules/landing/_articles.tsx` imports it via `@/modules/blog` (becomes `@/modules/articles`). Local type `ArticleCard` in the file blocks the `ArticleCard` symbol, so `BlogCard` stays. |
| `apps/web/src/modules/blog/blog-index-page.tsx` | `apps/web/src/modules/articles/list.page.server.tsx` | page | BlogIndexPage (kept) | Imports `@/modules/content/server`, so server-only: `.server`. Exported only from `server.ts`. Imports follow the map (`./_blog-*`→`./_empty-state.comp`, `./_filters.comp`, `./_search-params.util`; `./blog-card`→`./card.comp`). `index` is avoided as a `<what>`: it would read like the door. |
| `apps/web/src/modules/blog/blog-post-page.tsx` | `apps/web/src/modules/articles/post.page.server.tsx` | page | BlogPostPage (kept) | Imports `@/modules/content/server` and `@/modules/shop/server`; the second specifier becomes `@/modules/catalog/server` with the D4 rename of `shop`. |
| `apps/web/src/modules/blog/index.ts` | `apps/web/src/modules/articles/index.ts` | door | — | Door; path moves with the folder. Edit: `./blog-card`→`./card.comp`. |
| `apps/web/src/modules/blog/server.ts` | `apps/web/src/modules/articles/server.ts` | door | — | Door; path moves with the folder. Keeps `import "server-only"`. Edit: `./blog-index-page`→`./list.page.server`, `./blog-post-page`→`./post.page.server`. |
| `apps/web/src/modules/cart/_cart-discount.test.ts` | `apps/web/src/modules/carts/_discount.service.test.ts` | service (test) | — | Imports follow the map and the symbol renames below. |
| `apps/web/src/modules/cart/_cart-discount.ts` | `apps/web/src/modules/carts/_discount.service.ts` | service | discountFromQuote → cartDiscountFromQuote; discountFromError → cartDiscountFromError; currentDiscount → currentCartDiscount; requestDiscount → requestCartDiscount; DiscountRequestDeps → CartDiscountRequestDeps; CartQuote, CartDiscount, cartQuoteKey (kept) | Use-case logic with injected deps: `service`. The renamed names would not say "cart" without their path (NM-05); `checkout` also has discounts. Importers: `cart-order-summary.tsx` (`CartDiscount` type) and the test. |
| `apps/web/src/modules/cart/_cart-drawer-state.tsx` | `apps/web/src/modules/carts/_drawer-state.hook.client.ts` | hook | useCartDrawerState (kept) | `"use client"`. No JSX, so the extension drops to `.ts`. |
| `apps/web/src/modules/cart/_cart-focus-return.test.ts` | `apps/web/src/modules/carts/focus-return.util.test.ts` | util (test) | — | Import `./_cart-focus-return`→`./focus-return.util`. Renamed with its file (R-P2-2). |
| `apps/web/src/modules/cart/_cart-focus-return.ts` | `apps/web/src/modules/carts/focus-return.util.ts` | util | cartFocusReturnAttribute, CartFocusReturnRole, cartFocusReturnProps, resolveCartFocusReturn (kept) | Door re-exports `cartFocusReturnProps`; used by `shared/layout/_header-client.tsx`, `modules/shop/_product-actions.tsx`, `_mobile-purchase-bar.tsx` via `@/modules/cart` (→ `@/modules/carts`). R-P2-2: `_` dropped because a door re-exports this file. |
| `apps/web/src/modules/cart/_cart-load-error.test.tsx` | `apps/web/src/modules/carts/_load-error.comp.test.tsx` | comp (test) | — | Import `./_cart-load-error`→`./_load-error.comp`. |
| `apps/web/src/modules/cart/_cart-load-error.tsx` | `apps/web/src/modules/carts/_load-error.comp.tsx` | comp | CartLoadError, CartLoadErrorProps (kept) | No directive. |
| `apps/web/src/modules/cart/_cart-mutations.test.ts` | `apps/web/src/modules/carts/_mutations.service.test.ts` | service (test) | — | Imports follow the map and the symbol renames (`createLineQueue`→`createCartLineQueue`). |
| `apps/web/src/modules/cart/_cart-mutations.ts` | `apps/web/src/modules/carts/_mutations.service.ts` | service | AddItemInput → CartAddItemInput; CartOutcome, CartMutationDeps, createCartMutations, CartMutations (kept) | `createCartMutations` is the use case. `CartOutcome` is used outside the module through the door, so it keeps its name. Type import `LineQueue`→`CartLineQueue` from `./_sync.service`. |
| `apps/web/src/modules/cart/_cart-row-errors.test.ts` | `apps/web/src/modules/carts/_row-errors.hook.test.ts` | hook (test) | — | Tests `rowErrorsAfter` (pure part of the file). Imports follow the renames. |
| `apps/web/src/modules/cart/_cart-row-errors.ts` | `apps/web/src/modules/carts/_row-errors.hook.ts` | hook | rowErrorsAfter → cartRowErrorsAfter; CartRowErrors, useCartRowErrors (kept) | Holds a pure reducer plus the hook; the hook is the reason the file exists, so `hook`. No directive, so no `.client` (its callers `cart-drawer` and `cart-page` are client files). |
| `apps/web/src/modules/cart/_cart-state.test.ts` | `apps/web/src/modules/carts/_state.service.test.ts` | service (test) | — | Imports follow the renames (`itemCount`→`cartItemCount`, `pendingVariantIds`→`cartPendingVariantIds`). |
| `apps/web/src/modules/cart/_cart-state.ts` | `apps/web/src/modules/carts/_state.service.ts` | service | VariantId → CartVariantId; itemCount → cartItemCount; quantityOf → cartQuantityOf; pendingVariantIds → cartPendingVariantIds; CartData, CartItemData, CartItemId, CartStatus, CartState, CartAction, initialCartState, cartReducer, visibleCart (kept) | Reducer, selectors and their types; domain logic, so `service` (judgment: the closed table has no `reducer` role). `CartData`/`CartItemData` are consumed outside through the door, so they keep their names. `VariantId`/`itemCount`/`quantityOf` carry no context. |
| `apps/web/src/modules/cart/_cart-sync.test.ts` | `apps/web/src/modules/carts/_sync.service.test.ts` | service (test) | — | Imports follow the renames. |
| `apps/web/src/modules/cart/_cart-sync.ts` | `apps/web/src/modules/carts/_sync.service.ts` | service | LineResult → CartLineResult; LineQueue → CartLineQueue; createLineQueue → createCartLineQueue | Per-line request queue; no React. |
| `apps/web/src/modules/cart/_cart-view.test.ts` | `apps/web/src/modules/carts/_view.util.test.ts` | util (test) | — | Import `./_cart-view`→`./_view.util`. |
| `apps/web/src/modules/cart/_cart-view.ts` | `apps/web/src/modules/carts/_view.util.ts` | util | CartView, cartView (kept) | Pure selector with `match`. |
| `apps/web/src/modules/cart/cart-clear-dialog.tsx` | `apps/web/src/modules/carts/clear-dialog.comp.client.tsx` | comp | CartClearDialog, CartClearDialogProps (kept) | `"use client"`. |
| `apps/web/src/modules/cart/cart-drawer.tsx` | `apps/web/src/modules/carts/drawer.comp.client.tsx` | comp | CartDrawer (kept) | `"use client"`, 270 lines: see Splits. Door re-exports it; `shared/layout/storefront-providers.tsx` mounts it. Imports follow the map. |
| `apps/web/src/modules/cart/cart-empty-state.test.tsx` | `apps/web/src/modules/carts/empty-state.comp.test.tsx` | comp (test) | — | Import `./cart-empty-state`→`./empty-state.comp`. |
| `apps/web/src/modules/cart/cart-empty-state.tsx` | `apps/web/src/modules/carts/empty-state.comp.tsx` | comp | CartEmptyState, CartEmptyStateProps (kept) | No directive. |
| `apps/web/src/modules/cart/cart-item-row.test.tsx` | `apps/web/src/modules/carts/item-row.comp.client.test.tsx` | comp (test) | — | Imports follow the map (`./_cart-state`→`./_state.service`, `./cart-item-row`→`./item-row.comp.client`). |
| `apps/web/src/modules/cart/cart-item-row.tsx` | `apps/web/src/modules/carts/item-row.comp.client.tsx` | comp | CartItemRow, CartItemRowProps (kept) | `"use client"`. Imports `CartItemData` from `./cart-provider` (→ `./cart.provider.client`, which keeps the type re-export). |
| `apps/web/src/modules/cart/cart-order-summary.test.tsx` | `apps/web/src/modules/carts/order-summary.comp.client.test.tsx` | comp (test) | — | Import `./cart-order-summary`→`./order-summary.comp.client`. |
| `apps/web/src/modules/cart/cart-order-summary.tsx` | `apps/web/src/modules/carts/order-summary.comp.client.tsx` | comp | CartOrderSummary, CartOrderSummaryProps (kept) | `"use client"`. Imports `CartDiscount` from `./_cart-discount`→`./_discount.service`. |
| `apps/web/src/modules/cart/cart-page.tsx` | `apps/web/src/modules/carts/cart.page.client.tsx` | page | CartPage, CartPageProps (kept) | `"use client"`, 233 lines. Mount `app/(storefront)/cart/page.tsx` imports `CartPage` via the door. `<what>` is the singular of the folder, as in the doctrine example `carts/cart.provider.tsx`. |
| `apps/web/src/modules/cart/cart-provider.tsx` | `apps/web/src/modules/carts/cart.provider.client.tsx` | provider | CartProvider, CartProviderProps, useCart, useCartSeed (kept); re-exported types `AddItemInput` → `CartAddItemInput`, `VariantId` → `CartVariantId` | `"use client"`, 290 lines: see Splits (server-sync hook moves out; ~224 lines left). Keeps its two `export type { … }` re-export lines (importers `cart-item-row`, `cart-seed` and the door rely on them), now exporting `CartAddItemInput` and `CartVariantId` (`CartData`, `CartItemData`, `CartItemId` keep their names). Imports follow the map. |
| `apps/web/src/modules/cart/cart-seed.tsx` | `apps/web/src/modules/carts/seed.comp.client.tsx` | comp | CartSeed, CartSeedProps (kept) | `"use client"`. Imports `useCartSeed` and `CartData` from `./cart-provider`→`./cart.provider.client`. |
| `apps/web/src/modules/cart/index.ts` | `apps/web/src/modules/carts/index.ts` | door | — | Door; path moves with the folder. Edit: `./_cart-focus-return`→`./focus-return.util`, `./cart-drawer`→`./drawer.comp.client`, `./cart-page`→`./cart.page.client`, `./cart-provider`→`./cart.provider.client` (both lines), `./cart-seed`→`./seed.comp.client`. |
| `apps/web/src/modules/checkout/_checkout-address-options.tsx` | `apps/web/src/modules/checkout/_address-options.comp.client.tsx` | comp | CheckoutAddressOptions, CheckoutAddressOptionsProps (kept) | `"use client"`. Import `./_checkout-state`→`./_state.service`. |
| `apps/web/src/modules/checkout/_checkout-options.test.tsx` | `apps/web/src/modules/checkout/_address-options.comp.client.test.tsx` | comp (test) | — | Tests two subjects (address tiles and shipping tiles); see Unclear role. Imports `@/shared/testing/radio-inputs` (shared mapper). |
| `apps/web/src/modules/checkout/_checkout-preview-failure.test.ts` | `apps/web/src/modules/checkout/_preview-failure.util.test.ts` | util (test) | — | Import `./_checkout-preview-failure`→`./_preview-failure.util`. |
| `apps/web/src/modules/checkout/_checkout-preview-failure.ts` | `apps/web/src/modules/checkout/_preview-failure.util.ts` | util | PreviewFailure, previewFailure (kept) | Generic-sounding and close to `CheckoutPreviewFailure` in `_state.service.ts` (different shape). Kept to avoid churn; conductor may want `CheckoutFailureNotice`/`toCheckoutFailureNotice`. |
| `apps/web/src/modules/checkout/_checkout-shipping-options.test.tsx` | `apps/web/src/modules/checkout/_shipping-options.comp.client.test.tsx` | comp (test) | — | Import `./_checkout-shipping-options`→`./_shipping-options.comp.client`. |
| `apps/web/src/modules/checkout/_checkout-shipping-options.tsx` | `apps/web/src/modules/checkout/_shipping-options.comp.client.tsx` | comp | CheckoutShippingOptions, CheckoutShippingOptionsProps (kept) | `"use client"`. |
| `apps/web/src/modules/checkout/_checkout-state.test.ts` | `apps/web/src/modules/checkout/_state.service.test.ts` | service (test) | — | Import `./_checkout-state`→`./_state.service`. |
| `apps/web/src/modules/checkout/_checkout-state.ts` | `apps/web/src/modules/checkout/_state.service.ts` | service | CheckoutAddress, CheckoutCart, CheckoutPreview, CheckoutPreviewFailure, CheckoutState, CheckoutClient, checkoutStateFrom, resolveCheckoutState (kept) | Use-case logic with an injected client: `service`. Importers: `checkout.server.ts` (→ `preview.service.server.ts`), panel, option tiles, test. |
| `apps/web/src/modules/checkout/_legal-consent.test.ts` | `apps/web/src/modules/checkout/_legal-consent.util.test.ts` | util (test) | — | Import `./_legal-consent`→`./_legal-consent.util`. |
| `apps/web/src/modules/checkout/_legal-consent.ts` | `apps/web/src/modules/checkout/_legal-consent.util.ts` | util | LegalConsentLinks, legalConsentLinks (kept) | Imports `@/modules/content/client` (door, unchanged). The split adds `_legal-consent.comp.tsx` beside it: same `<what>`, different role. |
| `apps/web/src/modules/checkout/_payment-result.test.ts` | `apps/web/src/modules/checkout/payment-result.util.test.ts` | util (test) | — | Import `./_payment-result`→`./payment-result.util`. Renamed with its file (R-P2-2). |
| `apps/web/src/modules/checkout/_payment-result.ts` | `apps/web/src/modules/checkout/payment-result.util.ts` | util | PaymentResultQuery, PaymentResultCopy, readPaymentResult, paymentResultCopy (kept) | Door re-exports two functions for `app/(storefront)/payment/result/page.tsx`. R-P2-2: `_` dropped because a door re-exports this file. |
| `apps/web/src/modules/checkout/checkout-panel.test.tsx` | `apps/web/src/modules/checkout/panel.comp.client.test.tsx` | comp (test) | — | Imports follow the map (`./_checkout-state`→`./_state.service`, `./checkout-panel`→`./panel.comp.client`). Imports `@/shared/testing/radio-inputs` (shared mapper). |
| `apps/web/src/modules/checkout/checkout-panel.tsx` | `apps/web/src/modules/checkout/panel.comp.client.tsx` | comp | CheckoutPanel (kept) | `"use client"`, 535 lines: see Splits. Door re-exports it; mount `app/(storefront)/checkout/page.tsx` imports it. |
| `apps/web/src/modules/checkout/checkout.server.ts` | `apps/web/src/modules/checkout/preview.service.server.ts` | service | loadCheckoutPreview (kept) | `import "server-only"`. Loads the preview for the page; `<what>` named after the use case because `checkout` repeats the folder. Import `./_checkout-state`→`./_state.service`. |
| `apps/web/src/modules/checkout/index.ts` | — | door | — | Door stays. Edit: `./_payment-result`→`./payment-result.util`, `./checkout-panel`→`./panel.comp.client`. |
| `apps/web/src/modules/checkout/server.ts` | — | door | — | Door stays. Edit: `./checkout.server`→`./preview.service.server`. |
| `apps/web/src/modules/content/_site-chrome-fallback.ts` | `apps/web/src/modules/content/site-chrome-fallback.constants.ts` | constants | fallbackSiteChrome (kept) | Constant object. Imported by `cms-reads.service.server.ts` and re-exported by `server.ts`. R-P2-2: `_` dropped because a door re-exports this file. |
| `apps/web/src/modules/content/about-page.test.tsx` | `apps/web/src/modules/content/about.page.server.test.tsx` | page (test) | — | Stale strings to change: line 22 `mock.module("./content.server", …)` → `"./cms-reads.service.server"` (a stale string mocks nothing) and line 36 `await import("./about-page")` → `await import("./about.page.server")`. Also mocks `server-only` and `next/server`. |
| `apps/web/src/modules/content/about-page.tsx` | `apps/web/src/modules/content/about.page.server.tsx` | page | AboutPage (kept) | Imports `./content.server` and calls `connection()`, so server-only: `.server`. It then leaves the client-safe `index.ts` and is re-exported from `server.ts`; R-P2-15: the Phase 5 content lane also edits `apps/web/src/app/(storefront)/about-us/page.tsx:11`, `@/modules/content`→`@/modules/content/server` (specifier only; Task 6.1 rewrites the mount later). Import `./content.server`→`./cms-reads.service.server`. |
| `apps/web/src/modules/content/client.ts` | — | door | — | Door stays. Edit: `./content-types`→`./site-chrome.types`, `./legal-page-path`→`./legal-page-path.util`. |
| `apps/web/src/modules/content/content-page.tsx` | `apps/web/src/modules/content/document.page.tsx` | page | ContentPage (kept) | Pure render, no server import; stays in `index.ts`. Used by the `[slug]` mount and by `legal-route.page.server.tsx`. R-P2-3: `<what>` `content` would equal the folder, so it is `document`. |
| `apps/web/src/modules/content/content-types.ts` | `apps/web/src/modules/content/site-chrome.types.ts` | types | SiteChrome, LegalLink, LegalPageKey (kept) | Types only (the `cms` import is type-only, so no `.server`). Importers: `site-chrome-fallback.constants`, `cms-reads.service.server`, `legal-page-path.util`, `legal-route.page.server`, `trust-badges.comp`, `client.ts`. R-P2-3: `<what>` named after what it types (`site-chrome`), not the folder. |
| `apps/web/src/modules/content/content.server.test.ts` | `apps/web/src/modules/content/cms-reads.service.server.test.ts` | service (test) | — | Stale strings to change: line 53 `"./content.server.ts?isolated"` → `"./cms-reads.service.server.ts?isolated"` and line 54 `typeof import("./content.server")` → `typeof import("./cms-reads.service.server")`. Also mocks `server-only`, `next/cache`, `@/shared/lib/logging`, `@/shared/lib/cms.server` (shared mapper). |
| `apps/web/src/modules/content/content.server.ts` | `apps/web/src/modules/content/cms-reads.service.server.ts` | service | getLandingData, getSiteChrome, getLegalPage, getContentPage, getArticle, getArticles, getArticleCategories, SiteChrome (re-export) (kept) | 161 lines. `import "server-only"`, `"use cache"` reads. Role `service` (CMS read use cases); the file had no role. Outside mock to update: `shared/lib/seo.server.test.ts:158` `mock.module("@/modules/content/content.server", …)` → `"@/modules/content/cms-reads.service.server"`. Hold the `"use cache"` directives and cache tags byte-identical. R-P2-3: `<what>` `cms-reads` (it reads CMS data), not the folder name. |
| `apps/web/src/modules/content/index.ts` | — | door | — | Door stays. Edit: drop `AboutPage` (moves to `server.ts`); `./content-page`→`./document.page`, `./portfolio-page`→`./portfolio.page`, `./trust-badges`→`./trust-badges.comp`. |
| `apps/web/src/modules/content/legal-page-path.test.ts` | `apps/web/src/modules/content/legal-page-path.util.test.ts` | util (test) | — | Import `./legal-page-path`→`./legal-page-path.util`. |
| `apps/web/src/modules/content/legal-page-path.ts` | `apps/web/src/modules/content/legal-page-path.util.ts` | util | legalPagePath (kept) | Client-safe; exported by `client.ts`. |
| `apps/web/src/modules/content/legal-route.server.tsx` | `apps/web/src/modules/content/legal-route.page.server.tsx` | page | createLegalRoute (kept) | `import "server-only"`. Factory returning `{ generateMetadata, LegalRoute }` for the legal mounts: closest role is `page` (renders a page and its metadata). Imports follow the map. |
| `apps/web/src/modules/content/portfolio-page.test.tsx` | `apps/web/src/modules/content/portfolio.page.test.tsx` | page (test) | — | Import `./portfolio-page`→`./portfolio.page`. |
| `apps/web/src/modules/content/portfolio-page.tsx` | `apps/web/src/modules/content/portfolio.page.tsx` | page | PortfolioPage (kept) | No server import; stays in `index.ts`. Mount `app/(storefront)/portfolio/page.tsx` imports it via the door. |
| `apps/web/src/modules/content/server.ts` | — | door | — | Door stays. Edit: `./_site-chrome-fallback`→`./site-chrome-fallback.constants`, `./content.server`→`./cms-reads.service.server`, `./legal-route.server`→`./legal-route.page.server`; add `export { AboutPage } from "./about.page.server";`. |
| `apps/web/src/modules/content/trust-badges.test.ts` | `apps/web/src/modules/content/trust-badges.comp.test.ts` | comp (test) | — | Tests `trustBadgeLinks`; keeps `.ts`. Import `./trust-badges`→`./trust-badges.comp`. |
| `apps/web/src/modules/content/trust-badges.tsx` | `apps/web/src/modules/content/trust-badges.comp.tsx` | comp | TrustBadges, trustBadgeLinks (kept) | Used by `shared/layout/footer.tsx` via the door. |
| `apps/web/src/modules/custom-order/_customize.test.tsx` | `apps/web/src/modules/custom-orders/_customize.comp.client.test.tsx` | comp (test) | — | Imports follow the map and renames (`Customize`→`CustomOrderCustomize`, `FormState`→`CustomOrderFormState`, data symbols). Imports `@/shared/testing/radio-inputs` (shared mapper). |
| `apps/web/src/modules/custom-order/_customize.tsx` | `apps/web/src/modules/custom-orders/_customize.comp.client.tsx` | comp | Customize → CustomOrderCustomize | `"use client"`. `Customize` is generic. Imports `colors`, `demoOptions`, `materials`, `placements` from the renamed data file and the `is*` guards from `_form-values.util`. |
| `apps/web/src/modules/custom-order/_demo-slider.test.tsx` | `apps/web/src/modules/custom-orders/_demo-slider.comp.client.test.tsx` | comp (test) | — | Import follows the rename. |
| `apps/web/src/modules/custom-order/_demo-slider.tsx` | `apps/web/src/modules/custom-orders/_demo-slider.comp.client.tsx` | comp | DemoSlider → CustomOrderDemoSlider; DemoSliderProps → CustomOrderDemoSliderProps | `"use client"`. |
| `apps/web/src/modules/custom-order/_details.tsx` | `apps/web/src/modules/custom-orders/_details.comp.client.tsx` | comp | Details → CustomOrderDetails | `"use client"`. `Details` is generic. |
| `apps/web/src/modules/custom-order/_form-values.test.ts` | `apps/web/src/modules/custom-orders/_form-values.util.test.ts` | util (test) | — | Imports follow the renames. |
| `apps/web/src/modules/custom-order/_form-values.ts` | `apps/web/src/modules/custom-orders/_form-values.util.ts` | util | readQuantityField → readCustomOrderQuantityField; isMaterial → isCustomOrderMaterial; isColor → isCustomOrderColor; isPlacement → isCustomOrderPlacement | Pure guards and parser. Original names say nothing without the path. |
| `apps/web/src/modules/custom-order/_preview.test.tsx` | `apps/web/src/modules/custom-orders/_preview.comp.client.test.tsx` | comp (test) | — | Import follows the rename. |
| `apps/web/src/modules/custom-order/_preview.tsx` | `apps/web/src/modules/custom-orders/_preview.comp.client.tsx` | comp | Preview → CustomOrderPreview | `"use client"`. `Preview` is generic. |
| `apps/web/src/modules/custom-order/_review.tsx` | `apps/web/src/modules/custom-orders/_review.comp.client.tsx` | comp | Review → CustomOrderReview | `"use client"`. Clash: `modules/reviews/_review-types.ts` exports `Review`. The rename resolves it. |
| `apps/web/src/modules/custom-order/_stage-actions.test.tsx` | `apps/web/src/modules/custom-orders/_stage-actions.comp.client.test.tsx` | comp (test) | — | Import follows the rename. |
| `apps/web/src/modules/custom-order/_stage-actions.tsx` | `apps/web/src/modules/custom-orders/_stage-actions.comp.client.tsx` | comp | StageActions → CustomOrderStageActions | `"use client"`. |
| `apps/web/src/modules/custom-order/_start.tsx` | `apps/web/src/modules/custom-orders/_start.comp.client.tsx` | comp | Start → CustomOrderStart | `"use client"`. `Start` is generic. |
| `apps/web/src/modules/custom-order/_types.ts` | `apps/web/src/modules/custom-orders/_form.types.ts` | types | FormState → CustomOrderFormState; FieldSetter → CustomOrderFieldSetter | Types only. Both names are generic. |
| `apps/web/src/modules/custom-order/custom-order-data.ts` | `apps/web/src/modules/custom-orders/studio.constants.ts` | constants | models → customOrderModels; templates → customOrderTemplates; materials → customOrderMaterials; colors → customOrderColors; placements → customOrderPlacements; demoOptions → customOrderDemoOptions; StudioStage, LogoPlacement (kept) | Constants plus their two union types: role `constants`. Importers: `_customize`, `_form-values`, `_start`, `_stage-actions`, `_types`, `demo.page.client`, tests. Value-level names `models`/`colors` etc. are generic. |
| `apps/web/src/modules/custom-order/custom-order-demo.test.tsx` | `apps/web/src/modules/custom-orders/demo.page.client.test.tsx` | page (test) | — | Import `./custom-order-demo`→`./demo.page.client`. |
| `apps/web/src/modules/custom-order/custom-order-demo.tsx` | `apps/web/src/modules/custom-orders/demo.page.client.tsx` | page | CustomOrderDemo (kept) | `"use client"`, 271 lines: see Splits. Renders the whole demo page, so `page`. Mount `app/(storefront)/custom-order/demo/page.tsx` imports it via the door. |
| `apps/web/src/modules/custom-order/index.ts` | `apps/web/src/modules/custom-orders/index.ts` | door | — | Door; path moves with the folder. Edit: `./custom-order-demo`→`./demo.page.client`. |

## Module and folder renames

| old dir | new dir | basis |
| --- | --- | --- |
| `apps/web/src/modules/blog` | `apps/web/src/modules/articles` | D4 |
| `apps/web/src/modules/cart` | `apps/web/src/modules/carts` | D4 |
| `apps/web/src/modules/custom-order` | `apps/web/src/modules/custom-orders` | D4 |
| `apps/web/src/modules/auth`, `checkout`, `content` | unchanged | D4 keeps them |

Specifier changes that follow: `@/modules/blog`, `@/modules/blog/server` → `@/modules/articles`, `@/modules/articles/server`; `@/modules/cart` → `@/modules/carts`; `@/modules/custom-order` → `@/modules/custom-orders`. URL segments (`/blogs`, `/cart`, `/custom-order/demo`) and the overlay id string `"cart-drawer"` do not change. This scope has no `seed/` or `scripts/` folder (D5 does not apply).

## Unclear role

D7 is the user's call at the gate. Nothing below needs a role outside the closed table; these are the fits that are arguable.

| path | why no role fits cleanly | proposed role and path |
| --- | --- | --- |
| `apps/web/src/modules/auth/_use-sign-in-completion.tsx` | The `hook` role lists ext `ts`, but this hook returns a JSX element (`skippedCartNotice`). `doctrine.mjs names` accepts `.hook.client.tsx`. | `hook`, `apps/web/src/modules/auth/_sign-in-completion.hook.client.tsx`. Moving the JSX into its two callers would change the file to `.ts` but touches behavior; not proposed. |
| `apps/web/src/modules/auth/_auth-card.test.tsx` | A test for five subjects (`AuthShell`, `PhoneField`, `AuthSubmitButton`, `OtpForm`, `PasswordForm`). No sibling file is named `_auth-card`, and ST-10 wants the test to repeat its subject's name. | `apps/web/src/modules/auth/_password-form.comp.client.test.tsx` (largest share of the cases). Alternative: split it by subject in Phase 5 (adds files and test rows). |
| `apps/web/src/modules/checkout/_checkout-options.test.tsx` | Tests two subjects (`CheckoutAddressOptions`, `CheckoutShippingOptions`). Shipping tiles also have their own `_checkout-shipping-options.test.tsx`. | `apps/web/src/modules/checkout/_address-options.comp.client.test.tsx`. Alternative: move the two shipping cases into the shipping test and keep the file for addresses only. |
| `apps/web/src/modules/cart/_cart-state.ts` | Reducer, selectors and state types. The table has no `reducer` role. | `service`, `apps/web/src/modules/carts/_state.service.ts`. Alternative: `util`. |
| `apps/web/src/modules/content/legal-route.server.tsx` | A factory returning `{ generateMetadata, LegalRoute }` for a route mount; not a plain component. | `page`, `apps/web/src/modules/content/legal-route.page.server.tsx`. Alternative: `service`. |
| `apps/web/src/modules/content/content.server.ts` | CMS read loaders with `"use cache"`; no `loader` role. | `service`, `apps/web/src/modules/content/cms-reads.service.server.ts`. |

## Splits

Four non-test files are over 250 lines (`wc -l` on the current tree). Units are listed in CD-08 order (largest local unit first). A split file that is a hook gets `"use client"` and `.client`; prop-driven render units get neither. Leaf-directive choice (ST-08): a split unit gets "use client" and `.client` only if it owns state, effects, refs or browser APIs (the hook units). Prop-driven render units (`_payment-summary`, `_items-review`, `_legal-consent`, `_notice`, `_drawer-line`) hold no directive and no marker: their handlers arrive as props and the directive stays on the stateful owner (`panel.comp.client.tsx`, `drawer.comp.client.tsx`) that imports them. If the conductor prefers the directive on every leaf, add it and `.client` to those five names. Moves are verbatim: no logic, string or class changes. Line estimates are rough.

### `apps/web/src/modules/checkout/checkout-panel.tsx` — 535 lines → `apps/web/src/modules/checkout/panel.comp.client.tsx`

| unit (current lines) | new file | symbol |
| --- | --- | --- |
| 1. State, refs and handlers: `useState`/`useRef` block, `resetCheckoutIntent`, `applyCheckoutState`, `load`, `updatePreview`, `applyDiscount`, `pay`, `payRef`/`payOnce` (45-229, about 185 lines). Takes `initial`; returns the state values and handlers the JSX reads. This file is an estimated 235 to 245 lines (185 moved lines, about 25 of imports, about 25 for the signature and the returned object), so the lane must re-measure it with `wc -l`; if it exceeds 250, move `updatePreview` (about 50 lines) out first. Panel after: about 370. | `apps/web/src/modules/checkout/_panel-state.hook.client.ts` | `useCheckoutPanelState` |
| 2. Payment summary `<aside>` with the totals list, the discount form, messages, legal line and pay button (368-462, 95 lines). Props: `preview`, `selectedShippingMethod`, `previewPending`, `pending`, discount fields and handlers, `message`, `legalLinks`, `onPay`. Panel after: about 290. | `apps/web/src/modules/checkout/_payment-summary.comp.tsx` | `CheckoutPaymentSummary` |
| 3. Items review `<section>` (321-365, 45 lines). Prop: `cart`. Panel after: about 250. | `apps/web/src/modules/checkout/_items-review.comp.tsx` | `CheckoutItemsReview` |
| 4. `LegalConsent` with its `ConsentLink` (467-501, 35 lines); used by unit 2. Panel after: about 215. | `apps/web/src/modules/checkout/_legal-consent.comp.tsx` | `CheckoutLegalConsent` (local `ConsentLink` stays unexported) |
| 5. `CheckoutNotice` (503-535, 33 lines). Panel after: about 185. | `apps/web/src/modules/checkout/_notice.comp.tsx` | `CheckoutNotice` |

Apply all five: unit 3 alone leaves the file at the limit. `_legal-consent.comp.tsx` sits beside `_legal-consent.util.ts` (same `<what>`, different role). The old local `LegalConsent` name becomes `CheckoutLegalConsent` (NM-05).

### `apps/web/src/modules/cart/cart-provider.tsx` — 290 lines → `apps/web/src/modules/carts/cart.provider.client.tsx`

| unit (current lines) | new file | symbol |
| --- | --- | --- |
| 1. Server sync: `queueRef`, `send`, `lineQueue`, `loadCart`, `refreshCart`, the signed-out reset effect, `ensureReady`, `seed` (96-175, 80 lines). Takes `apply`, `stateRef`, `serverCartRef`; returns `{ ensureReady, lineQueue, refreshCart, seed }`. Provider after: about 225. | `apps/web/src/modules/carts/_server-sync.hook.client.ts` | `useCartServerSync` |
| 2. Only if the measure after unit 1 is still above 250: context group, `CartContextValue`, `CartContext`, `CartSeedContext`, `useCart`, `useCartSeed` (42-68 and 271-290, 47 lines). The door then re-exports `useCart` from this file. | `apps/web/src/modules/carts/_context.hook.client.ts` | `CartContextValue`, `CartContext`, `CartSeedContext`, `useCart`, `useCartSeed` |

`stateRef` and `serverCartRef` must stay the same ref objects created in the provider; the hook only receives them.

### `apps/web/src/modules/custom-order/custom-order-demo.tsx` — 271 lines → `apps/web/src/modules/custom-orders/demo.page.client.tsx`

| unit (current lines) | new file | symbol |
| --- | --- | --- |
| 1. Logo upload: `uploadRevision` ref, its unmount effect and `uploadLogo` (137-181, 45 lines). Takes `setError`, `setForm`; returns `uploadLogo`. Page after: about 232. | `apps/web/src/modules/custom-orders/_logo-upload.hook.client.ts` | `useCustomOrderLogoUpload` |
| 2. Only if the measure after unit 1 is above 250: `stages` and `initialForm` (27-51, 25 lines). | `apps/web/src/modules/custom-orders/_demo-form.constants.ts` | `customOrderStages`, `customOrderInitialForm` |

### `apps/web/src/modules/cart/cart-drawer.tsx` — 270 lines → `apps/web/src/modules/carts/drawer.comp.client.tsx`

| unit (current lines) | new file | symbol |
| --- | --- | --- |
| 1. One cart line: the `<li>` with thumbnail, title link, remove button, line total, quantity stepper, tier hint and row error, plus its `isItemPending`/`rowError` lookups (171-262, about 92 lines). Props: `item`, `isPending`, `rowError`, `onNavigate`, `onRemove`, `onQuantityChange`; the parent keeps `rows.track(...)`. The `key={String(item.id)}` on the `<li>` moves to the `<CartDrawerLine key={String(item.id)} …>` call site in the parent's `map`. Drawer after: about 190. | `apps/web/src/modules/carts/_drawer-line.comp.tsx` | `CartDrawerLine` |

## Default exports

None. `rg "export default"` over the six module folders returns no match. There are no `switch` statements in scope either.

## Mounts

None. This scope holds no `app/**` file. The mounts that consume these modules are listed in Import fan-out.

## Shared-file edits

| file | before | after |
| --- | --- | --- |
| `docs/architecture/NEXLOAD-SDK-ADOPTION.md:38` | `apps/web/src/modules/auth/_phone-field.tsx` | `apps/web/src/modules/auth/phone-field.comp.client.tsx` |
| `docs/architecture/PROJECT-KNOWLEDGE-BASE.md:44` | `apps/web/src/modules/auth/_phone-field.tsx` | `apps/web/src/modules/auth/phone-field.comp.client.tsx` |
| `docs/architecture/SERVICE-BOUNDARIES.md:61` | `apps/web/src/modules/custom-order/` | `apps/web/src/modules/custom-orders/` |
| `scripts/check-design-tokens.test.mjs` (many lines) | `"src/modules/cart/x.tsx"` | No edit needed: a synthetic fixture path, not a real file. Optional: `src/modules/carts/x.tsx`. |
| `apps/web/eslint.config.js:29-30` (comment) | `// ❌ import { X } from "@/modules/auth/unified-auth-card"` and `"@/modules/auth/_phone-field"` | `.../unified-auth-card.comp.client` and `"@/modules/auth/_otp-form.comp.client"`. `_phone-field` loses its `_` (R-P2-2), so the line that illustrates a private file names a file that stays private. Comment only; belongs to the web shared lane. |
| root `package.json`, root `AGENTS.md` | — | No reference to these files. |

## Import fan-out

All importers are inside `apps/web` (no other app imports them). They sit outside this lane's six folders; the owner of each file applies the edit. Exported symbol names used by these files do not change, only specifiers.

**A. D4 folder renames (door specifier changes).**

| file | old specifier | new specifier | phase owner |
| --- | --- | --- | --- |
| `apps/web/src/app/(storefront)/blogs/page.tsx:34` | `@/modules/blog/server` | `@/modules/articles/server` | Task 4.4 (D4 folder-specifier part) |
| `apps/web/src/app/(storefront)/blogs/[slug]/page.tsx:5` | `@/modules/blog/server` | `@/modules/articles/server` | Task 4.4 (D4 folder-specifier part) |
| `apps/web/src/modules/landing/_articles.tsx:4` | `@/modules/blog` | `@/modules/articles` | Task 4.4 (D4 folder-specifier part) |
| `apps/web/src/shared/lib/seo.server.test.ts:171` | `mock.module("@/modules/blog/server", …)` | `mock.module("@/modules/articles/server", …)` | Task 4.4 (D4 folder-specifier part) |
| `apps/web/src/app/(storefront)/cart/page.tsx:6` | `@/modules/cart` | `@/modules/carts` | Task 4.4 (D4 folder-specifier part) |
| `apps/web/src/shared/layout/_header-client.tsx:17` | `@/modules/cart` | `@/modules/carts` | Task 4.4 (D4 folder-specifier part) |
| `apps/web/src/shared/layout/header.tsx:6` | `@/modules/cart` | `@/modules/carts` | Task 4.4 (D4 folder-specifier part) |
| `apps/web/src/shared/layout/storefront-providers.tsx:8` | `@/modules/cart` | `@/modules/carts` | Task 4.4 (D4 folder-specifier part) |
| `apps/web/src/modules/shop/_product-actions.tsx:19` | `@/modules/cart` | `@/modules/carts` | Task 4.4 (D4 folder-specifier part) |
| `apps/web/src/modules/shop/product-purchase-panel.tsx:9` | `@/modules/cart` | `@/modules/carts` | Task 4.4 (D4 folder-specifier part) |
| `apps/web/src/modules/shop/_mobile-purchase-bar.tsx:6` | `@/modules/cart` | `@/modules/carts` | Task 4.4 (D4 folder-specifier part) |
| `apps/web/src/app/(storefront)/custom-order/demo/page.tsx:1` | `@/modules/custom-order` | `@/modules/custom-orders` | Task 4.4 (D4 folder-specifier part) |

**B. File renames and door moves (not D4).** Per R-P2-15, the Phase 5 lane that moves a symbol from `index.ts` to `server.ts` or renames a door-exported symbol also edits the `apps/web/src/app/**` import-specifier line (specifier only; Task 6.1 rewrites mounts later).

| file | old | new | phase owner |
| --- | --- | --- | --- |
| `apps/web/src/app/(storefront)/about-us/page.tsx:11` | `export { AboutPage as default } from "@/modules/content";` | `export { AboutPage as default } from "@/modules/content/server";` (`AboutPage` is `.server`, so it leaves `index.ts`) | Phase 5 content lane (R-P2-15) |

No other door-exported symbol is moved between doors or renamed in this scope, so no other `app/**` line is edited for symbols. The D4 `app/**` lines (blogs, cart, custom-order) are in table A, owned by Task 4.4.

**B2. `apps/web/src/shared/lib/seo.server.test.ts`.** Owners per web-shared.md seo test table (ruling R-P2-27: the Phase 5 lane that renames a file edits the seo test lines pointing at it; line 158 → Task 5.6).

**C. Imports from this scope into files other lanes move.** These lines in this scope must take the shared mapper's new specifier (find with `rg -n "@/shared/(config|testing)/" apps/web/src/modules/{auth,blog,cart,checkout,content,custom-order}`): `@/shared/config/labels` and `@/shared/config/site` (in `auth/_auth-shell.tsx`, `blog/blog-index-page.tsx`, `checkout/checkout-panel.tsx`, `content/_site-chrome-fallback.ts`, `content/about-page.tsx`, `content/content.server.ts`, `content/portfolio-page.tsx`, `custom-order/_preview.tsx`); `@/shared/testing/radio-inputs` (in `checkout/_checkout-options.test.tsx`, `checkout/checkout-panel.test.tsx`, `custom-order/_customize.test.tsx`). `@/modules/shop/server` in `blog/blog-post-page.tsx:8` becomes `@/modules/catalog/server` (D4). `@/shared/lib/*` and `@/shared/ui/*` specifiers (`api.client`, `format`, `overlay`, `form-controls` …) follow the shared lane's map when it renames them.

**D. No importer outside the listed files.** Doors `@/modules/auth`, `@/modules/checkout`, `@/modules/checkout/server`, `@/modules/content/server`, `@/modules/content/client` keep their specifiers and exported names (`rg` over `apps/web/src` shows every importer uses a door, except the mock at `seo.server.test.ts:158`).
