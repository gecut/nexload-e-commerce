# Custom Orders (سفارش اختصاصی) Implementation Plan

> **For agentic workers:** Executed by a director agent that delegates each task to Antigravity executors (`/antigravity:delegate`). Read **Executor contract** before the first task. Steps use checkbox (`- [ ]`) syntax for tracking; steps marked **(director)** are run by the director.

**Goal:** Customers configure a custom hat order on `/custom-order`, see a live deterministic price, pay a deposit online, staff produce it from the Payload panel, and the customer pays the balance online before shipment.

**Architecture:** One pure pricing service in `packages/schema` is used by both the storefront estimator and the CMS authoritative recompute. `apps/cms` owns the new production-catalog collections, the `custom-orders` aggregate, its lifecycle, private artwork files, SMS and the generalized `Payment` (deposit/balance). `apps/api` exposes authenticated oRPC procedures, validates uploads and drives Zibal. `apps/web` renders the wizard, the account pages and the payment result.

**Tech Stack:** TypeScript, Payload 3.94 + PostgreSQL, `@nexload-sdk/payload-schema`, oRPC, Bun test, Next.js (App Router), HeroUI, ts-pattern, Zod 4, `@nexload-sdk/persian`, `@repo/observability`.

**Spec:** `docs/superpowers/specs/2026-12-06-custom-order-business-design.md` (supersedes `2026-09-22-custom-hat-studio-product-spec.md` and `plans/2026-09-22-custom-hat-studio-demo.md`). Read the spec before any task.

## Owner decisions (2026-12-07, close spec §7)

| # | Decision |
| --- | --- |
| 1 | Quantity tiers are **global** (`custom-order-settings.quantityTiers`). No per-model tiers. |
| 2 | VAT uses the **current store policy** (`StoreSettings.tax`, same math as `computeTax`) on `goodsTotal`. Shipping is never taxed. |
| 3 | Tier and full-bolt discounts are **multiplicative, no cap**. |
| 4 | Adjustments and cancellation are **admin only**. `employee` does status moves, tracking code, file replacement. |
| 5 | An order with **zero placements is allowed** (plain hats). Every selected placement still needs one file. |
| 6 | Files: `png, jpeg, pdf, ai, svg, eps`, max **20 MB** per file, both editable in settings. |
| 7 | Deposit deadline is a **separate setting** `depositTimeoutHours`, default **24**, bounds **1..168**. Not `StoreSettings.paymentTimeoutMinutes`. |
| 8 | `/custom-order/demo` is **deleted** (404). No redirect. |
| 9 | Home page gets the **custom-order band** before the footer (DESIGN-SKILLS §6), confirmed 2026-12-08 (Task 19). |

## Global Constraints

- Money: integer Toman (`IRT`), `canonicalMoney` for every non-negative amount. Toman→Rial only in `apps/api/src/modules/payments/_rial.util.ts`.
- Lengths: integer centimeters. Rates: integer basis points, `0..10_000`.
- Dates: `canonicalJalaliDate` (ISO stored). Jalali only at presentation.
- Branching on any union (`status`, `targetType`, `purpose`, `availableIn`, outbox `type`, staff action): `match(...).exhaustive()`.
- Every trust boundary parses with Zod first. JSON fields (`configurationSnapshot`, event `metadata`) parse on read and write.
- No `console.*`. Logs via `@repo/observability`; never log phone, session, file bytes, request bodies, Zibal payloads.
- Boundaries: no `apps/* → apps/*` imports; only `apps/cms` touches Payload/Postgres and sends SMS.
- Storefront: `#ffffff` canvas, no dark mode, no tinted bands; accent for primary CTA, event colour for tier/full-bolt moments only; logical RTL classes; Solar Linear icons; `shared/ui` form primitives; touch targets ≥ 44px.
- File names: kebab-case with the doctrine role suffix (`.entity.ts`, `.collection.ts`, `.global.ts`, `.service.ts`, `.util.ts`, `.operations.ts`, `.job.ts`, `.router.ts`, `.endpoint.ts`, `.comp.tsx`, `.page.client.tsx`, `.page.server.tsx`). Private module files start with `_`. Load `nexload-way` before creating any file.
- Every `.entity.ts` has its `.collection.ts`/`.global.ts` in the **same task** (`pnpm check-payload-schema-coverage` must stay green on every commit).
- Generated output (`apps/cms/src/generated/`, `payload-types.ts`, `importMap.js`) only via `pnpm --filter cms generate:types` / `generate:importmap`. Migrations only via `pnpm --filter cms payload migrate:create <name>`, then hand-edit only the migration you created.
- Persian UI copy, Persian error messages for customers.

## Executor contract (director + agy executors)

This plan is run by a **director** agent that hands each task to an Antigravity executor (`agy-delegate --mode accept-edits --dir <repo-root>`, Gemini 4 Hydrogen). An executor sees only the prompt the director sends plus the repository. So every task block below is written to stand alone, and the director must send, for each task:

1. the task block (Files, Read first, Interfaces, Steps),
2. this section, **Global Constraints** and the **Owner decisions** table,
3. for Tasks 14–17 also **Design contract** and **Surface brief**; for Task 18 the **Surface brief → Payload admin** part; for Task 19 the **Design contract**,
4. the Interfaces blocks of the earlier tasks the task's `Consumes` line names.

**Rules for the executor** (the director copies them verbatim into every prompt):

- Read `AGENTS.md`, the spec, every file under **Read first**, and `.agents/skills/<name>/SKILL.md` for every skill the phase names, before writing code. Imitate the files under **Read first**; they are the house pattern.
- Change only the files the task lists. A file outside the list needs a one-line reason in the report.
- Write the tests the task names, with the exact values given, before the implementation.
- Do not modify an existing test unless the task says so. Do not edit generated files (`apps/cms/src/generated/`, `payload-types.ts`, `importMap.js`, `dist/`, `.next/`) or a migration the task did not create.
- No new dependency. If the task cannot be done with the installed packages, stop and report.
- Do not commit. Do not run `git` commands that change state.
- Finish with a report: files created/changed, tests added, anything left undone, and any rule in this plan that conflicted with the code.

**Rules for the director:**

- In every task, each Run, Generate, Migration, screenshot and Commit step is a director step, marked or not. Shell steps marked **(director)** are run by the director, not the executor: migrations (`pnpm --filter cms payload migrate:create <name>` needs the local Postgres), `generate:types`, `generate:importmap`, test runs, gates, commits, screenshots.
- Never trust the executor's "tests pass". Run the task's test command and the gates yourself on a clean tree (`git status` shows only the task's files).
- On a red gate: send one fix-up delegation quoting the failing output verbatim. Still red → take over or split the task; do not patch silently.
- Review the diff for: dead code, a helper that duplicates an existing one, options nobody asked for, files outside the list, `console.*`, physical RTL classes, borders or shadows on resting UI.
- Commit per task with the message the task gives, ending with the repository's attribution line.
- Tasks run in order. Tasks in the same phase that do not share files may run in parallel only where noted.

## Design contract (storefront tasks 14–17)

Authority until `apps/web/DESIGN.md` is approved: `docs/design/DESIGN-SYSTEM.md`, `docs/design/DESIGN-SKILLS.md` §1.1 and §5, and `apps/web/src/styles/globals.css` (the only token source). Read all three for Tasks 15–17. The summary below is binding; when it and those files differ, those files win and the executor reports the conflict.

**Owner rules (never broken):** page ground pure white `#ffffff`; no dark mode, no `dark:`; no tinted section bands; no lines and no shadows on resting UI (fields included); every form sits in one `.form-card`; never cold — the accent appears in a meaningful place on every screen and the event colour marks moments.

**Colour roles:**
- Accent (`bg-accent`, `text-accent`, `--focus`): the one filled action per group, the selected state, the focus ring, savings amounts.
- Event (`text-event-soft-foreground`, `border-event`, `bg-event`): moments only — a full bolt reached, a tier reached, «ذخیره شد». Never a button, a surface or a section.
- Status: `tone-success|warning|danger` utility for messages and badges; `StatusMessage` with the caller's `tone`.
- Merchandise colour swatches use the fabric colour `hex` from the CMS as an inline `style={{ backgroundColor }}`; this is data, not a token, and is allowed.
- Never: `text-*/opacity`, raw hex in classes, a third colour, gradients.

**Planes and shape:** page `bg-background` → `.form-card` / summary on `surface-secondary` → fields and tiles inside a card on white `bg-surface` → accent. Radius by role: buttons and single-line fields `rounded-soft` (HeroUI computes it), chips `rounded-soft-sm`, tiles and thumbnails `rounded-card`, cards and panels `rounded-surface`, textarea `rounded-control`, swatches and dots `rounded-full`. Nested rounding with `radius-nested`.

**Borders and shadows:** none at rest. The only allowed exceptions, each with a `/* flat-exception: … */` comment: the mobile bottom bar and drawers use `shadow-overlay` (floating layer); the colour × size matrix on desktop may keep row hairlines (`border-separator`, data table). Focus rings stay.

**Type:** only `type-display|page-title|section-title|body|caption|label`; weights only `font-normal|font-semibold|font-extrabold`. Prices: `Money` (`shared/ui/money.comp.tsx`) or `formatMoney`; other numbers `formatNumber` (Persian digits). Order number and tracking code: `CodeText`. Dates: `formatDate` (Jalali).

**Space and layout:** page wrapper `pb-section pt-header-clear` + `site-container`; blocks `gap-block`; inline `gap-inline`; otherwise Tailwind scale. No arbitrary values (`w-[…]`, `p-[…]`, `z-[…]`). Layers: `z-sticky-bar`, `z-drawer`. Logical properties only (`ps/pe/ms/me/inset-s/inset-e/text-start/text-end`). Start-aligned, never centred sections.

**Controls:** HeroUI `Button` (`onPress`), `LinkButton` for navigation, `TextButton` for inline actions, `RadioTile` for single choice, `FormField` + `FormInput|FormTextArea|FormNumberInput|FormSelect|FormCheckbox` for fields, `QuantityStepper` where ±1 steps help, `StatusMessage`/`StatusRegion` for feedback, `EmptyState`, `PageHeader`, `SectionHeader`, `DrawerSheet`. No native `<button|input|select|textarea>` outside `shared/ui`. Touch targets ≥ 44px (`h-control`, `min-h-control-lg` for the pay button). Button variants: `primary` once per group (continue, pay), `secondary` for back/edit, `tertiary` for dismiss/remove, `danger-soft` to remove a placement file.

**Forms:** one `.form-card` (`bg-surface-secondary rounded-surface p-6 sm:p-8`) per step; never a card inside a card. Step heading inside the card: `h2` `type-section-title` + one `text-muted type-body` line. No eyebrow, no breadcrumb, no icon tile. Every field has a visible label. The primary button stays solid accent when the step is invalid; pressing it shows the messages and focuses the first invalid field (`focusFirstInvalidField`); it is disabled only while a request is pending. Messages sit in their field block via `StatusRegion`.

**Icons:** `@solar-icons/react-perf/category/<category>/Linear`, renamed `…Icon`; decorative ones `aria-hidden`; no text glyphs (`✓ ← → ✕ ×`), no emoji.

**Motion:** only `transform`/`opacity`, `duration-base`, `ease-standard`; step change is a short opacity + 8px translate; the estimator's numbers never animate; `prefers-reduced-motion` keeps state, drops movement. No `transition-all`.

**Robustness:** long Persian model and fabric names wrap; prices up to 12 digits fit; a model without an image shows the `CdnImage` fallback; zero colours, zero placements, one size only all render. Reserve the estimator's row heights so values arriving never shift layout.

**Honesty:** no invented content. All models, fabrics, colours, prices and images come from the CMS catalog. No testimonials, counters or sample pictures.

**Gates for UI tasks (director):** `pnpm --filter web lint` (runs `check-design-tokens`; the allowlist may not grow), screenshots at 320, 390, 768, 1440 px via the browser preview, a slow-network reload to check layout shift, keyboard-only pass through the whole wizard.

## Surface brief

### `/custom-order` — the wizard

Page head: `PageHeader` title «سفارش اختصاصی کلاه», description «مدل، پارچه و تعداد را انتخاب کنید تا قیمت را همین حالا ببینید.» Metadata indexable (Task 19).

Layout: below `lg` one column (step card, then nothing — the estimator lives in the bottom bar); from `lg` `grid lg:grid-cols-3 gap-block`, the step card `lg:col-span-2`, the estimator aside in the third column (`lg:sticky lg:top-28 sticky-aside-max-height lg:overflow-y-auto`).

Step list (top of the step card, inside it): an ordered list of the five steps «مدل و تعداد»، «رنگ و سایز»، «طرح»، «توضیحات»، «بازبینی و پرداخت». Current step: accent number dot + `font-semibold`. Completed: accent check icon, pressable (`TextButton`) to go back. Future: `text-muted`, not pressable. No connecting lines. On a phone show «مرحلهٔ ۲ از ۵ — رنگ و سایز» instead of the full list.

1. **مدل و تعداد (`base`).** Models as `RadioTile`s in a `grid sm:grid-cols-2 gap-4`: image (`CdnImage`, `rounded-card`, square), title, `type-caption text-muted` «حداقل {n} عدد». After a model: its allowed fabrics as `RadioTile`s: title + a row of up to 8 colour swatches (`size-4 rounded-full`) + «+{n}» when more. Then `FormField` «تعداد کل» with `FormNumberInput`, description «حداقل {n} عدد». Under it the tier hint when a next tier exists: one `bg-accent/10 rounded-card p-4` line «با {N} عدد، {p}٪ تخفیف تعداد» and a `TextButton` «رساندن به {N} عدد». Buttons: «ادامه» (primary).
2. **رنگ و سایز (`matrix`).** Colour choice: swatch toggle buttons (swatch + colour title, `RadioTile`-like soft tile, multi-select, accent selected state), only colours with `available: true`. Then the matrix: desktop (`md` up) a table, rows = chosen colours (swatch + title), columns = the model's sizes, each cell a compact `FormNumberInput` with `aria-label` «{colour} — سایز {size}»; last column row total; footer row column totals and «باقی‌مانده: {n}» (warning tone when ≠ 0, success tone when 0). Phone: one block per colour (swatch + title as `h3`), size rows as label + `FormNumberInput`. Under each colour, the bolt line: full → event colour «{k} طاقهٔ کامل» with a check icon; otherwise `text-muted` «{q} از {capacity} — {r} عدد تا تخفیف طاقهٔ کامل» + `TextButton` «افزودن {r} عدد» (adds to that colour's first size and to the total). A `FormNumberInput` «تعداد کل» stays editable here. Buttons: «مرحله قبل» (secondary), «ادامه» (primary).
3. **طرح (`placements`).** Intro line «چاپ یا گلدوزی اختیاری است؛ برای هر جایگاهی که فعال کنید، فایل طرح لازم است.» Each placement of the model is a white tile (`bg-surface rounded-card p-4`) with a HeroUI `Switch` «{placement title}». On: method `RadioTile`s (title + «{price} تومان برای هر عدد»), then the file picker: a pressable white well with an upload icon, «انتخاب فایل طرح», `type-caption` «{formats} — حداکثر {n} مگابایت». Picked: thumbnail (png/jpeg via object URL, `rounded-card size-16`) or a file icon, the file name in `Ltr`, size via `formatNumber`, `TextButton` «جایگزینی» and a `danger-soft` «حذف». Validation messages in the tile (`StatusRegion`). With no placement on, a muted line «سفارش بدون تزئین ثبت می‌شود.»
4. **توضیحات (`notes`).** `FormField` «توضیحات سفارش (اختیاری)» + `FormTextArea`, counter «{n} از ۴۰۰۰».
5. **بازبینی و پرداخت (`review`).** Summary as label/value rows separated by spacing (no boxes): model, fabric, colour × size (compact read-only table, same rules as step 2), placements (method + file name, or «بدون تزئین»), notes. Each block has a `TextButton` «ویرایش» to its step. Then, when signed out: the inline sign-in block (Task 15) in the same card, title «برای ثبت سفارش وارد شوید»; the wizard state and picked files stay in memory. Signed in: address choice and shipping choice (reused checkout components, Task 15), legal consent (reused), then the line «باقی‌مانده و هزینهٔ ارسال هنگام آماده شدن سفارش دریافت می‌شود.» and the primary `size="lg"` `min-h-control-lg` button «پرداخت بیعانه — {deposit} تومان». Pending: button shows spinner, disabled. Conflict: `StatusMessage tone="warning"` «قیمت به‌روز شد؛ مبلغ جدید را بررسی کنید.», estimator shows the new quote, nothing else resets.

