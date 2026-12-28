# Admin panel for the support staff — design

Date: 2026-12-23. Status: **built, 2026-12-26**. The owner approved the design on 2026-12-23 and said yes to
all eight calls B1–B8. The owner chose the look (flat) in chat, and later asked for real widgets on the start
page (Part 3). Calls marked _(my call)_ were not discussed. Calls marked **B1**–**B8** change what the panel
does, or where the work is done. The text still says what a "no" would have changed. "Today" in this document means the panel before this work (commit `00d4596f`).

All panel texts are in the appendix file `2026-12-23-admin-panel-support-redesign-copy.md`.

"Checked" means read in the installed source or run offline against the real config. "To prove"
means that only a running panel, a build or live data can settle it.

## Intent

The people who will use this panel every day are the shop's support staff (role `employee`). They have
no technical knowledge. When a support person opens the panel, it must be clear, without asking anyone,
what waits for them and which button to press. Order, symmetry and spacing must be right on every
page. The panel has one light theme. Titles and help texts are rewritten in the words that the
customer also sees.

Today the panel does the opposite. The lists of customers and discounts crash for an employee
(`RangeError: Invalid time value`, seen in the browser). An order is about 25 raw fields in one
column. The start page is a wall of equal tiles. Dates are Gregorian. The same status has one name in
the panel and another name in the shop.

## Goals

- The start page shows the work of today; one click opens the right list.
- An order page says the next step in one sentence and offers one main button.
- Every page shares the same two edges, one card style, one field style and one spacing scale.
- One light theme that speaks the storefront's language.
- Every text is short, Persian and free of technical words. A test finds a missing or misplaced text.
- A new entity field cannot appear in the panel, or vanish from it, without somebody placing it.

## Non-goals

- A database migration, new field names, new option values, or new access rules.
- New shop features: low-stock messages, refunds for custom orders, answers to messages from the panel,
  sales reports with periods and exports. The start page only reads and shows (Part 3).
- A separate panel, a fork of Payload, or replaced Payload views.
- Changes to `apps/web`.
- Persian texts inside the payment and SMS packages. Only admins see those buttons.
- Repair of stored data. The shop is not in production and V2 starts from an empty database
  (`docs/operations/V2-RELEASE.md`), so old discounts, editor contents and saved column choices do not
  exist. If the shop goes live before phase 5, this point must be looked at again.

## Anti-goals

- A cold, grey panel. The navy rail, navy buttons and orange counts carry the brand.
- Lines and shadows as the way to group things.
- Two places that hold the same text, status list or layout.
- A help text that promises something the code does not do.
- A disabled button without a reason.

## Constraints

- Payload 3.94.2, Next 16, React 19, Persian, RTL. `AGENTS.md` applies.
- 0 migration statements. Containers are unnamed tabs, rows, groups and collapsibles only. A condition
  goes on a container, never on a required data field, because it would make the column nullable.
- `orders` stays before `custom-orders`, and `wishlist-items` before `reviews`, in the config.
- The plugin count stays 8. The order-500 presentation plugin is extended.
- `refundAction`, both order panels and every `payment-methods` field stay top-level fields. Staff
  `username` stays top level too, because Payload merges its login fields only there.
- Each `*.collection.ts` and `*.global.ts` keeps `payloadFields(xEntity).all()` and one entity import.
- `importMap.js` and `payload-types.ts` come only from the generators.
- 19 `!important` rules of Payload sit in its own layer and beat every rule of ours. Treat them as
  fixed. One of them stacks side-by-side fields at 1024 px and below.
- The baseline is commit `00d4596f` on `main`, which holds the admin work of the earlier session.
  Other sessions use the same checkout, so the work runs in a worktree of its own.

## Approaches

**How to build it**

1. **Payload's official extension points, driven by data. Chosen.** One presentation plugin reads one
   entry per screen (columns, layout, tabs) and applies it. A few small local components fill the gaps.
   CSS lives in small files with tokens. Payload keeps saving, access, versions and drawers.
2. **CSS only.** The cheapest. It cannot reorder fields, cannot say the next step, and cannot repair a
   crash.
3. **A separate support panel in `apps/web` or a new app.** Full freedom, but it doubles every screen,
   access rule and update.

**The look**

- **A. Flat, like the storefront. Chosen by the owner on 2026-12-23.** White page, one light grey card,
  white fields, no line and no shadow at rest, navy rail, orange only for waiting work.
- B. The present look, tidied: tinted page, white cards with a border and a shadow. Closer to today,
  busier.

## Behaviour changes that need the owner's yes

Answers of the owner, 2026-12-23: B1 yes, B2 yes, B3 yes, B4 yes, B5 yes, B6 yes, B7 yes, B8 yes. All eight are
built. The version of B7 is `@nexload-sdk/payload-fields` 4.3.0.

|        | Change                                                                                                                                                                                                                | Today                                                                                                              | If "no"                                                                                                                     |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| **B1** | List search finds a customer by `0912…`, by Persian digits, and by first and last name together.                                                                                                                      | Orders and custom orders find only an order number. Elsewhere only `912…` or one part of the name finds something. | The hook of §5.5 goes. Every list with a phone gets a hint.                                                                 |
| **B2** | A discount code works for the whole first day and the whole last day (00:00 to 23:59).                                                                                                                                | Both dates mean 12:00 noon. A one-day code is refused.                                                             | The two default times go, and the help texts say "12 noon".                                                                 |
| **B3** | Nine pages that support can only read, and the staff list, leave the menu of support. Their addresses show support the page for a hidden address. Admins still see them. Read access through the API does not change. | They are dead ends in the menu.                                                                                    | One line per page is removed.                                                                                               |
| **B4** | A review gets the buttons «تأیید نظر» and «رد نظر». They call the existing operation `reviews.moderate`, which records who decided and when.                                                                          | Staff change a status field, and nobody is recorded.                                                               | The status field stays the way to decide.                                                                                   |
| **B5** | Support can correct the tracking code of a normal order that is already shipped. The server allows it today (`orders.setTrackingCode`); the panel never offered it.                                                   | Nobody can correct it in the panel.                                                                                | The quiet button of §4.4 goes.                                                                                              |
| **B6** | A public link stays the same when the title changes. Only «تغییر لینک» changes it. An article's link follows the title until its first publication.                                                                   | A new title silently changes the public link.                                                                      | The rule in the slug helper stays as it is.                                                                                 |
| **B7** | Four faults of the date, money and slug fields are repaired in the owner's own package `@nexload-sdk/payload-fields`, and the owner publishes that version (§5.6).                                                    | The faults are in the package. `AGENTS.md` forbids a second, hand-written copy here.                               | The same four repairs become local files in `admin/fields`, written down in the adoption document as a temporary exception. |
| **B8** | The menu for publishing an article later, at a chosen time, is hidden.                                                                                                                                                | Its calendar is Gregorian, and Payload offers no way to replace it.                                                | It stays, with a help text, as the third Gregorian place of §5.1.                                                           |

The nine pages of B3: `hat-models`, `fabrics`, `hat-sizes`, `decoration-methods`, `notifications`,
`store-settings`, `commerce-policy`, `custom-order-settings`, `legal-pages`.

---

# Part 1. Shared foundation

## 1.1 One presentation plugin, one order of steps

`shared/lib/admin-presentation-plugin.config.ts` has one owner and one fixed order:

1. **Texts** of the SDK collections, which have no file here.
2. **Timestamps**: explicit `createdAt` and `updatedAt`, hidden by default.
3. **Field and cell components**, attached by field type (§5.1).
4. **Layout** from the view entry (§1.2).
5. **List options**: columns, search, page size 25, status tabs.
6. **Menu**: group and entry order, and the API tab off (`admin.hideAPIURL`).

Rejected: a call in each collection file (the nine SDK collections have no file), and layout data in
`packages/schema` (the API and the storefront use that package).

## 1.2 View entries

One entry per screen holds its columns, search fields, tabs, sections and sidebar. `defaultColumns` and
`listSearchableFields` leave the collection files, so a list has one source. A default sort stays there.
`shared/lib/admin-form-view.util.ts` turns an entry into Payload fields, `shared/lib/admin-view.util.ts` into
list options.

| Word in an entry                                               | Result                                                      |
| -------------------------------------------------------------- | ----------------------------------------------------------- |
| `"name"`, `["a", "b"]`                                         | one field; two or more side by side                         |
| `{ section, fields, open?, when? }`, `{ tabs }`, `{ sidebar }` | containers; `when` sits on the container                    |
| `{ row, when }`                                                | fields side by side that show only under a condition        |
| `{ group, fields, label? }`                                    | order inside a named group; `label: false`: no heading      |
| `{ ui, component }`                                            | a component without data, for example the buttons of B4     |
| `{ join, columns, sort?, canAdd? }`                            | the only way to place a join; no add button unless `canAdd` |
| `{ technical }`                                                | a closed last section «اطلاعات فنی», for admins only        |
| `{ offForm }`                                                  | not in the form; the list may still show and filter it      |
| `{ removed }`                                                  | not in the form, the columns, the filters or the bulk edit  |

**The helper throws when the config loads** if an entry names an unknown field, places a field twice,
or leaves a visible field out. So a new entity field stops dev, tests and `generate:importmap` until
somebody places it. `next build` does not stop: with a config that does not load it prints the error
and ends with exit code 0 (measured on 2026-12-26 with a broken text map). A field that is already hidden and is not named stays as it is. Payload adds `_status`, `sessions`,
API-key, upload and staff `email` fields later; the helper does not know them, and the test skips them.

`technical` uses `!isStaff(user) || isAdmin(user)` (`unlessSupport`), so services and jobs still validate the
fields. A join that only admins may read stands in a row with the same condition.

The entries are one file per domain, `_admin-view-<domain>.constants.ts`: orders, customers (with
reviews and inquiries), catalog, custom-order-options, content, payments, settings, access, reports.

Checked with a test plugin: all layouts of this document give 0 migration statements, and every
visible field is placed once. A control that must drift gave 1 statement. `payload-types.ts` changes
its order in many places, and its content only in `discounts`. Regenerate it, and compare it sorted.

## 1.3 Stylesheet

`app/(payload)/custom.css` keeps only imports. All 1811 lines of today go. The rules live in
`apps/cms/src/admin/theme/`, in Payload's own layer `payload`, which comes after `payload-default`, so
they win without `!important`.

