# Web modules B map (Task 2.5)

Scope: `apps/web/src/modules/{inquiries,landing,orders,profile,reviews,shop}`, 161 tracked files. D4 applies: `shop` becomes `catalog`, `profile` becomes `account`; `inquiries`, `landing`, `orders`, `reviews` keep their names.

Conventions applied to every row:

- Name pattern `[_]<what>.<role>[.server|.client][.test].<ext>`; `<what>` drops the folder name (`order-`, `review-`, `catalog-` prefixes) and the old role word.
- A file holding `"use client"` gets `.client` after the role (ST-08). A file gets `.server` when it imports server-only code: a `server-only` import, a `*/server` door, a `.server` file, `next/server` or `next/headers` (R-P2-14); a type-only import (`import type`) does not count. A page or component with `.server` is exported only from its module's `server.ts` door, never from `index.ts`. Files with none of these get no marker.
- The leading `_` (module-private) is kept where it exists and is not added where it is absent, with one exception (R-P2-2, ST-05): a `_` file that a door (`index.ts`, `server.ts`, `client.ts`) re-exports drops its `_` prefix, together with its test. Affected: `route.util` (orders), `surface.comp`, `async-state.comp`, `status-chip.comp`, `confirm-action-dialog.comp.client`, `address-form-dialog.comp.client`, `address.schema`, `profile.types` (account). No door row targets a `./_` file.
- Tests repeat the full name of the file they test, then `.test`. In the `role` column a test row reads `<role>.test`.
- Doors (`index.ts`, `server.ts`, `client.ts`) keep their names. In `catalog` and `account` they move with the folder; their re-export lines follow the renames in the `notes` column.
- Exported symbols stay unchanged unless the column says otherwise. Renamed symbols: `StatusChip` → `AccountStatusChip`, `Address` → `AccountAddress`, `Overview` → `ProfileOverviewData`, `Review` → `ReviewItem`, plus the four hat runtime exports. None of them is imported outside this scope.
- Symbols that carry the old module words (`ShopPage`, `ShopError`, `ShopPageSkeleton`, `ProfileShell`, `ProfileOverview`, `ProfileNameForm`) are kept: the mounts under `app/` import them, and the URLs `/shop` and `/profile` do not change.
- `<what>` never repeats the folder: no new name equals the folder name or its singular (`landing`, `order`, `review`, `catalog`, ...) or starts with it.
- Generic exported names that are unique in apps/web today and kept: `ConfirmActionDialog`, `ConfirmActionDialogProps`, `ChipLink`, `OutOfStock`, `RelatedProducts`, `OrderStatus`, `OrderPage`, `ReviewPage`.
- Import specifiers inside moved files change with the renames (listed per row); every `@/shared/...` import is outside this map and follows the web shared map; imports of shared code go through the `@/shared/ui` and `@/shared/lib` doors, because deep `@/shared/*` imports will be lint-blocked.

## Moves

