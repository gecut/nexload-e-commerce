# Admin panel: working guide

How to change the Payload panel of `apps/cms` without breaking what it promises to the support staff. This guide holds the recipes, the traps and the decisions that no other document and no config shows.

| Question                                     | Where the answer stands                                                    |
| -------------------------------------------- | -------------------------------------------------------------------------- |
| What a screen must do and look like, and why | `docs/superpowers/specs/2026-12-23-admin-panel-support-redesign-design.md` |
| Every Persian text, word for word            | `docs/superpowers/specs/2026-12-23-admin-panel-support-redesign-copy.md`   |
| The method, for a panel in another project   | skill `payload-support-panel`                                              |
| Known faults of the `@nexload-sdk` packages  | `docs/architecture/NEXLOAD-SDK-DEFECTS.md`                                 |

When this guide and the code disagree, the code is right: correct the guide in the same change.

## 1. What the panel is for

The readers are shop support staff without technical knowledge. When a task leaves something open, choose what is simplest for them. Five rules decide most cases:

1. **One home for each decision.** A list, a form, a colour, a text or a queue is described in exactly one file (section 2). A second description is a defect.
2. **The config refuses to load rather than show something wrong.** A forgotten field, an unknown name or a missing text of an SDK collection stops the start.
3. **An unknown number is never 0, and an unknown outcome is never "not done".** Both get their own sentence.
4. **Nothing moves under the pointer.** No scroll and no layout shift between two clicks.
5. **Appearance work changes no stored data.** No migration, no access rule, no option value. When such work seems to need one, ask the owner. A task that is about the data itself, such as a new field or status, follows "Check the schema" in section 3.

Look: flat, light only, white page, navy for actions, orange only for work that waits.

## 2. Where each thing lives

Paths are relative to `apps/cms/src`.

| Thing                                                                  | Home                                                                                                        |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Name and help of a field, a collection or an option of ours            | its entity or its collection file                                                                           |
| Texts of the collections that the SDK adds                             | `shared/lib/_admin-sdk-copy.constants.ts`                                                                   |
| Payload's own words, replaced                                          | `shared/lib/_admin-translations.constants.ts`                                                               |
| Order, sections and tabs of a form; columns, search and tabs of a list | the entry of the screen in `shared/lib/_admin-view-*.constants.ts`                                          |
| Group in the menu                                                      | `shared/lib/_admin-navigation.constants.ts`; the daily lists in `shared/lib/daily-collections.constants.ts` |
| Cell or input chosen by the type of a field                            | `shared/lib/_admin-field-components.util.ts`                                                                |
| Colour of a status                                                     | `shared/lib/status-tones.constants.ts`                                                                      |
| Work that waits or is under way                                        | `admin/work-queues/queues.constants.ts`                                                                     |
| Cards of the start page and their layout                               | `admin/widgets/dashboard.config.ts`                                                                         |
| Numbers, amounts, dates and mobiles for staff                          | `shared/lib/staff-format.util.ts`; days in `shared/lib/tehran-day.util.ts`                                  |
| Raw colours and all sizes                                              | `admin/theme/tokens.css`                                                                                    |
| Panel of an order, a custom order, a return request                    | `admin/order-actions`, `admin/custom-orders`, `admin/order-returns`; shared parts in `shared/ui`            |
| Printed papers                                                         | `shared/ui/print-sheet.comp.tsx`; what stands on them beside the panel that prints them                     |
| Sections, variants and defaults of the home page                       | `packages/schema/src/modules/content/home-sections.constants.ts`; the editor in `admin/home-page`           |
| Customers who wait for a sold-out model                                | `admin/stock-alerts` (column and page of a model), `admin/widgets/awaited-variants.comp.tsx`                |
| The whole logo in the list of brands                                   | `admin/lists/logo-cell.comp.client.tsx`                                                                     |

One plugin, `shared/lib/admin-presentation-plugin.config.ts`, applies all of it. Its order 500 is chosen: after the SDK plugins (0), so their collections exist, and before the field and audit plugins of the preset (900 and 1000).

## 3. Recipes

Each recipe ends with the check that goes red when a step is missing. Run tests with `bun test` inside `apps/cms`.

### Check the schema

Every recipe below ends with this check. Run it in `apps/cms`:

```bash
pnpm payload migrate:create schema-check --skip-empty
```