**Estimator (aside, and the drawer on a phone):** the order-summary pattern of DESIGN-SKILLS §5: `bg-surface-secondary/60 rounded-surface p-6`, title `h2` «برآورد قیمت». Rows (label start, value end): «قیمت هر عدد», «تخفیف تعداد ({p}٪)» in accent, one row per colour with a full bolt «تخفیف طاقهٔ کامل — {colour}» in the event colour, «جمع کالا», tax (`TaxLine`), «جمع سفارش» largest (`type-section-title`), «بیعانه ({p}٪)» in accent `font-extrabold`. Under them `type-caption text-muted` «هزینهٔ ارسال و باقی‌مانده هنگام آماده شدن سفارش». The next-tier hint line as in step 1. Before a valid quote: «برای دیدن قیمت، حداقل {n} عدد انتخاب کنید». In step 1 a `type-caption` tag «برآورد برای یک رنگ؛ تقسیم رنگ‌ها ممکن است قیمت را تغییر دهد».

**Phone bottom bar:** `lg:hidden fixed inset-x-0 bottom-0 z-sticky-bar bg-surface shadow-overlay purchase-bar-safe-padding` with `data-mobile-purchase-bar` (`/* flat-exception: floating layer */`): «جمع {total}» and «بیعانه {deposit}», pressable to open a `DrawerSheet` with the full estimator, plus the step's primary button.

**States:** Suspense fallback mirrors the layout (step card with field fills, estimator rows) so nothing jumps. No active model → `EmptyState` «سفارش اختصاصی فعلاً در دسترس نیست» with a `LinkButton` to `/contact`. Catalog load error → `RouteError`. Restored draft with files dropped → `StatusMessage tone="info"` «انتخاب‌های شما بازیابی شد؛ فایل‌های طرح را دوباره انتخاب کنید.» on the placements step.

### `/profile/custom-orders` and `/profile/custom-orders/[id]`

Inside the existing profile shell. Mirror `modules/orders/list.page.client.tsx` and `detail.page.client.tsx` (layout, spacing, empty state); read them first.

- **List:** rows separated by spacing, each a link: `CodeText` number, `formatDate` date, model title, «{n} عدد», status chip, «{orderTotal} تومان». Empty: `EmptyState` «هنوز سفارش اختصاصی ندارید» + `LinkButton` «شروع سفارش اختصاصی» → `/custom-order`.
- **Status chip** (`Chip size="sm" variant="soft"`, like `OrderStatusChip`):

| status | label | colour |
| --- | --- | --- |
| awaiting-deposit | در انتظار پرداخت بیعانه | warning |
| deposit-paid | بیعانه پرداخت شد | success |
| design-review | بررسی طرح | default |
| in-production | در حال تولید | default |
| awaiting-balance | در انتظار پرداخت باقی‌مانده | warning |
| ready-to-ship | آمادهٔ ارسال | success |
| shipped | ارسال شد | success |
| delivered | تحویل شد | success |
| cancelled | لغو شد | danger |
| expired | منقضی شد | danger |

- **Detail:** `PageHeader` «سفارش {CodeText number}» + chip. Progress: the 8 forward statuses as a step list (current accent, done accent check, future muted; no lines); `cancelled`/`expired` replace it with a `StatusMessage tone="danger"` carrying the reason when one exists. Sections (`SectionHeader`, spacing between): selections (snapshot), colour × size table, files per placement (download `LinkButton` variant secondary with a download icon → API download URL; «بدون تزئین» when none), adjustments («{+/-amount} تومان — {reason}», signed amount with Persian digits), shipping (method, address, `CodeText` tracking code). Summary panel (same pattern as the estimator): جمع سفارش، اصلاح‌ها، هزینهٔ ارسال، بیعانهٔ پرداخت‌شده، «باقی‌مانده» largest; the action button «پرداخت بیعانه» / «پرداخت باقی‌مانده» only in its status; phone: the same bottom bar pattern. No cancel or edit buttons.

### `/payment/result` with `target=custom-order`

Same page as today; copy by purpose: deposit success «بیعانهٔ سفارش {number} پرداخت شد؛ تولید پس از بررسی طرح آغاز می‌شود.», balance success «باقی‌ماندهٔ سفارش {number} پرداخت شد؛ سفارش برای ارسال آماده می‌شود.», failure «پرداخت انجام نشد؛ می‌توانید از صفحهٔ سفارش دوباره پرداخت کنید.» Primary `LinkButton` «مشاهدهٔ سفارش» → `/profile/custom-orders/{id}`.

### Payload admin (Task 18)

The storefront design system does **not** apply inside Payload admin. Use Payload's admin components and CSS variables, imitating `apps/cms/src/admin/order-actions/panel.comp.tsx`. Persian labels, RTL (admin language is Persian), amounts with Persian digits via `@nexload-sdk/persian`. The print card is plain black on white for A4 portrait, `@media print` hides the admin chrome, one order per page.


## Review Focus

1. **Price drift between estimate and placement** (admin edits a fabric price while a customer is on step 5): create must refuse with `CONFLICT` carrying the new quote, and the wizard must show it without losing state. Test: Task 10 `create refuses when expected totals differ`, Task 16 `conflict keeps wizard state`.
2. **Double callback / double click on deposit or balance**: exactly one successful `Payment` per `(customOrder, purpose)`. Test: Task 7 partial unique index test, Task 11 `second verification is a no-op`.
3. **Zero or negative balance after admin adjustments**: `in-production → ready` must route to `ready-to-ship`, never to a zero-Toman Zibal attempt (Zibal rejects < 1,000 Rial). Test: Task 6 `routes to ready-to-ship when balance <= 0`, Task 8 `createAttempt refuses balance <= 0`.
4. **Hostile artwork** (SVG with `<script>`, renamed `.exe` as `.png`, 25 MB file): rejected in `apps/api` before CMS; downloads always `attachment` + `nosniff`. Test: Task 13 file-validation cases.
5. **Refresh / login mid-wizard**: non-file state survives reload and OTP login; files are re-requested with a visible message. Test: Task 14 `draft round-trip excludes files`.

---

## File Structure

```text
packages/schema/src/modules/
  checkout/tax-policy.service.ts            NEW  pure VAT math (moved from cms)
  checkout/shipping-method.entity.ts        MOD  + availableIn
  payments/payment.entity.ts                MOD  + targetType, purpose, customOrder; order nullable
  notifications/sms-template.schema.ts      MOD  + 3 keys
  notifications/notification.entity.ts     MOD  + customOrder relation, types, route key
  custom-orders/
    pricing.service.ts                      NEW  quote, balance, fabric need
    hat-model.entity.ts fabric.entity.ts hat-size.entity.ts decoration-method.entity.ts
    settings.entity.ts                      NEW  global custom-order-settings
    custom-order.entity.ts file.entity.ts adjustment.entity.ts event.entity.ts
    configuration-snapshot.schema.ts        NEW  Zod for the JSON snapshot
    index.ts
packages/contracts/src/modules/custom-orders/{index,cms.contract,api.contract,custom-order.schema}.ts  NEW
packages/contracts/src/modules/payments/{cms,api}.contract.ts       MOD  target union
packages/contracts/src/modules/integration/outbox-event.schema.ts   MOD  3 events
packages/contracts/src/modules/cache/tags.constants.ts              MOD  customOrderCatalog
apps/cms/src/modules/custom-orders/
  hat-model.collection.ts fabric.collection.ts hat-size.collection.ts decoration-method.collection.ts
  settings.global.ts custom-order.collection.ts file.collection.ts adjustment.collection.ts event.collection.ts
  lifecycle.service.ts transition.service.ts expiry.job.ts
  catalog.operations.ts custom-order.operations.ts _create.operations.ts _staff.operations.ts _file.service.ts
  custom-order.mapper.ts index.ts
apps/cms/src/modules/payments/*            MOD  target-aware lock/create/verify
apps/cms/src/modules/notifications/*       MOD  projection for 3 events
apps/cms/src/admin/custom-orders/{panel,fabric-need,print-card,bolt-capacity}.comp.tsx  NEW
apps/api/src/modules/custom-orders/{custom-order.router,_file-validation.util,file-download.endpoint,index}.ts  NEW
apps/api/src/modules/payments/*            MOD  target passthrough
apps/web/src/modules/custom-orders/        REPLACED (demo deleted, Task 14)
  server.ts catalog.service.server.ts api.service.server.ts _submit.hook.client.ts
  _wizard-state.util.ts _draft-storage.util.ts
  wizard-route.page.server.tsx wizard.page.client.tsx _wizard.skeleton.tsx _step-list.comp.client.tsx
  _step-{base,matrix,placements,notes,review}.comp.client.tsx _artwork-picker.comp.client.tsx
  _estimator.comp.client.tsx _mobile-bar.comp.client.tsx
  list-route.page.server.tsx list.page.client.tsx detail-route.page.server.tsx detail.page.client.tsx
  _progress.comp.tsx _detail-summary.comp.client.tsx status.util.ts status-chip.comp.tsx
apps/web/src/modules/auth/{inline-sign-in.comp.client.tsx,client.ts}       NEW  (Task 15)
apps/web/src/modules/checkout/client.ts                                    NEW  door for reused options (Task 15)
apps/web/src/modules/landing/_custom-order-band.comp.tsx                   NEW  (Task 19)
apps/web/src/app/(storefront)/custom-order/page.tsx                        NEW
apps/web/src/app/(storefront)/profile/custom-orders/{page,[id]/page}.tsx   NEW
```