| current path | new path | role | exported symbols old → new | notes |
| --- | --- | --- | --- | --- |
| `apps/web/src/modules/inquiries/_contact-subject.ts` | `apps/web/src/modules/inquiries/_contact-subject.util.ts` | util | — | private; pure |
| `apps/web/src/modules/inquiries/_contact-subject.test.ts` | `apps/web/src/modules/inquiries/_contact-subject.util.test.ts` | util.test | — | import `./_contact-subject` -> `./_contact-subject.util` |
| `apps/web/src/modules/inquiries/contact-form.tsx` | `apps/web/src/modules/inquiries/contact-form.comp.client.tsx` | comp | — | `"use client"`; imported by `contact-page.tsx` |
| `apps/web/src/modules/inquiries/contact-form.test.tsx` | `apps/web/src/modules/inquiries/contact-form.comp.client.test.tsx` | comp.test | — | import `./contact-form` -> `./contact-form.comp.client` |
| `apps/web/src/modules/inquiries/contact-page.tsx` | `apps/web/src/modules/inquiries/contact.page.server.tsx` | page | — | async server component; imports `getLandingData` from `@/modules/content/server`, so `.server` (R-P2-14); leaves `index.ts` and is re-exported only by the new `server.ts` door; imports `./_contact-subject.util`, `./contact-form.comp.client`. Mount `app/(storefront)/contact/page.tsx:11` follows (see the fan-out section) |
| `apps/web/src/modules/inquiries/cooperation-page.tsx` | `apps/web/src/modules/inquiries/cooperation.page.tsx` | page | — | re-exported by `index.ts`; imports `./supplier-form.comp.client` |
| `apps/web/src/modules/inquiries/cooperation-page.test.tsx` | `apps/web/src/modules/inquiries/cooperation.page.test.tsx` | page.test | — | import `./cooperation-page` -> `./cooperation.page` |
| `apps/web/src/modules/inquiries/index.ts` | — | door | — | door stays; drops `ContactPage` (moves to the new `server.ts`); the remaining line is `export { CooperationPage } from "./cooperation.page";` |
| (new) | `apps/web/src/modules/inquiries/server.ts` | door | `ContactPage` (moved from `index.ts`, name unchanged) | new door, created by the lane that owns `inquiries`; content: `import "server-only";` then `export { ContactPage } from "./contact.page.server";`. Not a tracked file today, so it is not counted in the 161 `## Moves` rows |
| `apps/web/src/modules/inquiries/supplier-form.tsx` | `apps/web/src/modules/inquiries/supplier-form.comp.client.tsx` | comp | — | `"use client"`; imported by `cooperation-page.tsx` |
| `apps/web/src/modules/landing/_about.tsx` | `apps/web/src/modules/landing/_about.comp.tsx` | comp | — | private |
| `apps/web/src/modules/landing/_about.test.tsx` | `apps/web/src/modules/landing/_about.comp.test.tsx` | comp.test | — | import `./_about` -> `./_about.comp` |
| `apps/web/src/modules/landing/_articles-carousel.tsx` | `apps/web/src/modules/landing/_articles-carousel.comp.client.tsx` | comp | — | `"use client"`; imports `./_bleed-carousel.comp.client` |
| `apps/web/src/modules/landing/_articles.tsx` | `apps/web/src/modules/landing/_articles.comp.tsx` | comp | — | imports `./_data.types`, `./_articles-carousel.comp.client`; imports `BlogCard` from `@/modules/blog` -> `@/modules/articles` (D4, web modules A; the symbol follows the web modules A map) |
| `apps/web/src/modules/landing/_bleed-carousel.tsx` | `apps/web/src/modules/landing/_bleed-carousel.comp.client.tsx` | comp | — | `"use client"`; also exports type `BleedCarouselProps` (unchanged) |
| `apps/web/src/modules/landing/_brands.tsx` | `apps/web/src/modules/landing/_brands.comp.tsx` | comp | — | private |
| `apps/web/src/modules/landing/_brands.test.tsx` | `apps/web/src/modules/landing/_brands.comp.test.tsx` | comp.test | — | import `./_brands` -> `./_brands.comp` |
| `apps/web/src/modules/landing/_categories.tsx` | `apps/web/src/modules/landing/_categories.comp.tsx` | comp | — | imports `./_data.types` |
| `apps/web/src/modules/landing/_faq-category-filter.tsx` | `apps/web/src/modules/landing/_faq-category-filter.comp.client.tsx` | comp | — | `"use client"`; also exports type `FaqCategoryFilterProps` (unchanged) |
| `apps/web/src/modules/landing/_faq-category-filter.test.tsx` | `apps/web/src/modules/landing/_faq-category-filter.comp.client.test.tsx` | comp.test | — | import `./_faq-category-filter` -> `./_faq-category-filter.comp.client` |
| `apps/web/src/modules/landing/_faq-hub.tsx` | `apps/web/src/modules/landing/_faq-hub.comp.client.tsx` | comp | — | `"use client"`; also exports type `FaqHubProps` (unchanged); imports `./_data.types`, `./_faq-category-filter.comp.client` |
| `apps/web/src/modules/landing/_faq.tsx` | `apps/web/src/modules/landing/_faq.comp.tsx` | comp | — | also exports type `FaqSectionProps` (unchanged); imports `./_data.types`, `./_faq-hub.comp.client` |
| `apps/web/src/modules/landing/_hat-scroll-sequence-runtime.ts` | `apps/web/src/modules/landing/_hat-scroll-sequence.util.ts` | util | `FRAME_COUNT` → `hatFrameCount`, `LAST_FRAME` → `hatLastFrameIndex`, `PreloadProgressCallback` → `HatPreloadProgressCallback`, `preloadAllFrames` → `preloadHatFrames` (these four move to `_hat-frame-preload.util.ts`); `createHatScrollSequence` stays | 619 lines: SPLIT, see `## Splits`; D7 candidate (imperative DOM runtime, not pure): see `## Unclear role`. Runtime and component have different roles, so the names `_hat-scroll-sequence.util.ts` and `_hat-scroll-sequence.comp.client.tsx` do not collide |
| `apps/web/src/modules/landing/_hat-scroll-sequence.tsx` | `apps/web/src/modules/landing/_hat-scroll-sequence.comp.client.tsx` | comp | — | `"use client"`; imports `createHatScrollSequence` from `./_hat-scroll-sequence.util` and `preloadHatFrames` from `./_hat-frame-preload.util` |
| `apps/web/src/modules/landing/_hero-artwork.tsx` | `apps/web/src/modules/landing/_hero-artwork.comp.tsx` | comp | — | private |
| `apps/web/src/modules/landing/_hero-content.tsx` | `apps/web/src/modules/landing/_hero-content.comp.tsx` | comp | — | private |
| `apps/web/src/modules/landing/_hero.tsx` | `apps/web/src/modules/landing/_hero.comp.tsx` | comp | — | imports `./_hero-artwork.comp`, `./_hero-content.comp` |
| `apps/web/src/modules/landing/_hero.test.tsx` | `apps/web/src/modules/landing/_hero.comp.test.tsx` | comp.test | — | import `./_hero` -> `./_hero.comp` |
| `apps/web/src/modules/landing/_portfolio.tsx` | `apps/web/src/modules/landing/_portfolio.comp.tsx` | comp | — | private |
| `apps/web/src/modules/landing/_products-carousel.tsx` | `apps/web/src/modules/landing/_products-carousel.comp.client.tsx` | comp | — | `"use client"`; imports `./_bleed-carousel.comp.client` |
| `apps/web/src/modules/landing/_products.tsx` | `apps/web/src/modules/landing/_products.comp.tsx` | comp | — | imports `./_data.types`, `./_products-carousel.comp.client` |
| `apps/web/src/modules/landing/_quality-accordion.tsx` | `apps/web/src/modules/landing/_quality-accordion.comp.client.tsx` | comp | — | `"use client"` |
| `apps/web/src/modules/landing/_quality-accordion.test.tsx` | `apps/web/src/modules/landing/_quality-accordion.comp.client.test.tsx` | comp.test | — | import `./_quality-accordion` -> `./_quality-accordion.comp.client` |
| `apps/web/src/modules/landing/_quality.tsx` | `apps/web/src/modules/landing/_quality.comp.tsx` | comp | — | imports `./_hat-scroll-sequence.comp.client`, `./_quality-accordion.comp.client` |
| `apps/web/src/modules/landing/_types.ts` | `apps/web/src/modules/landing/_data.types.ts` | types | — | `<what>` is `data` because `landing` would repeat the folder; imported by `_articles`, `_categories`, `_faq`, `_faq-hub`, `_products` |
| `apps/web/src/modules/landing/index.ts` | — | door | — | door stays; drops `LandingPage` (moves to the new `server.ts`), so the file becomes `export {};` (the module has no client-safe export; the user may delete the file at the gate) |
| (new) | `apps/web/src/modules/landing/server.ts` | door | `LandingPage` (moved from `index.ts`, name unchanged) | new door, created by the lane that owns `landing`; content: `import "server-only";` then `export { LandingPage } from "./home.page.server";`. Not a tracked file today, so it is not counted in the 161 `## Moves` rows |
| `apps/web/src/modules/landing/page.tsx` | `apps/web/src/modules/landing/home.page.server.tsx` | page | — | `<what>` is `home` (the module root page; `landing` would repeat the folder); symbol `LandingPage` kept. Imports `getLandingData` from `@/modules/content/server`, so `.server` (R-P2-14); leaves `index.ts` and is re-exported only by the new `server.ts` door. Mount `app/(storefront)/page.tsx:7` follows (see the fan-out section). Imports every `_*.comp` file renamed above |
| `apps/web/src/modules/orders/_order-breakdown.tsx` | `apps/web/src/modules/orders/_breakdown.comp.tsx` | comp | — | private; also exports type `OrderBreakdownProps` (unchanged) |
| `apps/web/src/modules/orders/_order-breakdown.test.tsx` | `apps/web/src/modules/orders/_breakdown.comp.test.tsx` | comp.test | — | import `./_order-breakdown` -> `./_breakdown.comp` |
| `apps/web/src/modules/orders/_order-list-row.tsx` | `apps/web/src/modules/orders/_list-row.comp.tsx` | comp | — | also exports type `OrderListRowProps` (unchanged); imports `@/modules/profile` -> `@/modules/account` |
| `apps/web/src/modules/orders/_order-list-row.test.tsx` | `apps/web/src/modules/orders/_list-row.comp.test.tsx` | comp.test | — | import `./_order-list-row` -> `./_list-row.comp` |
| `apps/web/src/modules/orders/_order-payment-note.ts` | `apps/web/src/modules/orders/_payment-note.util.ts` | util | — | also exports type `OrderPaymentNote` (unchanged); imports `./status.util` |
| `apps/web/src/modules/orders/_order-payment-note.test.ts` | `apps/web/src/modules/orders/_payment-note.util.test.ts` | util.test | — | import `./_order-payment-note` -> `./_payment-note.util` |
| `apps/web/src/modules/orders/_order-route.ts` | `apps/web/src/modules/orders/route.util.ts` | util | — | `parseOrderId` is re-exported by `server.ts`; `isNotFoundError` is used by `orders.server.ts` |
| `apps/web/src/modules/orders/_order-route.test.ts` | `apps/web/src/modules/orders/route.util.test.ts` | util.test | — | import `./_order-route` -> `./route.util` |
| `apps/web/src/modules/orders/_order-shipment.tsx` | `apps/web/src/modules/orders/_shipment.comp.tsx` | comp | — | also exports type `OrderShipmentProps` (unchanged); imports `@/modules/profile` -> `@/modules/account` |
| `apps/web/src/modules/orders/_order-shipment.test.tsx` | `apps/web/src/modules/orders/_shipment.comp.test.tsx` | comp.test | — | import `./_order-shipment` -> `./_shipment.comp` |
| `apps/web/src/modules/orders/_order-types.ts` | `apps/web/src/modules/orders/_api.types.ts` | types | `OrderDetail`, `OrderPage`, `OrderSummary`: unchanged | `<what>` is `api` (these types are the API outputs; `order` would repeat the folder). Type `OrderPage` is a page of results, not a component; ambiguous next to the `page` role but unique in apps/web, kept |
| `apps/web/src/modules/orders/_refund-destination-errors.ts` | `apps/web/src/modules/orders/_refund-destination-errors.util.ts` | util | — | also exports type `RefundDestinationFieldErrors` (unchanged); role is `util` (maps zod issues to copy), not `errors` (error classes or codes) |
| `apps/web/src/modules/orders/_refund-destination-errors.test.ts` | `apps/web/src/modules/orders/_refund-destination-errors.util.test.ts` | util.test | — | import `./_refund-destination-errors` -> `./_refund-destination-errors.util` |
| `apps/web/src/modules/orders/_refund-destination-form.tsx` | `apps/web/src/modules/orders/_refund-destination-form.comp.client.tsx` | comp | — | `"use client"`; imports `@/modules/profile` -> `@/modules/account`, `./_refund-destination-errors.util`, `./_refund-list.comp` |
| `apps/web/src/modules/orders/_refund-destination-form.test.tsx` | `apps/web/src/modules/orders/_refund-destination-form.comp.client.test.tsx` | comp.test | — | imports `./_refund-list` -> `./_refund-list.comp`, `./_refund-destination-form` -> `./_refund-destination-form.comp.client` |
| `apps/web/src/modules/orders/_refund-destination-saved.tsx` | `apps/web/src/modules/orders/_refund-destination-saved.comp.client.tsx` | comp | — | `"use client"` |
| `apps/web/src/modules/orders/_refund-destination-saved.test.tsx` | `apps/web/src/modules/orders/_refund-destination-saved.comp.client.test.tsx` | comp.test | — | import `./_refund-destination-saved` -> `./_refund-destination-saved.comp.client` |
| `apps/web/src/modules/orders/_refund-list.tsx` | `apps/web/src/modules/orders/_refund-list.comp.tsx` | comp | — | also exports type `OrderRefund` (unchanged); imports `@/modules/profile` -> `@/modules/account`; call site `StatusChip` -> `AccountStatusChip` |
| `apps/web/src/modules/orders/_refund-list.test.tsx` | `apps/web/src/modules/orders/_refund-list.comp.test.tsx` | comp.test | — | import `./_refund-list` -> `./_refund-list.comp` |
| `apps/web/src/modules/orders/index.ts` | — | door | — | door stays; lines become `./detail.page.client`, `./status-chip.comp`, `./list.page.client` |
| `apps/web/src/modules/orders/order-detail-page.tsx` | `apps/web/src/modules/orders/detail.page.client.tsx` | page | — | 274 lines: SPLIT, see `## Splits`; `"use client"`; imports `@/modules/profile` -> `@/modules/account`; call sites `StatusChip` -> `AccountStatusChip`; exports `OrderDetailPage` unchanged |
| `apps/web/src/modules/orders/order-status-chip.tsx` | `apps/web/src/modules/orders/status-chip.comp.tsx` | comp | — | also exports type `OrderStatusChipProps` (unchanged); no `"use client"`; imports `./status.util`; documented in `docs/design/DESIGN-SYSTEM.md` |
| `apps/web/src/modules/orders/order-status.test.ts` | `apps/web/src/modules/orders/status.util.test.ts` | util.test | — | import `./order-status` -> `./status.util` |
| `apps/web/src/modules/orders/order-status.ts` | `apps/web/src/modules/orders/status.util.ts` | util | — | labels const + types + `match` function; D7 candidate (`constants` vs `util`): see `## Unclear role` |
| `apps/web/src/modules/orders/orders-page.test.tsx` | `apps/web/src/modules/orders/list.page.client.test.tsx` | page.test | — | import `./orders-page` -> `./list.page.client` |
| `apps/web/src/modules/orders/orders-page.tsx` | `apps/web/src/modules/orders/list.page.client.tsx` | page | — | `"use client"`; imports `@/modules/profile` -> `@/modules/account`. File name is `list`; the symbol stays `OrdersPage` so the mount keeps its import |
| `apps/web/src/modules/orders/orders.server.ts` | `apps/web/src/modules/orders/api.service.server.ts` | service | — | `import "server-only"`; `<what>` is `api` (loads through `serverApi()`; `order` would repeat the folder); imports `./route.util`; re-exported by `server.ts` |
| `apps/web/src/modules/orders/server.ts` | — | door | — | door stays; lines become `export { parseOrderId } from "./route.util";` and `export { loadOrder, loadOrders } from "./api.service.server";` |
| `apps/web/src/modules/profile/_account-ui.tsx` | `apps/web/src/modules/account/surface.comp.tsx` | comp | `AccountSurface`: unchanged (the other three exports move to new files, see `## Splits`) | bucket file split by RE-07: this row keeps `AccountSurface` (no state or handlers, no directive, no `.client`); `AccountAsyncState` + `AccountAsyncStateProps` go to `async-state.comp.tsx`, `StatusChip` goes to `status-chip.comp.tsx` as `AccountStatusChip`, `ConfirmActionDialog` + `ConfirmActionDialogProps` go to `confirm-action-dialog.comp.client.tsx`; all four stay re-exported by `index.ts` |
| `apps/web/src/modules/profile/_address-form-dialog.tsx` | `apps/web/src/modules/account/address-form-dialog.comp.client.tsx` | comp | — | 260 lines: SPLIT, see `## Splits`; `"use client"`; `AddressFormDialogProps` re-exported by `index.ts`; imports `./address.schema`, `./profile.types`; imported type `Address` -> `AccountAddress` |
| `apps/web/src/modules/profile/_address-list.tsx` | `apps/web/src/modules/account/_address-list.comp.client.tsx` | comp | — | `"use client"`; also exports type `AddressListProps` (unchanged); imports `AccountSurface` from `./surface.comp` and `StatusChip` from `./_account-ui` -> `AccountStatusChip` from `./status-chip.comp`; type `Address` -> `AccountAddress` |
| `apps/web/src/modules/profile/_address-schema.test.ts` | `apps/web/src/modules/account/address.schema.test.ts` | schema.test | — | imports `./_profile-types` -> `./profile.types`, `./_address-schema` -> `./address.schema`; imported type `Address` -> `AccountAddress` |
| `apps/web/src/modules/profile/_address-schema.ts` | `apps/web/src/modules/account/address.schema.ts` | schema | `addressFormSchema`, `AddressFormValues`, `AddressFormField`, `AddressFieldErrors`, `addressFormFieldErrors`, `toAddressPayload`, `AddressPayload`, `addressFormValues`: unchanged | `AddressFormValues`, `AddressPayload` are re-exported by `index.ts`; imported type `Address` -> `AccountAddress` |
| `apps/web/src/modules/profile/_profile-name-form.tsx` | `apps/web/src/modules/account/_profile-name-form.comp.client.tsx` | comp | — | `"use client"` |
| `apps/web/src/modules/profile/_profile-types.ts` | `apps/web/src/modules/account/profile.types.ts` | types | `Address` → `AccountAddress`; `Overview` → `ProfileOverviewData`; `NotificationsResult`, `WishlistProduct`: unchanged | generic names `Address` and `Overview` get a context prefix; the door re-exports `AccountAddress` directly, with no `as` |
| `apps/web/src/modules/profile/addresses-page.tsx` | `apps/web/src/modules/account/addresses.page.client.tsx` | page | — | `"use client"`; imports `ConfirmActionDialog` from `./confirm-action-dialog.comp.client` (was `./_account-ui`), `./address-form-dialog.comp.client`, `./_address-list.comp.client`, `./address.schema`, `./profile.types`; imported type `Address` -> `AccountAddress` |
| `apps/web/src/modules/profile/index.ts` | `apps/web/src/modules/account/index.ts` | door | type `Address` is renamed to `AccountAddress` at its definition in `profile.types.ts`, and `StatusChip` to `AccountStatusChip` in `status-chip.comp.tsx`; the door re-exports the new names directly (no `as`, NM-06) | door moves with the folder to `modules/account/index.ts`; the `_account-ui` lines become `export { AccountSurface } from "./surface.comp";`, `export { AccountAsyncState } from "./async-state.comp";`, `export { AccountStatusChip } from "./status-chip.comp";`, `export { ConfirmActionDialog } from "./confirm-action-dialog.comp.client";`, `export type { ConfirmActionDialogProps } from "./confirm-action-dialog.comp.client";`, `export type { AccountAddress } from "./profile.types";`, `export type { AddressFormDialogProps } from "./address-form-dialog.comp.client";`, `export type { AddressFormValues, AddressPayload } from "./address.schema";`; the page, layout and overview lines point at `./addresses.page.client`, `./notifications.page.client`, `./overview.page.client`, `./shell.layout.client`, `./wishlist.page.client`; the door has no `./_` target |
| `apps/web/src/modules/profile/notifications-page.tsx` | `apps/web/src/modules/account/notifications.page.client.tsx` | page | — | `"use client"`; imports `AccountAsyncState` from `./async-state.comp` and `AccountSurface` from `./surface.comp` (was `./_account-ui`) |
| `apps/web/src/modules/profile/profile-overview.test.tsx` | `apps/web/src/modules/account/overview.page.client.test.tsx` | page.test | — | imports `./_profile-types` -> `./profile.types`, `./profile-overview` -> `./overview.page.client`; mock data typed `Overview` -> `ProfileOverviewData` |
| `apps/web/src/modules/profile/profile-overview.tsx` | `apps/web/src/modules/account/overview.page.client.tsx` | page | — | `"use client"`; the symbol keeps `Profile` (the mount `app/(storefront)/profile/page.tsx` imports it); imported type `Overview` -> `ProfileOverviewData`; `ProfileOverview` unchanged; imports `AccountSurface` from `./surface.comp` (was `./_account-ui`) |
| `apps/web/src/modules/profile/profile-shell.test.tsx` | `apps/web/src/modules/account/shell.layout.client.test.tsx` | layout.test | — | import `./profile-shell` -> `./shell.layout.client` |
| `apps/web/src/modules/profile/profile-shell.tsx` | `apps/web/src/modules/account/shell.layout.client.tsx` | layout | — | `"use client"`; frame for the `/profile` pages (mounted by `app/(storefront)/profile/layout.tsx`); symbol `ProfileShell` unchanged |
| `apps/web/src/modules/profile/profile.server.ts` | `apps/web/src/modules/account/profile.service.server.ts` | service | — | `import "server-only"`; imports `./profile.types`; re-exported by `server.ts`; imported types `Address` -> `AccountAddress`, `Overview` -> `ProfileOverviewData` |
| `apps/web/src/modules/profile/server.ts` | `apps/web/src/modules/account/server.ts` | door | — | door moves with the folder to `modules/account/server.ts`; line becomes `export { loadAddresses, loadNotifications, loadProfileOverview, loadWishlist } from "./profile.service.server";` |
| `apps/web/src/modules/profile/wishlist-page.tsx` | `apps/web/src/modules/account/wishlist.page.client.tsx` | page | — | `"use client"`; imports `ConfirmActionDialog` from `./confirm-action-dialog.comp.client` (was `./_account-ui`) |
| `apps/web/src/modules/reviews/_review-body-error.ts` | `apps/web/src/modules/reviews/_body-error.util.ts` | util | — | private |
| `apps/web/src/modules/reviews/_review-body-error.test.ts` | `apps/web/src/modules/reviews/_body-error.util.test.ts` | util.test | — | import `./_review-body-error` -> `./_body-error.util` |
| `apps/web/src/modules/reviews/_review-card.tsx` | `apps/web/src/modules/reviews/_card.comp.client.tsx` | comp | — | `"use client"`; imports `./_api.types`; type `Review` -> `ReviewItem` |
| `apps/web/src/modules/reviews/_review-form-dialog.tsx` | `apps/web/src/modules/reviews/_form-dialog.comp.client.tsx` | comp | — | `"use client"`; imports `./_body-error.util`, `./_form-fields.comp.client` |
| `apps/web/src/modules/reviews/_review-form-fields.tsx` | `apps/web/src/modules/reviews/_form-fields.comp.client.tsx` | comp | — | `"use client"` |
| `apps/web/src/modules/reviews/_review-form-fields.test.tsx` | `apps/web/src/modules/reviews/_form-fields.comp.client.test.tsx` | comp.test | — | import `./_review-form-fields` -> `./_form-fields.comp.client` |
| `apps/web/src/modules/reviews/_review-list.tsx` | `apps/web/src/modules/reviews/_list.comp.client.tsx` | comp | — | `"use client"`; imports `./_card.comp.client`, `./_api.types`; type `Review` -> `ReviewItem` |
| `apps/web/src/modules/reviews/_review-submit-message.ts` | `apps/web/src/modules/reviews/_submit-message.util.ts` | util | — | imports type `Review` -> `ReviewItem` from `./_api.types`; type `Review` -> `ReviewItem` (2 uses) |
| `apps/web/src/modules/reviews/_review-submit-message.test.ts` | `apps/web/src/modules/reviews/_submit-message.util.test.ts` | util.test | — | import `./_review-submit-message` -> `./_submit-message.util`; any `Review` type -> `ReviewItem` |
| `apps/web/src/modules/reviews/_review-summary.tsx` | `apps/web/src/modules/reviews/_summary.comp.client.tsx` | comp | — | `"use client"` |
| `apps/web/src/modules/reviews/_review-summary.test.tsx` | `apps/web/src/modules/reviews/_summary.comp.client.test.tsx` | comp.test | — | import `./_review-summary` -> `./_summary.comp.client` |
| `apps/web/src/modules/reviews/_review-types.ts` | `apps/web/src/modules/reviews/_api.types.ts` | types | `Review` → `ReviewItem`; `ReviewPage`, `ReviewRating`: unchanged | `<what>` is `api` (API output types; `review` would repeat the folder). `Review` clashes with the `Review` component in `modules/custom-order/_review.tsx` (web modules A); renamed here. `ReviewPage` is a page of results, ambiguous next to the `page` role but unique, kept |
| `apps/web/src/modules/reviews/index.ts` | — | door | — | door stays; line becomes `export { ProductReviews } from "./product-reviews.comp.client";` |
| `apps/web/src/modules/reviews/product-reviews.tsx` | `apps/web/src/modules/reviews/product-reviews.comp.client.tsx` | comp | — | `"use client"`; imports `./_api.types`, `./_form-dialog.comp.client`, `./_list.comp.client`, `./_submit-message.util`, `./_summary.comp.client`; type `Review` -> `ReviewItem` |
| `apps/web/src/modules/reviews/product-reviews.test.tsx` | `apps/web/src/modules/reviews/product-reviews.comp.client.test.tsx` | comp.test | — | import `./product-reviews` -> `./product-reviews.comp.client` |
| `apps/web/src/modules/reviews/reviews.server.ts` | `apps/web/src/modules/reviews/product-reviews.service.server.ts` | service | — | `import "server-only"`; `<what>` is `product-reviews` (the loader is `loadProductReviews`; `review` would repeat the folder); imports `./_api.types`; re-exported by `server.ts` |
| `apps/web/src/modules/reviews/server.ts` | — | door | — | door stays; line becomes `export { loadProductReviews } from "./product-reviews.service.server";` |
| `apps/web/src/modules/shop/_catalog-action-link.tsx` | `apps/web/src/modules/catalog/_action-link.comp.client.tsx` | comp | — | `"use client"`; imports `./_state.util`, `./_context.hook.client` |
| `apps/web/src/modules/shop/_catalog-active-filters.tsx` | `apps/web/src/modules/catalog/_active-filters.comp.client.tsx` | comp | — | `"use client"` |
| `apps/web/src/modules/shop/_catalog-category-field.tsx` | `apps/web/src/modules/catalog/_category-field.comp.client.tsx` | comp | — | `"use client"`; imports `./awaited.types` |
| `apps/web/src/modules/shop/_catalog-category-field.test.tsx` | `apps/web/src/modules/catalog/_category-field.comp.client.test.tsx` | comp.test | — | imports `./types` -> `./awaited.types`, `./_catalog-category-field` -> `./_category-field.comp.client` |
| `apps/web/src/modules/shop/_catalog-context.ts` | `apps/web/src/modules/catalog/_context.hook.client.ts` | hook | — | `"use client"` in a `.ts` file; three contexts + three hooks (`useCatalogData`, `useCatalogStatus`, `useCatalogCommands`); D7 candidate: see `## Unclear role` |
| `apps/web/src/modules/shop/_catalog-draft.ts` | `apps/web/src/modules/catalog/_draft.util.ts` | util | — | pure; also exports type `CatalogDraftScope` (unchanged) |
| `apps/web/src/modules/shop/_catalog-draft.test.ts` | `apps/web/src/modules/catalog/_draft.util.test.ts` | util.test | — | imports `./_catalog-draft` -> `./_draft.util`, `./_catalog-state` -> `./_state.util` |
| `apps/web/src/modules/shop/_catalog-filter-draft-provider.tsx` | `apps/web/src/modules/catalog/_filter-draft.provider.client.tsx` | provider | — | `"use client"`; also exports hook `useCatalogDraft` (kept in the provider file) |
| `apps/web/src/modules/shop/_catalog-filters.tsx` | `apps/web/src/modules/catalog/_filters.comp.client.tsx` | comp | — | `"use client"` |
| `apps/web/src/modules/shop/_catalog-mobile-filters.tsx` | `apps/web/src/modules/catalog/_mobile-filters.comp.client.tsx` | comp | — | `"use client"`; 244 lines, 6 lines of headroom: the lane must re-measure after the import rewrites (the `@/shared/*` door imports can add lines) |
| `apps/web/src/modules/shop/_catalog-pagination.tsx` | `apps/web/src/modules/catalog/_pagination.comp.client.tsx` | comp | — | `"use client"` |
| `apps/web/src/modules/shop/_catalog-price-field.tsx` | `apps/web/src/modules/catalog/_price-field.comp.client.tsx` | comp | — | `"use client"`; imports `./_price.util` |
| `apps/web/src/modules/shop/_catalog-price-field.test.tsx` | `apps/web/src/modules/catalog/_price-field.comp.client.test.tsx` | comp.test | — | import `./_catalog-price-field` -> `./_price-field.comp.client` |
| `apps/web/src/modules/shop/_catalog-price.ts` | `apps/web/src/modules/catalog/_price.util.ts` | util | `formatMoney` (re-export of `@/shared/lib/format`) removed | re-exports `formatMoney` from `../../shared/lib/format` (a second public name for the shared symbol, and a relative import): drop the re-export; `_price.util.test.ts` imports `formatMoney` from `@/shared/lib` (the door that the shared map creates for `format`; a deep `@/shared/lib/format` import will be lint-blocked) |
| `apps/web/src/modules/shop/_catalog-price.test.ts` | `apps/web/src/modules/catalog/_price.util.test.ts` | util.test | — | import `./_catalog-price` -> `./_price.util`; `formatMoney` now imported from `@/shared/lib` (door), not from `./_price.util` |
| `apps/web/src/modules/shop/_catalog-provider.tsx` | `apps/web/src/modules/catalog/_listing.provider.client.tsx` | provider | — | `"use client"`; `<what>` is `listing` (a file named `catalog` would repeat the folder); symbol `CatalogProvider` unchanged |
| `apps/web/src/modules/shop/_catalog-query.ts` | `apps/web/src/modules/catalog/_sort-options.constants.ts` | constants | `catalogSortOptions`, `CatalogSort`: unchanged | holds only the sort option list and its type |
| `apps/web/src/modules/shop/_catalog-results.tsx` | `apps/web/src/modules/catalog/_results.comp.client.tsx` | comp | — | `"use client"` |
| `apps/web/src/modules/shop/_catalog-search.tsx` | `apps/web/src/modules/catalog/_search.comp.client.tsx` | comp | — | `"use client"` |
| `apps/web/src/modules/shop/_catalog-sheet-lifecycle.ts` | `apps/web/src/modules/catalog/_sheet-lifecycle.util.ts` | util | — | pure |
| `apps/web/src/modules/shop/_catalog-sheet-lifecycle.test.ts` | `apps/web/src/modules/catalog/_sheet-lifecycle.util.test.ts` | util.test | — | import `./_catalog-sheet-lifecycle` -> `./_sheet-lifecycle.util` |
| `apps/web/src/modules/shop/_catalog-sort-handlers.ts` | `apps/web/src/modules/catalog/_sort-handlers.util.ts` | util | — | also exports type `CatalogSortHandlerOptions` (unchanged); imports `./_sort-options.constants` |
| `apps/web/src/modules/shop/_catalog-sort-handlers.test.ts` | `apps/web/src/modules/catalog/_sort-handlers.util.test.ts` | util.test | — | imports `./_catalog-query` -> `./_sort-options.constants`, `./_catalog-sort-handlers` -> `./_sort-handlers.util` |
| `apps/web/src/modules/shop/_catalog-sort-radios.tsx` | `apps/web/src/modules/catalog/_sort-radios.comp.client.tsx` | comp | — | `"use client"`; also exports type `CatalogSortRadiosProps` (unchanged) |
| `apps/web/src/modules/shop/_catalog-sort-radios.test.tsx` | `apps/web/src/modules/catalog/_sort-radios.comp.client.test.tsx` | comp.test | — | import `./_catalog-sort-radios` -> `./_sort-radios.comp.client` |
| `apps/web/src/modules/shop/_catalog-state.ts` | `apps/web/src/modules/catalog/_state.util.ts` | util | — | pure nuqs parsers and helpers; `_catalog-state` is imported by 6 files in the module |
| `apps/web/src/modules/shop/_catalog-state.test.ts` | `apps/web/src/modules/catalog/_state.util.test.ts` | util.test | — | import `./_catalog-state` -> `./_state.util` |
| `apps/web/src/modules/shop/_catalog-tag-fields.tsx` | `apps/web/src/modules/catalog/_tag-fields.comp.client.tsx` | comp | — | `"use client"` |
| `apps/web/src/modules/shop/_catalog-toolbar.tsx` | `apps/web/src/modules/catalog/_toolbar.comp.client.tsx` | comp | — | `"use client"` |
| `apps/web/src/modules/shop/_catalog-toolbar.test.tsx` | `apps/web/src/modules/catalog/_toolbar.comp.client.test.tsx` | comp.test | — | imports `./_catalog-context` -> `./_context.hook.client`, `./_catalog-toolbar` -> `./_toolbar.comp.client` |
| `apps/web/src/modules/shop/_chip-link.tsx` | `apps/web/src/modules/catalog/_chip-link.comp.tsx` | comp | — | no `"use client"`; `ChipLink` is generic but unique today (kept) |
| `apps/web/src/modules/shop/_chip-link.test.tsx` | `apps/web/src/modules/catalog/_chip-link.comp.test.tsx` | comp.test | — | import `./_chip-link` -> `./_chip-link.comp` |
| `apps/web/src/modules/shop/_gallery-label.ts` | `apps/web/src/modules/catalog/_gallery-label.util.ts` | util | — | pure |
| `apps/web/src/modules/shop/_gallery-label.test.ts` | `apps/web/src/modules/catalog/_gallery-label.util.test.ts` | util.test | — | import `./_gallery-label` -> `./_gallery-label.util` |
| `apps/web/src/modules/shop/_mobile-purchase-bar.tsx` | `apps/web/src/modules/catalog/_mobile-purchase-bar.comp.client.tsx` | comp | — | `"use client"`; imports `@/modules/cart` -> `@/modules/carts` (D4, web modules A) |
| `apps/web/src/modules/shop/_mobile-purchase-bar.test.tsx` | `apps/web/src/modules/catalog/_mobile-purchase-bar.comp.client.test.tsx` | comp.test | — | import `./_mobile-purchase-bar` -> `./_mobile-purchase-bar.comp.client` |
| `apps/web/src/modules/shop/_out-of-stock.tsx` | `apps/web/src/modules/catalog/_out-of-stock.comp.client.tsx` | comp | — | `"use client"`; imports `./awaited.types`, `./_product-actions.comp.client`, `./product-trust-features.comp` |
| `apps/web/src/modules/shop/_out-of-stock.test.tsx` | `apps/web/src/modules/catalog/_out-of-stock.comp.client.test.tsx` | comp.test | — | import `./_out-of-stock` -> `./_out-of-stock.comp.client` |
| `apps/web/src/modules/shop/_product-actions.tsx` | `apps/web/src/modules/catalog/_product-actions.comp.client.tsx` | comp | — | `"use client"`; imports `@/modules/cart` -> `@/modules/carts` (D4, web modules A) |
| `apps/web/src/modules/shop/_product-actions.test.tsx` | `apps/web/src/modules/catalog/_product-actions.comp.client.test.tsx` | comp.test | — | import `./_product-actions` -> `./_product-actions.comp.client` |
| `apps/web/src/modules/shop/_purchase-state.ts` | `apps/web/src/modules/catalog/_purchase-state.util.ts` | util | — | pure; exports 11 symbols (types `PurchaseVariant`, `PurchaseTier` + functions); imports `./awaited.types` |
| `apps/web/src/modules/shop/_purchase-state.test.ts` | `apps/web/src/modules/catalog/_purchase-state.util.test.ts` | util.test | — | imports `./types` -> `./awaited.types`, `./_purchase-state` -> `./_purchase-state.util` |
| `apps/web/src/modules/shop/_purchase-summary.tsx` | `apps/web/src/modules/catalog/_purchase-summary.comp.client.tsx` | comp | — | `"use client"`; also exports type `PurchaseSummaryProps` (unchanged) |
| `apps/web/src/modules/shop/_related-products.tsx` | `apps/web/src/modules/catalog/_related-products.comp.tsx` | comp | — | no `"use client"`; imports `./awaited.types`; `RelatedProducts` is generic but unique today (kept) |
| `apps/web/src/modules/shop/_shop-skeleton.tsx` | `apps/web/src/modules/catalog/_shop.skeleton.tsx` | skeleton | `ShopPageSkeleton`: unchanged (`ProductPageSkeleton` moves to a new file, see `## Splits`) | bucket file split by RE-07: keeps `ShopPageSkeleton` (lines 1-56); `ProductPageSkeleton` (lines 57-120) goes to `_product.skeleton.tsx`; `shop-page.tsx` imports the first, `product-page.tsx` the second |
| `apps/web/src/modules/shop/_tier-price-list.tsx` | `apps/web/src/modules/catalog/_tier-price-list.comp.client.tsx` | comp | — | `"use client"`; also exports type `TierPriceListProps` (unchanged) |
| `apps/web/src/modules/shop/_variant-selector.tsx` | `apps/web/src/modules/catalog/_variant-selector.comp.client.tsx` | comp | — | `"use client"`; also exports type `VariantSelectorProps` (unchanged) |
| `apps/web/src/modules/shop/_variant-selector.test.tsx` | `apps/web/src/modules/catalog/_variant-selector.comp.client.test.tsx` | comp.test | — | imports `./_purchase-state` -> `./_purchase-state.util`, `./_variant-selector` -> `./_variant-selector.comp.client` |
| `apps/web/src/modules/shop/catalog-metadata.ts` | `apps/web/src/modules/catalog/metadata.service.server.ts` | service | — | `import "server-only"`; async metadata builder for category pages; `<what>` is `metadata` (the folder prefix `catalog-` is dropped); re-exported by `server.ts`; `apps/web/src/shared/lib/seo.server.test.ts` dynamic-imports `@/modules/shop/catalog-metadata` (line 184; Task 5.8 edits it) |
| `apps/web/src/modules/shop/catalog.server.ts` | `apps/web/src/modules/catalog/storefront.service.server.ts` | service | — | `import "server-only"` and `"use cache"` directives; exports `CatalogQuery`, `getCatalog`, `getProduct`, `getCatalogFacets`; `<what>` is `storefront` (reads `cms.operations.catalog.listStorefront*`); `seo.server.test.ts` mocks `@/modules/shop/catalog.server` (line 146; Task 5.8 edits it) |
| `apps/web/src/modules/shop/client.ts` | `apps/web/src/modules/catalog/client.ts` | door | — | door moves with the folder to `modules/catalog/client.ts`; `"use client"`; line becomes `export { ShopError } from "./shop-error.comp.client";` |
| `apps/web/src/modules/shop/index.ts` | `apps/web/src/modules/catalog/index.ts` | door | — | door moves with the folder to `modules/catalog/index.ts`; drops `ProductPage` and `ShopPage` (they move to `server.ts`); the remaining line is `export type { AwaitedCatalog, AwaitedCatalogFacets, AwaitedProduct } from "./awaited.types";` (types only; `awaited.types.ts` imports its types with `import type` from the `.server` file, which does not load server code) |
| `apps/web/src/modules/shop/product-details.tsx` | `apps/web/src/modules/catalog/product-details.comp.client.tsx` | comp | — | `"use client"`; also exports type `ProductDetailsProps` (unchanged); 247 lines, 3 lines of headroom: the lane must re-measure after the import rewrites (a split is needed if it passes 250). The coordinator's note named `_mobile-purchase-bar`, which is 86 lines; the 244-line file is `_catalog-mobile-filters` |
| `apps/web/src/modules/shop/product-gallery.tsx` | `apps/web/src/modules/catalog/product-gallery.comp.client.tsx` | comp | — | 259 lines: SPLIT, see `## Splits`; `"use client"` |
| `apps/web/src/modules/shop/product-gallery.test.tsx` | `apps/web/src/modules/catalog/product-gallery.comp.client.test.tsx` | comp.test | — | import `./product-gallery` -> `./product-gallery.comp.client` |
| `apps/web/src/modules/shop/product-grid.tsx` | `apps/web/src/modules/catalog/product-grid.comp.tsx` | comp | — | no `"use client"` |
| `apps/web/src/modules/shop/product-page.tsx` | `apps/web/src/modules/catalog/product.page.server.tsx` | page | — | imports `loadProductReviews` from `@/modules/reviews/server` and `getCatalog`, `getProduct` from `./storefront.service.server`, so `.server` (R-P2-14); leaves `index.ts` and is re-exported by `server.ts`. Also imports `@/modules/reviews` (unchanged) and `ProductPageSkeleton` from `./_product.skeleton` only (source line 12; it does not use `ShopPageSkeleton`). Mount `app/(storefront)/shop/[slug]/page.tsx:5` follows |
| `apps/web/src/modules/shop/product-purchase-panel.tsx` | `apps/web/src/modules/catalog/product-purchase-panel.comp.client.tsx` | comp | — | `"use client"`; imports `@/modules/cart` -> `@/modules/carts` (D4, web modules A) |
| `apps/web/src/modules/shop/product-trust-features.tsx` | `apps/web/src/modules/catalog/product-trust-features.comp.tsx` | comp | — | no `"use client"` |
| `apps/web/src/modules/shop/server.ts` | `apps/web/src/modules/catalog/server.ts` | door | — | door moves with the folder to `modules/catalog/server.ts`; lines become `export { categoryPageMetadata } from "./metadata.service.server";`, `export { getCatalog, getCatalogFacets, getProduct } from "./storefront.service.server";`, `export type { CatalogQuery } from "./storefront.service.server";`, plus the added `export { ProductPage } from "./product.page.server";` and `export { ShopPage } from "./shop.page.server";` |
| `apps/web/src/modules/shop/shop-error.tsx` | `apps/web/src/modules/catalog/shop-error.comp.client.tsx` | comp | — | `"use client"`; the route error UI re-exported by `client.ts`; symbol `ShopError` kept so the mount `app/(storefront)/shop/error.tsx` keeps its import |
| `apps/web/src/modules/shop/shop-page.tsx` | `apps/web/src/modules/catalog/shop.page.server.tsx` | page | — | imports `getCatalog`, `getCatalogFacets` from `./storefront.service.server`, so `.server` (R-P2-14); leaves `index.ts` and is re-exported by `server.ts`; symbol `ShopPage` kept (three mounts import it, see the fan-out section); imports `ShopPageSkeleton` from `./_shop.skeleton` (source line 16) and the other renamed `_*` files above |
| `apps/web/src/modules/shop/types.ts` | `apps/web/src/modules/catalog/awaited.types.ts` | types | — | `AwaitedCatalog`, `AwaitedProduct`, `AwaitedCatalogFacets` re-exported by `index.ts`; imports `./storefront.service.server`; 10 files in the module import `./types` |

