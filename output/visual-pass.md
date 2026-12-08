# Visual pass — release 1

## P17-T1 (B1): data pages at desktop width (1280 × 900)

Environment: TEST DB `nexload_commerce_test`, recreated, migrated and seeded at the start of the run. cms `next dev` on :3001, api `bun run src/index.ts` on :3012 (port 3002 was held by an older api watcher that this run did not start; the web got `NEXT_PUBLIC_API_URL=http://localhost:3012/rpc`), web `next dev` on :3000. Signed in as the first seeded password customer. Screenshots are in `.superpowers/sdd/2026-12-04-remediation-backlog/P17-screens/b1-*.jpg`. Phone numbers were blurred before each signed-in screenshot.

Images 404 locally (FOUND-6). Layout was judged with the `cdn-image` fallback placeholder; no code changed for it (R-11).

Long-content data created on the TEST DB (R-6):

- 90-character product title: product 60 renamed in the admin UI to «کلاه نقابدار دخترانه تمام چاپ با پارچه فلامنت، دوترک جلو لمینت‌شده و بند پشت قابل تنظیم سبک».
- 12-line address: created in the storefront address dialog (12 lines, 400+ characters; `addressLine` max is 500 at HEAD after FIX-P16-1). The 500-character bound showed its schema message «نشانی حداکثر ۵۰۰ نویسه است.» on the first, longer try.
- Order with 20+ lines: 21 variants from distinct products put in the cart through the api `PUT /cart/items/{id}` route, then `POST /checkout/orders` (pending payment, no payment attempt). Order 5 has 22 lines.

### Site header (every page)

- **Alignment — fixed (b6d1882).** The «دسته‌بندی‌ها» trigger was 32 px wide and its label ran over the «خانه» link. Cause: HeroUI `.dropdown__trigger` uses `@apply inline-block`; Tailwind also reads `inline-block` as the logical size utility `inline-<key>` with the `--spacing-block` token, so the trigger got `inline-size: 2rem`. The trigger now has `inline-auto shrink-0 whitespace-nowrap`; from lg the nav takes its content width (`lg:flex-none`), and the header search shows from xl.
- **States (search entry below xl) — fixed (3318293, review round 1).** b6d1882 left no product search from 768 to 1279 px. The drawer trigger now shows until xl (was `md:hidden`), so the drawer's search is reachable at every width below xl; the desktop nav starts at lg (was md), so below lg the drawer carries the navigation. The static `HeaderFallback` follows the same breakpoints. Checked: 1280 — trigger hidden, nav 519–1074 px, search 196–499 px, no overlap, `scrollWidth` 1280; 1024 — trigger 936–980, logo 774–916, nav 199–754 (scrollWidth = clientWidth 556), actions 44–176, drawer search reachable (`b1-fix1-header-drawer-search-1024.jpg`); 800 — trigger, logo, actions only, no overlap (the earlier 768–1023 nav overlap is gone).
- Hierarchy: logo, nav, search, account, cart — PASS. Spacing: `gap-5` between groups — PASS.
- States (loading): the account link reads «ورود» until the session resolves, then the customer name. N/A for a fix: the session is client-side by design.
- Long content: a long customer name truncates (`max-w-24 truncate`) — PASS.

### Shop list (`/shop`)

- Hierarchy: page title, toolbar, cards — PASS.
- Spacing rhythm: card grid gap and filter aside — PASS.
- **Alignment — fixed (3318293).** The filter aside stuck at `lg:top-24` (96 px), the other sticky asides at `lg:top-28`. Now `lg:top-28` with `lg:sticky-aside-max-height` (`max-height: calc(100svh - 7rem)`, the 7rem sticky offset, defined in globals.css and shared with the other sticky asides; superseded the first `lg:max-h-[calc(100vh-8rem)]`); top 112 px, max height 788 px at 900 px (16 px rem).
- Catalog toolbar z-order at 1280: the toolbar is not sticky on desktop; the filter aside has `z-index: auto` under the header (`z-header` 30); no overlap — PASS.
- States: empty search (`?q=zzzqqq`) shows the EmptyState with «مشاهده همه محصولات» — PASS. Loading: `(storefront)/loading.tsx` renders `RouteLoading` — PASS. Error: `shop/error.tsx` renders `RouteError` with retry — PASS (source; not forced). Disabled: while a filter request is pending, the filter triggers are `isDisabled` (checked in B2 R-12) — PASS.
- Long content: the 90-character title clamps to 2 lines (`line-clamp-2 min-h-14`) — PASS.

