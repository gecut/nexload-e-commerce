# Project knowledge base

This document is the compact cross-domain map for an LLM. Field-level truth remains in `packages/schema`; transport truth remains in `packages/contracts`; runtime behavior remains in the owning app.

## Status vocabulary

- **Implemented:** evidenced by the current source and usable in the current product.
- **Prototype / Demo:** UI or local behavior that intentionally does not create production state.
- **Planned:** confirmed product requirement that is not implemented.
- **TBD:** an unresolved technical or business detail; do not infer an enum, formula, schema, or API.
- **Legacy:** retained source or documentation that is not the current path; verify before reuse.

## Product and repository

Kolahatbox is a Persian/RTL hat commerce product with two implemented business domains: catalog commerce and custom hat ordering. The repository is a pnpm/Turborepo workspace with three apps and shared packages:

| Area | Responsibility | Source of truth |
| --- | --- | --- |
| `apps/web` | Next.js storefront, routes, rendering, URL state, browser interaction | route files and `src/modules` |
| `apps/api` | Bun/oRPC BFF, sessions, browser commands, payment gateways, SMS sending (SDK worker, login code) | `src/routes/rpc.ts`, `src/modules` |
| `apps/cms` | Payload/PostgreSQL, authorization, persistence, transactions, jobs, admin, SMS and payment state | `src/payload.config.ts`, `src/modules` |
| `packages/schema` | framework-independent entity fields and domain helpers | `src/modules/*/*.entity.ts` |
| `packages/contracts` | CMS/API input-output contracts and projections | `src/modules/api/api.contract.ts`, `src/modules/cms/cms.contract.ts` |
| `packages/observability` | shared logging/tracing/error primitives | `src` |

Allowed runtime graph: `Browser → API → CMS → PostgreSQL`; public server reads may use `Web → CMS`. Only CMS may initialize Payload or access PostgreSQL. See [SERVICE-BOUNDARIES.md](./SERVICE-BOUNDARIES.md).

## SDK concern ownership

The repository builds on `@nexload-sdk/*` packages. The table lists the owner of each cross-cutting concern and the workspace that hosts it. **Adopted** means the owner is imported in source today; **Planned** means the local implementation named in the last column is still the running code. The full matrix is in [NEXLOAD-SDK-ADOPTION.md](./NEXLOAD-SDK-ADOPTION.md).

| Concern | Owner package | Workspace | Status | Running implementation |
| --- | --- | --- | --- | --- |
| Logging | `logger` through `@repo/observability` | `packages/observability`, all apps | Adopted | `packages/observability/src/modules/logging/logger.service.ts` |
| Entity definitions | `payload-schema` | `packages/schema` | Adopted | `packages/schema/src/modules/*/*.entity.ts` |
| Payload field compilation | `payload-schema/payload` | `apps/cms` | Adopted | `payloadFields(entity).all()` in each collection and global |
| Money, Jalali date and slug fields | `payload-fields` | `packages/schema` | Adopted | `packages/schema/src/modules/fields/semantic-fields.util.ts` |
| CMS operations | `payload-operations` | `packages/contracts`, `apps/cms`, `apps/api`, `apps/web` | Adopted | `packages/contracts/src/modules/cms/cms.contract.ts`, `apps/cms/src/payload.config.ts` |
| Rich text | `payload-editor` | `apps/cms` | Adopted | `apps/cms/src/shared/lib/rich-text-editor.util.ts` |
| Health endpoints | `healthcheck` and its adapters | all apps | Adopted | `apps/*/src/modules/health/*manager.service*.ts`, `apps/*/src/modules/health/*.endpoint*.ts` |
| Session tokens | `jwt` | `apps/api` | Adopted | `apps/api/src/shared/lib/session.util.ts` |
| Environment variables | `@t3-oss/env-core`, `@t3-oss/env-nextjs` | all apps | Adopted | `apps/api/src/shared/lib/env.constants.ts`, `apps/cms/src/shared/lib/env.constants.ts`, `apps/web/src/shared/lib/env.constants.server.ts` |
| Exhaustive branching | `ts-pattern` | all apps, `packages/schema`, `packages/contracts` | Adopted | `match().exhaustive()` for closed unions; ESLint forbids `SwitchStatement` |
| Persian digits, mobile, postal code, money, Jalali dates | `persian` | `packages/schema`, `apps/api`, `apps/cms`, `apps/web` | Adopted | `packages/schema/src/modules/fields/semantic-fields.util.ts`, `apps/cms/src/shared/lib/staff-format.util.ts`, `apps/cms/src/admin/fields/percent-entry.util.ts`, `apps/cms/src/modules/notifications/message-plan.util.ts`, `apps/web/src/shared/lib/format.util.ts`, `apps/web/src/modules/auth/phone-field.comp.client.tsx` |
| Cache invalidation | `payload-revalidate` | `apps/cms`, `apps/web` | Adopted | `apps/cms/src/modules/integration/revalidation.adapter.ts`, `apps/cms/src/modules/integration/cache-tags.util.ts`; receiver in `apps/web/src/app/api/revalidate/route.ts`; tag map in `packages/contracts/src/modules/cache/tags.constants.ts` |
| Metadata, sitemap, robots, JSON-LD (stage 1) | `seo`, `seo/next` | `apps/web` | Adopted | `apps/web/src/shared/lib/seo.service.server.ts`, `apps/web/src/modules/site-chrome/sitemap.service.server.ts`, `apps/web/src/modules/site-chrome/robots.service.server.ts`, `apps/web/src/shared/ui/json-ld-script.comp.server.tsx` |
| CMS SEO fields (stage 2) | `seo/payload` | `apps/cms` | Planned | `seoTitle`, `seoDescription` entity fields |
| Payload config baseline | `payload-preset` | `apps/cms` | Adopted | `nexloadPreset` in `apps/cms/src/payload.config.ts` |
| Side effects after commit and audit | `payload-hooks` | `apps/cms` | Adopted (via `payload-preset`) | `nexloadPreset` in `apps/cms/src/payload.config.ts` |

