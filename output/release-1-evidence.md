# Release 1 — end-to-end gate evidence (P17-T3)

Run: 2026-12-06, branch `remediation/17-visual-pass`, base `33182930aba1a7dc506b83b25583db9e18a0c7d6`.
Database: `nexload_commerce_test` only (dropped, created, migrated, seeded per P17-preflight section 2). The developer database named in `apps/cms/.env` was not touched.
Stack: cms `next dev` :3001 (TEST DB), api `bun run src/index.ts` on **:3003** (see note), web `next build` + `next start` :3000 with `CMS_URL=http://localhost:3001`, `NEXT_PUBLIC_API_URL`/`API_INTERNAL_URL=http://localhost:3003/rpc`.
SMS: `sms-settings` global left at its default (`enabled: false`); no SMS was sent. The login code was set on the TEST DB with a scratch Local API script (R-4); no code, token, phone, cookie or Sheba appears below. Sheba values are written as `IR…`.
Screenshots: `.superpowers/sdd/2026-12-04-remediation-backlog/P17-screens/P17-T3-*.jpg` (none shows a phone number, code, token or Sheba).

Note on :3003 — port 3002 was already held by a `bun run --watch src/index.ts` process (PID 18174, parent launchd, started 2026-12-05 17:42, cwd `apps/api`) that this run did not start. It was left running; this run used its own api on :3003 with `PAYMENT_CALLBACK_URL=http://localhost:3003/rpc/payments/callback/zibal`.

## 1. Gate commands

| Check | Result |
| --- | --- |
| cms integration tests (`TEST_DATABASE_URL=$TEST_URL bun test` in apps/cms), freshly seeded TEST DB | 487 pass, 0 fail (51 files) |
| same, on an empty (migrated, unseeded) TEST DB | 486 pass, 1 fail: `checkout-shipping.integration.test.ts` "with a 10% exclusive tax …" — `updateGlobal(store-settings)` fails validation because the store name is required and empty without the seed. Test-fixture dependency on seed data; see concerns |
| `pnpm build:ci` (`CMS_URL=http://localhost:3001`, `SITE_URL`, `DATABASE_URL=$TEST_URL`) | 1st run: failed, `CMSClientTimeoutError` (5000 ms) on `catalog.listStorefrontProducts` — cms commerce route still compiling (cold dev). 2nd run, warm: **6/6 tasks successful**, 0 error log lines, 0 `web.seo.jsonld.failed` |
| `pnpm check-types`, `lint`, `check-workspace-boundaries`, `check-cycles`, `check-payload-schema-coverage`, `check-nexload-adoption`, `check-design-tokens` | all exit 0 |
| `bun test` apps/web | 404 pass, 0 fail |
| `bun test scripts/check-design-tokens.test.mjs` | 31 pass, 0 fail |
| `node scripts/check-design-tokens.mjs --update` | allowlist written as `{}` |

## 2. End-to-end path