| File            | Job                                                                         |
| --------------- | --------------------------------------------------------------------------- |
| `tokens.css`    | The only file with hex values                                               |
| `base.css`      | Body, type, focus, reduced motion                                           |
| `frame.css`     | Page edges, header, login and other pages without the rail                  |
| `rail.css`      | Rail, daily block, counts                                                   |
| `controls.css`  | Fields, buttons, rich text, with every state; forced colours                |
| `form.css`      | Cards, groups, tabs, arrays                                                 |
| `list.css`      | Search, table, phone cards, tabs, pager                                     |
| `overlay.css`   | Menu, drawer, dialog, toast                                                 |
| `panel.css`     | Our own components: start page, widgets, order panels; status labels        |
| `unlayered.css` | Overrides of styles outside any layer: calendar, select, code editor, toast |

Rejected: Tailwind classes (they cannot reach Payload's markup) and variables only (they cannot fix
edges or states). To prove first: a full `next build` with `@import … layer(payload)`.

## 1.4 Tokens

Values come from `apps/web/src/styles/globals.css` with the same names, unless marked new.
`scripts/check-design-tokens.mjs` also checks this folder and compares the shared values.

| Token                             | Value                                                            |
| --------------------------------- | ---------------------------------------------------------------- |
| Page, field, overlay              | `#ffffff`                                                        |
| Card; hover fill                  | `#f0f3f8`; `#e9edf4`                                             |
| Ink, muted, placeholder           | `#202638`, `#596477`, `#6b7689`                                  |
| Accent, focus, rail               | `#001b65`                                                        |
| Waiting work: fill, text          | `#f46622`, `#001b65`                                             |
| Danger, success, warning text     | `#c8292e`, `#246f4c`, `#795525`                                  |
| Rail text, rail group title (new) | `#d6dcea`, `#9aa6c8`                                             |
| `--page-edge`, `--card-pad` (new) | 16 up to 768, 24 up to 1024, then 32                             |
| `--page-max`, `--nav-width` (new) | 1280 centred; 256, and `100vw` up to 768                         |
| Space (new)                       | 4, 8, 12, 16, 24, 32, 48                                         |
| Radius                            | soft-sm 8, control 10, card 14, surface 20                       |
| Type                              | 12/600, 13/400, 15/400, 20/700, title 28/800 (20 on phones, new) |
| Field label (new); input on touch | 13/600; 16, which stops the iOS zoom                             |
| Control height                    | 44; 36 only in dense places with a mouse; 52 on the login page   |
| Motion                            | 120, 320 ms, `cubic-bezier(0.23, 1, 0.32, 1)`                    |

Rhythm: label to field 8, field to field 24, group to group 32, card to card 24. Sizes are in px, and
the root font is fixed at 13 px, because Payload's `rem` values expect 13 and it drops to 12 at 1024.

## 1.5 Status words, status colours and work queues

- **Words.** The labels of order, custom-order and refund statuses and events live once, in new
  `labels.constants.ts` files in `packages/schema/src/modules/{orders,custom-orders}` and
  `refund-labels.constants.ts` in `payments`. The entities, both panels and the lists read them. The two
  maps of custom orders move out of their entity files; the others are new.
- **Colours.** `shared/lib/status-tones.constants.ts` maps each status to one tone. Orange: work that
  waits for staff. Green: finished well, or switched on: a switch that says «فعال», and an open account of a
  customer or a colleague, so the word has one colour. Red: failed. Grey: the rest. An open cart is grey, because
  it is no switch, and so is `awaiting-review` of the payment screens _(my call)_: card-to-card payment is off, and
  no queue covers it. A test compares orange with the work queues, so orange has one meaning.
- **Queues.** `admin/work-queues/queues.constants.ts` is the only list of waiting and ongoing work. The
  start page, the rail and the colour test read it. Each status is typed from the generated types, so a
  renamed status fails `check-types`.

| #   | Collection, status                                                                | Title                      | Seen by   |
| --- | --------------------------------------------------------------------------------- | -------------------------- | --------- |
|     | **«کارهای منتظر شما»: staff can act now, orange count**                           |                            |           |
| 1   | order-refunds, `pending`                                                          | بازگشت وجه در انتظار واریز | admin     |
| 2   | orders, `paid`                                                                    | سفارش تازه                 | all staff |
| 3   | orders, `processing`                                                              | سفارش در حال آماده‌سازی    | all staff |
| 4   | custom-orders, `deposit-paid`                                                     | سفارش اختصاصی تازه         | all staff |
| 5   | custom-orders, `design-review`                                                    | طرح در حال بررسی           | all staff |
| 6   | custom-orders, `ready-to-ship`                                                    | سفارش اختصاصی آماده ارسال  | all staff |
| 7   | inquiries, `new`                                                                  | پیام تازه                  | all staff |
| 8   | reviews, `pending`                                                                | نظر تازه                   | all staff |
|     | **«در جریان»: the workshop, the post or a conversation comes first, plain count** |                            |           |
| 9   | custom-orders, `in-production`                                                    | سفارش اختصاصی در حال تولید | all staff |
| 10  | orders, `shipped`                                                                 | سفارش در راه               | all staff |
| 11  | custom-orders, `shipped`                                                          | سفارش اختصاصی در راه       | all staff |
| 12  | inquiries, `in-review`                                                            | پیام در حال بررسی          | all staff |

`countQueues(stage, payload, user, permissions)` counts on the server, all queues in parallel, with
`payload.count({ collection, where, user, overrideAccess: false })`, and only when the person may read
the collection. It is wrapped in React `cache`, so the rail and the page share one count. A failed
count is `null`, never 0; the failures of one load are logged once per stage through the service
logger. The start page asks for two stages, so it writes at most two lines. The menu and the widgets pass
their props `user` and `permissions`. The cache key is the stage and the user id, not the objects:
Next renders the not-found page beside every page, with `user` and `permissions` objects of its own,
so a key of objects would count twice.

A link to a list carries only `?where[status][equals]=…`. This short form keeps the filter panel
closed. A `sort` or `limit` in the address would be saved as the person's preference, so links never
carry them.

---

# Part 2. Shell, menu and spacing

## 2.1 What support sees

```text
                                                      | [mark] کلاهت‌باکس
 (account)              [mark] / سفارش‌ها / NXO-1024   | شروع کار
 NXO-1024                                             | سفارش‌ها       ۳  <- active: white
 [action row, buttons at the end edge]                | سفارش اختصاصی  ۲
 +------ grey card, same two edges ----------------+  | نظرها          ۵
 |  label                                          |  | پیام‌ها        ۱
 |  [ white field ...............................] |  | محصولات
 +-------------------------------------------------+  | مشتریان, then groups
```

| Width     | Rail                          | Side card                       |
| --------- | ----------------------------- | ------------------------------- |
| up to 768 | closed; full screen when open | under the form                  |
| 769–1024  | closed; 44 px menu button     | under the form                  |
| 1025–1280 | always open                   | under the form                  |
| from 1281 | always open                   | beside the form, 320 px, gap 24 |

On a phone or tablet the counts are on the start page only. The brand mark in the header always leads
there.

## 2.2 Decisions

1. **Light only:** `admin.theme: "light"`. The theme switch goes, old cookies have no effect, and the
   dark CSS is deleted.
2. **The frame owns the page edge.** `.template-default__wrap` and `.drawer__content-children` carry it
   as padding and set `--gutter-h: 0px` inside. Nothing else adds a page gutter, the start page included.
   So title, card, search and table share both edges. (Seen in static fixtures at six widths; to prove
   in the running panel before the other parts build on it.)
3. **One card.** The edit form is one grey card. On the two order pages the form itself has no
   background; there each panel card and the tab body is a card. `form.css` owns this rule, so a grey
   card never sits inside a grey card.
4. **Rail counts through `admin.components.beforeNavLinks`.** The six daily collections (orders,
   custom-orders, reviews, inquiries, products, customers) get `admin.group: false`. Payload then drops
   them from its own groups and keeps their pages. Our block shows «شروع کار» and these six, with the sum
   of the waiting queues of each. Zero shows nothing. The block checks read permission and hidden
   entities itself. _(My call: the count also appears beside «سفارش اختصاصی» and «پیام‌ها».)_
   Rejected: a custom `Nav` (we would own logout, groups and focus at each upgrade), and counts by CSS.
5. **The rail is always open from 1025 px** _(my call)_. Payload closes it at 1440 and below, and a
   closed rail is `inert`. A small client component opens it again. The menu button is hidden there.
6. **Seven menu groups** _(my call)_, in the order of the table below. Checked: 0 migration statements.
   Every change of this list needs a new check. After B3 an employee sees the daily block and three
   groups: «محصولات و تخفیف», «محتوای سایت» and «تنظیمات فروشگاه» with the shipping methods.
7. **No API tab**, for admins too _(my call)_. The REST API stays. Where a screen has no versions, the
   lone «ویرایش» tab is hidden through `views.edit.default.tab.condition`.
8. **Header:** breadcrumb, title in at most two lines, then the action row, which stays on scroll.
   Payload's two Gregorian dates are hidden. The save button sits at the end edge on every page,
   globals included.
9. **Login:** one grey card, at most 440 px wide: the shop's name once, «ورود به پنل مدیریت», one hint,
   two fields, one button. The dead link «فراموشی رمز» becomes a sentence that sends staff to the
   manager, because no email service exists.
10. **Account:** same frame, no language row, no request to Gravatar (`admin.avatar: "default"`).
11. **Menus, drawers, dialogs and toasts** carry the only shadow, one token, no border. Drawers are
    full screen on phones.

The menu groups of decision 6:

| Group                   | Collections; globals                                                                                              |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------- |
| محصولات و تخفیف         | product-variants, categories, tags, media, discounts                                                              |
| گزینه‌های سفارش اختصاصی | hat-models, fabrics, hat-sizes, decoration-methods; custom-order-settings                                         |
| محتوای سایت             | articles, article-categories, pages, faqs; navigation, contact-channels, legal-pages                              |
| پرداخت و بازگشت وجه     | order-refunds, payment-invoices, payment-attempts, payment-refunds, payment-settlements, custom-order-adjustments |
| تنظیمات فروشگاه         | shipping-methods, payment-methods, sms-providers; store-settings, commerce-policy, sms-settings                   |
| کاربران و دسترسی        | staff, service-accounts                                                                                           |
| گزارش‌های فنی           | notifications, sms-messages, payment-verifications, payment-tasks, payment-events                                 |