## Domain model

Canonical entities are defined under `packages/schema/src` and materialized by Payload collections in `apps/cms/src/modules`.

- **Identity:** `Customer`, `AuthChallenge`, `Staff`, `ServiceAccount`. Customer identity is a normalized Iranian mobile number. OTP challenges are hashed, expiring, attempt-limited records. Password login/reset is also implemented; OTP remains the primary phone flow.
- **Catalog:** `Product` (`draft | published | retired`), `ProductVariant` (SKU, price, sale price with a start and an end, stock, active flag, quantity tiers), `Brand` (at most one per product), `Category`, `Tag`, `Media`, and join entities for product relations. `products.salesScore` counts the recent sales for the best-selling order; `product-variants.saleLive` is only the memory of the sale job.
- **Cart/checkout:** `Cart`, `CartItem`, `ShippingMethod`, `Discount`, product/category discount scopes, and `DiscountRedemption`. CMS revalidates publication, active variant, stock, quantity, price tiers, discount eligibility, address and shipping at quote/place-order time.
- **Orders:** `Order`, `OrderItem`, and `OrderEvent`. Orders snapshot customer, address, shipping, discount, product, quantity, unit price, and pricing tier data. Current statuses are `pending-payment`, `paid`, `processing`, `shipped`, `delivered`, `cancelled`, `expired`.
- **Payments:** one `Payment` belongs to one `Order` (`purpose: "full"`) or one `CustomOrder` (`purpose: "deposit" | "balance"`) and tracks amount, paid/refunded amounts and status. The SDK collections `payment-invoices`, `payment-attempts` and `payment-verifications` provide provider attempts and verification evidence, `payment-settlements` books each captured attempt once, and `order-refunds` holds the refunds that an admin pays by bank transfer (ordinary orders only; custom-order refunds happen outside the site).
- **Returns:** `OrderReturn` (`pending | approved | rejected | closed`) asks to send back a quantity of one order line, with private `ReturnPhoto` files. The rules are in `commerce-policy.returns`.
- **Customer features:** `Address`, `WishlistItem`, `StockAlert` (one row per customer and variant), `Review`, and `Notification` records. Reviews submitted by authenticated customers require moderation; public reads expose approved reviews only.
- **Content/inquiries:** `Article`, `ArticleCategory`, `Page`, `FAQ`, `Navigation`, `StoreSettings`, `HomePage` and `Inquiry` (`contact | supplier`). `HomePage` holds the order, variant and visibility of a closed list of sections and the banner photo; the texts and the look of the sections are code. The supplier/cooperation flow is implemented as an inquiry, not a custom-order persistence model.
- **Integration:** `OutboxEvent` drives the notification projector job. The projector queues SMS in the SDK `sms-messages` collection; `apps/api` sends them through its queue worker (see `docs/operations/SMS.md`). Cache invalidation does not use the outbox.

## Implemented flows

### Catalog and pricing