## Module and folder renames

| old dir | new dir |
| --- | --- |
| `apps/web/src/modules/shop` | `apps/web/src/modules/catalog` |
| `apps/web/src/modules/profile` | `apps/web/src/modules/account` |

`inquiries`, `landing`, `orders` and `reviews` keep their folder names. D5 (cms seed and scripts) does not apply to this map.

## Unclear role

| path | why no role fits | proposed role and path |
| --- | --- | --- |
| `apps/web/src/modules/landing/_hat-scroll-sequence-runtime.ts` | An imperative browser runtime (canvas drawing, requestAnimationFrame, observers, fetch cache). `util` means "pure helper function"; no role names an effectful runtime. | `util`: `apps/web/src/modules/landing/_hat-scroll-sequence.util.ts`, plus the split units named under `## Splits` |
| `apps/web/src/modules/shop/_catalog-context.ts` | Three React contexts and the three hooks that read them, in one `.ts` file with `"use client"`. `provider` is `tsx` only and covers the provider component; contexts have no role. | `hook`: `apps/web/src/modules/catalog/_context.hook.client.ts` |
| `apps/web/src/modules/orders/order-status.ts` | A labels const, two derived types and one `match` function in one file. `constants` and `util` each fit part of it. | `util`: `apps/web/src/modules/orders/status.util.ts`; `constants` is the alternative |

