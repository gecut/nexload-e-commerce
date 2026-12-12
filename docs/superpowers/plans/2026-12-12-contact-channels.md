# Contact Channels Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One CMS global, «راه‌های ارتباطی», where staff introduce each contact channel once and tick
the storefront placements (top banner, FAB, footer, contact page) that show it.

**Architecture:** A `contact-channels` entity in `packages/schema` (kinds, placements, handle
normalization, link building) compiles into a Payload global in `apps/cms`. The CMS projects valid
rows with a ready `href` into `getSiteChrome` and `getLanding`; `apps/web` filters them per
placement. `supportPhone`/`supportEmail` move out of `store-settings` in one migration (CMS and
web always deploy together).

**Tech Stack:** Payload 3.94 + `@nexload-sdk/payload-schema`, `@nexload-sdk/payload-revalidate`,
`@nexload-sdk/persian`, Zod 4, ts-pattern, Next.js (cache components), oRPC contracts, Bun test
runner with `node:test` + `node:assert/strict`.

**Spec:** `docs/superpowers/specs/2026-12-12-contact-channels-design.md`

## Global Constraints

- Load before coding, per `AGENTS.md`: `nexload-way`, `tdd`, `ts-pattern`, `zod`, `persian`,
  `payload-schema-use`, `payload-revalidate`, `logger`; web UI tasks add `nexload-design`,
  `fix-layout-shift`; the FAB adds `animate` + `review-animations`; SEO adds `seo`.
- Boundaries: schema → contracts → cms → web. No app-to-app imports. Payload only in `apps/cms`.
- Global slug `contact-channels`, label «راه‌های ارتباطی», admin group «محتوا»,
  `read: publicRead`, `update: staffOnly`.
- Kinds (this order): `instagram`, `telegram`, `whatsapp`, `eitaa`, `bale`, `rubika`, `aparat`,
  `linkedin`, `phone`, `email`.
- Placements (this order): `banner`, `fab`, `footer`, `contact-page`.
- At most one row with `banner`; no duplicate `kind` + `handle`; handles stored canonical, never URLs.
- `bannerText` max 60 characters, optional; `channels` max 20 rows.
- Array order is the display order in every placement.
- Banner and FAB hidden on `/checkout` and `/payment/*` (auth routes are outside the storefront
  layout already). FAB sits above the mobile bottom bar on `/shop/<product>`, `/cart`, `/custom-order`.
- External links: `target="_blank" rel="noopener noreferrer"`; `tel:`/`mailto:` open in place.
  Icon-only links carry the Persian kind label as accessible name.
- Phone digits shown in Persian only at presentation; logging via `@repo/observability`, never `console.*`.
- White page, no dark mode, existing tokens only. Never edit `apps/cms/src/generated/` by hand:
  regenerate with `pnpm --filter cms generate:types`.

## Review Focus

1. A pasted profile URL or `@handle` instead of a bare username — expected: stored as the bare
   username (pinned in Task 1).
2. A phone typed with Persian digits, spaces or `+98` — expected: accepted and stored canonical
   (Task 1).
3. A legacy `supportPhone` in the live DB that fails the new phone rule — expected: migration still
   succeeds; the row is copied and the reader skips it with a warning (Tasks 3, 2).
4. Product slug pages vs `/shop/c/...` listings — expected: only product pages lift the FAB
   (Task 5).
5. Banner closed, then reload in the same tab — expected: no flash of the banner, no header jump
   (Task 7).

---

### Task 1: Contact channels entity and handle rules (`packages/schema`)

**Files:**
- Create: `packages/schema/src/modules/content/contact-channels.entity.ts`
- Create: `packages/schema/src/modules/content/contact-channel-handle.util.ts`
- Modify: `packages/schema/src/modules/content/index.ts` (export both)
- Test: `packages/schema/src/modules/content/contact-channels.entity.test.ts`,
  `packages/schema/src/modules/content/contact-channel-handle.util.test.ts`

