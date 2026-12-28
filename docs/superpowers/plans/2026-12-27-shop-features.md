# Shop features: implementation plan

> **For agentic workers:** work phase by phase. Steps use checkbox (`- [ ]`) syntax. A phase starts when the gate of the phase before it is green.

**Goal:** Build everything in the spec on a fresh database: closed home page, timed sale, brand, filters, SEO texts, returns, back-in-stock alerts, printing, account security, statistics, full seed, one new baseline.

**Architecture:** `packages/schema → packages/contracts → apps/cms and apps/api → apps/web`. One phase owns the shared files (entities, contracts, registrations), so later phases can run in parallel on separate module folders.

**Tech stack:** Payload 3.94, Next 16.5 (Cache Components), Bun + oRPC, PostgreSQL, HeroUI 3, Tailwind 4, Umami.

**Spec:** `docs/superpowers/specs/2026-12-27-shop-features-design.md`. The spec decides behaviour; this plan decides names, files and order.

## Global constraints

- Nothing depends on hats or on the Kolahatbox brand. Custom orders keep working.
- No compatibility code. Remove what is replaced: fields, tests, texts, docs.
- Money is integer Toman. Dates are stored as ISO. Statuses branch with `match().exhaustive()`.
- Persian panel texts follow the forbidden-word list of `apps/cms/test/panel-texts.ts`: «بازگرداندن کالا» for a return, «بازگشت وجه» for money only.
- Storefront: white page, no dark mode, no lines, no shadows, no decorative gradients, forms in one `.form-card`, targets of 44 px, logical properties, `type-*` text classes, equal care for phone and desktop.
- No SMS and no payment leaves the machine. The server database is never touched.
- The machine has 8 GB: one type check or build at a time. Agents run single test files; the gate runs the rest.
- No commits (the owner did not ask). After each green phase a copy of the diff is saved outside the repository.

## Review focus

1. A sale starts or ends while checkout is open: the customer sees the new total and confirms again; no order gets an unseen amount.
2. Two return requests for the last returnable unit at the same moment: one succeeds.
3. Stock returns with one unit and many waiting customers: a few messages, no duplicates, none after it sells out.
4. An attacker with an open session tries phone, password, or a sign-in code in the phone-change step: no change, no sign-out, attempts limited.
5. A home page list with a missing, repeated or unknown section reaches the server or the reader: refused or repaired, never a broken page.

## Phase 1 — Data model and contracts

One writer. Everything the later phases import.

### Task 1.1 Entities (`packages/schema/src/modules`)

- `catalog/brand.entity.ts` → `brandEntity`: `title`, `slug` + `slugLock`, `logo` (media, nullable).
- `catalog/product.entity.ts`: `brand` (relationship, nullable, index), `salesScore` (integer ≥ 0, default 0, no write access, index), labels and help for `seoTitle`, `seoDescription`.
- `catalog/category.entity.ts`: labels and help for the two SEO fields.
- `catalog/product-variant.entity.ts`: `salePrice`, `saleFrom`, `saleUntil` (day and time), `saleLive` (boolean, no write access). Remove `compareAtPrice`.
- `catalog/product-pricing.service.ts`:
  ```ts
  export type PricingSource = "base" | "sale" | "tier";
  export type VariantSale = { endsAt: string; price: number; startsAt: string };
  export function activeSale(sale: VariantSale | null, now: Date): VariantSale | null;
  export function toVariantSale(fields: { salePrice?: number | null; saleFrom?: string | null; saleUntil?: string | null }): VariantSale | null;
  export function quoteVariantPricing(items: ProductPricingItem[], now: Date): ProductPricingQuote; // item gains `sale: VariantSale | null`
  export function minimumVariantTierPrice(baseUnitPrice: number, tiers: VariantPricingTier[]): number | null; // unchanged
  export function validateVariantSale(input): void; // PricingConfigurationError "INVALID_SALE"
  ```
  Tests: window start included and end excluded; sale lower than tier; tier lower than sale; equal → sale; next tier not cheaper → null; partial fields → null; money and window validation.