## Splits

Non-test files over 250 lines (current `wc -l`): 4. Each is split by CD-08, largest local unit first. Each unit takes its data as arguments, never from the parent's closure (SKILL.md, rung 1 and 2). The implementing lane measures after every move and stops when the file is at most 250 lines. Line counts after a move are estimates.

### `apps/web/src/modules/landing/_hat-scroll-sequence-runtime.ts`, 619 lines, becomes `_hat-scroll-sequence.util.ts`

The file is one 493-line closure (`createHatScrollSequence`, lines 127-619) plus a 99-line module-level preloader. Units are listed largest first (CD-08); the lane measures after each move and stops at 250 lines or fewer. Sizes after a move are estimates.

State that stays in `createHatScrollSequence` for every unit below: `frames`, `pendingFrames`, `currentFrame`, `previousFrame`, `stopped`, `isActive`, `cssWidth`, `cssHeight`, `pixelWidth`, `pixelHeight`, `updateRaf` and `drawRaf`. A unit reads or writes this state only through arguments, getter functions or callbacks supplied by the parent; no unit closes over it. The module-level state of unit 1 (`globalBlobCache`, `preloadTask`, `progressListeners`) moves with that unit and is exported only as `hatFrameBlobCache` (read and written by unit 2).

| order | unit name (current lines) | size | new file | symbol | estimated size of the main file after this move |
| --- | --- | --- | --- | --- | --- |
| 1 | frame preloader: `FRAME_COUNT`, `LAST_FRAME`, `frameSource`, `globalBlobCache`, `preloadTask`, `progressListeners`, `preloadAllFrames` (lines 3-4, 17-23, 25-115) | ~99 | `apps/web/src/modules/landing/_hat-frame-preload.util.ts` | `preloadHatFrames`; also exports `hatFrameCount`, `hatLastFrameIndex`, `hatFrameSource`, `hatFrameBlobCache`, `HatPreloadProgressCallback` | ~523 |
| 2 | `loadFrame` (lines 305-383) | ~79 | `apps/web/src/modules/landing/_hat-frame-loader.util.ts` | `loadHatFrame`, type `HatPendingFrame` (the `PendingFrame` type, lines 117-120, moves here because the loader creates the entries) | ~456 |
| 3 | observers and window listeners (lines 502-576: `ResizeObserver`, `IntersectionObserver`, `lastWindowWidth`, `lastDpr`, `handleResize`, `handleScroll`, listener setup) plus their teardown (lines 600-605) | ~80 | `apps/web/src/modules/landing/_hat-canvas-observers.util.ts` | `observeHatCanvas` | ~395 |
| 4 | `trimFrameCache` and `prunePendingFrames` with `MAX_CACHED_FRAMES`, `MAX_PENDING_FRAMES` (lines 14-15, 248-303) | ~62 | `apps/web/src/modules/landing/_hat-frame-cache.util.ts` | `trimHatFrameCache`, `pruneHatPendingFrames` (imports type `HatPendingFrame` from `./_hat-frame-loader.util`) | ~332 |
| 5 | `calculateProgress`, `clamp`, `clampFrame`, `VIEWPORT_*`, `PRELOAD_*`, and the target selection of `preloadFrames` (lines 6-7, 11-12, 122-125, 385-407, 426-456) | ~62 | `apps/web/src/modules/landing/_hat-scroll-progress.util.ts` | `hatScrollProgress`, `clampHatFrame`, `hatPreloadTargets` | ~280 |
| 6 | `draw` and `getBestAvailableFrame` (lines 178-227) | ~50 | `apps/web/src/modules/landing/_hat-canvas.util.ts` | `drawHatFrame`, `closestHatFrame` | ~240 |