**Interfaces:**
- Produces (entity file):
  - `contactChannelKinds` (readonly tuple above), `type ContactChannelKind`
  - `contactChannelPlacements` (readonly tuple above), `type ContactChannelPlacement`
  - `contactChannelKindLabels: Record<ContactChannelKind, string>` — اینستاگرام، تلگرام، واتس‌اپ،
    ایتا، بله، روبیکا، آپارات، لینکدین، تلفن، ایمیل
  - `contactChannelPlacementLabels: Record<ContactChannelPlacement, string>` — بنر بالای صفحه،
    دکمه شناور، فوتر، صفحه تماس
  - `socialContactKinds`: every kind except `phone` and `email`
  - `contactChannelBounds = { bannerText: { maxLength: 60 }, channels: { maxRows: 20 } } as const`
  - `contactChannelsEntity` — `defineEntity({ name: "ContactChannels", fields: { channels: field.array({ maxRows: 20, fields: { kind: field.select({ required, labels }), handle: field.text({ required, trim, payload: { admin: { rtl: false, className: "ltr-field" } } }), bannerText: field.text({ nullable, trim, maxLength: 60 }), placements: field.select({ hasMany: true, labels }) } }) } })`;
    follow `tag.entity.ts` for `field.select` labels.
  - `contactChannelsRuleError(channels: ReadonlyArray<{ kind: unknown; handle: unknown; placements?: unknown }>): string | null`
- Produces (handle util):
  - `normalizeContactHandle(kind: ContactChannelKind, input: string): { ok: true; handle: string } | { ok: false; message: string }`
  - `contactChannelHref(kind: ContactChannelKind, handle: string): string` — exhaustive `match(kind)`.

Handle rules (decided here; trim, strip invisible chars and convert digits via `@nexload-sdk/persian` first):
- `phone`: `toE164Mobile` from `@nexload-sdk/persian/mobile`, else `normalizeIranLandline` from
  `@nexload-sdk/persian/identity`; invalid → «شماره تلفن معتبر نیست.»
- `whatsapp`: `toE164Mobile` only → «شماره واتس‌اپ باید یک موبایل معتبر باشد.»
- `email`: lowercase; `z.email()` → «نشانی ایمیل معتبر نیست.»
- social kinds: drop a leading `@`; drop `https?://(www\.)?<host>/` for that kind's host and any
  trailing `/` or query; then match:
  - instagram `/^[A-Za-z0-9._]{1,30}$/`, telegram `/^[A-Za-z][A-Za-z0-9_]{4,31}$/`,
    eitaa / bale / rubika `/^[A-Za-z][A-Za-z0-9_]{2,31}$/`, aparat `/^[A-Za-z0-9_-]{1,64}$/`,
    linkedin `/^(company|in)\/[A-Za-z0-9-]{2,100}$/` (the path after `linkedin.com/`).
  - invalid → «شناسه {label} معتبر نیست.»

Hrefs: instagram `https://instagram.com/<h>`, telegram `https://t.me/<h>`, whatsapp
`https://wa.me/<digits without +>`, eitaa `https://eitaa.com/<h>`, bale `https://ble.ir/<h>`,
rubika `https://rubika.ir/<h>`, aparat `https://www.aparat.com/<h>`, linkedin
`https://www.linkedin.com/<h>`, phone `tel:<h>`, email `mailto:<h>`.

`contactChannelsRuleError` returns, first match wins:
- more than one row with `banner` → «فقط یک راه ارتباطی می‌تواند در بنر بالای صفحه نمایش داده شود.»
- a handle that fails `normalizeContactHandle` → that message
- a repeated normalized `kind` + `handle` → «{label} با این شناسه دو بار وارد شده است.»

- [ ] **Step 1: Write failing tests** — at least:
  - `normalizeContactHandle("instagram", "https://www.instagram.com/kolahatbox/?hl=fa")` → `{ ok: true, handle: "kolahatbox" }`
  - `normalizeContactHandle("telegram", "@kolahatbox")` → `"kolahatbox"`
  - `normalizeContactHandle("phone", "۰۹۱۲ ۳۴۵ ۶۷۸۹")` → `"+989123456789"`
  - `normalizeContactHandle("phone", "021-88776655")` → ok (landline canonical as the package returns it)
  - `normalizeContactHandle("whatsapp", "02188776655")` → `{ ok: false, message: "شماره واتس‌اپ باید یک موبایل معتبر باشد." }`
  - `normalizeContactHandle("email", " Support@Example.com ")` → `"support@example.com"`
  - `normalizeContactHandle("telegram", "abc")` → not ok
  - `contactChannelHref("whatsapp", "+989123456789")` → `"https://wa.me/989123456789"`; one assertion per kind
  - `contactChannelsRuleError` with two banner rows → banner message; duplicate `telegram`
    `@a12345` and `a12345` → duplicate message; valid list → `null`; no `placements` key → `null`
  - entity: `contactChannelsEntity.fields.channels` rejects 21 rows; `bannerText` of 61 chars rejected