`GET /catalog/products` supports page/pageSize, query, category, tags, brands, `inStock`, `onSale`, min/max price and `newest | best-selling | price-asc | price-desc`. Price filters and price order use the price that is valid now. Stock, sale and price are independent filters: a product matches when each of them fits one of its variants. `GET /catalog/products/{slug}` returns a published product detail with categories, tags, gallery and variants. A variant's quantity tiers use strictly increasing minimum quantities and discount basis points; the highest tier whose minimum is met gives the tier price. While a sale runs, the customer pays the lower of the sale price and the tier price ([CURRENCY-AND-PRICING.md](./CURRENCY-AND-PRICING.md)). Jobs follow the clock: `applySaleBoundaries` (every minute) refreshes search and cached pages when a sale starts or ends, and `refreshSalesScores` (hourly) counts the sales. Prices are non-negative safe integers in IRT/Toman. The storefront displays Toman; only the API payment-provider boundary converts Toman to Zibal Rials and converts verified Rials back.

### Cart, checkout and order

The browser calls API cart commands; CMS owns the cart and computes tier pricing. Checkout first previews shipping/discount/final amount, then `POST /checkout/orders` uses an idempotency key and the total that the customer saw (`expectedTotal`), and creates a `pending-payment` order with snapshots and a payment deadline. A total that is no longer true, or a discount code or shipping method that no longer fits, answers `PRICE_CHANGED`, and the checkout shows the new amount. Cart/checkout reject unpublished products, inactive variants and insufficient/current stock. Payment expiry releases stock through the CMS expiry job. Customer order commands are `list`, `detail`, `receipt` (the printable page) and `cancel`; a shipped or delivered order can also take return requests; staff transitions the paid order sequentially through processing, shipped and delivered.

### Payment

`POST /payments/attempts` creates an idempotent provider attempt for an order and returns the redirect URL. The API calls the provider; CMS owns the attempt/payment transaction and verifies the callback evidence. Successful verification changes the attempt to `paid`, payment to `paid`, and order to `paid`; failed/expired attempts do not claim success. Refunds are represented separately and cannot exceed the paid amount.

### Authentication and customer access

API routes include OTP request/verify, password login/reset, session introspection and sign-out. OTP uses a challenge token and six-digit code; customer phone is normalized to `+989XXXXXXXXX`. A signed-in customer changes the phone or the password after a proof of identity, and every other session ends. Profile completion collects first and last name. Personalized reads and mutations require the API session; CMS re-checks customer ownership through customer assertions. Profile routes expose account overview, addresses, orders, notifications and wishlist.

### Reviews and notifications

An authenticated customer may submit a review only for a qualifying paid/processing/shipped/delivered order item. The review starts pending moderation; CMS staff approve or reject it with two buttons on the review page (`reviews.moderate`), which store who decided and when. Public review listing returns approved records. Order transitions and return decisions project in-site notifications; SMS delivery is an asynchronous job and is not a synchronous guarantee of order-state change.

## Frontend routes and content

Storefront routes are under `apps/web/src/app/(storefront)`: landing `/`, shop listing/category/pagination, product `/shop/[slug]`, cart, checkout, payment result, auth, profile (including `/profile/custom-orders` and `/profile/custom-orders/[id]`), `/preview/home` for the preview of the panel, blogs, portfolio, about, contact, cooperation and `/custom-order` (`/custom-order/demo` is removed). The receipt `/profile/orders/[id]/receipt` has its own route group `(print)` without header and footer. Shop filter state is URL-backed and supports desktop sidebar filters plus compact mobile controls. `apps/web/src/modules` owns feature UI; `src/shared` owns layout, API client, formatting and reusable UI. The site is Persian/RTL and uses HeroUI 3 with Solar Icons and Peyda assets.

CMS content is exposed through server-side CMS operations and cached storefront reads. Payload Admin is staff-authenticated and localized to Persian; collection access is separate from public read access.

### Staff panel

The panel is Payload Admin with its official extension points. Paths are under `apps/cms/src`.