---

## Phase 0 — Record decisions

### Task 0: Close the spec's open decisions

**Read first:** `docs/superpowers/specs/2026-12-06-custom-order-business-design.md` (whole file).

**Files:**
- Modify: `docs/superpowers/specs/2026-12-06-custom-order-business-design.md` (§2.1 tier note, §2.7 expiry line, §4.1 step 3 "حداقل یک جایگاه", §7, §8)

- [ ] **Step 1:** Move the 8 owner decisions above into §8 (Persian, dated 2026-12-07); replace §7 with «همهٔ تصمیم‌های باز در ۲۰۲۶-۱۲-۰۷ بسته شد؛ بخش ۸». Update §2.7 to «مهلت بیعانه: `depositTimeoutHours` در تنظیمات سفارش اختصاصی، پیش‌فرض ۲۴ ساعت». Update §4.1 step 3 to «جایگاه اختیاری است؛ هر جایگاه انتخاب‌شده فایل اجباری دارد».
- [ ] **Step 2: Commit** `docs(spec): record custom-order owner decisions`

---

## Phase 1 — Pure pricing (packages/schema)

Skills: `nexload-way`, `tdd`, `zod`, `ts-pattern`.

### Task 1: Move VAT math into `packages/schema`

**Read first:** `apps/cms/src/modules/checkout/tax-policy.util.ts`, `tax-policy.util.test.ts`, `packages/schema/package.json` (exports style).

**Files:**
- Create: `packages/schema/src/modules/checkout/tax-policy.service.ts`, `.test.ts`
- Modify: `packages/schema/package.json` exports (`"./checkout/tax-policy": "./src/modules/checkout/tax-policy.service.ts"`)
- Modify: `apps/cms/src/modules/checkout/tax-policy.util.ts` (delegate; keep exported names and `TaxResult` shape)
- Test: `apps/cms/src/modules/checkout/tax-policy.util.test.ts` must pass **unmodified**

**Interfaces:**
- Produces: `type TaxPolicy = { enabled: boolean; rateBasisPoints: number; pricesIncludeTax: boolean }`; `type VatResult = { addedToTotal: number; taxAmount: number; snapshot: { pricesIncludeTax: boolean; rateBasisPoints: number } | null }`; `computeVat(input: { taxableAmount: number; tax: TaxPolicy }): VatResult` — throws `Error("TAX_INPUT_UNSAFE")` on unsafe integer, same as today.

- [ ] **Step 1: Write failing test** `computeVat` cases: disabled → `{0,0,null}`; `rate 1000, exclusive, 76_608_000` → `taxAmount 7_660_800, addedToTotal 7_660_800`; `rate 1000, inclusive, 11_000` → `taxAmount 1_000, addedToTotal 0`; `rate 0` → snapshot `null`.
- [ ] **Step 2:** `cd packages/schema && bun test src/modules/checkout/tax-policy.service.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement `computeVat` by moving the body of `computeTax`. `computeTax({discountedSubtotal, tax})` becomes `computeVat({ taxableAmount: discountedSubtotal, tax })`.
- [ ] **Step 4:** Run the new test and `cd apps/cms && bun test src/modules/checkout/tax-policy.util.test.ts` → PASS.
- [ ] **Step 5: Commit** `refactor(schema): move VAT math to a shared service`

### Task 2: Custom-order pricing service

**Read first:** `packages/schema/src/modules/catalog/product-pricing.service.ts` (error class, assert helpers, tier selection), spec §2.2–§2.4.

**Files:**
- Create: `packages/schema/src/modules/custom-orders/pricing.service.ts`, `pricing.service.test.ts`
- Modify: `packages/schema/package.json` (`"./custom-orders/pricing": "./src/modules/custom-orders/pricing.service.ts"`)

**Interfaces:**
- Consumes: `computeVat`, `TaxPolicy` (Task 1).
- Produces:

```ts
export type QuantityTier = { minimumQuantity: number; discountBasisPoints: number };
export type CustomOrderPricingConfig = {
  quantityTiers: QuantityTier[];          // strictly increasing minimumQuantity
  fullBoltDiscountBasisPoints: number;    // 0..10_000
  depositRateBasisPoints: number;         // 1..10_000
  tax: TaxPolicy;
};
export type CustomOrderPricingInput = {
  model: { consumptionCm: number; laborPrice: number; minimumOrderQuantity: number };
  fabric: { boltLengthCm: number; boltPrice: number };
  placementUnitPrices: number[];          // may be empty (decision 5)
  colors: { colorCode: string; quantity: number }[];
  config: CustomOrderPricingConfig;
};
export type ColorLineQuote = {
  colorCode: string; quantity: number; fullBolts: boolean; lineTotal: number;
  nextFullBolt: { additionalQuantity: number; projectedUnitPrice: number } | null;
};
export type CustomOrderQuote =
  | { kind: "below-minimum"; minimumOrderQuantity: number; totalQuantity: number }
  | { kind: "quote"; capacity: number; totalQuantity: number;
      appliedTier: QuantityTier | null; nextTier: QuantityTier | null;
      lines: ColorLineQuote[]; goodsTotal: number; taxAmount: number; taxAddedToTotal: number;
      taxSnapshot: VatResult["snapshot"]; orderTotal: number; depositAmount: number };
export class CustomOrderPricingError extends Error { readonly code: "INVALID_CAPACITY" | "INVALID_TIER" | "INVALID_RATE" | "INVALID_MONEY" | "INVALID_QUANTITY" | "UNSAFE_INTEGER" }
export function validateCustomOrderPricingConfig(config: CustomOrderPricingConfig): void;
export function boltCapacity(boltLengthCm: number, consumptionCm: number): number;   // floor; throws INVALID_CAPACITY when 0
export function quoteCustomOrder(input: CustomOrderPricingInput): CustomOrderQuote;
export function computeBalance(input: { orderTotal: number; adjustmentTotal: number; prepaidShipping: number; depositPaid: number }): number;  // may be <= 0
export function fabricNeed(input: { quantity: number; consumptionCm: number; boltLengthCm: number }): { totalCm: number; fullBolts: number; extraCm: number };
```

Line algorithm (not determined by the signature — use `BigInt`, one rounding per line):

```text
numerator   = qty × (boltPrice × consumptionCm + boltLengthCm × (laborPrice + Σ placementUnitPrices))
              × (10_000 − tierBp) × (10_000 − (fullBolts ? boltBp : 0))