- **You changed only what staff see** (order, columns, groups, texts, colours, cards): it must create no file. A file means that the change reached the database. Undo it and find the reason; the two usual ones are a `when` on a named group, and a collection that moved in the menu.
- **You changed what is stored** (a field, a status, a collection): it creates a file. Read it: it may hold the intended change only, and no renamed index. Then undo it and create the real migration as `docs/operations/V2-RELEASE.md` says under "Changing the schema after the baseline".

To undo the check, delete the `.ts` and `.json` files that it wrote and restore `apps/cms/src/migrations/index.ts`.

A menu group can rename an index because Postgres index names that collide get their `_1` in the order of the collections, and that order follows the menu groups.

### Add or rename a field

1. Write it in the entity in `packages/schema`, with a Persian label. Add help only when the label is not enough.
2. Place it in the `form` of the screen's entry. Entry kinds are the type `FormEntry` in `shared/lib/admin-form-view.util.ts`:
   - staff read or change it: a name, a row, a section or a tab;
   - only useful in a fault: `{ technical: [...] }`, which an employee does not see;
   - a panel or a job shows it elsewhere: `{ offForm: [...] }`;
   - nobody needs it in the panel, but it stays stored: `{ removed: [...] }`.
3. Generate the types: `pnpm --filter cms generate:types`. Check the schema: a new field needs a migration, a new label does not.

Red when wrong: the config stops with `field "…" is not placed`; `apps/cms/test/panel-texts.test.ts` for a missing, Latin or old word, and for a help sentence that stands on two screens.

Put `when` on a section, a row or a tab without a name. On a named group it would make the stored columns nullable.

For a wrong entry, report a Zod issue with a Persian sentence, as `packages/schema/src/modules/fields/semantic-fields.util.ts` does. A thrown `Error` reaches staff as a server error without a reason.

### Add a screen (collection or global)

1. Give it a group in `_admin-navigation.constants.ts`, or a place in `daily-collections.constants.ts`.
2. Add its entry to the matching `_admin-view-*.constants.ts` file. Those files join in `_admin-views.constants.ts`.
3. Check the schema. For a collection that is new, the migration holds its tables only. For one that exists and got another group, there is no file; if there is one, move the collection back or change its place inside the group.

Red when wrong: the schema check, and `apps/cms/test/panel-texts.test.ts` for a screen without texts of its own.

### Add a status

1. Add it in the entity with its Persian name.
2. Decide its colour in `status-tones.constants.ts`. Grey needs no line. Orange (`waiting`) means that staff can act now.
3. For orange, or for work in progress, add a row to `queues.constants.ts`. The menu, the start page and the list links follow from that row.
4. For an order or a return request, extend the `_next-step.util.ts` of its panel.
5. Check the schema: a new value needs a migration, a new colour or queue does not.

Red when wrong: `admin/work-queues/queues.constants.test.ts` («orange means a waiting queue and nothing else»), the test of the next step, and the type check of an exhaustive `match`.

### Add a card to the start page

1. Write `admin/widgets/<name>.comp.tsx` as a server component. It checks the role itself: anybody who is signed in may ask the server for a widget by its slug.
2. Read inside `loadWidget(slug, load)`. Only the read is protected, so put mapping and formatting that can fail inside `load` too.
3. Draw with `WidgetCard`, with a sentence for "empty" and one for "failed".
4. Register it and its place in `dashboard.config.ts`. The widths of a row add up to the full width.
5. Run `pnpm --filter cms generate:importmap`.

Red when wrong: `admin/widgets/dashboard-config.util.test.ts`.

### Read the database for the panel

- Through Payload, for a person: `panelRead`. It opens one read-only transaction with a time limit. Never nest it.
- Counts and sums over many rows: `readPostgres`. SQL knows no access rule, so check the role first. `count`, `sum` and timestamps arrive as strings.
- The limit of a panel read is 5 seconds, and 4.5 seconds in the database, so that the database ends first.

### Change a text

Change it at its home from section 2 and in the copy file. The words staff use for one thing are fixed; the forbidden old words stand in `apps/cms/test/panel-texts.test.ts`. For a text of an SDK package, an unknown path or a missing text stops the load.

### Change the look

1. Find the sheet in `admin/theme`: `frame`, `rail`, `controls`, `form`, `list`, `overlay` or `panel`. `app/(payload)/custom.css` holds only imports.
2. Use tokens. A new raw colour goes into `tokens.css` or nowhere. A name that also stands in the storefront has the same value there.
3. Use logical properties: the panel is right to left.
4. Look at the page as an employee and as an admin at 390, 768, 1024, 1280 and 1440 px, on a list, a form and a drawer.