### Product page

- **Hierarchy — fixed (3318293).** The title was `type-display`; the 90-character title wrapped to 4 lines and pushed the purchase panel down. It is now `type-page-title` (28 px), like the other data pages: 2 lines, 76 px (`b1-fix1-product-title-1280.jpg`).
- Spacing rhythm: gallery and purchase panel columns, chips row, title — PASS.
- Alignment / controls at 1280: breadcrumb links 36 px high, gallery zoom/next/prev 36 × 36, quantity input 48 × 36, add to cart and wishlist/share 52 high, variant tiles one height (81 px) — PASS (fine pointer; matches JOIN-E2E).
- **States (error) — fixed (a67088a).** With the image failing, each gallery thumbnail `<button>` held the fallback's retry `<button>`; React reported «In HTML, <button> cannot be a descendant of <button>» as a hydration error. Thumbnails (gallery and zoom dialog) now pass `allowRetry={false}`. After the fix: 0 nested buttons, no Next.js issue badge.
- States (other): loading — `RouteLoading` — PASS; unknown slug — `notFound()` page — PASS; disabled — an out-of-stock variant disables add to cart (`_out-of-stock.test.tsx`) — PASS; empty — N/A.
- Long content: 90-character title — 2 lines, no clipping (fixed above).

### Cart (filled, 21–22 lines)

- Hierarchy and spacing — PASS.
- **Alignment / long content — fixed (686f4b3).** The order summary was `sticky top-28` inside a column only as tall as itself, so it scrolled away with a 22-line cart. The column now has `lg:sticky lg:top-28`; after scrolling 2500 px the summary stays at 112 px from the top.
- Long content: the 90-character title truncates to one line with an ellipsis — PASS.
- **States (loading) — fixed (3318293).** The skeleton had no breadcrumbs, title or background, so the title appeared with a shift. The loading state now renders the same frame as the loaded page (`bg-background-secondary`, breadcrumbs, the h1 «سبد خرید شما» with an eyebrow placeholder, `gap-block` grid). With 21 lines, the buffered layout-shift entries after load show no shift of the h1 or breadcrumbs (the only one is the footer, pushed down by the item list).
- States (other): empty — `CartEmptyState` — PASS; error — `CartLoadError` with retry — PASS (`_cart-load-error.test.tsx`); disabled — «خالی کردن سبد» is disabled while clearing, rows are pending per item — PASS.
- Copy: the eyebrow says «۲۳ قلم کالا» but counts units, not lines (22 lines). Not changed: copy decision for the owner, not a token or primitive fix.

### Checkout

- **Alignment / long content — fixed (726ad49).** The 90-character item title raised the main column's min-content, so the `1.25fr .75fr` tracks summed to 1132 of 1240 px. The main column is now `min-w-0 grid-cols-1`; tracks are 755 px and 453 px.
- **Hierarchy — fixed (726ad49).** The h1 used `type-display`; the page now uses `PageHeader` (`type-page-title`), like the cart and profile.
- Spacing rhythm: step cards and the summary aside — PASS.
- Totals rows (subtotal, shipping, payable) — labels and amounts on one baseline per row — PASS. Tax line not visible (tax disabled in the seed).
- **Long content — fixed (3318293).** The 12-line address tile was 261 px and the short tile beside it 106 px. HeroUI's radio wrapper is a column flex box that the grid row stretches; `RadioTile` now gives the tile `flex-1`, so both tiles are 261 px (`b1-fix1-checkout-tiles-1280.jpg`). Other RadioTile users checked: product variant tiles 81/81 px, shop category rows 48 px, wrapper and tile heights equal.
- States: no address — EmptyState with an action (`checkout-panel.tsx`, `addresses.length === 0`) — PASS (source); disabled — shipping choice and pay button are `isDisabled` while the preview is pending or no shipping method is chosen — PASS; error — `readableApiError` message in the panel — PASS (source); loading — server-rendered page, `RouteLoading` — PASS.