| # | Step | Evidence | Result |
| --- | --- | --- | --- |
| 1 | Log in by code | `/auth` → code requested (`POST /rpc/auth/otp/request` 200), challenge hash set on TEST DB, code entered → `POST /rpc/auth/otp/verify` 200 → redirected to `/profile` showing the seeded customer's name | PASS |
| 2 | Add to cart | product `teddy-double-pom-knit-beanie-50568`, "افزودن به سبد خرید" pressed with Enter → status «محصول با موفقیت به سبد خرید افزوده شد.», header «سبد خرید، ۳ کالا در سبد», cart drawer opened with focus inside. Screenshot `P17-T3-product-after-add.jpg` | PASS |
| 3 | Admin enables tax and the pay-on-delivery method | Store settings: tax enabled, rate 1000 bp, prices exclude tax (admin UI, «با موفقیت به‌روزرسانی شد.»). Shipping method `freight` activated, price 95,000 (admin UI). DB check: `tax_enabled=t, prices_include_tax=f, rate=1000`; `freight active=t price=95000` | PASS |
| 4 | Checkout with shipping method and tax | `/checkout`: summary «جمع کالاها ۵۳۷٬۰۰۰ / هزینه ارسال ۱۲۰٬۰۰۰ / مالیات بر ارزش افزوده ۵۳٬۷۰۰ / مبلغ قابل پرداخت ۷۱۰٬۷۰۰ تومان». Freight tile shows «پرداخت هزینه ارسال هنگام تحویل»; selecting it shows «هزینه ارسال: پرداخت هنگام تحویل» | PASS |
| 5 | Pay (double-click) | One `POST /rpc/checkout/orders` (200) and one `POST /rpc/payments/attempts` for the double-click. The attempt returned 500: api log `Zibal payment creation failed … durationMs=8005 … TimeoutError` (sandbox unreachable at that moment). Checkout shows role=alert «ارتباط با سرویس فروشگاه برقرار نشد.» | single-flight PASS; gateway timed out |
| 5a | Payment of order KBX-00001001 — **gateway faked at the CMS service seam** (R-5) | scratch script: `attachGatewayToken` (seam reference) → `prepareVerification` → `decision=verify` → `recordVerification` → `status=succeeded orderId=5`. DB: order 5 `paid`, final 710,700 | PASS (faked at seam) |
| 5b | Payment through the Zibal sandbox (orders KBX-00001002 and KBX-00001003) | Sandbox reachable on later attempts. Redirect host **`gateway.zibal.ir`** (`/start/<trackId>`); sandbox page «پرداخت تستی موفق» → «این یک پرداخت آزمایشی بود و هیچ مبلغی جابه‌جا نشده است.» → «ادامه» → `http://localhost:3000/payment/result?outcome=succeeded&orderId=6` and `…orderId=7`. The sandbox opens the success link in a new tab, which the browser pane blocks; the same link was opened in the tab | PASS (sandbox merchant `zibal`, no money moved) |
| 6 | Success page | `/payment/result?outcome=succeeded&orderId=5`: «پرداخت با موفقیت تأیید شد» + «مشاهده سفارش». Screenshot `P17-T3-payment-result-succeeded.jpg` | PASS |
| 7 | Staff ship; customer sees number, breakdown, tracking | Order 7 (post, tracking required): admin «شروع آماده‌سازی» → «ثبت ارسال» without a code is refused («درخواست با وضعیت فعلی سازگار نیست.»); with tracking code `TEST-TRACK-1003` → DB `shipped`, `tracking_code=TEST-TRACK-1003`. `/profile/orders/7`: «شماره سفارش KBX-00001003», «ارسال‌شده», breakdown 199,000 / 89,000 / 19,900 / 307,900, «پست پیشتاز», «کد رهگیری: TEST-TRACK-1003». Screenshot `P17-T3-order-7-detail.jpg`. (Order 5, courier, shipped without a code: courier needs none) | PASS |
| 8 | Admin cancels a second paid order | Order 6 (KBX-00001002, paid via sandbox): admin cancel with reason → DB `cancelled`; refund 2 `pending`, 338,900. `/profile/orders/6`: «لغوشده», note «این سفارش لغو شده است.», «بازگشت وجه ۳۳۸٬۹۰۰ تومان — در انتظار بازگشت وجه» and the refund destination form | PASS |
| 9 | Customer gives a Sheba | Invalid value first → field `aria-invalid=true`, described by «شماره شبا معتبر نیست.». Fixture Sheba `IR…` (from `packages/contracts/src/refunds/refund-destination.test.ts`) → `POST /rpc/orders/6/refunds/2/destination` → DB `destination_sheba` set (`IR…`) | PASS |
| 10 | Admin settles the refund | Order 6 admin panel, «ثبت پرداخت بازپرداخت» with transfer reference `TEST-TRANSFER-0002` → DB refund 2 `paid`, `transferred_at` set. Customer view: «بازگشت وجه انجام شد (۱۵ آذر ۱۴۰۵)» | PASS |

## 3. Carries (P17-carries.md, this unit)