Tie-break: units 4 and 5 are both about 62 lines; the cache pair goes first because it has no browser reads. Units 1 to 6 are expected (the file is still about 280 lines after unit 5). The file keeps `createHatScrollSequence` as its only export. `_hat-scroll-sequence.comp.client.tsx` imports `createHatScrollSequence` from `./_hat-scroll-sequence.util` and `preloadHatFrames` from `./_hat-frame-preload.util`.

Contracts of the units, so that no unit depends on one that moves later:

- Unit 2, `loadHatFrame`. The parent keeps a three-line `loadFrame(index)` that calls `loadHatFrame(clampFrame(index), deps)`; `clampFrame` therefore stays in the parent until unit 5 moves it, and unit 2 never calls it. `deps` is `{ frames, pendingFrames, isStopped, onFrameStored }`: `isStopped()` is a getter for `stopped` (the loader reads it after `createImageBitmap`, as the file already reads `isAborted` through a function), and `onFrameStored(index)` is the callback the parent wires. After `frames.set(index, bitmap)` the loader calls `onFrameStored(index)`; the parent's callback runs `trimFrameCache()` and then `scheduleDraw()` when `index === currentFrame`, exactly the two statements that follow `frames.set` today. So the loader calls neither `trimFrameCache` (unit 4) nor `scheduleDraw`, and unit 4 may move after it. The unit reads `hatFrameBlobCache` and `hatFrameSource` from unit 1, which is why unit 1 is first.
- Unit 3, `observeHatCanvas({ canvas, reducedMotion, onIntersect, onResize, onViewportChange })` returns a disposer. It owns only `lastWindowWidth`, `lastDpr` and the observers and listeners. `onIntersect(isIntersecting)`: the parent sets `isActive` and, when true, runs `preloadFrames()` and `scheduleUpdate()`. `onResize(width, height)`: the parent runs `resizeCanvas(width, height)`, `scheduleDraw()` and `scheduleUpdate()`. `onViewportChange(dimensionsChanged)`: called on window `resize` with `true` when the width or device pixel ratio changed (the parent runs `resizeCanvas(cssWidth, cssHeight)` and `scheduleDraw()`) and always followed by the parent's `scheduleUpdate()`; called on `scroll` with `false` (only `scheduleUpdate()`). The `scroll` listener is added only when `!reducedMotion`, as today. `isActive`, `cssWidth`, `cssHeight`, `updateRaf` and `drawRaf` stay in the parent. The initial measurement (lines 498-500: `getBoundingClientRect()` and `resizeCanvas(...)`) stays in the parent BEFORE the call to `observeHatCanvas`, as in the source order (the observers start at line 502). The initial scheduling (lines 578-587: `preloadFrames()`, then `scheduleDraw()` or `scheduleUpdate()`) stays in the parent AFTER that call. The parent's teardown calls the disposer where lines 600-605 are today and keeps the `cancelAnimationFrame`, abort and `close()` code.
- Unit 4: `trimHatFrameCache(frames, currentFrame)` and `pruneHatPendingFrames(pendingFrames, currentFrame)` mutate the maps they receive and read nothing else.
- Unit 5: pure functions. `hatScrollProgress(rect)` keeps its `document` and `window` reads inside, as today; `hatPreloadTargets(currentFrame, previousFrame)` returns the `Set<number>`; the parent keeps `previousFrame` and loops over the set.
- Unit 6: `drawHatFrame(context, bitmap, pixelWidth, pixelHeight)` keeps the zero-size checks on `pixelWidth`, `pixelHeight` and the bitmap. The `stopped` guard stays at the call site: the parent's `drawCurrentFrame` returns early when `stopped` is true before it calls `drawHatFrame`. `closestHatFrame(frames, currentFrame)` returns the exact or nearest bitmap.