Red when wrong: `pnpm check-design-tokens`; `apps/cms/test/theme-layers.test.ts`. No test sees an ugly page, so step 4 is part of the work.

### Add or change an action on an order or a return

1. The operation belongs to the CMS module and its contract. The panel only calls it.
2. The view decides which actions exist. Draw the main action only when `view.actions` holds it.
3. Run it with `run` of `useStaffPanel` (`shared/ui/staff-panel.hook.ts`), which allows one deed at a time. `panel.comp.tsx` loads and runs; the pure `_panel-view.comp.tsx` draws.
4. Give it a `conflict` sentence when another person may have been faster. Give it `onLost` when sending twice would do the deed twice: the form then closes and forgets its amount.

Red when wrong: the tests of the panels (`panel.comp.test.tsx`; for returns `_panel-view.comp.test.tsx`).

### Change a printed paper

An order has two papers: «چاپ فاکتور» and «چاپ برگه بسته‌بندی». A custom order has its workshop card.

1. Lay it out with `PrintSheet`, `PrintSection` and `PrintLine`. The sheet stands beside the page and is seen only on paper.
2. Read the order at the click, as `admin/order-actions/_print-order.comp.tsx` does, so a paper never shows older data. The amounts come from `orders.getStaffReceipt`; do not add them up in the panel.
3. The invoice works in every status and says so when the order is not paid or is closed. A cancelled or expired order has no packing slip. The packing slip shows no price.

Red when wrong: `shared/ui/print-sheet.comp.test.tsx`, `admin/order-actions/_print-order.comp.test.tsx`. No test sees the paper: look at the print preview.

### Change the home page editor

The home page is closed. Staff may order the sections, pick a ready-made variant, show or hide a section and change the banner photo. Everything else is code. Do not add a text, a colour or a free block: the owner decided this.

1. Change the list in `home-sections.constants.ts`. A new section needs a Persian name, its variants and its default; the storefront has to draw it (`apps/web/src/modules/landing`).
2. The rules stand at the fields (`modules/content/_home-page-rules.service.ts`), so a draft is refused too, with the sentence below its field.
3. The preview shows the last saved draft at the size of a phone or a computer, on the address in `SITE_URL`.

Red when wrong: `home-sections.service.test.ts` in `packages/schema`, `admin/home-page/section-list.comp.test.tsx`, and the type check of the storefront.

## 4. Traps

What Payload itself does unexpectedly stands in the skill `payload-support-panel`, in `references/payload-traps.md`. Read it before you touch a slot, a hook, the dashboard or a stylesheet, and after each Payload upgrade. This section holds only what our code does about it, and what is special here.

### Answers in our code

| Trap                                                                | Our answer                                                                                                          |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| A custom field ignores `admin.readOnly`                             | `attachFieldComponents` passes it on in `clientProps`. A component that is attached by hand must do the same        |
| A refused save shows only a toast                                   | `admin/fields/first-wrong-field.comp.client.tsx` stands in every form                                               |
| A list saves `sort` and `limit` from the URL for each person        | `admin/work-queues/list-url.util.ts` writes neither                                                                 |
| Next renders the not-found page beside each page                    | `admin/work-queues/count.service.ts` keys its cache by stage and user id                                            |
| The menu closes itself up to 1440 px                                | `admin/rail/_keep-open.comp.client.tsx` holds it open from 1025 px. No test guards this                             |
| The sentence of a collection prints on its documents too            | `admin/theme/frame.css` hides it there; a global keeps its own                                                      |
| The cell of a `ui` field is drawn on the form too                   | It returns `null` without `rowData`, as `admin/lists/refund-order-link.comp.tsx` does                               |
| Payload changes the array of widgets                                | `payload.config.ts` passes a copy                                                                                   |
| An open, older form sends old values back                           | The review form leaves out the three fields that a decision writes. Do this for each field that an operation writes |
| `next dev` and `next build` load styles in another order            | `admin/theme/layers.css` names the order first                                                                      |
| Calendar, select, code editor and toast have styles without a layer | Their rules stand in `admin/theme/unlayered.css`                                                                    |

### Persian and direction

- Codes, links and mobiles are left to right (class `ltr-field`). A title takes its direction from its text. A date with a time is right to left, although its digits are not.
- Numbers that staff paste from a messenger carry invisible direction marks. Search strips them.
- `searchWords` must give the same result when it runs on its own result, because the start page and the hook of the list both run it.
- Chromium accepts no Persian digits in a number input. The help text says so.

### Looking and building