| Carry | Evidence | Result |
| --- | --- | --- |
| Single preview call per change | Address change (keyboard ArrowDown, 2 addresses): exactly 1 `/rpc/checkout/preview`. Shipping change (ArrowLeft, ArrowRight): 1 preview each. Initial state: 0 browser calls (server-rendered) | PASS |
| Pay single-flight | Double-click: 1 `checkout/orders`, 1 `payments/attempts` | PASS |
| Anonymous reviews list (FIX-JOIN-1) | `curl` without cookies `GET /rpc/products/1/reviews?pageSize=10` → 200, 1 item, rating {average 5, count 1}. Fix round 1: the api `reviews.list` input now matches the cms bounds (max 20, default 10). Live on :3003: no `pageSize` → 200 (page 1, 1 item); `pageSize=20` → 200; `pageSize=21` and `pageSize=100` → 400 `BAD_REQUEST` (was 500). Contract test `packages/contracts/src/api/reviews-list.test.ts` | PASS (fixed in fix round 1) |
| Foreign `getForCustomer` log level (FIX-JOIN-1) | customer 1 opens `/profile/orders/2` → 404 page; cms log `WARN cms CMS operation rejected … operation=orders.getForCustomer … reason=NOT_FOUND status=404`; no ERROR | PASS |
| Review submit copy, approval on | Fix round 1: the success copy moved out of the dialog into a page-level live region (`StatusRegion` in `product-reviews.tsx`). Live: `buyersOnly` off in the admin UI (approval stays on), customer 1 reviews product 59 → DB `pending`; dialog closed; `role=status` on the page reads «دیدگاه ارزشمند شما با موفقیت ثبت شد و پس از بازبینی منتشر می‌شود.» and still reads it 8 s later. Policy restored to buyersOnly on / approval on (DB checked). Screenshot `P17-T3-fr1-review-submit-copy.jpg`. Markup test `product-reviews.test.tsx` | PASS (fixed in fix round 1) |
| Review submit copy, approval off + aggregate | `approvalRequired` off (and `buyersOnly` off, to review an unpurchased product) → status «دیدگاه شما منتشر شد.» rendered, dialog closed, summary «بر اساس ۱ دیدگاه ثبت‌شده». Policy restored to on/on afterwards | PASS (message only flashes; see concerns) |
| Cancelled order footer | «این سفارش لغو شده است.» on order 6 | PASS |
| Expired order footer | Fix round 1: the cms `order-expiry` job (autoRun, every minute) expired orders 8–15 of customer 1 once their payment deadline had passed (cms log `order.lifecycle.transitioned from=pending-payment … to=expired`, no script). `/profile/orders/8`: status «منقضی‌شده», footer «مهلت پرداخت این سفارش به پایان رسیده است.» (page text) | PASS |
| Blog filter server HTML | `curl /blogs?category=style-and-hat-guide`: hidden `category` input with the value, the category link carries `aria-current="true"`, GET form to `/blogs` | PASS |
| Contact subject prefill | `curl /contact?subject=سفارش عمده`: server HTML subject input has `value="سفارش عمده"` | PASS |
| build:ci with local `CMS_URL` | section 1 | PASS (after warm-up) |
| JSON-LD in `/shop/[slug]`, `/blogs/[slug]` (FOUND-5, R-15) | The build prerenders only the `[slug]` shells (no `generateStaticParams`; JSON-LD is a Suspense hole), so the check ran on the server-rendered HTML of `next start`: `/shop/teddy-double-pom-knit-beanie-50568` — 2 `application/ld+json` scripts, graph `Organization, WebSite, Product`; `/blogs/best-winter-gloves-wholesale-guide-45412` — graph `Organization, WebSite` only. 0 `web.seo.jsonld.failed` in build and server logs | PASS (script present); blog graph has no article node (see concerns) |
| Orders paging | 8 more pending orders via the api RPC in the signed-in browser (R-6 bulk) → 12 orders; `/profile/orders` page 1: 10 rows, pagination «صفحه ۱» current; «صفحه ۲» (click and Enter) → 2 rows | PASS |
| Pay-on-delivery note | step 4 | PASS |
| Tax line | step 4 | PASS |
| Refund destination form | steps 8–9 | PASS |
| Gateway redirect host | `gateway.zibal.ir` (step 5b) | PASS |
| RadioTile focus outline | keyboard focus on shipping tile: tile label `data-focus-visible=true`, `outline: solid 2px` accent. Screenshot `P17-T3-checkout-radiotile-focus.jpg` | PASS |
| Discount | `welcome10` → role=alert «این کد تخفیف برای سبد فعلی قابل استفاده نیست.» for customer 1 (per-customer limit 1, already used). Screenshot `P17-T3-cart-discount-error.jpg`. Fix round 1, applied code: a new customer (signed in by code, R-4) with a cart of 6 × 109,000 applies `welcome10` → status «کد تخفیف با موفقیت اعمال شد.», row «تخفیف اعمال‌شده welcome10 − ۵۸٬۸۶۰ تومان» in `text-success-soft-foreground` rgb(36, 111, 76) on rgb(255, 255, 255): contrast 6.08:1 (label, code and amount). Screenshot `P17-T3-fr1-cart-discount-applied.jpg` | PASS |
| No-address link | Fix round 1: the same new customer (no addresses) opens `/checkout` → «نشانی تحویل ثبت نشده است» with the link «افزودن نشانی» → `/profile/addresses`. Screenshot `P17-T3-fr1-checkout-no-address.jpg` | PASS |
| Custom-order / catalog keyboard selection, FOUND-9 | I18nProvider fa-IR landed in 6710125 (P17-B2). Checkout shipping/address groups are vertical: React Aria does not flip Left/Right for vertical groups (ArrowLeft from item 1 → item 4, ArrowRight from 4 → 1; ArrowDown → next) | by design for vertical groups |
| Environment rulings | TEST DB only; SMS off by global default; sandbox merchant `zibal` / CMS seam only | PASS |