### Profile

- Hierarchy: h1 is the customer name (28 px); stat cards 20 px; card titles 14 px — PASS.
- Spacing rhythm: one gap for the stat row and the card grid — PASS.
- **Alignment — fixed (24e9e4d).** The full-width name form sat between the half-width quick-access and wishlist cards, leaving an empty half beside each. The wishlist card now shares the first row with quick access (both 220 px, 20–488 and 512–980 px).
- States: disabled — «ذخیره نام» is disabled until a name is typed and while saving — PASS; loading — `profile/loading.tsx` (`RouteLoading`) — PASS; error — `profile/error.tsx` (`RouteError`) — PASS (source); empty — the wishlist card reads «۱ محصول …» here; with no items the card keeps its link to the empty wishlist page — PASS. The name inputs start empty by design (placeholders «مثال: علی»): the form edits, the h1 shows the current name.
- Long content: a long name truncates in the header link; the h1 wraps (`text-balance`) — PASS.

### Orders list

- Hierarchy: `PageHeader` (eyebrow, h1 28 px, description), then rows — PASS.
- Spacing rhythm: rows `gap-3` (12 px), each row 108 px — PASS.
- Alignment: one row per order with number, date, status chip and amount; rows span the column (20–980 px) — PASS.
- States: empty — EmptyState «هنوز سفارشی ثبت نشده است» with «شروع خرید» (`orders-page.tsx`) — PASS (source; the test customer has orders); loading — page 1 is server-rendered, later pages go through `usePagedList` and `AccountAsyncState` — PASS; error — `StatusMessage tone="danger"` above the list — PASS (source); disabled — Pagination disables the previous/next controls at the ends — PASS. Paging: 2 orders, page size 10, so no pagination shows — PASS.
- Long content: order 5 (22 lines, 3,393,000 تومان) fits its row on one line set — PASS.

### Order detail

- Hierarchy: h1 «جزئیات سفارش» 28 px, «اقلام سفارش» h2 20 px, aside card titles 14 px — PASS.
- Spacing rhythm: aside cards `gap` 16 px; item rows 12–13 px apart — PASS.
- Alignment: items column 393–980 px, aside 20–373 px, both start at the same top — PASS.
- Seed order 1001 (refund card): refund amount and «بازگشت وجه انجام شد (…)» chip on one row; summary, shipping, refund and address cards stack in the aside — PASS.
- Long content: order 5 (22 lines, 12-line address): the items column is 2379 px; rows with the 90-character title are 106 px, others 94 px. The aside is 818 px high (the address card alone 423 px). Not changed: making the aside sticky would clip the address below the fold at 900 px, and there is no pay button on this expired order to keep in view; a sticky summary card alone would need a layout decision.
- States: unknown id — `notFound()` page «این صفحه پیدا نشد» — PASS; expired order — status chip «منقضی‌شده», no pay action — PASS; loading/error — `profile/loading.tsx` and `profile/error.tsx` — PASS (source); empty/disabled — N/A (an order always has lines; no form on this order).
- Postal code and phone render in Latin digits through `Ltr`, the same as the address list. Not changed: digit display for these identifiers is a `persian` policy decision shared by every address view, not a T1 token fix.

### Blog (`/blogs`)

