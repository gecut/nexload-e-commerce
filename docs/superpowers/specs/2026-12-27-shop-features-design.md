# Shop features: design

Date: 2026-12-27. Source: the owner's brief of the same day. The plan that builds this is `docs/superpowers/plans/2026-12-27-shop-features.md`.

The shop is a base for many shops. Every feature here is generic. The project is not in production: the old structure is replaced, nothing is kept for compatibility, and the migrations end as one fresh baseline.

## 1. Home page (closed)

**Rule.** The shop's client can do four things: reorder sections, pick a ready-made variant, show or hide a section, change the banner photo. Nothing else is stored, so nothing else can be changed.

**Global `home-page`** («صفحه اصلی», group «محتوای سایت»), with drafts and autosave:

| Field | Type | Rule |
| --- | --- | --- |
| `heroVariant` | select `full`, `compact` | The hero is always first and always visible |
| `sections` | array of `{ key, variant, visible }` | Exactly the keys below, each once |
| `bannerImage` | upload to `media`, optional | Rules below; empty means our default photo |

| Key | Variants | Default order and state |
| --- | --- | --- |
| `about` | `story` | 1, shown |
| `brands` | `marquee` | 2, shown |
| `categories` | `tiles`, `grid` | 3, shown |
| `products` | `band` (accent band), `grid` (white) | 4, shown |
| `custom-order` | `panel` | 5, shown |
| `banner` | `split`, `overlay` | 6, shown |
| `portfolio` | `gallery` | 7, hidden |
| `articles` | `carousel`, `grid` | 8, shown |
| `faq` | `hub` | 9, shown |

- **Hero pinned.** It holds the only `h1`, the header clearance and the white header state. A page without it breaks the design, so the panel says that it is always first.
- **Closed on three levels.** The panel shows a list with move up, move down, show/hide and variant, without add, remove or paste. The server refuses a list that misses, repeats or invents a key. The reader repairs a bad stored list with the defaults and logs one warning.
- **Any order looks right.** Every section owns the same outer space. Rules that depend on neighbours live in the page composition, not in the panel: a full-width band that comes last gets space before the footer, and the hero arrow points to the first section after the hero.
- **Empty sections disappear.** Live sections return nothing below their minimum content (brands: 3 with a logo).
- **`brands`** shows the shop's own brands that have a logo, linked to the filtered shop list. The row moves; hover and a button stop it. The empty static `brandLogos` list goes away.

**Banner slot.** One contained block, 16:9, at every width. Phone: photo, then text below it. Desktop: `split` puts the photo beside a solid text panel; `overlay` lays a solid white panel on the lower start corner of the wide photo. Text never stands on the photo itself, so any photo stays readable. Title, text and button are our code. The name in code is `banner` section / `bannerImage`; the announcement strip keeps `bannerText`.
- Accepted photo: at least 1280×720 and a ratio within 3% of 16:9. Media are stored within 1920×1920, so the text for staff asks for 1920×1080.
- The refusal names the real size of the photo and the wanted size.
- Default photo: `banner-default`, a static 1920×1080 asset we compose from our own hat pictures. The two old candidates cannot be used: `hero-bg.png` is blank and `public/images/banner.webp` shows another shop's logo. The latter is deleted.

**Preview before publishing.** Payload live preview with two sizes, phone and desktop. The panel opens `/preview/home?token=…` on the storefront. The CMS builds the address from its `SITE_URL` and signs the token (HMAC); it lives 55 to 60 minutes, so that the address, and with it the frame, stays the same for five minutes. The storefront passes it to `content.getLanding`, and the CMS checks it and answers with the draft. No cookie, no draft mode, no new secret in the storefront. The page is dynamic, `noindex`, and refreshes when the panel saves. Anonymous REST reads never return a draft: `read` limits visitors to published data and `readVersions` is for staff.

## 2. Pricing: timed sale

**One rule, one function.** `quoteVariantPricing(items, now)` in `packages/schema` is the only place that decides a price. Unit price = the lower of the active sale price and the tier price. The tier price is computed from the normal price. They never combine. When both are equal, the sale wins. `PricingSource` gains `"sale"`. `nextTier` names only a tier that is cheaper than the current unit price.

**Variant fields:** `salePrice`, `saleFrom`, `saleUntil` (day and time). All three or none. `salePrice` is lower than `price`; `saleUntil` is after `saleFrom`; the window includes its start and excludes its end. `compareAtPrice` is removed: the struck price is the normal price, so no false discount can be shown.