`custom-order-files` has no group: nobody may read it, so it never stands in a menu.

## 2.3 Fields on the card

White on `#f0f3f8` is 1.11:1, below the 3:1 of WCAG 1.4.11. The owner accepted this for the storefront
(`docs/design/DESIGN-SKILLS.md` §5). So a field never relies on its fill alone: it always has a visible
label above it, a 44 px box on the shared edges, and an icon when it opens a list or a calendar.

| State                                    | Look                                                             | Contrast         |
| ---------------------------------------- | ---------------------------------------------------------------- | ---------------- |
| Rest                                     | white box                                                        | label 13.5       |
| Hover, mouse only                        | 1 px inner ring `#8490a2`                                        | 3.2 on white     |
| Focus                                    | one 2 px navy ring                                               | 14.0 on the card |
| Error                                    | 2 px `#c8292e` ring; the message is a line between label and box | 4.9 on the card  |
| Read-only, disabled                      | no box, ink text, no icon                                        | 13.5             |
| Unchecked checkbox, radio                | 1 px edge `#6b7689`, its only cue                                | 4.1 on the card  |
| `prefers-contrast: more`, forced colours | 1 px border `#596477`                                            | 5.4 on the card  |

- White means "you can type here". The two order pages are the one exception: stored values are white
  boxes there, as in the picture the owner chose.
- Payload prints its error text as a tooltip and hides tooltips at 1024 px and below, so tablets and
  phones show no error today. The message becomes normal text at every width.
- Payload marks every field read-only while a page loads or a form saves. The boxes must not flash. So our
  resolver gives every stored field the class `field-stored`, and "no box" follows this class.

---

# Part 3. Start page «شروع کار»

## 3.1 What people see

```text
شروع کار
کارهایی که منتظر شماست، به ترتیب اهمیت.
[ شماره سفارش، موبایل یا نام مشتری ]  [ جست‌وجو ]

+ کارهای منتظر شما ------------------+ + در جریان ---------+
| [۵] سفارش تازه                   ‹ | | [۴] سفارش در راه ‹ |
| [۲] نظر تازه                     ‹ | |                    |
+------------------------------------+ +--------------------+
+ قدیمی‌ترین سفارش‌های منتظر -+ + موجودی رو به پایان --------+
| NXO-1024  مریم احمدی        | | کلاه نقاب‌دار       ناموجود ‹ |
| سفارش تازه      ۳ روز پیش ‹ | | مشکی                        |
+-----------------------------+ +----------------------------+
                      — admins only from here —
+ دریافتی فروشگاه ------------------------------------------+
|  امروز              ۷ روز گذشته          ۳۰ روز گذشته      |
|  ۱٬۲۵۰٬۰۰۰ تومان    ۹٬۸۰۰٬۰۰۰ تومان     ۴۱٬۳۰۰٬۰۰۰ تومان   |
+-----------------------------------------------------------+
+ پرفروش‌های ۳۰ روز گذشته ---+ + پیامک و پرداخت -------------+
| کلاه نقاب‌دار، مشکی  ۳۴ عدد | | اعتبار پیامک …              |
+----------------------------+ +----------------------------+
```

## 3.2 Payload's dashboard widgets, checked in the installed 3.94.2