denominator = boltLengthCm × 10_000 × 10_000
lineTotal   = floor((2 × numerator + denominator) / (2 × denominator))      // round half up
deposit     = ceil(orderTotal × depositRateBasisPoints / 10_000)
projectedUnitPrice = lineTotal for (qty + additional) at the tier of (totalQuantity + additional) with bolt discount, ÷ (qty + additional), rounded half up
```

- [ ] **Step 1: Write failing tests** (fixture: `boltLengthCm 4000, boltPrice 8_000_000, consumptionCm 25, laborPrice 150_000, placementUnitPrices [80_000], tiers [{100,1000},{500,1500}], fullBoltDiscountBasisPoints 500, depositRateBasisPoints 3000, tax {enabled:true, rateBasisPoints:1000, pricesIncludeTax:false}`):
  - `boltCapacity(4000, 25) === 160`; `boltCapacity(20, 25)` throws `INVALID_CAPACITY`.
  - one colour 320 → `fullBolts true`, `lineTotal 76_608_000`, `taxAmount 7_660_800`, `orderTotal 84_268_800`, `depositAmount 25_280_640`.
  - 300 black + 20 white → both `fullBolts false`, lines `75_600_000` and `5_040_000`, `goodsTotal 80_640_000`.
  - 160 black + 160 white → both `fullBolts true`.
  - 140 black → `nextFullBolt.additionalQuantity === 20`.
  - total 50 with `minimumOrderQuantity 100` → `{ kind: "below-minimum", minimumOrderQuantity: 100, totalQuantity: 50 }`.
  - `placementUnitPrices []` → base = fabric + labour only (decision 5).
  - half-up: `boltLengthCm 2, boltPrice 3, consumptionCm 1, labour 0, no tiers, bolt 0, qty 1` → `lineTotal 2`.
  - `appliedTier` at 99/100/499/500; `nextTier` at 320 is `{500,1500}`.
  - `validateCustomOrderPricingConfig` rejects tiers `[{100,..},{100,..}]`, `discountBasisPoints 0` or `10_001`, `depositRateBasisPoints 0`.
  - `computeBalance({orderTotal: 84_268_800, adjustmentTotal: -500_000, prepaidShipping: 300_000, depositPaid: 25_280_640}) === 58_788_160`.
  - `fabricNeed({quantity: 180, consumptionCm: 25, boltLengthCm: 4000})` → `{ totalCm: 4500, fullBolts: 1, extraCm: 500 }`.
- [ ] **Step 2:** `cd packages/schema && bun test src/modules/custom-orders/pricing.service.test.ts` → FAIL.
- [ ] **Step 3:** Implement per the signatures and algorithm above. `match(quote.kind)` is not needed here; no framework imports.
- [ ] **Step 4:** Same command → PASS. `pnpm --filter @repo/schema check-types`.
- [ ] **Step 5: Commit** `feat(schema): add custom-order pricing service`

---

## Phase 2 — Production catalog (schema + cms)

Skills: `payload-schema-use`, `payload-fields-core`, `payload-fields-money`, `payload-fields-slug`, `payload-collection-design`, `payload-revalidate`, `nexload-way`, `tdd`.

### Task 3: Catalog entities, collections, settings global, revalidation

**Read first:** `packages/schema/src/modules/catalog/product.entity.ts`, `packages/schema/src/modules/fields/index.ts`, `packages/schema/src/modules/content/store-settings.entity.ts` (bounds + defaults constants), `apps/cms/src/modules/catalog/product.collection.ts`, `apps/cms/src/modules/settings/commerce-policy.global.ts`, `apps/cms/src/modules/integration/cache-tags.util.ts`, `apps/cms/src/payload.config.ts`, the newest file in `apps/cms/src/migrations/`.

**Files:**
- Create (schema): `custom-orders/hat-model.entity.ts`, `fabric.entity.ts`, `hat-size.entity.ts`, `decoration-method.entity.ts`, `settings.entity.ts`, `index.ts`; `package.json` `"./custom-orders/*": "./src/modules/custom-orders/*.entity.ts"`
- Create (cms): `apps/cms/src/modules/custom-orders/{hat-model,fabric,hat-size,decoration-method}.collection.ts`, `settings.global.ts`, `index.ts`, `catalog-validation.test.ts`
- Create: `apps/cms/src/admin/custom-orders/bolt-capacity.comp.tsx` (read-only UI field on HatModel: capacity per allowed fabric via `boltCapacity`)
- Modify: `apps/cms/src/payload.config.ts` (register), `packages/contracts/src/modules/cache/tags.constants.ts` (`customOrderCatalog: "custom-order-catalog"`), `apps/cms/src/modules/integration/cache-tags.util.ts` (all 5 slugs + global → `customOrderCatalog`)
- Migration: `pnpm --filter cms payload migrate:create custom_order_catalog`

**Fields (slugs in parentheses):**
- `HatModel` (`hat-models`): `title`, `slug` (`canonicalSlug`, unique), `description`, `image` (→`media`, required), `consumptionCm` (int ≥1), `laborPrice` (money), `minimumOrderQuantity` (int ≥1), `allowedFabrics` (→`fabrics`, hasMany, required), `allowedSizes` (→`hat-sizes`, hasMany, required), `placements` (array `{ code: ltrText unique-in-array, title, allowedMethods: →decoration-methods hasMany min 1 }`, may be empty), `active` (index), `sortOrder` (index).
- `Fabric` (`fabrics`): `title`, `boltLengthCm` (int ≥1), `boltPrice` (money), `colors` (array `{ code: ltrText, title, hex: /^#[0-9a-f]{6}$/i, available }`, min 1), `active`, `sortOrder`.
- `HatSize` (`hat-sizes`): `title`, `sortOrder`, `active`.
- `DecorationMethod` (`decoration-methods`): `title`, `unitPrice` (money), `active`, `sortOrder`.
- `CustomOrderSettings` (global `custom-order-settings`): `quantityTiers` (array `QuantityTier`), `fullBoltDiscountBasisPoints` (0..10_000, default 0), `depositRateBasisPoints` (1..10_000, default 3000), `depositTimeoutHours` (int 1..168, default 24), `allowedFileExtensions` (select hasMany `png|jpeg|pdf|ai|svg|eps`, default all), `maxFileSizeMb` (int 1..20, default 20).
- Access: read `public` for catalog (active filter in operation, not access), write `admin`.

- [ ] **Step 1: Write failing tests** in `catalog-validation.test.ts`: HatModel `beforeValidate` rejects a fabric with `boltLengthCm 20` when `consumptionCm 25` (message «ظرفیت طاقهٔ این پارچه برای این مدل صفر است»); settings `beforeValidate` rejects non-increasing tiers via `validateCustomOrderPricingConfig`; `cacheTagsFor("fabrics")` includes `"custom-order-catalog"`.
- [ ] **Step 2:** `cd apps/cms && bun test src/modules/custom-orders/catalog-validation.test.ts` → FAIL.
- [ ] **Step 3:** Entities, collections (`payloadFields(entity).all()`), hooks, global, admin field, registration, cache tags.
- [ ] **Step 4:** Generate migration + `generate:types` + `generate:importmap`; tests PASS; `pnpm check-payload-schema-coverage && pnpm check-types`.
- [ ] **Step 5: Commit** `feat(cms): add custom-order production catalog`

### Task 4: Shipping method scope

**Read first:** `packages/schema/src/modules/checkout/shipping-method.entity.ts` + test, `apps/cms/src/modules/checkout/{_resolve.service,shipping-policy.util,shipping-method.collection}.ts`.

**Files:**
- Modify: `packages/schema/src/modules/checkout/shipping-method.entity.ts` (+`availableIn: select "storefront"|"custom-order"|"both", default "storefront", index`), `shipping-method.entity.test.ts`
- Modify: `apps/cms/src/modules/checkout/_resolve.service.ts` (storefront checkout keeps only `storefront|both`)
- Create: `apps/cms/src/modules/checkout/shipping-scope.util.ts` + test
- Migration: `shipping_method_available_in` (backfill `storefront`)

**Interfaces:** Produces `isShippingMethodAvailableFor(method: { availableIn: ShippingAvailability }, channel: "storefront" | "custom-order"): boolean` (exhaustive `match`).

- [ ] **Step 1:** Failing test: matrix of 3 values × 2 channels (`both` true for both; `custom-order` false for storefront).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement + wire into `_resolve.service.ts`. **Step 4:** cms checkout tests (`bun test src/modules/checkout`) PASS unchanged. **Step 5: Commit** `feat(checkout): scope shipping methods to storefront or custom orders`

---

## Phase 3 — Custom-order aggregate

Skills: `payload-schema-use`, `payload-collection-design`, `payload-operations-core`, `payload-operations-server`, `payload-hooks`, `ts-pattern`, `zod`, `persian`, `logger`, `tdd`.

### Task 5: Order, file, adjustment, event entities and collections

**Read first:** `packages/schema/src/modules/orders/{order,event,item}.entity.ts`, `apps/cms/src/modules/orders/{order,event}.collection.ts`, `order.collection.test.ts`, `apps/cms/src/modules/catalog/media.collection.ts` (the upload config this one must NOT copy: public read, WebP).

**Files:**
- Create (schema): `custom-orders/{custom-order,file,adjustment,event}.entity.ts`, `configuration-snapshot.schema.ts` + test; `package.json` named exports `./custom-orders/custom-order-file` etc. as the `orders/*` pattern does
- Create (cms): `custom-orders/{custom-order,file,adjustment,event}.collection.ts`
- Modify: `notification.entity.ts` (+`customOrder` nullable)
- Migration: `custom_orders` (tables + `CREATE SEQUENCE commerce_custom_order_number_seq`)

**Key fields:**
- `CustomOrder`: `number` (ltrText unique, format `NXC-` + 8 digits), `customer` (required, index), `idempotencyKey` (unique together with customer — composite index), `status` (`customOrderStatuses`, index), `depositDeadline` (Jalali date, index), `totalQuantity`, `goodsTotal`, `taxAmount`, `taxAddedToTotal`, `orderTotal`, `depositRateBasisPoints`, `depositAmount`, `shippingAmount`, `adjustmentTotal` (int, signed, server-maintained), `taxSnapshot`, `customerSnapshot`, `shippingAddressSnapshot`, `shippingMethodSnapshot` (reuse the existing snapshot field groups from `orders`), `configurationSnapshot` (`field.native` JSON + `configurationSnapshotSchema`), `notes` (≤ 4000, nullable), `trackingCode`, `cancellationReason`, `cancelledAt`, `shippedAt`, `deliveredAt`; joins `files`, `adjustments`, `events` (`payments` join added in Task 7).
- `customOrderStatuses = ["awaiting-deposit","deposit-paid","design-review","in-production","awaiting-balance","ready-to-ship","shipped","delivered","cancelled","expired"] as const`.
- `CustomOrderFile` (upload collection `custom-order-files`): private `staticDir` outside `public/`, no image sizes, no format conversion, `access.read: () => false` (served only by Task 11 operation); fields `customOrder`, `placementCode`, `active` (index), `uploadedBy` (`{ type: "customer"|"staff", id, name }`), `replacementReason` (nullable), `replacedAt` (nullable).
- `CustomOrderAdjustment`: `customOrder`, `amount` (`field.number` int, non-zero safe integer — not `canonicalMoney`, it is signed), `reason` (1..500), `actorId`, `actorName`. Access create: admin only; update/delete: nobody.
- `CustomOrderEvent`: `customOrder`, `type`, `fromStatus`, `toStatus`, `actor` (`customer|staff|system`), `actorId`, `actorName`, `note`, `metadata` (JSON). Create via operations only; update/delete: nobody.
- `configurationSnapshotSchema` (Zod): `{ model: {id,title,consumptionCm,laborPrice}, fabric: {id,title,boltLengthCm,boltPrice,capacity}, appliedTier, fullBoltDiscountBasisPoints, colors: [{code,title,hex,quantity,fullBolts,lineTotal,sizes:[{sizeId,title,quantity}]}], placements: [{code,title,methodId,methodTitle,unitPrice}] }`.

- [ ] **Step 1:** Failing tests: snapshot schema accepts the Task 2 fixture shape and rejects a size row with `quantity 0`; collection test: adjustment `update` access returns false for admin; `custom-order-files` read access false for anonymous and customer.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement, migration, types, importmap. **Step 4:** tests PASS; `pnpm check-payload-schema-coverage && pnpm check-types`. **Step 5: Commit** `feat(cms): add custom-order aggregate collections`

### Task 6: Lifecycle decision

**Read first:** `apps/cms/src/modules/orders/lifecycle.service.ts` + `lifecycle.service.test.ts` (rule-table shape to copy).

**Files:**
- Create: `apps/cms/src/modules/custom-orders/lifecycle.service.ts` + test

**Interfaces:**
```ts
export type CustomOrderStatus = (typeof customOrderStatuses)[number];
export type CustomOrderActor = { kind: "staff"; role: "admin" | "employee" } | { kind: "system" };
export type CustomOrderTarget = Exclude<CustomOrderStatus, "awaiting-deposit">;
export type CustomOrderRefusal = "invalid-transition" | "forbidden" | "payment-in-progress" | "tracking-required" | "reason-required";
export function decideCustomOrderTransition(input: {
  actor: CustomOrderActor; from: CustomOrderStatus; to: CustomOrderTarget;
  hasVerifyingAttempt: boolean; balance: number; reason: string | null;
  shippingProvider: ShippingProvider | null; trackingCode: string | null;
}): { allowed: true; to: CustomOrderTarget; closesAttempts: boolean; notifies: "balance-ready" | "shipped" | null } | { allowed: false; reason: CustomOrderRefusal };
export function canAddAdjustment(status: CustomOrderStatus, actor: CustomOrderActor): boolean;
export function staffCustomOrderActions(status: CustomOrderStatus, role: "admin" | "employee"): CustomOrderTarget[];
```
Rules: system `awaiting-deposit→deposit-paid|expired`, system `awaiting-balance→ready-to-ship`; staff `deposit-paid→design-review→in-production`; staff `in-production→awaiting-balance` returns `to: "ready-to-ship"` when `balance <= 0` else `awaiting-balance` with `notifies: "balance-ready"`; staff `ready-to-ship→shipped` (tracking required for `post|tipax|freight|other`, `notifies: "shipped"`), `shipped→delivered`; **admin only** `→cancelled` from any status before `shipped`, reason required, refused while a verifying attempt exists. Adjustments: admin only, status in `deposit-paid|design-review|in-production`.

- [ ] **Step 1:** Failing tests, one per rule, including `employee cannot cancel`, `routes to ready-to-ship when balance <= 0`, `shipped refused from awaiting-balance`, `cancel refused while verifying`, `canAddAdjustment false in awaiting-balance`.
- [ ] **Step 2:** `cd apps/cms && bun test src/modules/custom-orders/lifecycle.service.test.ts` → FAIL. **Step 3:** Implement with a rule table + `match(...).exhaustive()` (follow `orders/lifecycle.service.ts`). **Step 4:** PASS. **Step 5: Commit** `feat(cms): add custom-order lifecycle rules`

---

## Phase 4 — Payment generalization

Skills: `payload`, `payload-collection-design`, `payload-operations-server`, `ts-pattern`, `zod`, `logger`, `tdd`. **High risk:** run the full existing payment and checkout suites before and after.

### Task 7: `Payment` targets and purposes

**Read first:** `packages/schema/src/modules/payments/payment.entity.ts`, `apps/cms/src/modules/payments/{payment.collection,payment.operations,payment.types}.ts`, `payment.operations.integration.test.ts`, the newest migration in `apps/cms/src/migrations/`.

**Files:**
- Modify: `packages/schema/src/modules/payments/payment.entity.ts`
- Modify: `apps/cms/src/modules/payments/payment.collection.ts` (indexes, invariant hook, customer read access via either target)
- Create: `apps/cms/src/modules/payments/payment-target.util.ts` + test
- Migration: `payment_targets` (hand-edit: backfill `target_type='order'`, `purpose='full'`; drop unique on `order_id`; add `UNIQUE (order_id, purpose) WHERE order_id IS NOT NULL` and `UNIQUE (custom_order_id, purpose) WHERE custom_order_id IS NOT NULL`)

**Interfaces:** Produces
```ts
export const paymentTargetTypes = ["order", "custom-order"] as const;
export const paymentPurposes = ["full", "deposit", "balance"] as const;
export type PaymentTarget =
  | { targetType: "order"; orderId: number; purpose: "full" }
  | { targetType: "custom-order"; customOrderId: number; purpose: "deposit" | "balance" };
export function paymentTargetOf(doc: { targetType; purpose; order; customOrder }): PaymentTarget;  // throws on invalid mix
```
This task also adds `customOrder` (→`custom-orders`, from Task 5, nullable, index) and the `payments` inverse join on `CustomOrder`.

- [ ] **Step 1:** Failing tests: `paymentTargetOf` accepts `order/full` and `custom-order/deposit`, rejects `order/deposit`, rejects `custom-order` with `order` set; integration tests (in `payment.operations.integration.test.ts`): two `full` payments for one order → unique violation; two `deposit` payments for one custom order → unique violation; `deposit` + `balance` for one custom order → allowed.
- [ ] **Step 2:** Run `cd apps/cms && bun test src/modules/payments` → new tests FAIL, existing PASS.
- [ ] **Step 3:** Implement; generate migration; types.
- [ ] **Step 4:** `bun test src/modules/payments src/modules/checkout src/modules/orders` all PASS; `pnpm check-types`.
- [ ] **Step 5: Commit** `feat(payments): add payment target and purpose`

### Task 8: Target-aware attempts (contracts, cms, api)

**Read first:** `packages/contracts/src/modules/payments/{cms.contract,api.contract,result.schema}.ts`, `apps/cms/src/modules/payments/_*.ts`, `apps/api/src/modules/payments/*.ts` and their tests, `apps/api/src/modules/payments/_rial.util.ts`.

**Files:**
- Modify: `packages/contracts/src/modules/payments/{cms,api}.contract.ts`, `result.schema.ts`
- Modify: `apps/cms/src/modules/payments/{_attempt-lock.service,_create-attempt.operations,_prepare-verification.operations,_record-verification.operations,payment.operations}.ts`
- Modify: `apps/api/src/modules/payments/{payment.router,_gateway-completion.service,zibal-callback.endpoint,verification.job}.ts` + their tests

**Interfaces:**
- `createAttempt` input: `z.discriminatedUnion("targetType", [{ targetType: "order", orderId }, { targetType: "custom-order", customOrderId, purpose: "deposit" | "balance" }])`. API keeps accepting `{ orderId }` without `targetType` (`.default("order")`) so the current web checkout needs no change.
- Verification outputs gain `target: PaymentTarget`. Payment result redirect: `/payment/result?outcome=…&target=order&orderId=…` or `&target=custom-order&customOrderId=…&purpose=…`.
- CMS target hooks: `applyOrderPayment(target)` (existing order path) and `applyCustomOrderPayment(target)` — the latter is a stub returning `{ applied: false }` until Task 11 wires it. Lock order: target row → attempt → payment.
- `createAttempt` for `custom-order` refuses with `CONFLICT` reason `"nothing-to-pay"` (test: `createAttempt refuses balance <= 0`) when computed amount ≤ 0, and `"not-payable"` when status is not `awaiting-deposit` (deposit) / `awaiting-balance` (balance).

- [ ] **Step 1:** Failing tests: api `payment.router` maps legacy `{orderId}` to order target; `_gateway-completion.service` builds both redirect shapes; cms `createAttempt` refuses `custom-order` with `not-payable`.
- [ ] **Step 2:** Run in `apps/api` and `apps/cms` → FAIL. **Step 3:** Implement. **Step 4:** full `bun test` in `apps/api`, `apps/cms`, `packages/contracts` PASS. **Step 5: Commit** `feat(payments): route attempts by payment target`

---

## Phase 5 — Contracts and CMS operations

### Task 9: Custom-order contracts

**Read first:** `packages/contracts/src/modules/orders/{cms.contract,api.contract,projection.schema}.ts`, `packages/contracts/src/modules/checkout/`, `packages/contracts/src/modules/cms/cms.contract.ts`, `packages/contracts/src/modules/api/api.contract.ts`, `packages/contracts/src/modules/integration/outbox-event.schema.ts`.

**Files:**
- Create: `packages/contracts/src/modules/custom-orders/{custom-order.schema,cms.contract,api.contract,index}.ts` + `custom-order.schema.test.ts`
- Modify: `packages/contracts/src/modules/cms/cms.contract.ts`, `api/api.contract.ts`, `integration/outbox-event.schema.ts` (+`custom-order.deposit-paid`, `custom-order.balance-ready`, `custom-order.shipped`, each `{ customOrderId: number }`)

**Interfaces (schemas):** `customOrderCatalogSchema`, `createCustomOrderInputSchema` (`idempotencyKey`, `modelId`, `fabricId`, `colors: [{code, sizes:[{sizeId, quantity}]}]`, `placements: [{code, methodId}]`, `notes`, `addressId`, `shippingMethodId`, `expectedOrderTotal`, `expectedDepositAmount`), `customOrderSummarySchema`, `customOrderDetailSchema`, `customOrderStaffViewSchema`, `customOrderConflictSchema` (`{ reason: "price-changed", quote }`).
Exported types: `CustomOrderCatalog`, `CreateCustomOrderInput`, `CustomOrderSummary`, `CustomOrderDetail`, `CustomOrderStaffView`, `CustomOrderConflict` (each `z.infer` of its schema).
CMS contract: `getCatalog`, `create`, `listForCustomer`, `getForCustomer`, `getStaffView`, `transition`, `addAdjustment`, `cancel`, `setTrackingCode`, `replaceFile`, `downloadFile`. API contract: `getCatalog`, `create`, `listMine`, `getMine`, plus HTTP `GET /custom-orders/files/:fileId` (Task 13).

- [ ] **Step 1:** Failing tests: input rejects duplicate colour codes, duplicate placement codes, size quantity 0, `notes` > 4000; accepts `placements: []`.
- [ ] **Step 2–4:** FAIL → implement → `cd packages/contracts && bun test` PASS.
- [ ] **Step 5: Commit** `feat(contracts): add custom-order contracts`

### Task 10: Catalog read and order creation

**Read first:** `apps/cms/src/modules/checkout/{order-placement.operations,_place-order.operations,_order-snapshot.mapper,conflict.errors,shipping-policy.util}.ts`, `order-placement.operations.integration.test.ts`, `apps/cms/src/shared/lib/{postgres-transaction.service,operation.access}.ts`, `apps/cms/src/modules/orders/order.mapper.ts`.

**Files:**
- Create: `apps/cms/src/modules/custom-orders/{catalog.operations,_create.operations,custom-order.mapper,_file.service}.ts`, `custom-order.operations.integration.test.ts`
- Modify: `apps/cms/src/shared/lib/postgres-transaction.service.ts` (`lockCustomOrderForUpdate(tx, id)`, `nextCustomOrderNumber(tx): Promise<string>`), `operation.access.ts`, CMS endpoint registration (`maxBodyBytes = maxPlacements × 20 MB + 1 MB`)

**Behaviour:**
- `getCatalog` (public): active models with only active+allowed fabrics, available colours, active sizes/methods; settings; shipping methods where `isShippingMethodAvailableFor(m, "custom-order")`. Cached tag `customOrderCatalog`.
- `create` (customer): in one `postgresTransaction`: idempotency hit returns the existing order; re-resolve catalog; validate sums, minimum, allowed fabric/colour/size/placement/method, one file per placement, extension+size against settings; `quoteCustomOrder`; compare `expectedOrderTotal`/`expectedDepositAmount` → `CONFLICT` with `customOrderConflictSchema`; shipping amount from existing `shipping-policy.util.ts` with `goodsTotal`, `totalQuantity`, province (`pay-on-delivery` → 0); insert order (`awaiting-deposit`, `depositDeadline = now + depositTimeoutHours`), files, event `placed`. Files written before commit are deleted on rollback (`_file.service.ts` `cleanupStagedFiles`).

- [ ] **Step 1:** Failing integration tests: `create is idempotent per key`, `create refuses when expected totals differ` (asserts conflict carries new `orderTotal`), `snapshot survives catalog edit`, `number format NXC-00000001 then 00000002`, `zero placements creates order without files`, `files rolled back on conflict`, `catalog hides custom-order-incompatible shipping`.
- [ ] **Step 2–4:** `cd apps/cms && bun test src/modules/custom-orders` FAIL → implement → PASS.
- [ ] **Step 5: Commit** `feat(cms): create custom orders with authoritative pricing`

### Task 11: Staff operations, payments, expiry

**Read first:** `apps/cms/src/modules/orders/{transition.service,_transition-runner.service,expiry.job,_staff-view.operations,_tracking-code.service,tracking.util}.ts`, `transition.service.integration.test.ts`, `apps/cms/src/modules/payments/_record-verification.operations.ts`.

**Files:**
- Create: `apps/cms/src/modules/custom-orders/{_staff.operations,transition.service,expiry.job}.ts` + integration tests
- Modify: `apps/cms/src/modules/payments/_record-verification.operations.ts` (real `applyCustomOrderPayment`), jobs registration (queue `commerce-orders`, every minute)

**Behaviour:**
- `transition` / `setTrackingCode` / `replaceFile` / `getStaffView`: staff. `addAdjustment` / `cancel`: admin (via `canAddAdjustment` / lifecycle). Every change writes a `CustomOrderEvent` and keeps `adjustmentTotal` = Σ adjustments in the same transaction.
- `replaceFile`: new file `active`, previous `active=false` + `replacedAt`, reason required, event `file-replaced`.
- `downloadFile(fileId)`: owner customer or staff; returns `{ filename, mimeType, bytes }`.
- Deposit verified → `deposit-paid` + outbox `custom-order.deposit-paid`. Balance verified → `ready-to-ship`. Second verification of the same attempt → no-op.
- `in-production → awaiting-balance` computes `computeBalance` under lock; emits `custom-order.balance-ready` only when it lands on `awaiting-balance`. `ready-to-ship → shipped` emits `custom-order.shipped`.
- `customOrderExpiryJob`: `awaiting-deposit` past `depositDeadline` without a verifying attempt → `expired`, closes open attempts.

- [ ] **Step 1:** Failing integration tests: `employee cannot add adjustment`, `adjustment updates adjustmentTotal`, `adjustment refused in awaiting-balance`, `balance <= 0 skips awaiting-balance`, `deposit verification moves to deposit-paid and writes outbox`, `second verification is a no-op`, `expiry skips verifying attempt`, `replaceFile keeps history`, `download refused for other customer`.
- [ ] **Step 2–4:** FAIL → implement → `cd apps/cms && bun test` PASS.
- [ ] **Step 5: Commit** `feat(cms): run custom-order lifecycle, payments and expiry`

### Task 12: Notifications and SMS

**Read first:** `apps/cms/src/modules/notifications/{message-plan.util,_event-projection.service,projector.job}.ts`, `apps/cms/src/admin/sms-settings/`, `docs/operations/SMS.md`.

**Files:**
- Modify: `packages/schema/src/modules/notifications/sms-template.schema.ts` (+`custom-order-deposit-paid`, `custom-order-balance-ready`, `custom-order-shipped`), `notification.entity.ts` (types + route key `custom-order-detail`)
- Modify: `apps/cms/src/modules/notifications/{message-plan.util,_event-projection.service}.ts`, `apps/cms/src/admin/sms-settings/*` (3 switches + template fields)
- Test: `apps/cms/src/modules/notifications/custom-order-projection.test.ts`

Persian in-app copy: «سفارش {number} ثبت شد», «سفارش {number} آماده است؛ باقی‌مانده {amount} تومان», «سفارش {number} ارسال شد» (+ «کد رهگیری: {code}» when present). `actionUrl: /profile/custom-orders/{id}`.

- [ ] **Step 1:** Failing tests: each event → one notification row with route key `custom-order-detail` and one queued SMS when its switch is on; none when off.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(notifications): notify custom-order milestones`

---

## Phase 6 — API

Skills: `orpc-guide`, `zod`, `logger`, `security-review` (upload paths), `tdd`.

### Task 13: Custom-order router, upload validation, file download

**Read first:** `apps/api/src/modules/payments/payment.router.ts`, `apps/api/src/routes/rpc.ts`, `apps/api/src/index.ts`, `apps/api/src/shared/lib/rate-limit.service.ts`, an existing protected router in `apps/api/src/modules/orders/`.

**Files:**
- Create: `apps/api/src/modules/custom-orders/{custom-order.router,_file-validation.util,file-download.endpoint,index}.ts` + tests
- Modify: `apps/api/src/routes/rpc.ts`, `apps/api/src/index.ts`

**Interfaces:** `validateArtworkFile(file: { name: string; size: number; bytes: Uint8Array }, rules: { allowedExtensions: ArtworkExtension[]; maxFileSizeMb: number }): { ok: true; mimeType: string } | { ok: false; reason: "extension" | "size" | "signature" | "unsafe-svg" }`.
Signatures: PNG `89 50 4E 47`, JPEG `FF D8 FF`, PDF `%PDF-`, EPS `%!PS-Adobe` or `C5 D0 D3 C6`, AI = PDF signature (or `%!PS-Adobe`), SVG = parses as XML with root `svg` and contains no `<script`, `on*=` attributes, `javascript:` or external `href`.
- `create`: protected; rate limit `consumeRateLimit` 10 per 10 min per customer and per IP; multipart (oRPC `File` inputs keyed by placement code); validates every file, then forwards to CMS `create`.
- `GET /custom-orders/files/:fileId`: session required, proxies CMS `downloadFile`, headers `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`, `Cache-Control: private, no-store`.
- Customer messages (Persian): «فرمت فایل مجاز نیست», «حجم فایل بیشتر از {n} مگابایت است», «فایل خراب یا ناامن است».

- [ ] **Step 1:** Failing tests: PNG renamed from EXE → `signature`; 21 MB → `size`; SVG with `<script>` → `unsafe-svg`; SVG with `onload=` → `unsafe-svg`; clean SVG/PDF/EPS/AI → ok; `create` without session → `UNAUTHORIZED`; 11th create in window → `TOO_MANY_REQUESTS`; download response headers exact.
- [ ] **Step 2–4:** `cd apps/api && bun test src/modules/custom-orders` FAIL → implement → PASS.
- [ ] **Step 5: Commit** `feat(api): expose custom-order procedures and private downloads`

---

## Phase 7 — Storefront

Skills (executor reads each `SKILL.md`): `nexload-way`, `nexload-design`, `heroui-react`, `frontend-design`, `mobile-native`, `emil-design-eng`, `persian`, `ts-pattern`, `zod`, `tdd`. Director gates after Tasks 16–17: `break-ui`, `fix-layout-shift`, `accessibility` reviews (director runs them, or delegates each as a read-only review), plus the UI gates in **Design contract**. Every task here gets **Design contract** and **Surface brief** in its prompt.

There is no approved `apps/web/DESIGN.md` and no `.design-context` artifact; the **Surface brief** above is the design input. Do not run `impeccable init` or create `DESIGN.md` in this plan.

### Task 14: Wizard state, draft storage, demo removal

**Files:**
- Delete: every file in `apps/web/src/modules/custom-orders/` (the demo, its tests included) and `apps/web/src/app/(storefront)/custom-order/demo/` (decision 8). `grep -rn "custom-order/demo\|custom-orders" apps/web/src` must then return only the new files.
- Create: `apps/web/src/modules/custom-orders/{_wizard-state.util,_draft-storage.util}.ts`, `_wizard-state.util.test.ts`, `_draft-storage.util.test.ts`

**Read first:** `apps/web/src/modules/checkout/_state.service.ts` (state shape style), `packages/contracts/src/modules/custom-orders/custom-order.schema.ts` (Task 9), `packages/schema/src/modules/custom-orders/pricing.service.ts` (Task 2).

**Interfaces:**
- Consumes: `CustomOrderCatalog` (`z.infer<typeof customOrderCatalogSchema>`, Task 9), `CustomOrderPricingInput`, `quoteCustomOrder` (Task 2).
- Produces:
```ts
export const wizardStages = ["base", "matrix", "placements", "notes", "review"] as const;
export type WizardStage = (typeof wizardStages)[number];
export type WizardDraft = { modelId: number | null; fabricId: number | null; totalQuantity: number;
  colors: { code: string; sizes: Record<number, number> }[]; placements: { code: string; methodId: number }[]; notes: string };
export type ArtworkPick = { file: File; previewUrl: string | null };
export const emptyDraft: WizardDraft;
export function stageErrors(stage: WizardStage, draft: WizardDraft, catalog: CustomOrderCatalog, files: Record<string, ArtworkPick>): Record<string, string>;  // field key → Persian message
export function firstInvalidStage(draft: WizardDraft, catalog: CustomOrderCatalog, files: Record<string, ArtworkPick>): WizardStage | null;
export function toPricingInput(stage: WizardStage, draft: WizardDraft, catalog: CustomOrderCatalog): CustomOrderPricingInput | null;  // stage "base": one colour carrying totalQuantity
export function toCreateInput(draft: WizardDraft, ctx: { idempotencyKey: string; addressId: number; shippingMethodId: number; expectedOrderTotal: number; expectedDepositAmount: number }): CreateCustomOrderInput;
export function saveDraft(storage: Storage, draft: WizardDraft): void;  // key "nexload.custom-order.draft.v1"; never files
export function loadDraft(storage: Storage, catalog: CustomOrderCatalog): { draft: WizardDraft; droppedFiles: boolean } | null;  // Zod-parsed; ids no longer in catalog are removed
```
Field keys for `stageErrors`: `modelId`, `fabricId`, `totalQuantity`, `colors`, `matrix`, `placement.<code>.method`, `placement.<code>.file`, `notes`.

- [ ] **Step 1: Write failing tests** (catalog fixture: one model `minimumOrderQuantity 100`, sizes S/M/L, placements `front`, `back`; fabric with colours `black`, `white`):
  - `base`: `totalQuantity 50` → `{ totalQuantity: "حداقل ۱۰۰ عدد" }`; no model → `{ modelId: "یک مدل انتخاب کنید" }`.
  - `matrix`: colours black S 100 + white M 60 with total 200 → `{ matrix: "جمع جدول باید ۲۰۰ باشد؛ ۴۰ عدد مانده" }`; no colour → `colors` error.
  - `placements`: `front` on without file → `placement.front.file` «فایل طرح این جایگاه را انتخاب کنید»; zero placements → `{}`.
  - `notes` 4001 chars → error.
  - `toPricingInput("base", …)` returns one colour with the total; `toPricingInput("matrix", …)` one entry per colour with the row sum.
  - `draft round-trip excludes files`: save then load equals the draft; `droppedFiles` true when the draft has placements.
  - stale `modelId` in storage → `loadDraft` returns `null`; corrupt JSON → `null`.
- [ ] **Step 2 (director):** `cd apps/web && bun test src/modules/custom-orders` → FAIL.
- [ ] **Step 3:** Implement. Persian digits in messages via `formatNumber`.
- [ ] **Step 4 (director):** same → PASS; `pnpm check-doctrine-names`.
- [ ] **Step 5 (director): Commit** `feat(web): replace custom-order demo with wizard state`

### Task 15: Reusable pieces — inline sign-in, checkout options, white tiles

**Files:**
- Create: `apps/web/src/modules/auth/inline-sign-in.comp.client.tsx` + `.test.tsx`; `apps/web/src/modules/auth/client.ts` (door: `export { InlineSignIn } from "./inline-sign-in.comp.client"`)
- Create: `apps/web/src/modules/checkout/client.ts` (door exporting `CheckoutAddressOptions`, `CheckoutShippingOptions`, and the legal-consent component)
- Modify: `apps/web/src/modules/checkout/_address-options.comp.client.tsx`, `_shipping-options.comp.client.tsx`, `_legal-consent.comp.tsx` only if their props carry checkout-only types; widen them to plain data props (`{ id, title, … }`) so a second caller fits. Existing checkout tests stay unmodified and green.
- Modify (only if needed): `apps/web/src/shared/ui/radio-tile.comp.tsx` + test — add `appearance="surface"` (white fill, soft accent fill when selected) if no existing appearance reads as a white tile on a `.form-card`.

**Read first:** `apps/web/src/modules/auth/unified-auth-card.comp.client.tsx`, `_otp-form.comp.client.tsx`, `_otp-sign-in.hook.client.ts`, `_sign-in-completion.hook.client.tsx`, `apps/web/src/modules/checkout/panel.comp.client.tsx`, the three checkout components, `apps/web/src/shared/ui/radio-tile.comp.tsx`, `docs/design/DESIGN-SKILLS.md` §5 Forms.

**Interfaces:**
- Produces: `InlineSignIn({ onSignedIn }: { onSignedIn: () => void }): JSX.Element` — the OTP flow only (phone → code), reusing `useOtpSignIn` with a `completeSignIn` that calls `router.refresh()` then `onSignedIn()` instead of navigating. A profile that needs completion shows `NameFields` in place before `onSignedIn`. No brand panel, no card of its own (it renders inside the caller's card).
- Produces: the checkout door's components with unchanged behaviour in checkout.

- [ ] **Step 1: Write failing tests:** `InlineSignIn` renders the phone field and, after a mocked successful verify, calls `onSignedIn` once and never calls `router.push`.
- [ ] **Step 2 (director):** `cd apps/web && bun test src/modules/auth src/modules/checkout` → new test FAIL, existing PASS.
- [ ] **Step 3:** Implement.
- [ ] **Step 4 (director):** same → PASS; `pnpm --filter web lint`; `pnpm check-workspace-boundaries`.
- [ ] **Step 5 (director): Commit** `refactor(web): expose inline sign-in and checkout options for reuse`

### Task 16: Wizard UI and `/custom-order` route

**Files:**
- Create in `apps/web/src/modules/custom-orders/`: `server.ts` (door), `catalog.service.server.ts` (`cacheTag(CACHE_TAGS.customOrderCatalog)`, `cacheLife("catalog")`), `wizard-route.page.server.tsx`, `wizard.page.client.tsx`, `_step-list.comp.client.tsx`, `_step-base.comp.client.tsx`, `_step-matrix.comp.client.tsx`, `_step-placements.comp.client.tsx`, `_artwork-picker.comp.client.tsx`, `_step-notes.comp.client.tsx`, `_step-review.comp.client.tsx`, `_estimator.comp.client.tsx`, `_mobile-bar.comp.client.tsx`, `_wizard.skeleton.tsx`, `_submit.hook.client.ts`
- Create: `apps/web/src/app/(storefront)/custom-order/page.tsx` (`export { CustomOrderRoutePage as default, customOrderRouteMetadata as metadata } from "@/modules/custom-orders/server"`; metadata is filled in Task 19)
- Tests: `wizard.page.client.test.tsx`, `_estimator.comp.client.test.tsx`, `_step-matrix.comp.client.test.tsx`, `_artwork-picker.comp.client.test.tsx`

**Read first:** **Design contract**, **Surface brief** (`/custom-order`), `apps/web/src/modules/checkout/{route.page.server,panel.comp.client,_payment-summary.comp}.tsx`, `apps/web/src/modules/carts/item-row.comp.client.tsx` (tier hint «رساندن به»), `apps/web/src/modules/catalog/` product page mobile purchase bar (`grep -rn data-mobile-purchase-bar apps/web/src`), `apps/web/src/shared/ui/{form-controls.comp.client,radio-tile.comp,status-message.comp,status-region.comp,money.comp,tax-line.comp,drawer-sheet.comp.client}.tsx`, `apps/web/src/shared/lib/api.adapter.client.ts`, `apps/web/src/styles/globals.css` (`.form-card`).

**Interfaces:**
- Consumes: Task 14 (all), Task 15 (`InlineSignIn`, checkout door), `quoteCustomOrder` (Task 2), API `customOrders.create`, `payments.createAttempt` (Tasks 8, 13), `customOrderConflictSchema` (Task 9).
- Produces: `CustomOrderRoutePage`, `customOrderRouteMetadata` from `server.ts`.

Behaviour: exactly the **Surface brief**. `_submit.hook.client.ts`: generates the idempotency key once per draft (`crypto.randomUUID()`, kept in state), calls `customOrders.create` (multipart), then `payments.createAttempt({ targetType: "custom-order", customOrderId, purpose: "deposit" })`, then `window.location.assign(paymentUrl)`; on `CONFLICT` with `customOrderConflictSchema` it stores the new quote and shows the warning; on success it clears the stored draft. Draft saved to `localStorage` on every change (debounced 300 ms).

- [ ] **Step 1: Write failing tests:**
  - estimator, Task 2 fixture at stage `matrix` (one colour 320): shows «۷۶٬۶۰۸٬۰۰۰», «۸۴٬۲۶۸٬۸۰۰», «۲۵٬۲۸۰٬۶۴۰» and the full-bolt row; at 50 hats shows «برای دیدن قیمت، حداقل ۱۰۰ عدد انتخاب کنید».
  - matrix: «باقی‌مانده: ۴۰» with warning tone for 160/200; pressing «افزودن ۲۰ عدد» on a 140-of-160 colour raises that colour and the total by 20.
  - artwork picker: a 21 MB file shows «حجم فایل بیشتر از ۲۰ مگابایت است» and is not kept; `.exe` shows «فرمت فایل مجاز نیست».
  - wizard: pressing «ادامه» with errors keeps the stage, shows the messages and focuses the first invalid field; the button is not disabled.
  - `conflict keeps wizard state`: mocked `create` returns the conflict; the warning shows, the new total shows, the draft and files are unchanged.
  - signed out on review: `InlineSignIn` renders instead of address/shipping; after `onSignedIn` the address options render and the picked files are still listed.
- [ ] **Step 2 (director):** `cd apps/web && bun test src/modules/custom-orders` → FAIL.
- [ ] **Step 3:** Implement per the brief and the contract.
- [ ] **Step 4 (director):** tests PASS; `pnpm --filter web lint` (0 new allowlist entries); `pnpm check-types`.
- [ ] **Step 5 (director):** browser preview with a seeded catalog: screenshots of each step at 320, 390, 768, 1440 px; slow-network reload for layout shift; keyboard-only run from step 1 to the pay button; compare against the brief and send one fix-up for any mismatch.
- [ ] **Step 6 (director): Commit** `feat(web): add custom-order wizard`

### Task 17: Account pages and payment result

**Files:**
- Create in `apps/web/src/modules/custom-orders/`: `api.service.server.ts`, `list-route.page.server.tsx`, `list.page.client.tsx`, `detail-route.page.server.tsx`, `detail.page.client.tsx`, `status.util.ts`, `status-chip.comp.tsx`, `_progress.comp.tsx`, `_detail-summary.comp.client.tsx` (+ `status.util.test.ts`, `list.page.client.test.tsx`, `detail.page.client.test.tsx`); export the route pages from `server.ts`
- Create: `apps/web/src/app/(storefront)/profile/custom-orders/page.tsx`, `[id]/page.tsx`
- Modify: `apps/web/src/modules/account/shell.layout.client.tsx` (nav item «سفارش‌های اختصاصی» after «سفارش‌ها»), `apps/web/src/modules/checkout/payment-result-route.page.tsx`, `payment-result.util.ts` (+ test)

**Read first:** **Design contract**, **Surface brief** (account pages, payment result), `apps/web/src/modules/orders/{list-route.page.server,list.page.client,detail-route.page.server,detail.page.client,status.util,status-chip.comp,api.service.server,route.util}.tsx|ts`, `apps/web/src/app/(storefront)/profile/orders/page.tsx`, `apps/web/src/modules/checkout/payment-result.util.ts`.

**Interfaces:**
- Produces: `customOrderStatusLabels: Record<CustomOrderStatus, string>`, `customOrderStatusTone(status): "success" | "warning" | "danger" | "neutral"` (table in the brief), `customerCustomOrderAction(status): "pay-deposit" | "pay-balance" | null`, `CustomOrderStatusChip`.
- Payment result query: `z.discriminatedUnion("target", [{ target: "order", orderId }, { target: "custom-order", customOrderId, purpose: "deposit" | "balance" }])`; a missing `target` parses as `order` (old links).

- [ ] **Step 1: Write failing tests:** labels and tones exactly as the brief's table, exhaustive over 10 statuses; action resolver gives `pay-deposit` only for `awaiting-deposit`, `pay-balance` only for `awaiting-balance`; detail renders no cancel/edit control in any status; empty list renders the `EmptyState` link to `/custom-order`; payment-result parses both shapes, old links without `target`, and builds `/profile/custom-orders/{id}` with the purpose copy from the brief.
- [ ] **Step 2 (director):** `cd apps/web && bun test src/modules/custom-orders src/modules/checkout` → FAIL.
- [ ] **Step 3:** Implement. Routes call `requireSession("/profile/custom-orders…")`, metadata `robots: { index: false, follow: false }`.
- [ ] **Step 4 (director):** PASS; `pnpm --filter web lint`; screenshots of list (empty and filled) and detail in `awaiting-balance` and `cancelled` at 390 and 1440 px.
- [ ] **Step 5 (director): Commit** `feat(web): add custom-order account pages`

---


## Phase 8 — Staff panel

Skills: `payload`, `payload-operations-client`, `persian`, `ts-pattern`, `tdd`.

### Task 18: Order panel, fabric need, workshop card

**Read first:** **Surface brief** → Payload admin, `apps/cms/src/admin/order-actions/panel.comp.tsx`, `apps/cms/src/modules/orders/order.collection.ts` (how the panel is mounted), `apps/cms/src/modules/orders/_staff-view.operations.ts`.

**Files:**
- Create: `apps/cms/src/admin/custom-orders/{panel,fabric-need,print-card}.comp.tsx`, `fabric-need.util.ts` + test
- Modify: `custom-order.collection.ts` (admin UI field → panel; list columns + status filter as the work queue)

Behaviour: fabric need per colour via `fabricNeed` («مشکی: ۲ طاقه کامل؛ سفید: ۱ طاقه + ۱۲ متر»); colour × size table; placements with method, active file download, replace (reason required) and history; totals, deposit, adjustments form (admin only, hidden from `awaiting-balance` on), balance, payments; allowed transitions from `staffCustomOrderActions`; tracking code; admin cancel with reason; event timeline; «چاپ کارت کارگاه» opens a print view (`@media print`) with order number, model, fabric, colour × size, fabric need, placements (image thumbnail for png/jpeg, badge otherwise; «بدون تزئین» when empty), notes, checkboxes برش، دوخت، تزئین، کنترل کیفیت، بسته‌بندی.

- [ ] **Step 1:** Failing tests: `formatFabricNeed` Persian strings for `{4500cm, bolt 4000}` and `{8000, 4000}`; panel hides adjustment form for `employee`.
- [ ] **Step 2–4:** FAIL → implement → PASS; manual pass through `deposit-paid → delivered` in local admin.
- [ ] **Step 5: Commit** `feat(cms): add custom-order staff panel and workshop card`

---

## Phase 9 — SEO and docs

### Task 18a: Review fixes, contracts and CMS (after the review of Tasks 17–18)

Routing: T3. Runs before Task 18b (18b reads the new contract fields).

**Files:** `packages/contracts/src/modules/custom-orders/custom-order.schema.ts`, `apps/cms/src/modules/custom-orders/{custom-order.mapper.ts,_staff-view.operations.ts,_customer.operations.ts,_payment-state.service.ts}`, `apps/cms/src/admin/custom-orders/*`, `apps/cms/src/admin/order-actions/_operations.adapter.ts` (only if shared).

- **Paid balance.** Add `balancePaid: moneyAmountSchema` (captured balance: Σ paid `balance` payments, like `capturedDeposit`) to `customOrderDetailSchema` and `customOrderStaffViewSchema`; `balanceAmount` keeps its meaning (total − captured deposit). Export `customOrderPaymentPurposeSchema = z.enum(["deposit","balance"])` and its type, and use it in the payment summary schema.
- **Staff file metadata.** Add `filename` and `mimeType` to the staff-view `files` items. The panel downloads previews only for active `image/png` / `image/jpeg` files; every other type shows a filename badge without a download.
- **Print card.** No `position: fixed`: in print, hide everything except the card with normal flow, so a long card continues onto the next page and prints once. A placement with no active file or no loaded preview prints «بدون فایل» / its filename badge, never «فایل ثبت‌شده».
- **Fabric need per colour** (spec §4.3 «نیاز پارچه رنگ به رنگ: تعداد، متر لازم، طاقهٔ کامل + متر اضافه»): each colour line shows quantity, metres needed and bolts + extra metres, in the panel and on the print card.
- **Panel money.** Show «مبلغ تسویه», «تسویهٔ پرداخت‌شده» (`balancePaid`) and «مانده» (`balanceAmount − balancePaid`).
- **Structure.** Split `_panel-view.comp.tsx` under 250 lines (`_money-section`, `_transition-actions`, `_adjustment-form` or similar); one shared `collectSizeColumns` + fabric-need call used by `fabric-need.comp.tsx` and `print-card.comp.tsx`; one shared Jalali timestamp formatter for the admin; the empty `catch` blocks in `panel.comp.tsx` carry the same why-comment as `order-actions/panel.comp.tsx`.
- Tests: `balancePaid` in mapper/staff-view tests; panel renders «مانده» from both fields; raster-only preview selection; fabric-need line with quantity and metres.
- Commit `fix(custom-orders): staff panel money, previews and print card from review`.

### Task 18b: Review fixes, web (after Task 18a)

Routing: T2.

**Files:** `apps/web/src/modules/custom-orders/*`, `apps/web/src/modules/checkout/payment-result.util.ts` (+test), `payment-result-route.page.tsx`, `apps/web/src/modules/orders/route.util.ts`, `apps/web/src/shared/lib/`.

- **Remaining amount.** Customer «باقی‌مانده» = `balanceAmount − balancePaid`; show «تسویهٔ پرداخت‌شده» when above zero; no pay control when the remainder is zero.
- **Current files only.** The detail lists only active files per placement; a placement with none shows «فایلی ثبت نشده».
- **Server/Client boundary.** `detail.page.client.tsx` becomes a server component (`detail.page.tsx` or as nexload-way names it); only the pay trigger stays a client leaf. Split it under 250 lines (`_color-size-table`, `_placements`, `_shipping` sections). One `SignedMoney` and one pay button component.
- **`_progress.comp.tsx`.** One `match(status)…exhaustive()` for cancelled, expired and the forward steps.
- **Shared helpers.** Move `parseOrderId` and `isNotFoundError` from `orders/route.util.ts` to `shared/lib` and use them in both modules.
- **Separator.** The detail description puts the date after «،», not `·`, as the list does.
- **Payment result.** A malformed `purpose` falls back to the target-less copy, not to `deposit` (no `.catch("deposit")`). For a custom-order target the server page reads the number with the customer's session (`getMine`) and shows it in the copy («بیعانهٔ سفارش {number} پرداخت شد؛ …», spec); signed out or not found → the copy without the number. Remove the repeated title/tone branches. Use `customOrderPaymentPurposeSchema` from contracts.
- Tests for each item; existing assertions keep their intent.
- Commit `fix(web): custom-order account pages from review`.

Not changed (review, accepted): the work-queue status filter is Payload's list filter on `status`; inline styles in the admin and the print card; status labels repeated across apps (different apps).

### Task 18c: Review fixes, second pass (after the review of Tasks 18a–18b)

Routing: T3.

- **Payment-result lookup.** Any failure of the custom-order number lookup (not only NOT_FOUND or unauthorized) falls back to the copy without the number and is logged once at `warn` through the web logger (logger skill); the success page never errors because of it. Reuse the custom-orders server service (`custom-orders/api.service.server.ts`) instead of calling `customOrders.getMine` from checkout.
- **Malformed `purpose`.** Keep the custom-order target with no purpose: target-less copy, but the button still goes to `/profile/custom-orders/{id}` (or the list when the id is missing).
- **Purpose schema.** `customOrderPaymentPurposeSchema` derives from the canonical `paymentPurposes` of `packages/schema` (without `full`), not a new literal enum; replace the other custom-order copies of `["deposit","balance"]` in contracts and `apps/cms/src/modules/payments/target.util.ts` where they mean the same field.
- **Metres.** «متر لازم» and the «طاقه + …» text show metres (Persian digits, up to two decimals), never centimetres.
- **Server component imports.** `custom-orders/_placements.comp.tsx` (server) does not import the `@/shared/lib/client` barrel; the page passes the download base URL or the module reads it from a server-safe source.
- **Names and state.** Rename `checkout/payment-result-route.page.tsx` to `payment-result-route.page.server.tsx` (ST-08) and update its imports and test. `admin/custom-orders/panel.comp.tsx` and `custom-orders/_pay-trigger.comp.client.tsx` hold one status union each instead of separate busy/refusal state (RE-03). Contract id types instead of hand-written `string | number` unions; `customOrderId` derived from `view.order.id` instead of passed next to `view`.
- **Duplicates.** One `capturedAmount(payments, purpose)` behind `capturedDeposit`/`capturedBalance`; its tests beside `_payment-state.service.ts`, not in the mapper test. One admin `formatToman` helper. One local h2 style in the print card. `_progress.comp.tsx` takes the forward statuses from `customOrderForwardStatuses`, not a second list, and moves the forward branch into a local `ForwardProgress`. `_shipping.comp.tsx` uses «،» between digit groups, not `·`.
- Tests for the lookup fallback, malformed purpose, metres formatting, and `capturedAmount`.
- Commit `refactor(custom-orders): second review pass`.

Not changed (second review, accepted): `getStaffView` throws on a file row without filename/MIME (upload rows always carry both); the admin keeps the manual download button for every file type (Task 18); size-column helpers repeated across apps; `previewIdsKey`; `FabricNeedInput`; the `ReplaceFilePayload` field copy.

### Task 19: SEO, sitemap, documentation

**Read first:** `apps/web/src/modules/site-chrome/sitemap.service.server.ts`, `apps/web/src/shared/lib/seo.service.server.ts`, the `seo` skill, `apps/web/src/modules/landing/` (home sections, for the band), `docs/design/DESIGN-SKILLS.md` §1.1 and §6.

**Files:**
- Modify: `apps/web/src/modules/site-chrome/sitemap.service.server.ts` (+`/custom-order`), custom-order `generateMetadata` via `apps/web/src/shared/lib/seo.service.server.ts` (indexable, canonical, Persian title/description)
- Modify docs: `docs/architecture/SERVICE-BOUNDARIES.md`, `CURRENCY-AND-PRICING.md` (custom-order pricing + shared `computeVat`), `PROJECT-KNOWLEDGE-BASE.md`, `docs/operations/SMS.md` (3 templates; remove the "not in the list: custom-order events" line), `docs/operations/PAYMENTS.md` (deposit/balance), `docs/product/REMEDIATION-BACKLOG.md` (close D-27/CT-3 as replaced by the real flow; update F-1, CO-1, CO-2, D-2)

- Create: `apps/web/src/modules/landing/_custom-order-band.comp.tsx` + test, mounted last before the footer on the home page (DESIGN-SKILLS §6 «Custom-order band»; replaces any link to the deleted demo). It is the page's one call-to-action band (§1.1 rule 1): an accent-filled `rounded-surface` block inside `site-container`, `p-block`, start-aligned `h2` `type-section-title` «کلاه با طرح خودتان»، one line «مدل، پارچه و رنگ را انتخاب کنید و قیمت را همان لحظه ببینید.», and a `LinkButton` «شروع سفارش اختصاصی» → `/custom-order` drawn white with accent text (the white-on-accent exception). No image, no counters.
- `/custom-order` metadata: title «سفارش اختصاصی کلاه با طرح شما», description from the band line, canonical `/custom-order`, indexable.

- [ ] **Step 1:** Failing tests: sitemap includes `/custom-order`; profile custom-order routes metadata `index: false`; the band renders the link to `/custom-order`.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5: Commit** `docs(custom-orders): document the custom-order flow`

---

## Verification gates

Run at the end of every task (scope) and all of them at the end of each phase:

```bash
pnpm check-types
pnpm lint
pnpm check-workspace-boundaries
pnpm check-cycles
pnpm check-payload-schema-coverage
pnpm check-nexload-adoption
pnpm check-doctrine-names
```

`bun test` in each touched workspace. `pnpm build:ci` after Tasks 8, 11, 13, 17, 18, 19.

## Out of scope (spec §1)

Visual hat mockup / 2D-3D editor, quotation or approval loops, customer self-cancel, online refunds, disputes, storefront discount codes on custom orders.

### Task 19a: review fixes for 18c and 19

Routed: T3 (director). From the /code-review of `c220761b..56384909`.

- [ ] The CMS payment services and the custom-order mapper use the contract `CustomOrderPaymentPurpose` instead of a hand-written `"deposit" | "balance"` (`_payable-target.service.ts`, `_attempt-lock.service.ts`, `_prepare-verification.operations.ts`, `custom-order.mapper.ts`).
- [ ] `_custom-order-band.comp.tsx`: `p-block` only (no `px-6` override), `text-accent-foreground` and `focus-on-accent` like the hero, the button drawn `bg-accent-foreground text-accent`, a doc comment.
- [ ] Remove the plan reference from the comment in `seo.service.server.test.ts`.
- [ ] `docs/operations/PAYMENTS.md`: a balance attempt is accepted by status; a zero remaining balance is refused as `nothing-to-pay`.

Not changed (accepted): the print-card heading margin 6px → 4px (one shared h2 style, logged in 18c); the band as a third accent block (DESIGN-SKILLS §6 names it as the custom-order band, Task 19 asks for it); `clientEnv` also through `shared/lib/server` (public URL only); the UNAUTHORIZED lookup now logs at warn (Task 18c asks any failure to log once); the duplicated test mock block and the profile noindex assertions living in `wizard-route.page.server.test.ts` (test setup, one place for the custom-order route metadata).

Commit: `fix(custom-orders): review fixes for the second pass and docs`

## Execution log

| Task | Tier | Escalations / notes | Commit |
| --- | --- | --- | --- |
| 0 | T1 Codex `gpt-6.1-terra` | Director fixed 4 stale «تصمیم باز» / cancel-by-staff lines Codex left in §2.2, §2.7, §3 | `c4157e5` |
| 1 | T1 Codex `gpt-6.1-terra` | none | `8ac41f72` |
| 2 | T2 agy Hydrogen Medium | first run refused (location), second `PERMISSION_DENIED` (shell); one fix-up for 2 lint warnings; added `checkout/index.ts` re-export for the import boundary | `37b0fd47` |
| 3 | T2 agy → T3 director | agy fix-up for reserved `minRows` inside `payload: {}` and a catch-all `cacheTagsFor` (replaced by `customOrderCatalogTags()`); still red (cms lint, schema coverage) → director: effect `setState`, split entity import, test renamed `catalog.collection.test.ts` (plan name broke ST-06), Persian settings errors | `b91ffbaf` |
| 4 | T1 Codex `gpt-6.1-terra` | director: simplified `_resolve.service.ts` wiring after `generate:types`; added `availableIn` to seeds and `test/commerce-fixtures.ts` (required field broke create types); migration backfills via `DEFAULT 'storefront' NOT NULL` | `52f61ff2` |
| 5 | T2 agy | none; director hand-added `commerce_custom_order_number_seq` to the migration and `/apps/cms/private/` to `.gitignore` | `38c8e657` |
| 6 | T2 agy | none | `dc1dcbbc` |
| 7 | T3 Opus | executor named the helper `target.util.ts`; director hand-edited the migration to partial unique indexes (`WHERE order_id IS NOT NULL` / `WHERE custom_order_id IS NOT NULL`) and added a temporary nullable-`order` guard in `_record-verification` (replaced in Task 8) | `9763c308` |
| 8 | T3 Opus | none; `build:ci` web step failed on the owner's parallel `parentId` WIP, not this task | `40e1f7a0` |
| 9 | T2 agy | registering the module broke cms/api types and outbox exhaustive matches → director kept the module only: cms registration moved to Task 11, api/browser registration to Task 13, outbox events to Task 12; director fixed `new Set<number \| string>()` | `58021060` |
| 10 | T3 Opus | the cms `create` contract carried no files; added as base64 `files` in Task 11 | `28bf8e01` |
| 12 | T2 agy | ran before Task 11 (adds the three outbox events deferred from Task 9); one fix-up for lint | `08ee20b9` |
| 11 | T3 Opus | one fix-up: `uploadedBy.id` renamed `uploadedBy.actorId` (the Postgres adapter drops fields named `id`); director made the job enum `ADD VALUE IF NOT EXISTS` and reworded a contract comment that tripped the boundaries check. Decisions: `downloadFile` returns `{filename, mimeType, contentBase64}`; create/replaceFile mounted as a second `createPayloadEndpoints` set with `artworkOperationAccess` (body limit for 8 placements); tracking code writes a `ready-to-ship`/`shipped` event with null statuses; replaceFile allowed in awaiting-deposit, deposit-paid, design-review, in-production; another customer's file returns NOT_FOUND. Open: duplicate `hasVerifyingCustomOrderAttempt` in `_payable-target.service.ts` | `c6febb15` |
| 13 | T3 Opus | registered the api/browser routes deferred from Task 9; one fix-up (2 type errors, 1 lint). Decisions: `create` takes `{ order: <JSON text>, files: Record<placementCode, File> }` because oRPC multipart turns values into text and drops empty arrays; the 11th create answers the contract's `RATE_LIMITED`, not `TOO_MANY_REQUESTS` (the contract maps `RATE_LIMITED` to no HTTP status, so oRPC answers 500 on every rate-limited endpoint, pre-existing); CMS error `data` passes through only when the procedure declares a data schema; SVG safety check is pattern-based (no new dependency) | `4e2b69df` |
| 14 | T2 agy | agy has no shell, so the director deleted the demo files; web could not import `quoteCustomOrder` or the catalog types (no `@repo/schema` dependency, no contracts subpath) → director added `@repo/contracts/custom-orders` (module index + re-export of `quoteCustomOrder` and `CustomOrderPricingInput`) and its public-surface entry, replacing agy's local shim types; one fix-up (image fixture `id`, catalog `string \| number` ids → `toNumericId`, lint); director ran `next typegen` for the stale demo route type | `55c0de2b` |
| 15 | T3 Opus | no fix-up; director sorted one test import. Decisions: completion logic split into `_inline-sign-in-completion.hook.client.ts`, name step into `_inline-name-form.comp.client.tsx`; address/shipping tiles take plain `CheckoutAddressOption`/`CheckoutShippingOption`; `radio-tile` unchanged (`bg-surface` class already gives the white tile); the sign-in test calls the completion hook directly (no DOM environment in web tests) | `3951f0e6` |
| 16 | T3 Opus → director | browser pass on a separate preview stack (preview DB `nexload_commerce_preview`, cms 3011 / api 3012 / web 3013 production build; the full seed failed on owner WIP, so only the custom-order catalog was seeded). One fix-up for 9 findings: build failed when the CMS was unreachable during prerender (now logs `custom-order.catalog.failed` and shows the unavailable state), no scroll on step change, no focus on the first invalid field, radios named by id, unnamed bar button, file name breaking per character, silent pay when signed out, clipped bar amounts at 320 px, switch mouse toggle. The switch was a harness artifact (synthesized clicks carry `pressure 0, detail 0`, which React Aria treats as virtual); a realistic pointer toggles once. Director restored `Label` in `Switch.Content`, which the fix-up had removed (it names the switch). Decisions: pay redirect uses `redirectUrl`; focus uses `data-invalid-field` blocks; upload well `bg-surface-secondary`; idempotency key per draft+files+address+shipping+totals. Not verified in the browser: the signed-in review and pay (no SMS delivery in preview) and model images (preview CMS serves no media) | `7e4581ef` |
| 17 | T2 agy (parallel with 18) → director | browser pass signed in with a password customer seeded on the preview DB (the API service account and its key had to be set on that DB; `NEXT_PUBLIC_API_URL` must point at the preview API at build time). One fix-up: the detail repeated the order number (title now «جزئیات سفارش اختصاصی», as the orders detail). The list's «date · N عدد» read as one number: `·` next to a Persian digit looks like «۰»; the fix-up moved it to the model line, where it still read «۱۰», so the director (T3) put the quantity after the date with «،». Director removed two `border-b` row hairlines in the colour × size table (decorative-border; the `flat-exception` comment is not a checker escape), ran `eslint --fix` and narrowed two button regexes in the detail test. `shared/lib/client.ts` partly staged (only `clientEnv`). Not verified: file download link (no files in the seed), pay redirect (external gateway), empty list in the browser (covered by the unit test). Note: `checkout/_items-review.comp.tsx` has the same `· N عدد` pattern (pre-existing) | `18abbbed` |
| 18 | T2 agy (parallel with 17) → director | director fixed 1 type error (`formatMoney` returns `string \| null`) and 3 lint errors (`void test`, import order). Admin pass: deposit-paid → design-review → in-production → awaiting-balance; ready-to-ship → tracking code → shipped → delivered; the events show actor and Jalali time. One fix-up: the panel had no payments (plan: «balance, payments») → `customOrderPaymentSummarySchema` shared by the detail and the staff view, one `projectCustomOrderPayment` mapper, a payments table; «مانده» renamed «مبلغ تسویه» (`balanceAmount` is total − deposit, not the unpaid rest); tracking-code events read «ثبت/اصلاح کد رهگیری (code)» instead of the status label. Director (T3) removed a dead null check and allowed the data-URL `<img>` of the print card (`--max-warnings 0`). Print styles checked in the DOM only (no print emulation) | `1119ad88` |
| review 17–18 | director | `/code-review` since `65840a34`: Standards 4 hard (files > 250 lines, page-wide `"use client"`, `if` on status, copied route helpers) + 9 judgement; Spec 9 (customer and staff «مانده» ignored the paid balance; panel downloaded every artwork in full; print card fixed-position and «فایل ثبت‌شده» without a file; fabric need lacked count and metres; replaced file shown; payment-result copy without the number; `.catch("deposit")`). Fixes routed as Tasks 18a (T3) and 18b (T2); accepted without change: status filter (Payload list filter), admin inline styles, status labels across apps | — |
| 18a | T3 Opus | no fix-up. Decisions: `balancePaid` = Σ paid balance payments (`capturedBalance`); a stored file without filename/MIME makes `getStaffView` throw (data integrity, as events); fabric need shown as three columns of the colour × size table; print CSS uses `:has()`; `formatAdminTimestamp` only inside `custom-orders`; the order-actions adapter is left unshared. Integration tests run by the director (57 pass) | `37b7b8ad` |
| 18b | T2 agy | agy has no shell: director deleted the superseded files, fixed two wrong regexes in agy's new tests (`۴۰۰٬۰۰۰` for 4,000,000; `</code>` for `CodeText`'s span), mocked `server-only` in the payment-result route test (the existing `mock.module` pattern), sorted one export, and staged only the `route.util` line of `shared/lib/index.ts`. Decisions: the detail is a server component with `_pay-trigger` as the only client leaf; the payment-result page reads the number with `getMine` only for `succeeded`, injected as `loadCustomOrderNumber` in tests. Not verified in the browser: the preview CMS could not start (another `next dev` for `apps/cms` holds the dev lock on 3001) | `f56870ca` |
| review 18a–18b | director | `/code-review` since `3a24b8d4`: Standards 4 (duplicate purpose schema, test placement, route name without `.server`, separate busy/refusal state) + 9 judgement; Spec: number lookup re-throws other errors on the success page, malformed purpose drops the custom-order target, metres shown as centimetres, server component imports the client barrel. Routed as Task 18c (T3) | — |
| repair | director | `dc1dcbbc` (Task 7) had carried the owner's staged deletion of `landing/_quality*` while `home.page.server.tsx` still imported it (HEAD did not build clean); `c220761b` commits only the owner's two removal lines | `c220761b` |
| 18c | T3 Opus | no fix-up. The executor ran one `git mv` by mistake (the rename was part of the task). Decisions: purpose schema `z.enum(paymentPurposes).exclude(["full"])`, used by payments contracts and `target.util.ts`; any lookup failure logs `custom-order.number_lookup.failed` at warn and falls back; malformed purpose → `null` purpose, custom-order link kept; `checkout/index.ts` removed (a module index may not re-export `.server`), the page is exported from `checkout/server.ts`; the download base URL is passed from the route (`clientEnv` through `shared/lib/server`) | `7b895322` |
| 19 | T1 Codex → T2 agy → director | Codex did the sitemap entry, metadata and band but stayed partial after its fix-up (no docs, tests that read source text) → escalated: agy wrote the docs (SERVICE-BOUNDARIES, CURRENCY-AND-PRICING, PROJECT-KNOWLEDGE-BASE, SMS, PAYMENTS, REMEDIATION-BACKLOG) and behavioural tests (agy could not read the scratch packet: inlined) → director: 5 lint errors (module/shared doors, import order), removed the stale `customOrderRouteMetadata`, made the sitemap test's module mocks keep every real export (bun mocks are process-wide), and added `/custom-order` to the recorded sitemap list in `seo.service.server.test.ts` (the task adds that URL). Band uses className overrides for white-on-accent (LinkButton has no such variant). SMS doc templates checked against `tokens.util.ts` | — |
| review 18c–19 | Standards + Spec subagents | no hard violations, no spec gaps; findings routed as Task 19a | — |
| 19a | T3 director | purpose type from contracts in 4 CMS files; band padding/colour/focus tokens; PAYMENTS.md wording; tests and gates green (web#lint fails only on owner WIP) | — |