**Exactly on time.**
- Cart, preview and order placement use the server clock at the time of the call.
- Public projections carry what the page needs to switch by itself. A variant carries `sale: { price, startsAt, endsAt } | null`, only when active or starting within one hour, so a later sale stays secret. A card carries `priceChange: { at, … } | null`, the card's prices after the next boundary within one hour.
- Client price components switch at that moment. First render uses the server's `asOf` time, so hydration matches.
- Job `applySaleBoundaries` (each minute) compares a stored `saleLive` flag with the clock, corrects it, reindexes the products and sends the cache tags. The flag is only the job's memory; no price is read from it.

**Order total.** `placeOrder` takes `expectedTotal` from the preview the customer saw. The server computes the total itself. If they differ, no order is created and the answer is `PRICE_CHANGED`; checkout reloads the amounts and tells the customer. A discount code or a shipping method that is no longer valid gives the same answer.

A discount code still applies on the cart subtotal, after sale and tier prices.

## 3. Brand

Collection `brands`: `title`, `slug`, `logo` (optional). Only an admin deletes a brand, and only when no product has it. `products.brand` is an optional relationship. Shop list: `?brand=` (repeatable) with counts. Product page: a brand row linked to the filtered list, and `brand` in JSON-LD. No published product with a brand: no filter, no row, no section.

## 4. Filter and sort

- `inStock=1`: at least one active variant with stock. `onSale=1`: at least one active variant with stock and a sale active now. The on-sale filter is offered only while such a product exists. Quantity tiers are not a "discounted" product. Stock, sale and price range are checked one by one over the variants of a product; different variants may answer them.
- `sort=best-selling`: `products.salesScore`, units sold in the last 30 days in orders that are paid, processing, shipped or delivered; ties go to the newest. Job `refreshSalesScores`, hourly, one SQL statement, writes only changed rows. Not shown in the panel form.
- Both listing paths (PostgreSQL and Meilisearch) support all of it. Stock changes enqueue a search sync.

## 5. Product and category SEO

The fields exist. They get plain labels («عنوان در گوگل», «توضیح در گوگل») and a place in the panel, travel through the contracts and are used by the metadata. Empty means the automatic text. Categories: page 2 and later keep their page suffix.

## 6. Returns

**One request is one order line**: item, quantity, reason, explanation (required), up to 3 photos. The manager can then approve one item and refuse another. The form offers the next item after a request is sent.

**Collection `order-returns`:** `order`, `orderItem`, `customer`, `quantity`, `reason`, `description`, `photos`, `status`, `staffReply`, `decidedAt`, `decidedBy`, `outcome`, `closedAt`, `closedBy`, `refund`.

```text
pending ──approve(reply)──▶ approved ──close(outcome, optional refund record)──▶ closed
   └────reject(reply)────▶ rejected
```

**Eligible** when all are true, checked on the server under a lock on the order:
- `returns.enabled`;
- the order is delivered, or shipped when the window starts at shipping;
- now is not later than the end of the Tehran day `start + windowDays`;
- the product is in no excluded category, and in no child of one;
- the reason is accepted;
- quantity ≤ ordered − quantity in requests that are not rejected.

A rejected item can be requested again inside the window, so "send it again with a photo" works.

**Settings kept:** `enabled`, `windowDays` (from 1), `windowStartsAt`, `acceptedReasons`, `excludedCategories`, `conditionText`. **Removed:** `excludeCustomMade` (a custom order is another flow and never offers a return) and the two shipping-payer choices (they would change nothing; the shop writes it in `conditionText`, which the customer reads before the form).

**No automatic money or stock.** Approving and closing change only the request. When closing, an admin can record a refund that was already transferred: amount, date, tracking number. It creates a settled `order-refunds` row (cause `return`), updates the payment's refunded amount, writes the order event, and sends the customer the usual refund message, because the money has moved. It opens no pending refund and asks for no bank account. It cannot exceed what is refundable.

**Roles.** Support reads requests. Only an admin decides, closes and records a refund.

**Photos.** Collection `return-photos`: private files, re-encoded to WebP without EXIF data, 5 MB each, JPEG/PNG/WebP. Read only through the API by the owner of the order, or by staff in the panel.

**Messages.** SMS and in-app: `return-approved`, `return-rejected`. SMS to admins: `admin-new-return`. The customer reads the reply and the outcome on the order page.

## 7. Back-in-stock alert

**Collection `stock-alerts`:** `customer`, `variant`, `status` (`waiting`, `notified`, `cancelled`), `requestedAt`, `notifiedAt`, `nextAttemptAt`. One row per customer and variant (unique index); asking again after a message sets it back to `waiting`.