## 4. Allowlist (Step 1) and 375 px checks (R-9)

`scripts/design-token-allowlist.json` = `{}`. Computed values at 375×812 (production build):
- product mobile purchase bar: class `purchase-bar-safe-padding`, `padding-bottom: 12px` (= max(0.75rem, env(safe-area-inset-bottom)) with inset 0), bar spans 692–812 px; body padding-bottom 80 px. Screenshot `P17-T3-375-product-purchase-bar.jpg`.
- cart drawer (sheet) footer: `drawer-footer-safe-padding`, `padding-bottom: 16px`, footer bottom = 812, both actions visible. Screenshot `P17-T3-375-cart-drawer-sheet.jpg`. The side drawer's footer slot has no caller today (`_mobile-navigation-drawer.tsx` passes no footer); its rule is present in the built CSS.
- cdn-image placeholder: `.radius-inherit { border-radius: inherit; }` in the built CSS; in the cart drawer the frame chain is `0 < 0 < 0 < 12px` with `overflow: hidden`, so corners clip to the 12 px frame as before.
- shop filter aside at 1280×800: `max-height: 688px` (= 100svh − 7rem), `position: sticky`, `top: 112px`, `overflow-y: auto`.

## 5. Money-path accessibility review (Step 2)

Keyboard plus accessibility tree (`read_page`, DOM name checks) on shop → product → cart → checkout → result, the address dialog, the review dialog and the refund form.

Passes: every button, link and radio on shop, product, cart, checkout and result has a name; the cart drawer, address dialog and review dialog are named dialogs that take focus on open; the address and review dialogs return focus to their trigger on close; the add-to-cart, address-save and discount-error results are announced (role=status / role=alert); invalid address and Sheba fields get `aria-invalid` and `aria-describedby` to the error text.

Fixed in this unit: the cart discount code input was named only by its placeholder → `aria-label="کد تخفیف"` (commit `dfc8460`, test in `cart-order-summary.test.tsx`).

Open findings at the first review (fix round 1 status in section 6: 1 address dialog, 2 cart drawer, 3 and 4 fixed):
1. Form errors are not announced on submit: address dialog and refund destination form leave focus on the submit button; the error is only attached via `aria-describedby` (no live region, no focus move to the first invalid field).
2. Focus is lost to `<body>` after: closing the cart drawer that add-to-cart opened (the add button is replaced by the in-cart controls); submitting the refund destination (the form unmounts, no status message); changing the orders page.
3. Review submit message is rendered inside the dialog, which closes on success, so the moderation / published copy is visible only for an instant (FIX-JOIN-2 concern 3, confirmed live).
4. Category radios on /shop take the image placeholder text into their accessible name when the category image fails («تصویر در دسترس نیستکلاه»): `cdn-image` gives the fallback `role="img"` an `aria-label` of the fallback label when `alt` is empty.
5. HeroUI defaults in English: dialog close buttons are named "Close".
6. The refund destination fields are not in a `<form>`: Enter in a field does not submit.

## 6. Fix round 1 (review findings)

Stack for the live checks: cms `next dev` :3001 (TEST DB), api `bun run src/index.ts` :3003, web `next dev` :3000 (`NEXT_PUBLIC_API_URL`/`API_INTERNAL_URL=http://localhost:3003/rpc`). Stopped by PID afterwards; ports 3000, 3001, 3003 free (3002 still held by the pre-existing PID 18174).