The owner asked for real widgets on Payload's own system
(<https://payloadcms.com/docs/custom-components/dashboard>). The page is built on it:
`admin.dashboard.widgets` holds the registry, and `admin.dashboard.defaultLayout({ req })` chooses
widgets by role. No Payload view is replaced. Payload always adds its own widget `collections` to the registry; our
layouts do not use it.

| Fact                                                                                                      | What follows                                                                              |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| The documentation calls the feature experimental.                                                         | One config file knows it. A widget is a thin wrapper around our own card and service.     |
| Each person can rearrange widgets. The saved layout wins over `defaultLayout` from then on.               | A saved layout would hide every later widget. The edit menu is hidden (§3.4, decision 2). |
| Every person may ask the server to render any widget by its slug.                                         | Each widget checks the role itself. The layout is not an access rule.                     |
| An error in one widget breaks the whole page.                                                             | Each widget catches its own error.                                                        |
| All widgets render at the same time on one shared `req`.                                                  | No widget starts a transaction on that `req`, or writes to it.                            |
| `payload.count` and `payload.find` with `overrideAccess: false` throw when the person may not read.       | A widget asks for permission first. "Not allowed" is not an error and is not logged.      |
| A widget gets no address parameters. The `beforeDashboard` slot gets them and sits in the same page edge. | Title and search live in `beforeDashboard`.                                               |
| Below 769 px every widget takes the full width.                                                           | The phone needs no layout of its own.                                                     |
| The edit mode prints English words and measures a drag from the left edge. _(Read in source, not tried.)_ | One more reason for decision 2.                                                           |

## 3.3 The widgets

| Slug            | Title                      | Seen by   | Width    | Shows                                                                                                                |
| --------------- | -------------------------- | --------- | -------- | -------------------------------------------------------------------------------------------------------------------- |
| `waiting-work`  | کارهای منتظر شما           | all staff | `large`  | One row for each queue 1–8 that is not empty: count, title, arrow                                                    |
| `ongoing-work`  | در جریان                   | all staff | `small`  | The same for the queues 9–12                                                                                         |
| `oldest-orders` | قدیمی‌ترین سفارش‌های منتظر | all staff | `medium` | Up to five orders and custom orders that wait for staff, oldest first: number, buyer, title of its queue, age        |
| `low-stock`     | موجودی رو به پایان         | all staff | `medium` | Up to five models on sale with little stock, lowest first: product and model, count or «ناموجود»; a link to the list |
| `income`        | دریافتی فروشگاه            | admin     | `full`   | Three tiles: today, 7 days, 30 days. Each: amount, number of payments, and the money returned when there is any      |
| `best-sellers`  | پرفروش‌های ۳۰ روز گذشته    | admin     | `medium` | Five models with the most pieces sold, with the count                                                                |
| `system-health` | پیامک و پرداخت             | admin     | `medium` | SMS credit with the time it was read, then only the faults that exist                                                |

Every row of the page adds up to the full width. The order is the same for both roles, so an admin sees
what support sees, and their own cards below it _(my call)_.

**Where each number comes from**

- **`oldest-orders`:** `orders` in `paid` or `processing`, and `custom-orders` in `deposit-paid`,
  `design-review` or `ready-to-ship`. These are the queues 2–6; the widget reads them from the queue
  list. The age counts from `createdAt`.
- **`low-stock`:** `product-variants` with `active` and `stockQuantity` at or below
  `commerce-policy.inventory.lowStockThreshold` (default 5), of a `published` product. No code reads that
  setting today; this widget is its first reader. The storefront keeps its own fixed 5, so the help text
  of the setting says that it changes only this card.
- **`income`:** the ledger `payment-settlements`, rows of kind `paid`, by `createdAt`. It cannot come from
  `payments`: one payment can take several captures, and `paidAt` keeps only the time of the first. Rows of
  kind `late` and `mismatch` are left out, because that money goes back. Money returned: `order-refunds`
  with status `paid`, by `transferredAt`, without the cause `verification-incident`, for the same reason.
  The two numbers stand side by side and are not subtracted.
- **`best-sellers`:** `order-items` of orders in `paid`, `processing`, `shipped` or `delivered`, by the
  order's `createdAt`, grouped by the variant of the stored snapshot.
- **`system-health`:** `sms-settings.enabled` and `credit`; `sms-messages` with status `failed` in the last
  24 hours; `payment-settlements` of kind `late` or `mismatch` in the last 30 days, because nothing else in
  the panel shows one that belongs to a custom order; `payment-events` named `onInvoicePaid`, older than
  10 minutes and without `dispatchedAt`, which means that a customer paid and the order did not move.

A day is a day in Tehran. "7 days" is today and the six days before it; "30 days" is today and 29 before it.
Every window ends at the next midnight in Tehran, so today always counts as a whole.

**Left out:** a visitor count (no source), a chart (three numbers answer the question; a chart needs an
explanation for this audience), carts and wishlists (nobody acts on them), and profit (no purchase price is
stored).

## 3.4 Decisions

1. **Official registry, thin wrappers** _(my call)_. Rejected: our own dashboard view. It would save the
   guard rules of §3.2, but the owner asked for widgets, and the official slot keeps `req`, permissions and
   layout by role. If an upgrade breaks the feature, the way back is one small view that renders the same
   cards.
2. **The layout is the same for everyone** _(my call)_. The edit menu is hidden by one CSS rule, because a
   saved layout never shows a later widget. Payload has no switch for it.
3. **States of a queue row.** A failed count: the row stays, with «؟». No read permission: no row, and no
   count runs. An empty card keeps its place and says so in one friendly sentence, so the grid stays even.
4. **States of a widget.** Not allowed: nothing, and no log. Failed: the card stays, with one sentence, and
   one log line. Empty: one sentence.
5. **Search** _(my call)_: a plain GET form, because support mostly starts from a phone call. Results
   appear above the work as up to four rows with counts: orders, custom orders, customers, messages.
   Each row opens that list with the same search. Row and list use the same search function (§5.5),
   so the search part of B1 ships together with this page.
6. **The refund row** opens the refund list. Each refund leads to its order through one `ui` field,
   `orderLink`, because a refund is settled on the order page.
7. **Fresh numbers:** `router.refresh()` when the browser tab becomes visible again. No timer.
8. **Sums run as one read-only SQL statement** through `shared/lib/postgres-read.service.ts`, because Payload
   has no sum. The statement uses the connection pool, never a transaction. Such a widget checks the role
   first, because SQL knows no access rule. Everything else uses the Local API with
   `overrideAccess: false`.
9. **Nothing else:** no quick links (the rail has them) and no create buttons.
10. **Look:** the one grey card of §2.2, rows at least 56 px high, two cards of one row equally high, gap 24.

The number on an orange count is navy (contrast 5.0; white gives only 3.1).

---

# Part 4. Orders and custom orders

## 4.1 What support sees

An employee on a paid order:

```text
NXO-1024
(پرداخت‌شده)   ثبت سفارش: ۲ دی ۱۴۰۵، ۱۴:۳۰
+ grey card ------------------------------------------+
| مبلغ پرداخت شده است. آماده‌سازی را شروع کنید.          |
| [ شروع آماده‌سازی ]                                   |
| برای لغو این سفارش به مدیر بگویید.                     |
+-----------------------------------------------------+
> تاریخچه سفارش
[ کالاها و مبلغ ]  [ گیرنده و ارسال ]  [ پرداخت ]
+ grey card, white fields ----------------------------+
```

An admin sees the quiet button «لغو سفارش» instead of the last line, and a closed «اطلاعات فنی» at the
end. A custom order has two more cards above the history: «کلاه و طرح» and «حساب سفارش».

The order number is shown as it is stored, with Latin digits and left to right, in title, breadcrumb,
list and search. So staff can copy it and compare it with what the customer sends.

## 4.2 Next step per status

**Normal order**

| Status                    | Sentence                                                   | Main button     |
| ------------------------- | ---------------------------------------------------------- | --------------- |
| pending-payment           | منتظر پرداخت مشتری است. فعلاً کاری لازم نیست.               | none            |
| paid                      | مبلغ پرداخت شده است. آماده‌سازی را شروع کنید.              | شروع آماده‌سازی |
| processing, code required | بسته را بفرستید، کد رهگیری را بنویسید و ارسال را ثبت کنید. | ثبت ارسال       |
| processing, no code       | بسته را بفرستید و ارسال را ثبت کنید.                       | ثبت ارسال       |
| shipped                   | وقتی بسته به مشتری رسید، تحویل را ثبت کنید.                | ثبت تحویل       |
| delivered                 | سفارش به دست مشتری رسیده است و کار دیگری ندارد.            | none            |
| cancelled                 | این سفارش لغو شده است.                                     | none            |
| expired                   | مهلت پرداخت تمام شده و سفارش بسته شده است.                 | none            |

**Custom order.** `shipped` and the closed states use the sentences above.

| Status           | Sentence                                                                          | Main button     |
| ---------------- | --------------------------------------------------------------------------------- | --------------- |
| awaiting-deposit | منتظر پرداخت بیعانه است. فعلاً کاری لازم نیست.                                     | none            |
| deposit-paid     | بیعانه پرداخت شده است. بررسی طرح را شروع کنید.                                    | شروع بررسی طرح  |
| design-review    | فایل‌ها و جدول سایز را ببینید. اگر طرح درست است، تولید را شروع کنید.              | شروع تولید      |
| in-production    | وقتی تولید تمام شد، آن را ثبت کنید.                                               | ثبت پایان تولید |
| awaiting-balance | منتظر پرداخت {مبلغ} باقی‌مانده است. بعد از پرداخت، سفارش خودش آماده ارسال می‌شود. | none            |
| ready-to-ship    | as `processing`                                                                   | ثبت ارسال       |

- `in-production` adds what follows: «بعد از آن، مشتری باید {مبلغ} پرداخت کند.» or, when nothing is
  owed, «بعد از آن، سفارش آماده ارسال می‌شود.»
- In `processing` and `ready-to-ship` the card also shows the receiver's name, mobile and address under
  the sentence, because that is the moment they are needed. Neither staff view returns an address today,
  so both get one additive field (§4.4, decision 2).
- While a refund of a normal order is open, the admin's sentence adds in every status: «پول مشتری باید
  برگردد. واریز آن را در کارت «بازگشت وجه»، پایین همین صفحه، ثبت کنید.» The direction of the money stands
  first, because the sentence can follow «منتظر پرداخت مشتری است.» A payment that came late, twice or with
  a wrong amount opens a refund in any status. In
  `pending-payment` and `delivered` this replaces the half that says nothing is left to do. An employee does
  not see refunds and keeps the sentences above. A custom order never gets a refund here (its money goes back
  outside the site), so its sentences do not change.

## 4.3 Field places

"+" means side by side from 1025 px, one under the other below that.

| Place                                            | orders                                                                                                                                                          | custom-orders                                                                                    |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Top                                              | orderActions (panel)                                                                                                                                            | customOrderActions (panel)                                                                       |
| «لغو سفارش», above the tabs, only when cancelled | cancellationReason, cancelledAt                                                                                                                                 | same                                                                                             |
| «کالاها و مبلغ»                                  | items (productSnapshot.title, productSnapshot.variantTitle, quantity, unitPrice, lineTotal), subtotal + discountAmount, shippingAmount + taxAmount, finalAmount | totalQuantity, goodsTotal + taxAddedToTotal, orderTotal + shippingAmount, adjustmentTotal, notes |
| «گیرنده و ارسال»                                 | shippingAddressSnapshot, shippingMethodSnapshot, trackingCode, shippedAt + deliveredAt, customer, customerSnapshot                                              | same                                                                                             |
| «پرداخت»                                         | payment (purpose, status, paidAmount, refundedAmount, paidAt), paymentDeadline                                                                                  | payments (purpose, status, amount, paidAt), depositAmount + depositDeadline                      |
| «اطلاعات فنی»                                    | number, idempotencyKey, sourceCart, stockReleasedAt, taxSnapshot, discountSnapshot                                                                              | number, idempotencyKey, depositRateBasisPoints, taxAmount, taxSnapshot, configurationSnapshot    |
| Off the form, because the panel shows them       | status, events, createdAt                                                                                                                                       | status, events, adjustments, files, createdAt                                                    |

- Address: recipientFirstName + recipientLastName, recipientPhone + postalCode, province + city,
  addressLine, plaque + unit. Method: title + price, provider + paymentMode, deliveryEstimate;
  technical: code, freeAbove, trackingUrlTemplate. Buyer: firstName + lastName, phone.
- goodsTotal + taxAddedToTotal = orderTotal (checked), so the visible numbers add up. `taxAmount` can be
  tax inside the price, so it is technical.
- **No sidebar on these two pages** _(my call)_: the chosen picture has none, the item table needs the
  width, and the page is the same on a phone.
- A nested column prints "group label > field label", for example «کالا > عنوان». The sub-labels are
  chosen to read well after the prefix.

## 4.4 Decisions

1. **One panel, one request, always above the tabs.** Rejected: a panel piece inside a tab, because it
   unmounts with the tab and typed text and the print card are lost.
2. **Buttons come from `view.actions`; only the sentence comes from the status.** The server owns the
   rules. Every action has exactly one place. Three small additive changes of the contracts
   feed the panels: `receiver` (name, mobile, address, postal code) in both staff views, `trackingUrl` in the view of
   the normal order, and, with B5, the action `set-tracking-code` in its actions.
3. **Forward steps take one click. Ending steps open a block in place:** the consequence, a required
   reason, a red button that names the deed, and «انصراف». No dialog.

| Step                 | Consequence                                                                           | Reason label                        | Button                 |
| -------------------- | ------------------------------------------------------------------------------------- | ----------------------------------- | ---------------------- |
| Cancel, unpaid order | سفارش بسته می‌شود و کالاها دوباره قابل فروش می‌شوند.                                  | دلیل لغو (فقط همکاران می‌بینند)     | بله، سفارش لغو شود     |
| Cancel, paid order   | same, plus: یک «بازگشت وجه» هم باز می‌شود تا پول مشتری را برگردانید.                  | same                                | same                   |
| Cancel, custom order | سفارش بسته می‌شود. پول خودکار برنمی‌گردد؛ اگر مشتری پولی داده است، جداگانه برگردانید. | دلیل لغو (مشتری این متن را می‌بیند) | same                   |
| Reject refund        | این کار برگشت ندارد و پولی به مشتری داده نمی‌شود.                                     | دلیل رد                             | بله، بازگشت وجه رد شود |

4. **Tracking code:** one field beside «ثبت ارسال». Persian digits become Latin, and spaces are trimmed.
   A wrong code is explained before it is sent. A custom order in `ready-to-ship` always shows the field,
   marked «اختیاری» when no code is required, with the quiet button «فقط ذخیره کد», because the server
   offers that step separately. After shipping: the quiet button «اصلاح کد رهگیری» (custom orders today,
   normal orders with B5), and the link «پیگیری مرسوله» when the shipping method has one.
5. **Refunds:** a card «بازگشت وجه» under the next step, for admins, when a refund exists: amount, cause,
   status, destination; the fields «شماره پیگیری واریز» and «تاریخ واریز» (empty means today); the main
   button «ثبت واریز» with the note that it cannot be changed later; the quiet button «رد بازگشت وجه».
6. **Custom orders:** «کلاه و طرح» (fabric need, sizes, artwork files, customer note) is open while a
   file may still be replaced, and closed later. «حساب سفارش» shows مبلغ کل, پرداخت‌شده, باقی‌مانده and
   the list of amount changes; the admin form sits behind the quiet button «تغییر مبلغ». The panel's own
   payments table goes, because the tab shows payments. The workshop print card stays unchanged.
7. **What an employee sees where only an admin may act:** no disabled button, one quiet line. «برای لغو
   این سفارش به مدیر بگویید.» while an order is `paid` or `processing`, and on custom orders in
   `awaiting-deposit`, `awaiting-balance` and `ready-to-ship`. In `deposit-paid`, `design-review` and
   `in-production`: «لغو و تغییر مبلغ این سفارش فقط با مدیر است.» After shipping nobody can cancel, so
   there is no line.
8. **Feedback.** Loading: a shimmer of the card's height. Failure: a sentence with «تلاش دوباره».
   Working: all panel buttons wait. Success: a toast names the result, then the panel, the form and the
   menu count refresh (`clearRouteCache()`). Refusal: a red message beside the button, and the panel
   reloads. A conflict says that the state changed meanwhile. Unsaved form changes of an admin block the
   buttons, because the refresh would drop them. After a deed in a drawer, the numbers of the menu and the
   section «لغو سفارش» follow at the next page change: a refresh behind a drawer would lose unsaved text.
9. **Phone:** the main button has the full width and at least 44 px, quiet buttons sit under it, and item
   and payment rows become cards by the one rule of §5.3.

## 4.5 Panel structure

`panel.comp.tsx` in `admin/order-actions` and `admin/custom-orders` loads and runs. A pure
`_panel-view.comp.tsx` draws. It gets `isAdmin` and `blocked` as props and uses no Payload provider, so
static tests keep working. `match(...).exhaustive()` covers statuses and actions.

Shared primitives in the new folder `shared/ui` (import the file itself, not an index with server code):

| File                                                                                                                | Job                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `staff-panel.hook.ts`                                                                                               | `useStaffPanel(load)` gives `state`, `busy`, `blocked`, `refusal`, `dismiss`, `retry`, `run(call, { place, done?, conflict?, onLost?, onUnsent? })`; `place` says where a refusal shows |
| `panel-frame.comp.client.tsx`                                                                                       | Loading, failure, retry                                                                                                                                                                 |
| `next-step-card.comp.client.tsx`                                                                                    | Status line, sentence, buttons, refusal                                                                                                                                                 |
| `confirm-block.comp.client.tsx`                                                                                     | Ending steps                                                                                                                                                                            |
| `tracking-code-field.comp.client.tsx`                                                                               | The code field and its check                                                                                                                                                            |
| `panel-block.hook.ts`, `panel-notice.util.ts`                                                                       | Open and closed state of a block with its focus; where a refusal shows when its block is gone                                                                                           |
| `cancel-order.comp.client.tsx`, `panel-text-field.comp.tsx`, `panel-reason-field.comp.tsx`, `panel-button.comp.tsx` | The question before a cancel; one line of text; a reason; a button                                                                                                                      |
| `summary-list.comp.tsx`, `timeline.comp.tsx`                                                                        | Label and value pairs; closed history                                                                                                                                                   |

`shared/lib/operation-error-text.util.ts` turns an operation error code into a staff sentence. The six
shared messages in `packages/contracts` stay as they are, because one message cannot name the action.

---

# Part 5. The other forms, the lists and the fields

## 5.1 Fields and cells

One resolver, `shared/lib/_admin-field-components.util.ts`, attaches fields and cells by type for every
collection, SDK collections included. `packages/schema` holds no path of an admin component.

1. **The crash.** The SDK's Jalali cell feeds a formatted text into Payload's date cell. The resolver
   added `field: { name, type: "text", admin: {} }` to its `clientProps`, so Payload's date cell was never
   reached. Version 4.3.0 of the package does this itself, and the workaround is gone. An empty date prints «—».
2. **Every `type: "date"` field gets the Jalali cell and field**, also `createdAt`, `updatedAt` and the
   dates of the payment and SMS collections. Explicit timestamps are top level, `index: true`,
   `updatedAt` before `createdAt`, and hidden from the form unless an entry names them. A collection that
   declares them or has `timestamps: false` is skipped.
3. **One reading form:** «۲ دی ۱۴۰۵، ۱۴:۳۰», everywhere. Typing stays `۱۴۰۵/۱۰/۰۲`. `updatedOn`,
   `transferredAt` and the two dates of a discount show no time, because they mean whole days _(my call)_.
4. **The calendar opens on demand** (package, §5.6). A click opens it; a chosen day, Escape or a click
   outside closes it. A read-only date is plain text without a calendar.
5. **The calendar offers next year** (package). Today it ends with the current Jalali year, and staff must
   type a later date.
6. **The date filter** is hidden, because it uses a Gregorian calendar. Lists sort by date instead.
   The filter for the kind of an SMS is hidden too: it compares with the stored key, and the panel shows words.
7. **The versions list and the "document is locked" dialog stay Gregorian.** Payload has no slot there.
   `admin.dateFormat: "d MMMM yyyy، HH:mm"` at least puts the parts of the versions list in the right order;
   the dialog ignores it and prints a fixed English date (seen in Phase 1). The third such place, the time of a later publication in articles, is hidden (B8) by one CSS rule: that menu holds
   nothing else. The setting itself stays, because removing it changes a database enum (checked).
8. **Percent:** one local field for every field whose name ends in `asisPoints`. No package owns this.
   Staff type `15` for 15 percent. Limits come from the field's own `min` and `max`, so 0 works for tax and
   is refused for a discount. It replaces `percentage-discount-field`, which refuses 0 and breaks `1.05`. These fields
   leave columns and filters, because a list would print `1500`.
9. **Money:** the field of the package, repaired (§5.6). CSS puts «تومان» inside its end.
10. **Slug:** the field of the package, repaired: the link as text plus one button that names the action,
    «تغییر لینک» or «ساخت خودکار از عنوان». B6: a link is built from the title when the document is created,
    and then stays. Articles save themselves while somebody types, so their link follows the title until
    the first publication (no `publishedAt` yet); otherwise a half-typed title would become the link, or
    the link would stay empty and block publishing (checked with the real hook). «ساخت خودکار از عنوان»
    writes the new link into the field at once.
11. **Phone:** lists print `0912 123 4567` with the SDK cell. The stored `+98…` value stays. Messages keep
    their text as typed, because the server stores it that way.
12. **Digits** _(my call)_: what staff read is Persian (amounts, counts, percents, dates). What they copy
    or search is Latin, left to right (phone, order number, tracking code, SKU, postal code, card, link,
    discount code). Our own cells print Persian digits with `@nexload-sdk/persian`. Payload's own counters
    stay Latin. Rejected: a special digits font.
13. **Editor:** two presets. _Short_ (FAQ): bold, lists, link. _Long_ (product, article, page, legal): plus
    two headings, quote, image. Relationship blocks and internal links go, because the storefront prints
    both wrongly today.
14. **System times are read-only in the form:** phoneVerifiedAt, moderatedAt, readAt, replacedAt and the
    article's publish time. Access rules stay the same.

**A wrong value must never be saved in silence.** Checked: Payload does not run client validation when a
document is saved. A wrong date today saves the old date without a word, `15%` stores 0.15 percent, and
`125هزار` stores 125 Toman. The rule: a date, percent or amount that cannot be read refuses the save and
says why beside the field, and the typed text stays visible while the field stays on the page. Exception:
Payload does not validate a draft save, so the publish date of articles is read-only in the form; pages do
not show theirs.

How: the field sends one fixed text without any digit instead of the typed text. The server then refuses.
Checked offline with the hooks and validators of the real config: every visible date, money and percent field
refuses it, and the refusal names the field. Nothing is cleared in silence. Phase 1 proves the way with one
real save of a percent.

English validation messages reach staff today ("Invalid input: expected number, received NaN"). The CMS
sets the Persian Zod locale once. The most common ones get the sentences of the copy file, with the name of
the field in front (`shared/lib/_validation-messages.util.ts`).

## 5.2 Forms

- **Three shapes only.** Up to six fields: one card, no headings. More: open sections with a heading. Tabs
  only for products, customers and legal pages, which hold separate jobs. State and switches go in the
  side card. Rare system fields go in the closed last section «اطلاعات فنی».
- **Reviews and messages have no side card.** The status is part of the main column, right after the text,
  because deciding is the work of these two pages. In reviews, B4 puts the two buttons in that place.
- **A customer's own words** (review title and text, message) carry the help text «متن مشتری است؛ آن را
  تغییر ندهید.» They are not locked, because access rules do not change.
- **Messages:** the page says that the panel sends no answer, and shows phone and email above the status.
- **Discounts:** the page gets two virtual tables, «کالاهای مشمول تخفیف», for products or for categories,
  shown by `scope`. Today a discount for chosen products cannot be finished in the panel. Amount or percent
  follows `kind`. The three server reads of a discount (two in `discount.service.ts`, one in
  `_discount-target.before-change.ts`) pass `joins: false`. Dates (B2): the start stores 00:00 and the end
  23:59:59.999 of the chosen day in Tehran.
- **A limited discount has a fixed order of steps,** because the server refuses any other: save it switched
  off, add the products or categories, switch it on. The help text of `active` says so on the create form,
  and `minSubtotal` says that zero means no minimum.
- **Settings that no code reads disappear from the panel** _(my call)_; the columns stay: all
  `commerce-policy.returns.*` and `inventory.hideOutOfStock`, `reviews.storeReviewsEnabled`, `cart.cartLifetimeDays`,
  `store-settings.defaultSeoTitle` and `defaultSeoDescription`, `seoTitle` and `seoDescription` of products
  and categories, `media.caption`, `pages.publishedAt` and
  `sms-settings.events.otp`. (`sms-settings.events.adminLowStock` is back since a sale queues that message.) So does `commerce-policy.cancellation.reasonRequired`: the order service reads it, but the
  shop never sends a cancellation without a reason. `sms-settings.credit` leaves the form for another
  reason: `smsCredit` shows it with its time, and as a field every save sent an old credit back. None is required (checked). The login code is always sent, also when the SMS switch is off; the help text of
  the switch says so.
- **Staff mobile** can never be read again after creation (access rule). The field shows only on the create
  form; later a sentence says so. The password block has Persian labels, because a new password from an
  admin is the only way back after a forgotten one.
- **Join tables** offer an add button only where a person creates the record: addresses, variants,
  categories, tags and pictures of a product, sub-categories, products of a category, discount targets.

Page titles stay as they are _(my call)_: a customer page is titled by the stored mobile, and a review
without a title by its number. A title must be a stored column (checked), and the full name of a customer is
not one. The name and the text stand right below the title.

Appendix A places every field of every screen.

## 5.3 Lists

1. **Column order is fixed:** name, state, who or what, amount, date. The first column is the link and
   never has a custom cell.
2. **Page size 25** (choices 25, 50, 100). Existing default sorts stay, the manual ones by `sortOrder`
   included. Lists without one already show the newest first. Only `tags` gets a new sort, by title.
3. **Status tabs** above eight lists: «همه» and the statuses, with the same words as the status label. One
   small client component around Payload's `useListQuery().handleWhereChange`. In a drawer it changes only
   the drawer's list. No counts there. The tabs replace the English filter buttons of the payment and SMS
   packages; their two time filters go.
4. **Status is a coloured label,** from the tone map of §1.5. `_status` is added after our plugin, so one
   CSS rule colours it. Switches read «فعال / غیرفعال».
5. **On a phone a row becomes a card** with columns 1 to 5, by one CSS rule for all lists up to 768 px.
   The list of product models alone has one more line, for the name of the model.
   Bare numbers get a short word before them. The whole card opens the document. Today the orders list
   shows only the number at 390 px.
6. **Buyer:** orders and custom orders show the buyer's name and mobile from the stored snapshot, through
   one small cell.
7. **Empty lists** use one pair of Persian strings, and join tables one of their own. Payload prints two
   strings in an empty join table; CSS hides the first.

Appendix B lists columns, search fields and tabs of every list.

## 5.4 Pages without a design of their own

The versions and publish bar of articles and pages, bulk edit and bulk delete, the page for a hidden
address, and the account page are Payload's own with the new tokens and texts. Each is checked once at 390
and 1280 px, as employee and as admin.

- When a colleague has a document open, Payload prints the colleague's internal number in the dialog and in
  the list tooltip. CSS hides the number in the dialog. In the tooltip number and words are one text, so CSS
  replaces the whole sentence.
- The page `/admin/forgot` still opens by its address, although no email is ever sent. Its text sends the
  person to the manager. The page shows only this sentence and the link back: CSS hides the form,
  because it would promise an email.

## 5.5 Search (B1)

One pure function, `shared/lib/list-search.util.ts`, turns a typed text into a query. One `beforeOperation`
hook uses it for reading, counting, bulk edit and bulk delete of orders, custom-orders, customers and
inquiries, so a bulk action touches exactly the rows of the list. The start page uses the same function.

- Persian digits become Latin, and spaces around the text go. `%`, `_` and `\` separate words. A search
  without any word matches nothing.
- A mobile in any form (`0912…`, `+98912…`, `912…`) is reduced to its digits without the prefix. So it
  matches orders and customers (`+98912…`) and messages (as typed).
- Several words: each word must match at least one search field. So «مریم احمدی» finds the customer.
- The hook touches only the search group that Payload's list view builds, and only for staff. The start page builds its
  query itself, and the hook reads each of its words again, so a word must stay the same when it is read twice.
- Payload's hint inside the search box always lists the fields at the top level and names no nested one. So
  the box says «جست‌وجو: » and those names, and the line under the list title names what else can be searched.

To prove: that the hook can recognise that group safely. If it cannot, the start-page search keeps the full
behaviour, and the lists get the hint instead.

## 5.6 The release of `@nexload-sdk/payload-fields` (B7)

The package belongs to the owner, and its source is a repository of its own (`nexload-sdk`). One minor
version, 4.3.0, carries four repairs. Each one has a test there.

| Repair                                                                                                                            | Today                                                     |
| --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| The Jalali cell works in a list without the workaround of §5.1, item 1                                                            | It crashes the list                                       |
| The date and money fields send an unreadable entry as a text that the server refuses                                              | Old date or partial amount saved in silence               |
| The calendar opens on demand, closes itself, and offers later years with the option `calendarYearsAhead`                          | Always open; ends this year                               |
| The slug field has one button with labels from the consumer; its rule "follow the title" can be a function of the stored document | Two buttons, one of them dead; the rule is only yes or no |

Phase 1 does not wait for it. Phase 5 needs it before prices, dates and links are finished. If the version is
not published by then, the rest of phase 5 ships and these three fields follow.

If the answer to B7 is "no", the four repairs become `jalali-date-field`, `money-field` and `slug-field` in
`admin/fields`, and `NEXLOAD-SDK-ADOPTION.md` records them as a temporary exception.

---

# Part 6. Titles and descriptions

1. **A text lives beside the thing it names.** A field keeps its label, help and options in its entity in
   `packages/schema`, the label of a join too. A tab, section and screen name lives in the CMS. The nine SDK collections have
   no file here, so one map holds their texts, by collection and field path. The three maps by bare field
   name go. They are the reason that a help text about variants shows on shipping methods today.
2. **Payload's own strings and the editor strings** live in `_admin-translations.constants.ts`. Editor
   strings need one wrapper around both `createEditor` calls, because they win over the config.
3. **Words.** The word the customer sees wins, because support repeats it on the phone. Main changes:

| Today                       | New                   | Why                                |
| --------------------------- | --------------------- | ---------------------------------- |
| تنوع                        | مدل                   | the shop's word                    |
| بازپرداخت                   | بازگشت وجه            | the shop's word                    |
| شماره همراه                 | شماره موبایل          | the shop's word                    |
| در حال پردازش               | در حال آماده‌سازی     | the shop's word                    |
| تسویه (سفارش اختصاصی)       | باقی‌مانده            | the shop's word                    |
| دیدگاه                      | نظر                   | the chosen picture                 |
| پیام یا درخواست همکاری      | پیام                  | the chosen picture                 |
| رسانه                       | تصویر                 | the shop's word                    |
| تعدیل                       | تغییر مبلغ            | plain                              |
| تصویر مشتری (a stored copy) | خریدار، … هنگام سفارش | «تصویر» means a picture            |
| نامک، Slug، نشانی صفحه      | لینک                  | «نشانی» is a postal address only   |
| کارمند (role)               | پشتیبان               | plain; «همکار» is every panel user |

4. **Tone.** The reader is «شما». One idea per sentence. A text says what to do or what happens. Help stands
   only where the label is not enough. No technical word, no «لطفاً», no «با موفقیت».
5. **A text never promises what no code does.** Example: the SMS switch does not stop login codes, so its
   help text must not say so.
6. **Untouched:** strings that customers read or that are stored data. The appendix lists them.
7. **A test** loads the real config and fails when a visible field, option, tab or screen has no Persian
   text, when an old word of the table appears, when one help sentence shows on two screens without being on
   a short allowed list, when a text exists in two places, or when an override key is unknown to Payload.

---

# Structure

Paths are under `apps/cms/src` unless they start with `packages` or `docs`. New client files end in
`.comp.client.tsx`. The files of §1.3 and §4.5 are not repeated.

| File                                                                                                                                                                                                                                                              | Job                                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| add `shared/lib/admin-view.util.ts`, `admin-form-view.util.ts`, `_form-fields.util.ts`, `_admin-view-<domain>.constants.ts`                                                                                                                                       | §1.2                                                                                                                     |
| add `shared/lib/_admin-field-components.util.ts`, `_map-fields.util.ts`                                                                                                                                                                                           | §5.1; one field walker instead of two copies                                                                             |
| add `shared/lib/status-tones.constants.ts`, `staff-format.util.ts`, `list-search.util.ts`, `list-search.service.ts`, `operation-error-text.util.ts`, `tracking-code.util.ts`, `daily-collections.constants.ts`                                                    | Tones; one date and Toman format; search and its hook; sentences for a refusal; the check of a code; the six daily lists |
| add `shared/lib/_admin-sdk-copy.constants.ts`, `_admin-sdk-copy.util.ts`, `_admin-translations.constants.ts`, `_validation-messages.util.ts`, `validation-messages.config.ts`                                                                                     | Texts of SDK collections; Payload and editor strings; validation sentences                                               |
| add `admin/work-queues/queues.constants.ts`, `count.service.ts`, `list-url.util.ts`                                                                                                                                                                               | §1.5                                                                                                                     |
| add `admin/rail/daily-links.comp.tsx`, `_daily-link.comp.client.tsx`, `_keep-open.comp.client.tsx`                                                                                                                                                                | §2.2                                                                                                                     |
| add `admin/start-page/header.comp.tsx`, `_find.service.ts`, `_refresh-on-return.comp.client.tsx`                                                                                                                                                                  | Part 3: title, search, results                                                                                           |
| add `admin/widgets/dashboard.config.ts`, `widget-card.comp.tsx`, `_queue-rows.comp.tsx`, `_load-widget.service.ts`, and for each widget `<slug>.comp.tsx`; `_oldest-orders`, `_low-stock`, `_income`, `_best-sellers`, `_system-health` as `.service.ts`          | Part 3: the registry, the card and its states, the data                                                                  |
| add `shared/lib/postgres-read.service.ts`, `shared/lib/tehran-day.util.ts`                                                                                                                                                                                        | One read-only statement; the start of a day in Tehran                                                                    |
| add `admin/fields/percent-field.comp.client.tsx`                                                                                                                                                                                                                  | §5.1; the only local field, unless B7 is "no"                                                                            |
| add `admin/lists/status-tabs.comp.client.tsx`, `status-cell.comp.client.tsx`, `buyer-cell.comp.client.tsx`, `customer-cell.comp.client.tsx`, `number-cell.comp.client.tsx`, `refund-order-link.comp.tsx`                                                          | §5.3                                                                                                                     |
| add `admin/reviews/moderation-actions.comp.client.tsx`, `admin/staff/login-note.comp.tsx`                                                                                                                                                                         | B4; Appendix A, staff                                                                                                    |
| add `packages/schema/src/modules/orders/labels.constants.ts`, `custom-orders/labels.constants.ts`, `payments/refund-labels.constants.ts`                                                                                                                          | §1.5, with their `exports` lines                                                                                         |
| change `payload.config.ts`, `admin-presentation-plugin.config.ts`, `_admin-navigation.constants.ts`, `rich-text-editor.util.ts`, `admin/brand/*`                                                                                                                  | Theme, steps, menu, presets                                                                                              |
| change `discount.collection.ts`, `discount.service.ts`, `_discount-target.before-change.ts`, `refunds/payment-refund.collection.ts`, the nine files of B3, `staff.collection.ts`, `content/managed-global.service.ts`                                             | §5.2, B2, B3                                                                                                             |
| change `shared/lib/_admin-view-customers.constants.ts`                                                                                                                                                                                                            | B4: the entry `reviews` places the `ui` field `moderationActions`                                                        |
| change `packages/schema/src/modules/fields/canonical-slug.util.ts`, `content/article.entity.ts`                                                                                                                                                                   | B6                                                                                                                       |
| change `packages/schema/src/modules/catalog/product-variant.entity.ts`, `custom-orders/settings.entity.ts`                                                                                                                                                        | They hold the path of the old percent component; the resolver attaches the new one                                       |
| change `packages/contracts/src/modules/orders/projection.schema.ts`, `custom-orders/custom-order.schema.ts`, both `_staff-view.operations.ts`, `orders/lifecycle.service.ts`; add `modules/orders/receiver.mapper.ts`                                             | §4.4, decision 2                                                                                                         |
| change every `*.collection.ts` with `defaultColumns` or `listSearchableFields`                                                                                                                                                                                    | They move to the view entries                                                                                            |
| change `scripts/check-design-tokens.mjs`, `docs/architecture/NEXLOAD-SDK-ADOPTION.md`, `docs/architecture/PROJECT-KNOWLEDGE-BASE.md`                                                                                                                              | Token check; new owners                                                                                                  |
| delete `admin/percentage-discount-field.comp.tsx`, `_admin-field-labels`, `_admin-option-labels`, `_admin-entity-labels`, `_refund-list`, `_pending-refund-forms`, `_transition-actions`, `_money-section`, `_money.util`, `_timestamp.util`, `takeProductFields` | Replaced                                                                                                                 |

# Phases

Each phase leaves a working panel and is reviewed with the owner before the next one starts.

| #   | Phase                       | Contents                                                                                                                                                                                     |
| --- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Repairs and light theme     | Date cell (by configuration), light only, dead texts by bare name removed, percent field with the save rule of §5.1, API tab off                                                             |
| 2   | Shell, menu, spacing        | Stylesheet, tokens, frame, rail, menu groups, B3, queues and counts, login                                                                                                                   |
| 3   | Start page, widgets, search | Part 3 with its seven widgets, `orderLink`, the stock limit setting, B1: search function, read hook, and the list half of the view helper for orders, custom-orders, customers and inquiries |
| 4   | Orders and custom orders    | Form half of the view helper, label files, contracts, panels, B5                                                                                                                             |
| —   | Field release (B7)          | §5.6, in the repository of the package; any time before phase 5                                                                                                                              |
| 5   | Other forms and lists       | All other entries, tabs, status labels, phone cards, discount targets, B2, B4, B6, B8, editor, the new package version                                                                       |
| 6   | Titles and descriptions     | The text appendix, translations, the text test                                                                                                                                               |

From phase 1 on, a screen that a phase touches gets its final texts in that phase. Phase 6 does the rest and
adds the test.

# How we know it works

**Checks that run on a machine**

1. `pnpm check-types`, `pnpm lint`, `pnpm check-workspace-boundaries`, `pnpm check-cycles`,
   `pnpm check-payload-schema-coverage`, `pnpm check-nexload-adoption`, `pnpm check-doctrine-names`,
   `pnpm build:ci`, and `bun test` in `apps/cms`, `packages/schema`, `packages/contracts` and `apps/api`.
   CI runs no `bun test`, so it runs locally.
2. `migrate:create schema-check --skip-empty` creates no file.
3. New tests: every screen of the menu has an entry and every visible field is placed once; every `date`
   field has the repaired cell; every status has a sentence and at most one main button, for both roles;
   every status that an employee can move forward has exactly one queue; the text test; the search function;
   the percent function (`15`, `۱۵`, `15%`, `1.05`, `0`, `abc`, `101`); every widget as employee, as admin,
   without data and with a failing read; the start of a day in Tehran.
4. Tests that pin today's state change in the same phase: `payload-config.util.test.ts`,
   `admin-localization.util.test.ts`, `order.collection.test.ts`, `panel.comp.test.tsx`,
   `catalog.collection.test.ts`, and the entity tests in `packages/schema`.

**Checks in the running panel**, as employee and as admin, at 390, 768, 1024, 1280 and 1440 px

5. An employee opens every visible list and form with no error page and no English sentence.
6. Title, card, search and table share both edges within 1 px, also in one list drawer and one document
   drawer.
7. With the system in dark mode the page is white, and no theme switch exists.
8. The rail works by mouse and by keyboard after a reload and after three page changes.
9. The number of a start-page row equals the total of the list it opens.
10. A paid order goes to delivered with three clicks and one code. Status, dates and menu count change
    without a reload. A second tab that repeats an old step shows the conflict sentence.
11. An admin cancels a paid order, and the refund card appears and settles.
12. A 15 percent discount for one product is saved switched off, filled and switched on, all on one page,
    and 1500 is stored. A one-day code works at 08:00 and at 23:00 of that day.
13. An unreadable date, percent or amount refuses the save and says why.
14. At 390 px nothing scrolls sideways, an order card shows number, state, buyer, amount and date, and an
    empty required field shows its message.
15. Touch targets are at least 44 px, and focus is always one visible ring.
16. The printed workshop card looks as before.
17. A new article gets its link from the whole title, and keeps it when the title changes after publication.
18. «مریم احمدی», `0912…` and «۰۹۱۲…» each find the same order, custom order and customer from the start page
    and from the list.
19. An admin sets a new password for a colleague, and the colleague logs in with it.
20. Persian digits typed into the stock field are saved correctly. If the browser refuses them, the field gets
    the help text «عدد را با رقم انگلیسی وارد کنید.»
21. An employee sees four widgets and an admin seven. Two cards in one row are equally high, and no edit menu
    exists. A widget that is made to fail leaves the other six in place.
22. A paid test order raises «امروز» in `income` by its amount once, also when the payment event is delivered
    twice.

# Risks

- **Payload upgrades.** CSS and slots depend on Payload's markup. Tokens, few selectors and the checks above
  limit the cost of an upgrade.
- **The dashboard feature is experimental.** One file knows its config. The way back is in §3.4, decision 1.
- **Saved column choices.** Payload stores each person's columns, and they hide new defaults. On a machine
  that already used the panel, reset them once after phase 5.
- **Several sessions in one checkout.** The work starts from commit `00d4596f` in its own worktree, or other
  changes will mix with it.
- **Contrast of white fields** stays below WCAG 1.4.11 by the owner's choice; §2.3 lists the counterweights.

# Left to the builder

- Exact selectors, tab gaps, shimmer height and the look of a label, from the tokens.
- How to keep fields from flashing while a page loads. `form[data-form-ready]` is also `false` in the first
  HTML.
- Native `<details>` or Payload's `Collapsible` for closed cards.
- How the phone card finds its columns when the select box is missing.
- Toast styles; the library injects its own unlayered CSS.
- The names of log events, in the `domain.entity.action` form.

# Later, not part of this work

- Ask the payment and SMS packages for a labels option, so their admin buttons can be Persian.
- Connect or delete the settings that no code reads. The storefront still uses a fixed 5 for "little stock"; it
  could read the limit that the start page now uses.
- Open a refund when a paid custom order is cancelled.
- The stored name «تنوع پیش‌فرض» of a quickly created product. Customers can see it, but no code creates such a
  product today, so it stays _(my call)_.
- Show support whether a refund is open, paid or rejected.

---

# Appendix A. Forms

"+" means side by side. «…» is a section or a tab. "Removed" means gone from form, columns, filters and bulk edit; "off the form" means that the list may still show it. Fields that are hidden today stay hidden.

| Screen             | Sidebar                                                     | Main area, in order                                                                                                                                                                                                                                                                                                           |
| ------------------ | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| products           | status, reviewCount                                         | Tabs. «نام و توضیحات»: title, description, categories (category), tags (tag). «مدل‌ها، قیمت و موجودی»: variants (title, price, stockQuantity, active, sku). «تصویرها»: media (media, isPrimary, sortOrder). «لینک صفحه»: slug. Removed: seoTitle, seoDescription, ratingSum                                                   |
| product-variants   | active                                                      | «مشخصات»: product, title + sku. «قیمت و موجودی»: price + compareAtPrice, stockQuantity. Then pricingTiers, a list with its own heading                                                                                                                                                                                        |
| categories         | active, showOnHome, sortOrder                               | «مشخصات»: title, parent, image, description. «لینک صفحه»: slug. Then children (title, active) and products (product, sortOrder). Removed: seoTitle, seoDescription                                                                                                                                                            |
| tags               | none                                                        | title + group, slug                                                                                                                                                                                                                                                                                                           |
| media              | none                                                        | alt. Removed: caption                                                                                                                                                                                                                                                                                                         |
| customers          | status, phoneVerifiedAt (read-only)                         | Tabs. «مشخصات»: firstName + lastName, phone, addresses (label, recipientLastName, city, recipientPhone, isDefault). «سفارش‌ها»: orders (number, status, finalAmount, createdAt). «فعالیت»: reviews (product, rating, status, createdAt), wishlist (product, createdAt), carts (id, updatedAt, status). Off the form: fullName |
| reviews            | none                                                        | «نظر»: rating, title, body, then moderationActions (B4), status, moderatedBy, moderatedAt (all three read-only and out of bulk edit). «خریدار و محصول»: customer + product, orderItem, verifiedPurchase. Then createdAt (read-only), outside the section                                                                      |
| inquiries          | none                                                        | «پیام»: subject, message. Then createdAt (read-only), outside the section. «فرستنده»: fullName, phone + email. «رسیدگی»: status, kind. «همکاری» (suppliers only): businessName + city, productCategories, monthlyCapacity + website                                                                                           |
| notifications      | type, readAt, createdAt (read-only)                         | title, body, customer, order + customOrder. «اطلاعات فنی»: actionUrl, routeKey, eventKey, metadata                                                                                                                                                                                                                            |
| order-refunds      | status, transferredAt, requestedBy                          | orderLink, payment + amount, cause, reason, destination, providerReference, rejectionNote                                                                                                                                                                                                                                     |
| discounts          | active                                                      | «کد و مقدار»: code, kind, fixedAmount or (basisPoints + maxDiscount), minSubtotal. «زمان و سقف مصرف»: startsAt + endsAt, usageLimit + perCustomerLimit. «کالاهای مشمول تخفیف»: scope, target products (product) or target categories (category)                                                                               |
| shipping-methods   | active, sortOrder                                           | «معرفی»: title, code + provider, description, deliveryEstimate. «هزینه»: price + freeAbove, paymentMode. «محدودیت‌ها»: availableIn, provinces, minimumOrderAmount + maximumOrderAmount, minimumItemCount. «پیگیری مرسوله»: trackingUrlTemplate                                                                                |
| articles           | category, author, publishedAt, publishedBy (both read-only) | «متن»: title, excerpt, featuredImage, content. «لینک و گوگل»: slug, seoTitle, seoDescription                                                                                                                                                                                                                                  |
| article-categories | active                                                      | title, description, slug                                                                                                                                                                                                                                                                                                      |
| pages              | none                                                        | «متن»: title, content. «لینک و گوگل»: slug, seoTitle, seoDescription. Removed: publishedAt                                                                                                                                                                                                                                    |
| faqs               | published, sortOrder                                        | question, answer, category                                                                                                                                                                                                                                                                                                    |
| hat-models         | active, sortOrder                                           | «معرفی»: title, image, description, slug. «تولید و قیمت»: consumptionCm + laborPrice, minimumOrderQuantity, boltCapacityPreview. «گزینه‌ها»: allowedFabrics, allowedSizes, placements                                                                                                                                         |
| fabrics            | active, sortOrder                                           | title, boltLengthCm + boltPrice, colors                                                                                                                                                                                                                                                                                       |
| hat-sizes          | active, sortOrder                                           | title                                                                                                                                                                                                                                                                                                                         |
| decoration-methods | active, sortOrder                                           | title, unitPrice                                                                                                                                                                                                                                                                                                              |
| staff              | role, status                                                | Payload's own block with mobile (create form only) and password comes first. Then a note, firstName + lastName, username. Off the form: fullName                                                                                                                                                                              |
| service-accounts   | active                                                      | Payload's own API key box comes first, then name, identifier, scopes                                                                                                                                                                                                                                                          |

Admin-only payment and SMS screens:

| Screen                   | Sidebar                                     | Main area                                                                                                                                                                            | «اطلاعات فنی»                                                                                                    |
| ------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| payment-invoices         | status, paidAt, expiresAt                   | refundAction, ref, owner, amount, items, paidAmount, refundedAmount, paidAttempt, delivery                                                                                           | none                                                                                                             |
| payment-attempts         | status, submittedAt, reviewedBy, reviewedAt | reviewActions, invoice, method, methodSnapshot, baseAmount, adjustmentAmount, payableAmount, destinationCard, trackingCode, payerCardLast4, paidAtClaimed, rejectReason, failureCode | idempotencyKey, idempotencyScope, authority, redirect, providerRef, expiresAt, overdueNotifiedAt                 |
| payment-refunds          | status, kind, recordedBy                    | invoice, attempt, amount, baseAmount, reason, items                                                                                                                                  | providerData                                                                                                     |
| payment-methods          | isEnabled, mode, sortOrder                  | title, type, logo, adjustmentPercent, minAmount, maxAmount, credentialsInput, hasCredentials, cards, reviewDeadlineHours; all stay top level                                         | none                                                                                                             |
| payment-verifications    | outcome, receivedAt                         | attempt, provider, verifiedAmount, refNumber, cardMasked                                                                                                                             | authority, providerData, successKey                                                                              |
| payment-tasks            | status, tries, runAfter, claimedAt          | retryAction, kind, attempt, lastError                                                                                                                                                | payload, result                                                                                                  |
| payment-events           | dispatchedAt, tries                         | name, invoice, lastError                                                                                                                                                             | payload                                                                                                          |
| payment-settlements      | none                                        | attempt, invoice, payment, kind, amount                                                                                                                                              | none                                                                                                             |
| custom-order-adjustments | none                                        | customOrder, amount, reason, actorName                                                                                                                                               | actorId                                                                                                          |
| sms-providers            | isActive                                    | title, type, sender, credentialsInput, hasCredentials                                                                                                                                | none                                                                                                             |
| sms-messages             | status, tries, sentAt                       | retryAction, receptor, template, lastError, provider, providerType                                                                                                                   | tokens, sensitive, mode, heldTries, claims, nextAttemptAt, claimedAt, expiresAt, providerMessageId, providerData |

| Global                | Sections, in order                                                                                                                                                                                                                                   |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| navigation            | items                                                                                                                                                                                                                                                |
| contact-channels      | channels, bannerText                                                                                                                                                                                                                                 |
| store-settings        | «فروشگاه»: storeName. «سفارش»: orderNumberPrefix + paymentTimeoutMinutes. Then tax, productPage, trust. Removed: defaultSeoTitle, defaultSeoDescription                                                                                              |
| commerce-policy       | cancellation (customerCancelUntil), shipping, reviews (buyersOnly, approvalRequired), cart (maxQuantityPerLine), inventory (lowStockThreshold). Removed: returns, cancellation.reasonRequired, hideOutOfStock, storeReviewsEnabled, cartLifetimeDays |
| sms-settings          | Sidebar: enabled. «گیرنده‌ها»: adminPhones, dailyLimitPerPhone. «اعتبار و پیامک آزمایشی»: smsCredit, smsTestSend. «رویدادها»: events. Removed: credit (smsCredit shows it), otp                                                                      |
| legal-pages           | Tabs terms, privacy, returns. Each: title + updatedOn, content, seoTitle, seoDescription                                                                                                                                                             |
| custom-order-settings | quantityTiers (a list with its own heading), fullBoltDiscountBasisPoints. «بیعانه»: depositRateBasisPoints + depositTimeoutHours. «فایل طرح»: allowedFileExtensions + maxFileSizeMb                                                                  |

`createdAt` and `updatedAt` never stand inside a section: Payload looks for them only at the top level and would add a second column index, which is a migration.

The entries of the globals stand in a map of their own, `adminGlobalViews`, and have only a `form`.

Covered with no layout change (entity order, opened only from a parent): addresses, product-categories, product-tags, product-media, discount-products, discount-categories, discount-redemptions, carts, cart-items, wishlist-items, order-items, order-events, payments, custom-order-events, custom-order-files. Their view entry names every visible field in entity order; every field that the copy file marks «(فنی)» is `offForm`. `payments.refunds` shows only to admins. The order forms belong to Part 4.

System collections that stay hidden: auth-challenges, outbox-events, sms-dispatch-keys, payload-kv, payload-jobs, payload-locked-documents, payload-preferences, payload-migrations, and the global payload-jobs-stats.

# Appendix B. Lists

Columns are in order. "=" means the current search fields stay. Every list with tabs starts with «همه».

| Collection               | Columns                                                                | Search                                                                                              | Tabs                                                               |
| ------------------------ | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| orders                   | number, status, customerSnapshot, finalAmount, createdAt               | number, customerSnapshot.phone, customerSnapshot.firstName, customerSnapshot.lastName, trackingCode | paid, processing, shipped, delivered                               |
| custom-orders            | number, status, customerSnapshot, orderTotal, createdAt, totalQuantity | same five                                                                                           | deposit-paid, design-review, in-production, ready-to-ship, shipped |
| order-refunds            | id, status, amount, orderLink, createdAt, cause                        | =                                                                                                   | pending, paid, rejected                                            |
| customers                | fullName, status, phone, createdAt                                     | =                                                                                                   | none                                                               |
| reviews                  | product, status, rating, body, customer (mobile cell), createdAt       | body, title                                                                                         | pending, approved, rejected                                        |
| inquiries                | fullName, status, kind, phone, createdAt                               | =                                                                                                   | new, in-review, resolved                                           |
| notifications            | title, type, customer, readAt, createdAt                               | =                                                                                                   | none                                                               |
| products                 | title, status, updatedAt                                               | =                                                                                                   | none                                                               |
| product-variants         | sku, active, product, price, stockQuantity, title                      | sku, title, product.title                                                                           | none                                                               |
| categories               | title, active, parent, showOnHome                                      | =                                                                                                   | none                                                               |
| tags                     | title, group                                                           | =                                                                                                   | none                                                               |
| media                    | filename, alt, createdAt                                               | =                                                                                                   | none                                                               |
| hat-models               | title, active, laborPrice, minimumOrderQuantity                        | =                                                                                                   | none                                                               |
| fabrics                  | title, active, boltPrice                                               | =                                                                                                   | none                                                               |
| hat-sizes                | title, active                                                          | =                                                                                                   | none                                                               |
| decoration-methods       | title, active, unitPrice                                               | =                                                                                                   | none                                                               |
| discounts                | code, active, kind, scope, endsAt                                      | =                                                                                                   | none                                                               |
| shipping-methods         | title, active, price, freeAbove                                        | =                                                                                                   | none                                                               |
| articles                 | title, _status, category, publishedAt                                  | =                                                                                                   | none                                                               |
| article-categories       | title, active, updatedAt                                               | =                                                                                                   | none                                                               |
| pages                    | title, _status, updatedAt                                              | =                                                                                                   | none                                                               |
| faqs                     | question, published, category                                          | =                                                                                                   | none                                                               |
| staff                    | fullName, status, role                                                 | firstName, lastName                                                                                 | none                                                               |
| service-accounts         | name, active, identifier, updatedAt                                    | =                                                                                                   | none                                                               |
| payment-invoices         | id, status, owner, amount.amount, createdAt                            | =                                                                                                   | open, paid, refunded                                               |
| payment-attempts         | id, status, methodSnapshot.title, payableAmount.amount, createdAt      | trackingCode                                                                                        | paid, failed                                                       |
| payment-refunds          | id, status, amount.amount, kind, createdAt                             | =                                                                                                   | none                                                               |
| payment-methods          | title, isEnabled, type, mode                                           | =                                                                                                   | none                                                               |
| payment-verifications    | id, outcome, provider, receivedAt                                      | refNumber                                                                                           | none                                                               |
| payment-tasks            | id, status, kind, updatedAt, tries                                     | =                                                                                                   | none                                                               |
| payment-events           | name, invoice, dispatchedAt, tries                                     | =                                                                                                   | none                                                               |
| payment-settlements      | id, kind, invoice, amount, createdAt                                   | =                                                                                                   | none                                                               |
| custom-order-adjustments | customOrder, amount, reason, actorName, createdAt                      | =                                                                                                   | none                                                               |
| sms-providers            | title, isActive, type                                                  | =                                                                                                   | none                                                               |
| sms-messages             | receptor, status, template, createdAt, tries                           | =                                                                                                   | queued, sent, failed                                               |
| order-items              | product, quantity, unitPrice, lineTotal                                | =                                                                                                   | none                                                               |
| order-events             | type, actorName, createdAt                                             | =                                                                                                   | none                                                               |
| payments                 | purpose, status, paidAmount, paidAt                                    | =                                                                                                   | none                                                               |
| custom-order-events      | type, actorName, createdAt                                             | =                                                                                                   | none                                                               |
| custom-order-files       | placementCode, active, replacedAt                                      | =                                                                                                   | none                                                               |
| addresses                | label, recipientLastName, city, recipientPhone, isDefault              | =                                                                                                   | none                                                               |
| carts                    | id, updatedAt, status                                                  | =                                                                                                   | none                                                               |
| cart-items               | variant, quantity                                                      | =                                                                                                   | none                                                               |
| wishlist-items           | product, createdAt                                                     | =                                                                                                   | none                                                               |
| product-media            | media, isPrimary, sortOrder                                            | =                                                                                                   | none                                                               |
| product-categories       | category, product, sortOrder                                           | =                                                                                                   | none                                                               |
| product-tags             | tag, product                                                           | =                                                                                                   | none                                                               |
| discount-products        | product                                                                | =                                                                                                   | none                                                               |
| discount-categories      | category                                                               | =                                                                                                   | none                                                               |
| discount-redemptions     | order, customer, amount, createdAt                                     | =                                                                                                   | none                                                               |

The last fifteen lists open only inside another page. A join column list starts with a field without a cell of its own, because Payload hangs the open button there; so `payments.refunds` shows id, status, amount, cause, transferredAt.

`staff.username` leaves search and columns: nobody may read it, so every staff search is empty today (checked).