**Product page.** A sold-out variant can be selected. The purchase area then offers the alert instead of the cart. A guest gets the existing account dialog on the same page; the request is saved after sign-in. The same place cancels it. The text says that the message does not reserve the item. The offer is hidden while the SMS switches do not allow this message; saving the SMS settings refreshes the cached product pages.

**Sending is driven by state, not by events.** Job `sendStockAlerts` (each minute) looks for waiting rows whose variant is active, published and in stock. So every way stock returns is covered: panel, cancel, expiry, publishing.
- One transaction per row: lock the row, read the stock again, queue the SMS, mark `notified`. No duplicate, and it stops when the stock is gone.
- Per run and variant it sends no more messages than units in stock, so one unit does not call five hundred people at once. An alert reserves nothing: while the unit is unsold, the next run writes to the next customers.
- SMS off: rows keep waiting. Limit per phone reached: tried again one hour later. An alert goes out only while the phone has used less than half of its daily limit (at least one message), because login codes share that counter.
- At most 30 waiting alerts per customer.

**Panel.** The waiting count stands on each variant and in its list. A start-page card lists the most awaited sold-out variants.

## 8. Invoice and packing slip

- Customer: «چاپ فاکتور» on a paid order opens a clean print page: shop, order number and date, buyer, address, lines, discount, shipping, tax, total, refunds. In code it is a *receipt*, because "invoice" is already the payment SDK's record.
- Panel: «چاپ فاکتور» and «چاپ برگه بسته‌بندی» in the order. The packing slip has no price: items, quantity, stock code, receiver, phone, address, shipping method.
- One contract projection feeds both invoices. The payment date is the date of the order's `paid` event. The panel also prints an unpaid order, and the paper says so.

## 9. Account security

Phone and password change on the profile, both with the same first step, **proof**: the current password, or a code sent to the current number.
- Phone: proof → code to the new number → change. Two codes are needed when there is no password.
- Password: proof → new password. It also sets a first password.
- After either: every other session ends, this one stays, and an SMS goes to the current (for a phone change, the old) number. This SMS has no switch, like the login code.
- A challenge is bound to customer, purpose and phone. The public sign-in refuses these codes. Every sign-in operation of the CMS is for `apps/api` only: some answer with a code, so not even an admin may call them. A wrong password or code never answers `UNAUTHORIZED`, because that would sign the customer out.
- Limits per customer on proofs and codes: five codes per hour for each purpose.

An open session alone therefore changes nothing, and the owner is told.

## 10. Statistics

Umami, self-hosted, optional. `NEXT_PUBLIC_UMAMI_URL` and `NEXT_PUBLIC_UMAMI_WEBSITE_ID`; one missing means no script and no call. Events: `view-product`, `add-to-cart`, `begin-checkout`, `purchase`.
- Sent from the browser, all four. A server event for `purchase` alone would count buyers whose browser blocks the other three, and the funnel would be wrong. Sales figures stay in the panel, from the ledger.
- `purchase` is sent on the result page only for an order the server confirms as paid, once per order in this browser. If the order is not paid yet, the page asks again after 5, 25 and 85 seconds.
- Data: product id, quantity, amount, item count. No name, phone, address, customer or order id. Addresses are cleaned before sending: no query string, and ids in paths become `:id`.
- An optional `analytics` profile in `docker-compose.prod.yml` runs Umami.

## 11. Seed

`pnpm --filter cms seed [essential|catalog|demo]`, default `demo`; each level includes the ones before it.

| Level | Content | Rerun | Production |
| --- | --- | --- | --- |
| `essential` | settings, home page, menu, legal page titles, shipping methods | creates what is missing, never overwrites | yes |
| `catalog` | brands, categories, products, articles, FAQ | updates by natural key | yes |
| `demo` | staff, customers, orders in every status, payments, returns in every status, waiting alerts, reviews, discounts, custom orders | same rows again, no duplicates | never |

- Dates are relative to the run. Order lines, totals, stock, payments, settlements and refunds agree and are checked at the end of the run.
- No SMS provider and no payment method. Outbox rows are stored as delivered.
- `demo` also refuses a database that is not a demo shop: one with an SMS provider, a payment method or other staff.
- `seed-production.ts` is removed. The CMS image can run `essential` and `catalog`.

## 12. Panel start page

New rows: requests waiting for a decision, and approved returns waiting to be closed. New card: most awaited variants.

## 13. Trade-offs to tell the owner

1. The hero cannot be moved or hidden.
2. The first visitor after a sale boundary may receive a page built before it; the page corrects the price itself.
3. An SMS that is already queued cannot be withdrawn if the item sells out in those seconds.
4. Changing the phone needs the old phone or the password. Without both, support must help.
5. Statistics do not see browsers that block them.