### `apps/web/src/modules/orders/order-detail-page.tsx`, 274 lines, becomes `detail.page.client.tsx`

| order | unit name (current lines) | size | new file | symbol | estimated size after |
| --- | --- | --- | --- | --- | --- |
| 1 | cancel dialog: the `AlertDialog.Backdrop` block (lines 212-258) | 47 | `apps/web/src/modules/orders/_cancel-dialog.comp.client.tsx` | `OrderCancelDialog`, props type `OrderCancelDialogProps` (`isOpen`, `onOpenChange`, `reason`, `onReasonChange`, `isPending`, `onConfirm`) | ~236 |

The page keeps `pay`, `cancel`, the state and `OrderPaymentNoteLine` (12 lines, a rung-1 unit). The imports `AlertDialog`, `FormField`, `FormTextArea` and `AlertDialogCloseTrigger` move with the dialog. A second unit (items section, lines 106-144, 39 lines) is not needed.

### `apps/web/src/modules/profile/_address-form-dialog.tsx`, 260 lines, becomes `apps/web/src/modules/account/address-form-dialog.comp.client.tsx`

| order | unit name (current lines) | size | new file | symbol | estimated size after |
| --- | --- | --- | --- | --- | --- |
| 1 | form fields: the `Modal.Body` block with the ten fields and the `StatusRegion`, plus `provinceOptions` (lines 46-49, 116-246) | ~135 | `apps/web/src/modules/account/_address-form-fields.comp.client.tsx` | `AddressFormFields`, props type `AddressFormFieldsProps` (`form`, `fieldErrors`, `error`, `onUpdate`, `onSelectProvince`) | ~135 |