- Hierarchy: hero with filters, featured card, grid — PASS.
- Spacing rhythm and alignment: no overlap of hero and featured card at 1280; cards align their «مطالعه مقاله» links per row — PASS.
- States: empty filter result — `_blog-empty-state.tsx` (tested) — PASS; loading — `RouteLoading` — PASS; error — `(storefront)/error.tsx` — PASS (source); disabled — N/A.
- Long content: card titles clamp; long article titles wrap in the featured card — PASS.
- **Content:** the seeded article `cache-post-50161` has the title «cache» and the body and excerpt «Hacked by CoupDeGrace» (`apps/cms/src/seed/data/blog.json`). It shows as the featured article. P17 has no approval for seed changes (R-6); this needs an owner decision, also for production.

### PageHeader carries

- Cooperation (8a2171b) and portfolio (e3f0335): `size="display"` removed; both titles now use `type-page-title`, like about, contact and the blog index.

### Not changed by this unit

- Images 404 locally (FOUND-6); layout judged with the fallback (R-11).
- Order-detail aside not sticky (reason above). Cart eyebrow unit count (copy decision). Postal code/phone digits (persian policy).

## P17-T2 (B2): whole storefront at 375 px (375 × 812)

Environment: TEST DB `nexload_commerce_test`. cms `next dev` on :3001, api on :3002/:3012 as in B1, web `next dev` on :3000. Browser pane viewport emulated at 375 × 812 (mobile preset: coarse pointer, so `control-sm` is 44 px). Screenshots: `.superpowers/sdd/2026-12-04-remediation-backlog/P17-screens/b2-*.jpg`. No screenshot shows a phone number, code or token; the auth checks were run signed out and no login code was requested.

Audit script per route (in an off-screen 375 × 812 iframe and in the pane): `document.documentElement.scrollWidth`; elements outside `[0, 375]` whose ancestors up to `body` have visible overflow (`body` has `overflow-x: clip`, so `scrollWidth` alone hides overflow); every visible `button`, `a[href]`, `input`, `[role=tab]`, `[role=radio]` under 44 px on either axis; every visible text node with a computed font size under 12 px.

Final audit after all fixes (1ac02fd): `/`, `/shop`, a product page, `/blogs`, `/about-us`, `/contact`, `/cooperation`, `/portfolio`, `/cart`, `/custom-order/demo`, `/auth`, `/auth/reset-password`, plus `/checkout` and `/profile/*` signed in earlier in the run — `scrollWidth` 375 everywhere, no text under 12 px, no control under 44 px. The remaining hits of the script are expected: breadcrumb links (23–43 px boxes with a `before:` hit area of 44 px and more), the `cdn-image` retry button (`hit-area`), and React Aria's visually hidden radio inputs (the visible tile is the control).

### Profile (`/profile`, all sections)
- **Horizontal overflow — fixed (7587532).** The profile grid had no template below lg, so its implicit auto track grew to the max-content width of the scrolling section nav: 423 px wide, 64 px off the left edge. `grid-cols-1` caps it to the page.

### Custom order (`/custom-order/demo`)
- **Text size — fixed (6bd4100).** The `<small>` hints in the start and customize steps were 11.2 px; they now use `type-caption` (13 px).
- **Aside tab stop below lg (carry) — fixed (6bd4100).** The preview region was `tabIndex=0` at every width; below lg it does not scroll, so it is now a tab stop only from lg (`useMediaQuery("(min-width: 1024px)")`).
- Not changed: in dev the page auto-scrolls by 428 px on load. Likely Strict Mode re-running `useUpdateEffect` from @reactuses (its first-mount guard); not checked in a production build.

### Footer and breadcrumbs (every page)
- **Controls — fixed (bd3207c).** Footer contact links were text-height; they are now `min-h-control-sm` (`FooterContact`). Breadcrumb links get a `before:` hit area (`-inset-x-3`, full height) so the visible spacing does not change.

### Home (`/`)
- **Controls — fixed (8c516bd).** The about-section link is now `min-h-control-sm`.
- **Hero gap (carry):** 32 px between the hero text block and the next section at 375 — PASS, no change.