Section 5 findings, after fix round 1:

| # | Finding | Fix | Live evidence | Result |
| --- | --- | --- | --- | --- |
| 1a | Address dialog errors not announced | On a failed submit, the errors are committed and focus moves to the first invalid field (`focusFirstInvalidField`: invalid input/textarea, or the trigger of an invalid select) | `/profile/addresses` → «افزودن نشانی» → «ذخیره نشانی» empty: focus on input «نام گیرنده», `aria-invalid=true`, described by «نام گیرنده را وارد کنید.»; 7 invalid fields; the province select trigger matches the selector. Screenshot `P17-T3-fr1-address-dialog-first-invalid-focus.jpg` | PASS |
| 1b | Refund destination errors not announced | Same helper in `_refund-destination-form.tsx` | re-run live in fix round 2 (section 7, row 1b) | PASS |
| 2 | Focus lost to `<body>` after closing the cart drawer that add-to-cart opened | The drawer remembers its opener; `finalFocus` returns to it, or, when it unmounted, to the visible control marked `data-cart-focus-return="replacement"` (the in-cart checkout link, desktop and mobile bar), else the header cart button (`trigger`) | product 60: «افزودن به سبد خرید» with Enter → drawer «سبد خرید» takes focus → Escape → focus on link «تکمیل خرید و تسویه حساب» (`/checkout`, `:focus-visible`). Screenshot `P17-T3-fr1-cart-drawer-focus-return.jpg` | PASS |
| 3 | Review submit copy lost when the dialog closes | page-level live region (section 3) | section 3 | PASS |
| 4 | Fallback text leaks into the category radio names | Decorative fallback (empty alt): no role, no label, visual text `aria-hidden`; an explicit `alt=""` now wins over the media alt; the category tile image is decorative (the title names the radio) | `/shop` (category images fail locally): names «کلاه», «بافت و زمستانی», … with no fallback or product-title text; 8 fallbacks with no role, text `aria-hidden=true` | PASS |

Still open after fix round 1 (closed in fix round 2, section 7):
- focus after the refund destination submit (the form unmounts) and after an orders page change;
- HeroUI dialog close buttons are named "Close" (English);
- the refund destination fields are not in a `<form>` (Enter does not submit);
- new observation: the review dialog title and body fields are named only by their placeholder text.

Gate status after fix round 1 was CONDITIONAL; see section 7.

## 7. Fix round 2 (FIX-P17-1, commits `d589e22`, `d45aa58`)

Stack: cms `next dev` :3001 (TEST DB), api `bun run src/index.ts` :3003, web `next dev` :3000 (`NEXT_PUBLIC_API_URL`/`API_INTERNAL_URL=http://localhost:3003/rpc`). Stopped by PID; ports 3000, 3001, 3003 free; 3002 still held by the pre-existing PID 18174. Test data: admin cancelled seeded order 2 (KBX-SEED-1002, processing) with a test reason → refund 24 `pending`, 1,219,600; storefront signed in as the seeded password customer who owns it.

