# Contact channels — design

Date: 2026-12-12. Owner approved each decision in chat; calls marked *(builder's call)* or
*(my call)* were not discussed and may be changed by the owner.

## Intent

The storefront will show social networks and other contact routes in several places: a top
banner, a floating action button (FAB), the footer, the contact page, and later places. Today
there is no social link anywhere, and the only contact routes are the support phone and email in
«تنظیمات فروشگاه», shown in the footer, the contact page and the landing page.

Give the admin one global section where each contact channel is introduced once, and where the
admin chooses exactly which placements show it.

## Goals

- One admin place for every channel: social networks and direct contact (phone, email, messengers).
- Per-channel placement choice by checkbox.
- New placements can be added later by a developer without a data redesign.
- Every placement hides itself completely when it has no channel.

## Non-goals

- Per-placement wording, icon or order. A channel looks the same everywhere (one exception: the
  optional banner text).
- Admin-defined placements. Placements are fixed in code; the admin only ticks them.
- Free-form channels with an uploaded icon or arbitrary URL.
- Rotating or multi-channel banner.
- Analytics or click tracking.

## Anti-goals

- A FAB that covers a purchase button on mobile.
- A broken link reaching the site because an identifier was mistyped.
- Editing a social link rebuilding catalog pages (store-settings tags include `catalog`).
- Two places in the admin that hold the support phone or email.

## Approaches considered

1. **New global `contact-channels`** — own entity in `packages/schema`, own cache tag, read
   inside `getSiteChrome`. Phone/email move here by migration. Access can differ from store
   settings. Cost: a few new files and a data migration. **Chosen.**
2. **Array field inside `store-settings`** — fewest files, but every save invalidates
   `catalog` (`storeSettingsTags`), and the global is `adminOnly`.
3. **Collection, one document per channel** — per-document history and access, but heavy for
   fewer than 15 rows; order needs a sort field; the "one banner channel" rule spans documents.

Owner picked 1: same pattern as the `navigation` global, no catalog invalidation, the banner
rule validates inside one document.

## Decisions

### Data: the `contact-channels` global

- Slug `contact-channels`, admin label «راه‌های ارتباطی», group «محتوا» *(my call, next to «منو»)*.
- Access: `read: publicRead`, `update: staffOnly` *(my call: staff edit menus already)*.
- Entity defined in `packages/schema/src/modules/content/contact-channels.entity.ts` with
  `defineEntity`, compiled with `payloadFields(...)`, like `navigation.entity.ts`.
- One field `channels`: an array; array order is the display order in every placement. The admin
  reorders by dragging rows.
- Each row:
  - `kind` — required select from a fixed list. Initial list *(my call; the developer adds a kind
    in code when needed)*: `instagram`, `telegram`, `whatsapp`, `eitaa`, `bale`, `rubika`,
    `aparat`, `linkedin`, `phone`, `email`. Persian labels in the admin.
  - `handle` — required text: the username, phone number or email, never a URL. Validated and
    normalized per kind (see below).
  - `bannerText` — optional short text (max length *(builder's call, ~60)*). Used only when the
    row is the banner channel; without it the banner shows the kind's Persian label.
  - `placements` — multi-select (checkbox group) of placement keys: `banner`, `fab`, `footer`,
    `contact-page` *(see placements below)*.
- Validation rules (server-side, in the entity schema and a `beforeValidate` hook like
  `_trust-badges.before-validate.ts`; Persian error messages):
  - At most one row may have `banner`. A second shows an error naming the rule.
  - The same `kind` + `handle` may not appear twice *(my call)*.
  - `handle` must be valid for its `kind`:
    - `phone`: an Iranian mobile or landline, via `@nexload-sdk/persian` (persian skill);
      stored canonical; shown in Persian digits only at presentation.
    - `whatsapp`: an Iranian mobile, via `@nexload-sdk/persian`; stored canonical.
    - `email`: a valid email, stored lowercase.
    - social kinds: the platform's username charset, `@` and a pasted profile URL stripped to
      the username *(builder's call on exact charsets)*.

### Link building

- The URL for each kind is built in one place from `kind` + `handle`, never stored. Exhaustive
  `match(kind)` (ts-pattern). Examples: `phone` → `tel:`, `email` → `mailto:`, `whatsapp` →
  `https://wa.me/<international number>`, `telegram` → `https://t.me/<handle>`.
- Where it lives *(builder's call)*: in `packages/schema` or `packages/contracts` so CMS and web
  share it, or in the CMS projection so the contract carries a ready `href`. Prefer the CMS
  projection: the web then only renders.
- Every kind has one brand icon. Solar icons (the web's icon set) lack brand logos, so official
  monochrome SVGs are added in the web app *(builder's call on file location, following
  `nexload-way`)*. Icons use `currentColor` so they work on the accent footer and white banner.

### Phone and email migration

- `supportPhone` and `supportEmail` leave `store-settings`: entity, admin labels
  (`_admin-field-labels.constants.ts`), `store-settings.service.ts`, contracts.
- A Payload migration creates the global and copies existing values into it as rows:
  - phone → `kind: phone`, placements `footer` + `contact-page`;
  - email → `kind: email`, placements `footer` + `contact-page`.
  - Then drops the old columns. One phase is enough: the owner confirmed CMS and web always
    deploy together. A value that fails the new validation is still copied and logged
    *(builder's call: copy or skip; must not fail the migration)*.
- Consumers move to channels: footer (`_footer-contact.comp.tsx`), contact page
  (`contact.page.server.tsx`), landing (`getLanding` output and `home.page.server.tsx`,
  `_faq.comp.tsx`, `_faq-hub.comp.client.tsx`), and `site-chrome-fallback.constants.ts`.
  The landing usage maps to the `contact-page` placement *(my call; it shows support contact)*.
  The landing FAQ hub (`_faq-hub.comp.client.tsx`) keeps its current single extra button: the
  first `phone` channel in that placement, else the first `email` *(my call: no redesign of a
  section the owner did not ask to change)*.

### Contract and cache

- `getSiteChrome` and `getLanding` output: remove `supportEmail` / `supportPhone`; add
  `contactChannels`: an ordered array of `{ kind, handle, href, label, bannerText, placements }`
  *(exact shape builder's call)*. The CMS projection drops nothing silently: rows that fail
  validation are not returned.
- New cache tag `CACHE_TAGS.contactChannels` in `packages/contracts/cache-tags`; a
  `contactChannelsTags()` in `apps/cms/src/modules/integration/cache-tags.util.ts` returning
  `[content, contactChannels]`; the global uses `revalidator.globalHooks(...)`
  (payload-revalidate skill). `getSiteChrome` and `getLanding` in
  `apps/web/src/modules/content/cms-reads.service.server.ts` add the tag.
- Fallback site chrome has an empty channel list: no placement renders while chrome loads.

### Placements (web)

All placements read from site chrome and render nothing when their list is empty.

- **Banner (`banner`)** — new, at the top of the storefront layout above the header.
  - Shows the single banner channel: its icon plus `bannerText`, or the kind label, as one link.
  - Same route rules as the FAB: hidden on checkout, payment result and auth routes *(my call,
    from the owner's FAB rule: nothing distracts from finishing an order)*. Mounted in the
    storefront layout, not the root layout.
  - Has a close button; closed stays closed for the rest of the visit (`sessionStorage`)
    *(my call)*.
  - Must not cause layout shift: render server-side with the chrome; closing is a client action
    (fix-layout-shift skill). Interaction with the existing hero-transparent header
    (`_header-on-hero.util.ts`) is the builder's to resolve without moving the hero.
- **FAB (`fab`)** — new, fixed bottom corner (inline-end in RTL *(builder's call per
  nexload-design)*).
  - One channel: the button shows that channel's icon and opens its link directly.
  - Several: a generic message icon; tapping opens a small list of channels (icon + label) above
    it; the button turns into a close (✕). Outside tap and Esc close the list; focus is managed
    for keyboard users.
  - Hidden on checkout, payment result and auth routes.
  - On pages with a fixed mobile bottom bar (product `_mobile-purchase-bar`, cart
    `_checkout-bar`, custom order `_mobile-bar`) it sits above the bar, never over it.
  - These route rules are in code, not in the admin.
- **Footer (`footer`)** — the channel list replaces `FooterContact`: phone and email keep their
  current text-link look; social kinds render as a row of icon links *(builder's call on exact
  layout within nexload-design; on the accent background)*.
- **Contact page (`contact-page`)** — replaces the current phone/email block with all channels
  ticked for this placement.

### SEO

- Every social channel (not phone/email) ticked for at least one public placement is added to
  the Organization JSON-LD `sameAs` in `apps/web/src/shared/lib/seo.service.server.ts`, through
  `@nexload-sdk/seo` (seo skill). This turns `getSeoSite` into a reader of site chrome
  *(builder checks the caching cost)*.

### Links

- External links open in a new tab with `rel="noopener noreferrer"`; `tel:` and `mailto:` do not.
- Every icon-only link has an accessible Persian name (the kind label).

## Constraints

- Boundaries per `AGENTS.md`: schema → contracts → cms → web; no app-to-app imports.
- Persian digits, phone and email handling through `@nexload-sdk/persian`.
- Logging through `@repo/observability` (logger skill), e.g. the migration's skipped values.
- Storefront colour rules: white page, no dark mode; banner and FAB use existing tokens.
- Motion for the FAB list follows `animate` / `review-animations`; reduced motion respected.
- Test-first (tdd): entity validation, link building, banner rule, migration copy, each
  placement's empty state, FAB route rules.

## Left to the builder

- Exact handle charsets per platform and max lengths.
- Where link building and brand SVGs live.
- Exact contract shape of `contactChannels`.
- Visual details of banner, FAB and footer row inside the design system.
- Whether the migration copies or skips invalid legacy values (must not fail).