### Shop (`/shop`)
- **Sort sheet controls — fixed (e280ec2).** The sort radio rows were text-height; `CatalogSortRadios` gives each `Radio.Content` `min-h-control-sm w-full`.
- **Sheets (carry):** the sort and category sheets fit the viewport; their footers stay at the viewport bottom at the 0.5 snap point — PASS.
- **Filter focus / R-12 (carry):** while a filter request is pending, the triggers are `isDisabled={pending}`; keyboard focus stays on the trigger (`aria-disabled`) and never falls to `body`; the sheets cannot open while pending — PASS.
- Recorded only: in the sort sheet an arrow key selects the next option and closes the sheet at once (React Aria radio-group selection follows focus).

### Product page
- **Controls — fixed (1212134).** Category and tag chips were chip height (under 44 px); `ChipLink` wraps each chip in a `min-h-control-sm min-w-control-sm` link.
- **Sticky purchase bar — fixed (1212134).** The fixed bar covered the last content of the page. `_mobile-purchase-bar` carries `data-mobile-purchase-bar`; a base rule in `globals.css` pads `body` by `5rem + env(safe-area-inset-bottom)` while the bar is mounted, below lg only. Documented under Page geometry in `docs/design/DESIGN-SYSTEM.md`.

### Image fallback (cards, cart, checkout, category tiles)
- **Controls — fixed (21d2e6d).** The fallback retry button was 23 px tall; it now has `relative hit-area`. Inside small thumbnails (product card, blog card, featured post, home categories, cart rows, cart drawer, category field, checkout panel) the button cannot fit, so those call sites pass `allowRetry={false}`.
- Not changed (pre-existing, a11y): the fallback wrapper is `role="img"` and the retry button sits inside it, so assistive tech does not expose the button.

### Cart (`/cart`) and cart drawer
- **Controls — fixed (2b112a6).** The item title links were one text line tall; they are now `min-h-control-sm` flex links with a clamped label; the row centres its content. The «ادامه خرید» link is `min-h-control-sm`.
- **Drawer (carry) — fixed (2b112a6).** The drawer now opens at `defaultSnapPoint={0.8}` (reason in a code comment), so the item list and the footer with the checkout button fit the viewport; the title links get the same control height as the cart page (`b2-cart-drawer-375-before/after.jpg`).
- Recorded only: the row total «۱۸۹,۰۰۰ / تومان» wraps onto two lines at 375.

### Checkout (`/checkout`)
- **Controls — fixed (2dce0a0).** The two header links are now `min-h-control-sm inline-flex items-center`.
- **RadioTile focus outline (carry):** solid 2 px accent ring with a 2 px offset, fully visible at 375 — PASS (`b2-checkout-radiotile-focus-375.jpg`).

### Profile overview and order detail
- **Controls — fixed (6daffd3).** The wishlist link, the order-detail back link and the order-detail item title links are now `min-h-control-sm`.

### Dialogs
- **Address dialog — fixed (9bdf7e8).** With `scroll="inside"`, the `Form` between `Modal.Dialog` and `Modal.Body` did not shrink, so the body never scrolled and the save button sat at 1067 px, out of reach. The form is now `flex min-h-0 flex-1 flex-col`; the footer is at 728–772 px.
- **Review dialog — fixed (9fc9f4c).** Same cause and fix on the review `<form>`; checked at 375 × 667.
- **Nav drawer:** 307 px wide, full height — PASS.

### Auth (`/auth`, `/auth/reset-password`)
- **Mode tabs — fixed (1ac02fd).** «ورود با پیامک» and «ورود با رمز عبور» wrapped to two lines (57 px) inside 40 px tabs and spilled out. Each label is now `whitespace-nowrap`; below sm the tab icons are hidden and the side padding is halved (99 px of content for an 80/90 px label); the tabs get `min-h-control-sm`. After: 130.5 × 44 px tabs, labels on one line (28.5 px).
- **Controls — fixed (1ac02fd).** The forgot-password link and the reset page's back link were 19 px tall; both are now `min-h-control-sm`.
- **States (carry):** empty (submit disabled), partly filled (2 digits; submit stays disabled, no inline error on blur), password tab — no overflow, no small control or text — PASS. The invalid-code and pending states were not exercised, to avoid requesting a login code.