| # | Item | Fix | Live evidence | Result |
| --- | --- | --- | --- | --- |
| 1 | Refund fields not in a form | HeroUI `Form` (`validationBehavior="aria"`) around content and footer; submit button `type="submit"` | `/profile/orders/2`: one `<form>` holds both inputs and «ثبت اطلاعات حساب» (`type=submit`); Enter in the empty «نام صاحب حساب» submits | PASS |
| 1b | Refund errors announced (re-run) | `focusFirstInvalidField` on the form | after that Enter: focus on «شماره شبا», `aria-invalid=true`, described by «شماره شبا را وارد کنید.». The holder error was English ("Too small: …"); the contract now says «نام صاحب حساب را وارد کنید (حداقل ۲ نویسه).». Screenshot `fix-P17-1-refund-error-focus.png` | PASS |
| 1c | Focus after refund submit | `RefundDestinationSaved`: `role=group`, `aria-label` «اطلاعات حساب ثبت شد», `tabIndex=-1`, focused on mount | fixture Sheba `IR…` + holder, Enter → form gone, focus on the group «اطلاعات حساب ثبت شد» («بازگشت وجه پس از بررسی واحد مالی به همین حساب واریز می‌شود.»); DB refund 24 has a destination Sheba (`IR…`). Screenshot `fix-P17-1-refund-saved-focus.png` | PASS |
| 2 | Orders page change | `<ul aria-label="فهرست سفارش‌ها" tabIndex={-1}>`, focused after the new page renders | `/profile/orders` (seeded customer, 2 pages): «صفحه ۲» → focus on `UL` «فهرست سفارش‌ها» (2 rows), «صفحه ۲» `aria-current` | PASS |
| 3 | English "Close" | `shared/ui/dialog-close-trigger.tsx` (`ModalCloseTrigger`, `AlertDialogCloseTrigger`, `DIALOG_CLOSE_LABEL`), used by all 6 Modal/AlertDialog sites; drawer sheet uses the same constant | review dialog, product lightbox, cart drawer, address dialog, address delete alert dialog: close button «بستن»; 0 elements named "Close" on the product page with the cart drawer open | PASS |
| 4 | Review dialog fields | Labels were already bound (`aria-labelledby`); the body is now required, its error is bound to the field, and an invalid submit focuses it | names «عنوان دیدگاه (اختیاری)», «متن دیدگاه شما * الزامی»; empty submit → focus on the textarea, `aria-invalid=true`, described by «لطفاً تجربه خرید خود را کامل‌تر بنویسید (حداقل ۳ نویسه).»; close «بستن» returns focus to «ثبت دیدگاه جدید». Screenshot `fix-P17-1-review-dialog-error-focus.jpg` | PASS |
| 5 | Freight tile «رایگان» | tile price branches on `paymentMode` (ts-pattern, exhaustive): pay-on-delivery → «پس‌کرایه»; prepaid 0 → «رایگان» | `/checkout`: «پست» and «باربری» (pay-on-delivery) show «پس‌کرایه»; prepaid tiles show their price. Screenshot `fix-P17-1-freight-tile.jpg` | PASS |

No screenshot shows a phone, code, token or Sheba.

**Gate status: PASS.** Every control on the checked surfaces has a name, every form error is announced (focus moves to the first invalid field, which is described by its error), and focus moves into each dialog and returns (or to a named replacement target when the opener or form unmounts).

### 7b. Fix round 3 (FIX-P17-3, commits `c6fba59`, `22a2b60`)

Stack: cms `next dev --webpack` :3001 (TEST DB), api `bun run src/index.ts` :3003, web `next dev` :3000 (`NEXT_PUBLIC_API_URL`/`API_INTERNAL_URL=http://localhost:3003/rpc`, `CMS_URL=http://localhost:3001`). Stopped by PID; ports 3000, 3001, 3003 free; 3002 still held by PID 18174. Test data: TEST DB customer 151 got the seed customer's password hash so its pending refund 40 (order 129) could be filled; refund 40 now has the fixture Sheba (`IR…`). One test product added to customer 151's cart.

| # | Item | Live evidence | Result |
| --- | --- | --- | --- |
| 1 | Orders page change, visible focus | `/profile/orders` (seed customer, 2 pages): Tab to «صفحه ۲», Enter → focus on `UL` «فهرست سفارش‌ها» (2 rows), `:focus-visible` true, outline `solid 2px`, offset 3px (global focus ring). Screenshot `fix3-orders-page-change-focus.jpg` | PASS |
| 2 | Refund saved region | `/profile/orders/129`: holder «ن» + Enter → focus on the holder field, described by «نام صاحب حساب را وارد کنید (حداقل ۲ نویسه).» (web copy; contract has no Persian). Full holder + Enter → focus on `role=group`, no `aria-label`, `aria-labelledby` → «اطلاعات حساب ثبت شد», `:focus-visible` true, outline `solid 2px`. Screenshot `fix3-refund-saved-focus.png` (cropped; no address or phone) | PASS |
| 3 | Freight tile wording | `/checkout`: «باربری» and the pay-on-delivery «پست» tiles show «پرداخت هنگام تحویل»; with «باربری» selected the summary «هزینه ارسال» shows «پرداخت هنگام تحویل»; «پس‌کرایه» absent from the page. Screenshot `fix3-freight-tile-summary.jpg` | PASS |

No screenshot shows a phone, code, token or Sheba.