- **Presentation:** one plugin, `shared/lib/admin-presentation-plugin.config.ts`, attaches the field and cell components to every collection and global, and applies the form layout, list options and menu group that are set for it.
- **Screens:** one entry per screen in `shared/lib/_admin-view-*.constants.ts` holds the columns, search fields, status tabs and form layout. A global has no list, so its entry holds only the form. The config does not load when an entry names an unknown field, places a field twice or leaves out a visible one.
- **Work queues:** `admin/work-queues/queues.constants.ts` is the only list of waiting and ongoing work. The menu and the start page count from it.
- **Start page:** `admin/widgets/dashboard.config.ts` registers the widgets and chooses them by role. All staff see waiting work, ongoing work, the oldest waiting orders, low stock and the sold-out models that most customers wait for. Only an admin also sees received money, best sellers and the state of SMS and payment; these three widgets check the role themselves.
- **Home page:** `admin/home-page` draws the list of sections and the preview beside it.
- **Printing:** the order page prints an invoice and a packing slip, the custom order page a workshop card, all on `shared/ui/print-sheet.comp.tsx`.
- **Menu by role:** `hiddenUnlessAdmin` (`shared/lib/principal.access.ts`) takes a screen out of the panel of an employee. It does not change read access through the API.
- **Texts:** a field keeps its label, help and options in its entity in `packages/schema`. The labels of statuses and events of orders and custom orders, and of statuses and causes of refunds, stand in `packages/schema/src/modules/{orders,custom-orders}/labels.constants.ts` and `packages/schema/src/modules/payments/refund-labels.constants.ts`. Names and help of a screen stand in its collection or global file, names of tabs and sections in its view entry. The collections of the payment and SMS packages have their texts in `shared/lib/_admin-sdk-copy.constants.ts`. Texts that replace those of Payload and the editor stand in `shared/lib/_admin-translations.constants.ts`. `apps/cms/test/panel-texts.test.ts` checks the texts of the loaded config.

## SEO, caching and invalidation

`apps/web/next.config.ts` enables Cache Components and named cache profiles: `catalog`, `content`, `immutable`, and `volatile`. Product/catalog reads use the catalog profile; content uses the content profile; static immutable assets use the immutable profile. The storefront exposes `robots.ts`, `sitemap.ts`, route metadata and the SEO fields of products, categories, articles and pages. `/custom-order` is indexable with Persian metadata and included in `sitemap.xml`; `/profile/custom-orders` and `/profile/custom-orders/[id]` are `noindex`.

CMS hooks send cache tags from the shared map `packages/contracts/src/modules/cache/tags.constants.ts` in one signed batch after each transaction commits. The Web revalidation endpoint validates the HMAC signature and the timestamp before it calls `revalidateTag`. See [HEALTH-AND-INVALIDATION.md](../operations/HEALTH-AND-INVALIDATION.md).

## Custom orders

- **Implemented domain:** customers configure hat model, fabric, color, size breakdown, and optional decoration placements at `/custom-order`, see an instant quote (`quoteCustomOrder`), upload one artwork file per selected placement, submit the order (`awaiting-deposit`), pay the deposit online (`purpose: "deposit"`), track progress under `/profile/custom-orders`, and pay the remaining balance (`purpose: "balance"`) when the order reaches `awaiting-balance`.
- **Entities and pricing:** `packages/schema/src/modules/custom-orders/` defines `HatModel`, `HatSize`, `Fabric`, `DecorationMethod`, `CustomOrder`, `CustomOrderFile`, `CustomOrderAdjustment`, `CustomOrderEvent`, `CustomOrderSettings`, and `pricing.service.ts` (multiplicative global quantity tiers and full-bolt discounts, shared `computeVat`, deposit rate, and `computeBalance`).
- **Lifecycle and jobs:** `apps/cms/src/modules/custom-orders/lifecycle.service.ts` (`decideCustomOrderTransition`) governs `awaiting-deposit → deposit-paid → design-review → in-production → awaiting-balance → ready-to-ship → shipped → delivered` plus `cancelled` (admin-only) and `expired` (system `expireCustomOrderDeposits` job when `depositDeadline` passes).
- **Files and staff panel:** artwork files (`png`, `jpeg`, `pdf`, `ai`, `svg`, `eps`, max 20 MB by default) are validated in `apps/api`, stored in private `custom-order-files` in `apps/cms`, and downloaded by owners through `GET /rpc/custom-orders/files/:fileId` on `apps/api`. Staff manage status transitions, tracking codes, artwork replacement, and admin-only adjustments/cancellations in the panel at the top of the custom order page (`apps/cms/src/admin/custom-orders/panel.comp.tsx`). It names the next step and offers only the actions that the CMS returns for the status and the role.
- **Notifications:** `custom-order.deposit-paid`, `custom-order.balance-ready`, and `custom-order.shipped` outbox events project in-app notifications and SMS. See [SERVICE-BOUNDARIES.md](./SERVICE-BOUNDARIES.md) and [CURRENCY-AND-PRICING.md](./CURRENCY-AND-PRICING.md).