- `orders/item.entity.ts`: source `sale` («قیمت حراج»). `orders/order.entity.ts`: `orderCustomerActions` gains `"request-return"`.
- `returns/order-return.entity.ts` → `orderReturnEntity`, `returns/photo.entity.ts` → `returnPhotoEntity` (exported as `@repo/schema/returns/return-photo`), `returns/labels.constants.ts` → `returnStatuses`, `returnStatusLabels`, `returnReasonLabels`, `orderReturnBounds` (`description` 1–1000, `staffReply` 1–1000, `outcome` 1–1000, `photos` 3, `photoBytes` 5 MB).
- `settings/commerce-policy.entity.ts`: spec §6 settings, new labels without the forbidden words; remove `excludeCustomMade`, both payer fields, `inventory.hideOutOfStock`; `windowDays` minimum 1.
- `stock-alerts/stock-alert.entity.ts` → `stockAlertEntity`, statuses `waiting | notified | cancelled`.
- `content/home-page.entity.ts` → `homePageEntity`; `content/home-sections.constants.ts` → `homeSections` (key → `{ label, variants, defaultVisible }`), `homeSectionKeys`, `heroVariants`, `homeBannerRule` (`minimumWidth: 1280`, `minimumHeight: 720`, `ratio: 16 / 9`, `tolerance: 0.03`), and `content/home-sections.service.ts`:
  ```ts
  export type HomeSection = { key: HomeSectionKey; variant: string; visible: boolean };
  export const defaultHomeSections: readonly HomeSection[];
  export function homeSectionsProblem(value: unknown): string | null;            // Persian sentence, for the server rule
  export function repairHomeSections(value: unknown): { repaired: boolean; sections: HomeSection[] };
  export function homeBannerProblem(size: { height: number; width: number }): string | null;
  ```
- `auth/challenge.entity.ts`: purposes `login`, `reset-password`, `confirm-identity`, `change-phone` (drop unused ones after checking use).
- `notifications/sms-template.schema.ts`: `return-approved`, `return-rejected`, `back-in-stock`, `account-changed`, `admin-new-return`. `otp` and `account-changed` have no switch: export `SWITCHABLE_SMS_TEMPLATE_KEYS`; `sms-settings` builds its group from it if `otp` is without effect today.
- `notifications/notification.entity.ts`: types `return-approved`, `return-rejected`.

### Task 1.2 Contracts (`packages/contracts/src/modules`)

- `catalog`: `brandProjectionSchema { id, logo, slug, title }`; variant projection `sale: { price, startsAt, endsAt } | null`, without `compareAtPrice`; card gains `brand: { slug, title } | null`, `inStock`, `prices` for now and `priceChange` for the next boundary:
  ```ts
  const cardPricesSchema = z.object({
    basePrice: moneyAmountSchema.nullable(),        // normal price of the cheapest variant while its sale is active
    discountPercent: z.number().int().min(1).max(100).nullable(), // the largest active sale among the variants
    maximumPrice, minimumPrice, minimumTierPrice, quantityPrices,
  });
  // productCardSchema = {…, prices: cardPricesSchema, priceChange: cardPricesSchema.extend({ at: iso }).nullable() }
  ```
  Product page: `brand`, `seoTitle`, `seoDescription`, `stockAlertsOffered: boolean`, `asOf`. Categories: `seoTitle`, `seoDescription`. Listing input: `brands: string[]`, `inStock`, `onSale`, sort `best-selling`. Facets: `brands` (`slug`, `title`, `count`), `hasSale`.
- `checkout`: `placeOrder` input `expectedTotal`; error `PRICE_CHANGED` on the CMS and API contracts.
- `carts`: `pricingSource` covers `sale`.
- `returns/{projection.schema,cms.contract,api.contract}.ts`: `orderReturnSchema`; API `returns.options`, `returns.create` (multipart, like custom orders); CMS `options`, `create`, `downloadPhoto`, `getStaffView`, `approve`, `reject`, `close`, `downloadStaffPhoto`. The order detail gains `returns: OrderReturn[]`, `customer`, `paidAt`.
- `stock-alerts/{cms.contract,api.contract}.ts`: `list → { variantIds }`, `create({ variantId })`, `remove({ variantId })`.
- `auth`: `identityProofSchema = { kind: "password", password } | { kind: "code", code }`; API `requestIdentityCode`, `changePassword({ proof, newPassword })`, `requestPhoneChange({ proof, phone })`, `confirmPhoneChange({ code, phone })`; CMS twins. The profile gains `hasPassword`.
- `orders`: CMS `getStaffReceipt({ orderId })` → `orderReceiptSchema` (seller, buyer, lines with stock code, amounts, refunds). The customer page uses the same schema through `orders.receipt`.
- `content.getLanding`: input `previewToken?`; output `home: { heroVariant, sections: { key, variant }[], bannerImage }` with visible sections only, and `brands`.
- `integration/outbox-event.schema.ts`: `return.requested { returnId, orderId }`, `return.decided { returnId, orderId, status }`.
- `sms/templates.constants.ts`: the five templates and their tokens. `cache/tags.constants.ts`: what the new global and brands need.
- `api.contract.ts`, `cms.contract.ts`, `browser.contract.ts`, public surface tests.