The dialog keeps the state, `update`, `selectProvince`, `submit` and the modal frame. `AddressFormDialogProps` stays here and stays re-exported by `index.ts`.

### `apps/web/src/modules/shop/product-gallery.tsx`, 259 lines, becomes `apps/web/src/modules/catalog/product-gallery.comp.client.tsx`

| order | unit name (current lines) | size | new file | symbol | estimated size after |
| --- | --- | --- | --- | --- | --- |
| 1 | zoom lightbox: the `Modal.Backdrop` block (lines 188-256) | 69 | `apps/web/src/modules/catalog/_gallery-lightbox.comp.client.tsx` | `ProductGalleryLightbox`, props type `ProductGalleryLightboxProps` (`gallery`, `title`, `selected`, `isOpen`, `onOpenChange`, `onSelect`; the parent's `onSelect` runs `setSelected(i)` and `api?.scrollTo(i)`) | ~200 |

The imports `Modal` and `ModalCloseTrigger` move with the lightbox.

### Bucket files split by RE-07 (one component per file)

These two files are under 250 lines, but each holds several components. The current row in `## Moves` keeps the first export; the others become new files. No behavior changes.

| current file | unit name → new file → symbol |
| --- | --- |
| `apps/web/src/modules/profile/_account-ui.tsx` (134 lines) | `AccountSurface` → `apps/web/src/modules/account/surface.comp.tsx` → `AccountSurface` (the Moves row); `AccountAsyncState` → `apps/web/src/modules/account/async-state.comp.tsx` → `AccountAsyncState`, `AccountAsyncStateProps`; `StatusChip` → `apps/web/src/modules/account/status-chip.comp.tsx` → `AccountStatusChip`; `ConfirmActionDialog` → `apps/web/src/modules/account/confirm-action-dialog.comp.client.tsx` (`"use client"`, it holds `useState` and handlers) → `ConfirmActionDialog`, `ConfirmActionDialogProps` |
| `apps/web/src/modules/shop/_shop-skeleton.tsx` (120 lines) | `ShopPageSkeleton` (lines 1-56) → `apps/web/src/modules/catalog/_shop.skeleton.tsx` → `ShopPageSkeleton` (the Moves row); `ProductPageSkeleton` (lines 57-120) → `apps/web/src/modules/catalog/_product.skeleton.tsx` → `ProductPageSkeleton` |

New files created by splits are not rows in `## Moves` (one row per tracked file). Their names are validated with `doctrine.mjs names`. No test file is added by this map.

## Default exports

None. `rg "export default"` over the six modules finds no match, so no module file needs a replacement.

## Mounts

Not applicable: this map covers `modules/` only. The `app/(storefront)` mounts that import these modules belong to the web shared and app map; their specifiers are listed under `## Import fan-out`.

## Shared-file edits

| file | line | before | after |
| --- | --- | --- | --- |
| `docs/design/DESIGN-SYSTEM.md` | 72 | reference sentence `OrderStatusChip in apps/web/src/modules/orders/order-status-chip.tsx is the reference ...` (identifiers in code spans) | same sentence with `apps/web/src/modules/orders/status-chip.comp.tsx` |
| `docs/design/DESIGN-SYSTEM.md` | 242 | table cell `modules/orders/order-status-chip.tsx` | table cell `modules/orders/status-chip.comp.tsx` |
| `apps/web/README.md` (outside the listed globs, flagged) | 11-12 | `@/modules/shop` and `@/modules/shop/client` | `@/modules/catalog` and `@/modules/catalog/client` |

No edit is needed in `scripts/**`, root `package.json` or `AGENTS.md`: `rg` finds no path of these modules there.

## Import fan-out

Only apps/web outside this scope imports these modules; apps/api, apps/cms and packages import none. Owners follow the plan: Task 4.4 applies every D4 folder specifier (`@/modules/profile` → `@/modules/account`, `@/modules/shop` → `@/modules/catalog`); a Phase 5 lane that moves a door-exported symbol from `index.ts` to `server.ts` also edits the specifier line of each `apps/web/src/app/**` file that imports it (R-P2-15), so its lane gate stays green; Task 6.1 later rewrites the mounts. Line numbers are those of today's files; Task 4.4 changes only the specifier text, so they hold in Phase 5.

Final door per moved symbol (web-shared's mount lines follow this table):

| symbol | today | final door | moved by |
| --- | --- | --- | --- |
| `ContactPage` | `@/modules/inquiries` | `@/modules/inquiries/server` (new door) | the lane that owns `inquiries` (Task 5.6) |
| `CooperationPage` | `@/modules/inquiries` | `@/modules/inquiries` (stays) | none |
| `LandingPage` | `@/modules/landing` | `@/modules/landing/server` (new door) | the lane that owns `landing` (Task 5.7) |
| `ProductPage` | `@/modules/shop` | `@/modules/catalog/server` | Task 5.8 |
| `ShopPage` | `@/modules/shop` | `@/modules/catalog/server` | Task 5.8 |
| `ShopError` | `@/modules/shop/client` | `@/modules/catalog/client` (stays on `client.ts`) | none |
| `categoryPageMetadata`, `getCatalog`, `getCatalogFacets`, `getProduct` | `@/modules/shop/server` | `@/modules/catalog/server` (stays) | none |
| `AddressesPage`, `NotificationsPage`, `ProfileOverview`, `ProfileShell`, `WishlistPage` | `@/modules/profile` | `@/modules/account` (stays) | none |
| `loadAddresses`, `loadNotifications`, `loadProfileOverview`, `loadWishlist` | `@/modules/profile/server` | `@/modules/account/server` (stays) | none |
| `OrdersPage`, `OrderDetailPage`, `OrderStatusChip`; `loadOrder`, `loadOrders`, `parseOrderId` | `@/modules/orders`, `@/modules/orders/server` | unchanged | none |

No door-exported symbol is renamed except `StatusChip` → `AccountStatusChip` and `Address` → `AccountAddress`, which no `apps/web/src/app/**` file imports.

`apps/web/src/app/**` and other files outside the scope:

| file | line | old specifier | Task 4.4 (folder) | Phase 5 lane edit (symbol moves to `server.ts`) |
| --- | --- | --- | --- | --- |
| `apps/web/src/app/(storefront)/contact/page.tsx` | 11 | `export { ContactPage as default } from "@/modules/inquiries";` | none | Task 5.6: `from "@/modules/inquiries/server"` |
| `apps/web/src/app/(storefront)/cooperation/page.tsx` | 11 | `@/modules/inquiries` (`CooperationPage`) | none | none (stays on `index.ts`) |
| `apps/web/src/app/(storefront)/page.tsx` | 7 | `export { LandingPage as default } from "@/modules/landing";` | none | Task 5.7: `from "@/modules/landing/server"` |
| `apps/web/src/app/(storefront)/shop/[slug]/page.tsx` | 5, 6 | `import { ProductPage } from "@/modules/shop";` and `import { getProduct } from "@/modules/shop/server";` | `@/modules/catalog`, `@/modules/catalog/server` | Task 5.8: one import `import { getProduct, ProductPage } from "@/modules/catalog/server";` replacing lines 5-6 |
| `apps/web/src/app/(storefront)/shop/c/[slug]/page.tsx` | 3, 4 | `import { ShopPage } from "@/modules/shop";` and `import { categoryPageMetadata } from "@/modules/shop/server";` | `@/modules/catalog`, `@/modules/catalog/server` | Task 5.8: one import `import { categoryPageMetadata, ShopPage } from "@/modules/catalog/server";` replacing lines 3-4 |
| `apps/web/src/app/(storefront)/shop/c/[slug]/page/[page]/page.tsx` | 3, 4 | same two imports as the row above | `@/modules/catalog`, `@/modules/catalog/server` | Task 5.8: the same single import replacing lines 3-4 |
| `apps/web/src/app/(storefront)/shop/page.tsx` | 40 | `export { ShopPage as default } from "@/modules/shop";` | `@/modules/catalog` | Task 5.8: `from "@/modules/catalog/server"` |
| `apps/web/src/app/(storefront)/shop/error.tsx` | 3 | `@/modules/shop/client` | `@/modules/catalog/client` | none |
| `apps/web/src/app/(storefront)/profile/addresses/page.tsx` | 1, 2 | `@/modules/profile`, `@/modules/profile/server` | `@/modules/account`, `@/modules/account/server` | none |
| `apps/web/src/app/(storefront)/profile/layout.tsx` | 6 | `@/modules/profile` | `@/modules/account` | none |
| `apps/web/src/app/(storefront)/profile/notifications/page.tsx` | 1, 2 | `@/modules/profile`, `@/modules/profile/server` | `@/modules/account`, `@/modules/account/server` | none |
| `apps/web/src/app/(storefront)/profile/page.tsx` | 1, 2 | `@/modules/profile`, `@/modules/profile/server` | `@/modules/account`, `@/modules/account/server` | none |
| `apps/web/src/app/(storefront)/profile/wish-list/page.tsx` | 1, 2 | `@/modules/profile`, `@/modules/profile/server` | `@/modules/account`, `@/modules/account/server` | none |
| `apps/web/src/app/sitemap.ts` | 4 | `@/modules/shop/server` | `@/modules/catalog/server` | none |
| `apps/web/src/modules/blog/blog-post-page.tsx` | 8 | `@/modules/shop/server` | `@/modules/catalog/server` (web modules A owns the file) | none |

`apps/web/src/shared/lib/seo.server.test.ts`, split by owner (R-P2-16, R-P2-27: the Phase 5 lane that renames a file also edits the test lines that point at it, so no line is stale between Task 5.8 and Task 6.1):

| line | today | Task 4.4 (D4 folder specifier) | Task 5.8 (renames the files; edits the test lines) | Task 6.1 |
| --- | --- | --- | --- | --- |
| 146 | `mock.module("@/modules/shop/catalog.server", ...)` | `@/modules/catalog/catalog.server` | `@/modules/catalog/storefront.service.server` | none |
| 170 | `mock.module("@/modules/shop", () => ({ ProductPage: () => null }))` | `@/modules/catalog` | replace the line with a leaf mock: `const realProductPage = await import("@/modules/catalog/product.page.server"); mock.module("@/modules/catalog/product.page.server", () => ({ ...realProductPage, ProductPage: () => null }));` (`ProductPage` leaves `@/modules/catalog` in 5.8, so the door mock would mock nothing) | owns the test file for any further mount-related mock rewrite (R-PF-7 exception); no edit needed for this line |
| 184 | `await import("@/modules/shop/catalog-metadata")` | `@/modules/catalog/catalog-metadata` | `@/modules/catalog/metadata.service.server` | none |

Imports of other D4-renamed modules inside the moved files (the lane edits them with the moves): `landing/_articles.comp.tsx` imports `@/modules/blog`, which becomes `@/modules/articles` (web modules A); `catalog/_mobile-purchase-bar.comp.client.tsx`, `catalog/_product-actions.comp.client.tsx` and `catalog/product-purchase-panel.comp.client.tsx` import `@/modules/cart`, which becomes `@/modules/carts` (web modules A); `orders` files import `@/modules/profile`, which becomes `@/modules/account` (listed per row). `@/modules/auth` and `@/modules/content` keep their names.