- **Look at the panel in a production build**: launch entry `cms-admin`, port 3011. It builds first when a source is newer. `next dev` needs more memory than a machine with 8 GB has left.
- **`next build` ends with exit code 0 when the panel config does not load.** `pnpm --filter cms generate:importmap` and `bun test` stop. Run one of them before you trust a build.
- **Run a build and the tests one after the other** on such a machine.
- **An address has no page of its own.** Staff reach it in the drawer of its customer.

## 5. Decisions that look like mistakes

Leave these as they are, or ask the owner.

| What you see                                                                  | Why                                                                                   |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `/admin/forgot` shows a sentence and no form                                  | No email service exists; a form would promise a message                               |
| `customers.phone` looks locked by a CSS selector, not by `readOnly`           | Staff may create customers, and `readOnly` would lock the required phone of a new one |
| «اصلاح کد رهگیری» is missing on a pickup order                                | Staff must not see a button without a use                                             |
| An employee does not see the section «بازگشت وجه» of a payment                | Only admins may read refunds; an empty table would say that there is none             |
| The invoice that an employee prints shows the refunds that were paid          | It is the paper of the customer, who sees them too. It names no bank account          |
| Approving or closing a return moves no money and no stock                     | The shop pays by bank and counts what came back. The panel says so before each step   |
| Support reads a return request and has no buttons                             | Only an admin decides, because a decision can cost money                              |
| Only an admin deletes a brand, and only one without products                  | The database would empty the brand of every product without a word                    |
| A model that is in a cart cannot be deleted                                   | The customer would lose the item without a word. Its alerts are deleted with it       |
| A home page section without enough content is missing on the site             | An empty row looks broken. Its place in the editor stays                              |
| The faults on the start page are no links                                     | The list would show other numbers than the last 24 hours                              |
| «مشکلی دیده نشد.» is missing although no fault is listed                      | The SMS credit is 0 or was not read                                                   |
| No sorting by column up to 768 px                                             | Newest first, tabs and search cover the daily work                                    |
| The transfer date of a refund must lie between the day of the order and today | A wrong date would be stored for good. For a return it starts at the day it was asked |
| The panel refuses a reduction greater than the total                          | The server has no lower limit yet                                                     |
| Headings outside level 2 and 3 become level 3 when an article is saved        | The editor does the same after any edit; otherwise an old article cannot be published |
| Raw provider codes on payment and SMS records                                 | Admins only, open text of the SDK                                                     |

## 6. Open decisions of the owner

As reported to the owner on 2026-12-26. Check the code before you act on a line, and remove a line that is settled. None of these is a defect of the panel alone. Each needs an access rule, a behaviour change or a change of the build, so nobody builds it unasked.

**Money and orders**

- The server accepts a reduction that makes a total negative, and `addAdjustment` has no idempotency key.
- The largest number per cart line counts only when a guest cart is merged.
- The operation clients of the panel have no time limit.

**Access**

- Only `reviews.moderate` should write the decision on a review; today another client can write an old status back.
- An employee sees an empty mobile on the own account page and must type it. Likely repair: state the `create` access of `staff.username`.
- The scope `health:diagnostics` of a service account has no effect.

**Content**

- The copy of a published product is refused with a sentence about a new product. The copy of anything but an article keeps the old link with «-2».
- Copies of categories and hat models are active at once.
- Each later publication of an article replaces its date and its publisher.
- «افزودن» of an article stores an empty draft at once.
- No page shows how often a discount code was used.

**Build**

- No workflow runs `bun test`, and the image build does not run `generate:importmap` first (section 4, "Looking and building").
- The server bundle of the storefront holds about 78 kB of `payload`, through a lazy import in `@nexload-sdk/payload-fields`.

**Limits of Payload that staff may notice:** Latin digits in its counters and row names, a Latin comma in the search box, English texts in the API key dialog, long filter names, Gregorian dates in the list of versions, the column «ID» in the refund list, and the Tab key behind the open menu on a phone. A new form shows the sentence of a wrong field only after the first refused save.

Not looked at yet: Safari, Firefox, VoiceOver and a real phone.

## 7. Before you say it is done

1. `pnpm check-types`, `pnpm lint`, `pnpm check-design-tokens`, and `bun test` in `apps/cms`.
2. The schema check of section 3 gave the result that belongs to the kind of change.
3. The changed pages were opened as an employee and as an admin, at a phone and a desktop width, and a refused save was tried.
4. The numbered checks of the design («How we know it works») that touch the change were repeated.