### FOUND-9: React Aria locale (R-13) — fixed (6710125)
- Decision: `StorefrontProviders` wraps the storefront in `<I18nProvider locale="fa-IR">`. Before, React Aria used `en-US` (LTR) inside an RTL page.
- Arrow keys, before → after:
  - Horizontal radio group (custom-order colours): ArrowLeft from index 0 went to index 3 (wrapping the wrong way); now goes to index 1, the visually adjacent tile on the left.
  - Vertical radio groups (sort, category): unchanged; React Aria does not flip vertical groups.
  - Product tabs: ArrowLeft now moves to the next tab (RTL order).
- Digits and money: `ProgressBar` value text was «17%», now «۱۷٪». Money is unchanged: it goes through `formatMoney`.
- `DemoSlider` (custom-order logo scale) inverted under fa-IR (fill from the wrong side; the value went down while the thumb moved right). It is wrapped in `<I18nProvider locale="en-US">`; before and after are now identical (0 → 0.2, thumb at 60 %).
- Not changed: the local `I18nProvider` in `_catalog-price-field.tsx:160` is now redundant.

### Not changed by this unit
- Images 404 locally (FOUND-6); layout judged with the fallback.
- Tablet width (768–1023 px) nav overflow from B1: fixed in B1 fix round 1 (3318293); the desktop nav now starts at lg.
- `/auth/complete-profile` needs a fresh sign-up session; not opened.

### P17-B2 review round 1 (375 × 812, `next dev`, TEST DB)

- **`/payment/result?outcome=succeeded`** — audit: `scrollWidth` 375, no element outside `[0, 375]` once the page settled (one read during load showed the header cart link at −27 px; it was gone on re-read and in the screenshot), no control under 44 px, no text under 12 px. No change. Screenshot `b2-payment-result-succeeded.jpg`.
- **One article (`/blogs/best-winter-gloves-wholesale-guide-45412`)** — audit: `scrollWidth` 375; the only elements outside `[0, 375]` are the related-product carousel slides inside their `overflow-x: auto` track (expected); no text under 12 px; the only control under 44 px is the image-fallback retry button (82 × 23), whose `hit-area` `::after` extends it 10.4 px up and down (≈ 44 px). No change. Screenshot `b2-blog-article.jpg`.
- **FOUND-9 on `/auth/*` — fixed.** The `/auth` routes sit outside `(storefront)`, so they had no `I18nProvider`. `PersianLocaleProvider` (`shared/ui/persian-locale-provider.tsx`) now wraps both `StorefrontProviders` and `app/auth/layout.tsx`; `app/auth/layout.test.tsx` probes `useLocale()` (RED without the provider, GREEN with it). Arrow keys on the auth mode tabs, after: focus on «ورود با پیامک» (right), ArrowLeft → «ورود با رمز عبور» (left); ArrowLeft again → back to «ورود با پیامک» (wrap); ArrowRight → «ورود با رمز عبور». With only two tabs React Aria wraps, so the visible arrow result is the same in LTR (before) and RTL (after); the locale change shows in the probe test and matters for any group with more than two items.
- **Sort sheet keyboard selection (carry) — fixed.** Arrow keys now move the checked option only; the sheet stays open and the URL does not change. Enter or Space on the focused option, or a press on an option, applies it and closes the sheet; Escape or a backdrop dismiss discards the move, like the filter sheets. Browser check: newest → ArrowDown → price-asc (sheet open, no query) → ArrowDown → price-desc (sheet open, no query) → Enter → `?sort=price-desc`, sheet closed. ArrowUp + Escape → query unchanged, focus on the trigger. ArrowUp + Space → `?sort=price-asc`, focus on the trigger. Click on «جدیدترین» → no query. Screenshot `b2-sort-sheet-arrow-keys.jpg`.