- [x] Tests first for pricing, home sections, contracts. Gate: `bun test` and types in both packages.

## Phase 2 — CMS

### Task 2.1 Registration (one writer, first)

Collections `brands`, `order-returns`, `return-photos`, `stock-alerts` and global `home-page`: files, access, module doors, `payload.config.ts`, menu, forms and lists, statuses, queues, access map of the operations, empty handlers where a later task fills them, generated types and import map, new baseline, counted tests.

### Task 2.2 Catalog, pricing, search

`modules/catalog`, `modules/carts`, `modules/checkout`, `modules/search`. All readers of `variant.price` in the catalog map; filters and sorts on both listing paths; `placeOrder` with `expectedTotal`; jobs `applySaleBoundaries`, `refreshSalesScores`; search sync on stock changes; `inStock`, `onSale`, `brand` in the index.

### Task 2.3 Returns

`modules/returns`: policy (`_eligibility.service.ts`, pure), handlers, photo storage, settled refund record in `modules/refunds`, order actions, events, messages, staff panel `admin/order-returns`, queue rows.

### Task 2.4 Stock alerts and account security

`modules/stock-alerts` (handlers, job, waiting counts, start-page card, variant list cell), `modules/auth` (proof, phone, password), SMS tokens and the no-switch rule in `modules/sms`.

### Task 2.5 Home page and printing

`modules/content` (global rule, reader, preview token, `getLanding`), `admin/home-page` (section list, preview), `admin/order-actions` (receipt, packing slip), SEO field placement.

- [x] Gate: `bun test` with the test database, types, lint, schema check, import map.

## Phase 3 — API

`modules/returns` (options, create, photo download), `modules/stock-alerts`, `modules/auth` (four procedures, limits, session renewal), `modules/orders` receipt, `modules/checkout` error, router and pinned path lists.

- [x] Gate: `bun test`, types, lint.

## Phase 4 — Web

- **4.1 Catalog:** time-aware price components (`shared/ui`), cards, product page (sold-out variants, alert, brand, sale), filters, sorts, SEO, tag link fix, cart and checkout labels, `PRICE_CHANGED`.
- **4.2 Orders and account:** return form and list on the order page, receipt page in its own route group, security cards on the profile.
- **4.3 Home:** composition from data, second variants, banner section and default image, preview page, brands section.
- **4.4 Statistics:** Umami script, cleaning of addresses, four events, environment variables, compose profile.
- [x] Gate: `bun test`, types, lint, build.

## Phase 5 — Seed and baseline

Three levels (spec §11), consistency check, tests, removal of `seed-production.ts`, final baseline with the hand-written SQL, `docs/operations/V2-RELEASE.md`.

- [x] Gate: empty database → migrate → seed twice → same row counts.

## Phase 6 — Try it for real

Production builds of the three apps on the seeded database. Phone (375) and desktop. Every flow of the spec on the site and in the panel, as customer, support and admin. Every home page combination class: order, variants, hidden sections, empty content, bad photos.

## Phase 7 — Review and documents

Independent review by area, fixes, full checks. Update: `SMS.md`, `ADMIN-PANEL.md`, `SERVICE-BOUNDARIES.md`, `PROJECT-KNOWLEDGE-BASE.md`, `CURRENCY-AND-PRICING.md`, `PAYMENTS.md`, `V2-RELEASE.md`, `IMAGE-GUIDELINES.md`, `DESIGN-SKILLS.md`, `REMEDIATION-BACKLOG.md` (LND-4, CAT-7 and the "Do not build" rows for back-in-stock and timed discounts), new `ANALYTICS.md`, panel copy file, `.env.example` files.