- [ ] **Step 2: Run** `cd packages/schema && bun test src/modules/content/contact-channel` — expect FAIL (modules missing).
- [ ] **Step 3: Implement** both files to the interfaces above.
- [ ] **Step 4: Run** the same command — expect PASS; then `pnpm --filter @repo/schema check-types` (or the package's type script) — expect 0 errors.
- [ ] **Step 5: Commit** `feat(schema): add the contact channels entity and handle rules`

### Task 2: CMS global, validation hook, reader, cache tags

**Files:**
- Create: `apps/cms/src/modules/content/contact-channels.global.ts`
- Create: `apps/cms/src/modules/content/_contact-channels.before-validate.ts` (+ `.test.ts`)
- Create: `apps/cms/src/modules/content/contact-channels.service.ts` (+ `.test.ts`)
- Modify: `apps/cms/src/modules/content/index.ts`, `apps/cms/src/payload.config.ts`
  (add to `commerceGlobals` after `Navigation`)
- Modify: `packages/contracts/src/modules/cache/tags.constants.ts` (`contactChannels: "contact-channels"`)
- Modify: `apps/cms/src/modules/integration/cache-tags.util.ts` (+ test), `apps/cms/src/modules/integration/index.ts`

**Interfaces:**
- Consumes: Task 1 exports.
- Produces:
  - `ContactChannelsGlobal: GlobalConfig` — like `navigation.global.ts`; hooks:
    `...revalidator.globalHooks("contact-channels", { tags: contactChannelsTags })`,
    `beforeValidate: [validateContactChannels]`.
  - `validateContactChannels: GlobalBeforeValidateHook` — when `data.channels` is an array:
    throw `new APIError(message, 400)` on `contactChannelsRuleError`; otherwise replace each
    row's `handle` with its normalized value and return `data`. Pattern: `_trust-badges.before-validate.ts`.
  - `contactChannelsTags(): string[]` → `[CACHE_TAGS.content, CACHE_TAGS.contactChannels]`.
  - `type ContactChannel = { kind: ContactChannelKind; handle: string; href: string; label: string; bannerText: string | null; placements: ContactChannelPlacement[] }`
  - `readContactChannels(req: PayloadRequest): Promise<ContactChannel[]>` — `findGlobal` with
    `overrideAccess: false`, depth 0; keeps array order; skips a row whose handle fails
    `normalizeContactHandle` and logs a `warn` event (logger skill picks name and fields; never
    log the handle itself); `label` from `contactChannelKindLabels`; `bannerText` empty → `null`;
    unknown placements dropped.

- [ ] **Step 1: Failing tests**
  - hook: two banner rows → throws `APIError` with the banner message; `@kolahatbox` telegram row → returned data has `handle: "kolahatbox"`; data without `channels` → returned unchanged.
  - reader (mock `req.payload.findGlobal`, as `site.operations.test.ts` does): invalid phone row skipped, valid rows keep order, href built, `bannerText: ""` → `null`.
  - `contactChannelsTags()` deep-equals `["content", "contact-channels"]`.
- [ ] **Step 2: Run** `cd apps/cms && bun test src/modules/content/_contact-channels src/modules/content/contact-channels src/modules/integration/cache-tags` — expect FAIL.
- [ ] **Step 3: Implement** to the interfaces; run `pnpm --filter cms generate:types`.
- [ ] **Step 4: Run** same tests — expect PASS.
- [ ] **Step 5: Commit** `feat(cms): add the contact channels global`

### Task 3: Move support phone and email out of store settings (migration)

**Files:**
- Modify: `packages/schema/src/modules/content/store-settings.entity.ts` (drop `supportPhone`, `supportEmail`)
- Modify: `apps/cms/src/modules/settings/store-settings.service.ts`, `apps/cms/src/shared/lib/_admin-field-labels.constants.ts`
- Create: `apps/cms/src/migrations/<timestamp>_contact_channels.ts` (+ `.json`, `index.ts` entry — generated)
- Test: an integration test next to existing ones, e.g. `apps/cms/src/modules/content/contact-channels.migration.integration.test.ts`

**Interfaces:**
- Consumes: Task 2 global registered.
- Produces: DB tables for the global; `store_settings.support_phone` / `support_email` dropped.

- [ ] **Step 1: Generate** `pnpm --filter cms payload migrate:create contact_channels` after the field removal; inspect the generated SQL (global table, array table, hasMany select table; two `DROP COLUMN`).
- [ ] **Step 2: Failing integration test** — seed `store_settings` with `support_phone = '+982188776655'`, `support_email = 'a@b.co'`, run migrations, assert `findGlobal("contact-channels")` returns rows `[phone, email]` in that order, each with placements `["footer", "contact-page"]`; a second case with `support_phone = 'abc'` asserts the migration completes and the row is copied as-is.
- [ ] **Step 3: Edit the `up`** — before the `DROP COLUMN`s, insert the global row and one array row per non-null, non-blank legacy value (phone first, then email), copying the raw trimmed value, plus their placement rows. `down` restores the columns and copies the first `phone`/`email` rows back.
- [ ] **Step 4: Run** the integration test the way existing `*.integration.test.ts` files run (see `apps/cms/package.json`) — expect PASS; `pnpm --filter cms generate:types`.
- [ ] **Step 5: Commit** `feat(cms): move support phone and email into contact channels`

### Task 4: Contract and CMS projection

**Files:**
- Modify: `packages/contracts/src/modules/content/cms.contract.ts`
- Modify: `apps/cms/src/modules/content/site.operations.ts` (+ `site.operations.test.ts`)

**Interfaces:**
- Produces: `contactChannelProjectionSchema = z.object({ kind: z.enum(contactChannelKinds), handle: z.string().min(1), href: z.string().min(1), label: z.string().min(1), bannerText: z.string().nullable(), placements: z.array(z.enum(contactChannelPlacements)) })`, exported next to the contract.
  `getSiteChrome` and `getLanding` outputs: remove `supportEmail`, `supportPhone`; add
  `contactChannels: z.array(contactChannelProjectionSchema)`.
- Both handlers add `readContactChannels(req)` to their `Promise.all` and return it as `contactChannels`.

- [ ] **Step 1: Failing test** in `site.operations.test.ts`: both operations return `contactChannels` in global order and no `supportPhone` key.
- [ ] **Step 2: Run** `cd apps/cms && bun test src/modules/content/site.operations` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — PASS; `pnpm --filter cms check-types` — 0 errors (web still fails until Task 6; expected).
- [ ] **Step 5: Commit** `feat(contracts): carry contact channels in site chrome and landing`

### Task 5: Web channel plumbing, route rules, icons

**Files** (module `apps/web/src/modules/contact-channels/`; confirm roles and names with `nexload-way`):
- Create: `channels-for.util.ts`, `chrome-routes.util.ts`, `support-channel.util.ts`,
  `channel-icon.comp.tsx`, `channel-link.comp.tsx`, `_brand-icons/*.svg` or `.tsx`, `index.ts`
- Modify: `apps/web/src/modules/content/site-chrome.types.ts`, `site-chrome-fallback.constants.ts`
  (`contactChannels: []`), `cms-reads.service.server.ts` (add `CACHE_TAGS.contactChannels` to
  `getSiteChrome` and `getLanding`; fix their CMS-failure fallbacks)
- Tests beside each util/component.

**Interfaces:**
- Consumes: `ContactChannel` type inferred from `contactChannelProjectionSchema`.
- Produces:
  - `channelsFor(channels: readonly ContactChannel[], placement: ContactChannelPlacement): ContactChannel[]` (order kept)
  - `isCheckoutFlowPath(pathname: string): boolean` — `/checkout`, `/checkout/*`, `/payment/*`
  - `hasMobileBottomBar(pathname: string): boolean` — `/cart`, `/custom-order`, `/shop/<slug>` where `<slug>` is one segment and not `c`
  - `primarySupportChannel(channels: readonly ContactChannel[]): ContactChannel | null` — first `phone` in `contact-page`, else first `email` there
  - `ChannelIcon({ kind, className }: { kind: ContactChannelKind; className?: string })` — official monochrome brand glyph, `currentColor`, `aria-hidden`; Solar `Phone` / `Letter` for phone/email
  - `ChannelLink({ channel, className, children, iconOnly })` — external rule and accessible name from Global Constraints

- [ ] **Step 1: Failing tests**: `hasMobileBottomBar("/shop/red-cap")` true, `("/shop/c/caps")` false, `("/shop")` false, `("/cart")` true; `isCheckoutFlowPath("/payment/result")` true, `("/profile")` false; `primarySupportChannel` with email before phone returns the phone; `ChannelLink` markup for telegram has `target="_blank"` + `rel="noopener noreferrer"`, for phone has neither; icon-only link has `aria-label="تلگرام"`.
- [ ] **Step 2: Run** `cd apps/web && bun test src/modules/contact-channels` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(web): add contact channel helpers and icons`

### Task 6: Footer, contact page and landing consumers

**Files:**
- Delete: `apps/web/src/modules/site-chrome/_footer-contact.comp.tsx` (+ test) → Create `apps/web/src/modules/site-chrome/_footer-channels.comp.tsx` (+ test)
- Modify: `footer.comp.server.tsx`, `apps/web/src/modules/inquiries/contact.page.server.tsx`,
  `apps/web/src/modules/landing/home.page.server.tsx`, `_faq.comp.tsx`, `_faq-hub.comp.client.tsx`
  (+ their tests that pass `supportPhone`/`supportEmail`)

**Interfaces:**
- `FooterChannels({ channels }: { channels: readonly ContactChannel[] })` — given `channelsFor(..., "footer")`; phone/email keep today's text-link look (`min-h-control-sm`, `<Ltr>`); social kinds as one row of icon links (`min-h-control-sm min-w-control-sm`) on the accent background; renders nothing for an empty list.
- Contact page renders `channelsFor(..., "contact-page")` in the existing block's place; FAQ hub receives `primarySupportChannel(...)` instead of phone/email props and keeps its single extra button.

- [ ] **Step 1: Failing tests**: footer with `[phone, email, instagram]` → two text links + one icon link, icon link `aria-label="اینستاگرام"`; empty list → empty markup; FAQ hub with a phone channel → `tel:` button, with none → no extra button.
- [ ] **Step 2: Run** `cd apps/web && bun test src/modules/site-chrome src/modules/landing src/modules/inquiries` — FAIL.
- [ ] **Step 3: Implement**; remove every `supportPhone`/`supportEmail` reference (`rg -n "supportPhone|supportEmail" apps packages` returns only the migration).
- [ ] **Step 4: Run** tests — PASS; `pnpm check-types` — 0 errors across the workspace.
- [ ] **Step 5: Commit** `feat(web): show contact channels in the footer, contact page and landing`

### Task 7: Top banner

**Files:**
- Create: `apps/web/src/modules/contact-channels/top-banner.comp.client.tsx` (+ test)
- Modify: `apps/web/src/modules/site-chrome/storefront.layout.server.tsx` (inside a `Suspense` with
  a `null` fallback, before `<Header />`), the header (`_header-bar.comp.client.tsx`) offset, and
  `apps/web/src/styles/globals.css` if a utility is needed

**Interfaces:**
- `TopBanner({ channel }: { channel: ContactChannel | null })` — the single `banner` channel; renders nothing when `null` or `isCheckoutFlowPath(usePathname())`; one `ChannelLink` with icon + (`bannerText ?? label`); a close button («بستن», reuse `close-labels.constants.ts`).
- Closing: sets `sessionStorage["kb:top-banner-closed"] = "1"` and `data-top-banner-closed` on `<html>`; an inline script rendered with the banner sets the same attribute before paint when the key exists; CSS hides the banner under that attribute.
- Header: the header is `fixed top-0`. The banner must stay visible above it without covering it, and the home hero must not move when the banner is absent. Pick the mechanism (e.g. a `--top-banner-height` custom property feeding the header's `top` and the page's top offset, cleared by the closed attribute) and note it in the commit body.

- [ ] **Step 1: Failing tests**: `null` channel → empty markup; channel with `bannerText: "سفارش سریع در تلگرام"` → link text equals it; without → kind label; markup contains the close button.
- [ ] **Step 2: Run** `cd apps/web && bun test src/modules/contact-channels/top-banner` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — PASS. Then in the preview (`preview_start` web) at 375px and desktop, slow network, cache off: with a banner channel, no layout shift on load; close → reload → no banner flash; header not covering banner; `/checkout` shows no banner.
- [ ] **Step 5: Commit** `feat(web): add the contact channel top banner`

### Task 8: Floating contact button

**Files:**
- Create: `apps/web/src/modules/contact-channels/contact-fab.comp.client.tsx` (+ test)
- Modify: `storefront.layout.server.tsx` (mount after `<Footer />`, in its own `Suspense`, `null` fallback)

**Interfaces:**
- `ContactFab({ channels }: { channels: readonly ContactChannel[] })` — given `channelsFor(..., "fab")`.
  - empty or `isCheckoutFlowPath` → nothing.
  - one channel → a `ChannelLink` button with that channel's icon, aria-label = label.
  - several → button with a generic message icon (`aria-expanded`, aria-label «راه‌های ارتباطی»); opens a list of `ChannelLink`s (icon + label) above it; button shows ✕ while open; outside click and Esc close and return focus to the button.
  - position: fixed, bottom inline-end; when `hasMobileBottomBar(pathname)` and below `lg`, raised above the bar (reuse the bar's height/safe-area utility from `globals.css`).
  - motion: list open/close per `animate`; `prefers-reduced-motion` → no movement.

- [ ] **Step 1: Failing tests**: one channel → a single `<a>` with that href and no `aria-expanded`; three channels → a `<button aria-expanded="false">`; empty list → empty markup.
- [ ] **Step 2: Run** `cd apps/web && bun test src/modules/contact-channels/contact-fab` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — PASS. In the preview at 375px: product page and `/cart` — FAB above the purchase bar, not covering it; `/shop/c/<slug>` — default position; keyboard open/Esc works; run `review-animations` on the diff.
- [ ] **Step 5: Commit** `feat(web): add the floating contact button`

### Task 9: Organization `sameAs`

**Files:**
- Modify: `apps/web/src/shared/lib/seo.service.server.ts` (+ its test)
- Create: `apps/web/src/modules/contact-channels/social-profiles.util.ts` (+ test)

**Interfaces:**
- `socialProfileUrls(channels: readonly ContactChannel[]): string[]` — hrefs of channels whose kind is in `socialContactKinds` and that have at least one placement; order kept; duplicates removed.
- `getSeoSite()` reads `getSiteChrome()` and passes the URLs as the organization's `sameAs` through `@nexload-sdk/seo` (check the SDK field name with the `seo` skill). Check that `getSeoSite` callers stay cache-safe.

- [ ] **Step 1: Failing tests**: phone + instagram (footer) + telegram (no placements) → `["https://instagram.com/<h>"]`; JSON-LD output contains `sameAs`.
- [ ] **Step 2: Run** `cd apps/web && bun test src/modules/contact-channels/social-profiles src/shared/lib/seo` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(web): list social channels in the organization sameAs`

### Task 10: Whole-change verification

- [ ] Run, expect all green: `pnpm check-types`, `pnpm lint`, `pnpm check-workspace-boundaries`, `pnpm check-cycles`, `pnpm check-payload-schema-coverage`, `pnpm check-nexload-adoption`, `pnpm check-doctrine-names`, and `bun test` in `packages/schema`, `packages/contracts`, `apps/cms`, `apps/web`.
- [ ] Admin smoke test (local CMS): add telegram with `@handle` → saved bare; tick banner on two rows → Persian error; reorder rows → footer order follows after revalidation.
- [ ] `pnpm build:ci` — passes.
