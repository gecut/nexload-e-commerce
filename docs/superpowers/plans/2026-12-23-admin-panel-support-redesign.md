# Admin panel for the support staff Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the look, the order and the texts of the admin panel (`apps/cms`), so that support staff without technical knowledge see what waits for them and which button to press.

**Architecture:** One presentation plugin reads one entry per screen (columns, sections, tabs) and applies it with Payload's official extension points. The start page is built on Payload's own dashboard widgets, with a layout by role. The look lives in small CSS files with one token file. No Payload view is replaced and no database column changes.

**Tech Stack:** Payload 3.94.2, Next 16, React 19, PostgreSQL, TypeScript, ts-pattern, zod 4, `@nexload-sdk/persian`, `@nexload-sdk/payload-fields`, Bun test runner with `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-23-admin-panel-support-redesign-design.md` ("the design"). All panel texts: `docs/superpowers/specs/2026-12-23-admin-panel-support-redesign-copy.md` ("the copy file"). Executors read both. The plan is written for a "yes" to B1–B8; the design says what a "no" changes.

## Global Constraints

- Work in the worktree and on the branch of Task 1, never in the shared checkout: other sessions use it. Base: `main` at `00d4596f`. Exception: Tasks 28 to 32 run in the SDK repository and name their own place.
- Never push, merge, publish, tag or deploy. Never touch a remote or deployed database, the existing local databases, the two stashes, or ports 3000–3003.
- 0 migration statements: `cd apps/cms && pnpm payload migrate:create schema-check --skip-empty` creates no file. No new stored field, option value or access rule; a `ui` field has no column and is allowed where a task names it.
- `apps/web` does not change. No `apps/* → apps/*` import. Payload and PostgreSQL only in `apps/cms`.
- Generated files (`importMap.js`, `payload-types.ts`) come only from `pnpm -C apps/cms generate:importmap` and `generate:types`.
- Light theme only. Page `#ffffff`, card `#f0f3f8`, fields white, no line and no shadow at rest, navy `#001b65`, orange `#f46622` only for work that waits. Hex values stand only in `tokens.css`.
- Persian texts come from the copy file, word for word. A text that is missing there is added to the copy file in the same commit.
- What staff read has Persian digits. What they copy or search (order number, phone, tracking code, SKU, postal code, card, link, discount code) is Latin and left to right.
- `match(...).exhaustive()` for every status, action and widget slug. No `console.*`: log through `currentCmsLogger`, after loading the `logger` skill.
- A read for a person uses `overrideAccess: false` with `user`, after a permission check. SQL knows no access rule, so an SQL read checks the role first.
- Skills before code: `nexload-way`, `payload`, `tdd`; also `ts-pattern`, `zod`, `persian`, `logger`, `payload-fields-*`, `payload-editor-presets`, `payload-schema-use`, `payload-preset`, `nexload-package`, `nexload-design` where a task touches their subject. The table in `AGENTS.md` §2 decides.
- A task that touches a screen gives that screen its final texts.
- One concern per commit, Conventional Commits, with the co-author trailer that the session's instructions name.
- Check in the panel means: launch entry `cms-admin`, port 3011, as employee **and** as admin, at the widths the task names.

## Review Focus

1. **An employee meets something only an admin may read** (the refund queue, or an admin widget asked for by its slug): the page opens, nothing of it shows, no query runs and nothing is logged as an error. Tests in Tasks 9 and 17.
2. **One widget's read fails** (database slow, a table locked): its card says so in one sentence, the other cards and the search still work, and the log has one line. Tests in Tasks 15 to 18.
3. **A payment around midnight:** money booked at 23:59 in Tehran counts for that day and money at 00:00 for the next, whatever the server's own time zone is. Test in Tasks 12 and 17.
4. **The first day of the shop:** no order, no payment, no SMS credit read, no stock limit saved. Every card shows a sentence or a zero, never «NaN», «undefined» or an empty box. Tests in Tasks 15 to 18.
5. **What people really type in the search box:** `۰۹۱۲ ۱۲۳ ۴۵۶۷` with spaces, `+98912…`, only spaces, or `%`. It finds the person or says that nothing was found; it never lists everybody. Test in Task 13.

---

## Phases at a glance

| Part                                               | Tasks | Result                                                                                                                                                                                    |
| -------------------------------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 1. Repairs and light theme                   | 1–5   | The panel works again before it changes its look: four lists that crash today open, percents are typed as percents, no wrong entry is saved in silence, and only the light theme is left. |
| Phase 2. Shell, menu and spacing                   | 6–11  | Every page has the same two edges, one flat grey card with white fields, and a menu that shows support what waits for them.                                                               |
| Phase 3. Start page, widgets and search            | 12–20 | After the login a person sees the waiting work, the oldest orders and the low stock, an admin also money and faults, and one search box finds a customer by name or mobile.               |
| Phase 4. Orders and custom orders                  | 21–27 | An order page says in one sentence what to do next and has one main button for it. The details stand in three tabs below.                                                                 |
| Field release. `@nexload-sdk/payload-fields` 4.3.0 | 28–32 | Four repairs in the package of the owner. This part runs in another repository, at any time before phase 5, in a session of its own, and it ends before publishing.                       |
| Phase 5. The other forms and lists                 | 33–39 | Every other screen gets its order: status tabs, readable cells, cards on a phone, forms by job, discounts for whole days, and one entry per screen.                                       |
| Phase 6. Titles and descriptions                   | 40–44 | Every word in the panel is plain Persian and has one home, a test guards it, and the whole branch is checked once more.                                                                   |

The order is 1 → 2 → 3 → 4 → 5 → 6. Each phase leaves a working panel and ends with a look at it together with the owner; the next one starts after that. The field release is independent of phases 1 to 4. If it is not published when phase 5 starts, Task 33 moves to the end of phase 5.

## Ledger: names that several tasks share

Tasks that say "ledger" mean this list. Do not rename anything here. Paths are under `apps/cms/src`. `User` and `Permissions` stand for `ServerProps["user"]` and `ServerProps["permissions"]` of `payload`; both can be missing.

```ts
// Task 9: shared/lib/staff-format.util.ts
formatStaffNumber(value: number): string;
formatToman(value: number): string;
formatStaffDateTime(value: Date | string): string;
formatStaffDate(value: Date | string): string;
formatAge(value: Date | string, now: Date): string;
// Task 9: shared/lib/status-tones.constants.ts
type StatusTone = "danger" | "neutral" | "success" | "waiting";
statusTone(collection: string, status: string): StatusTone;
// Task 9: admin/work-queues/queues.constants.ts, count.service.ts, list-url.util.ts
type QueueStage = "ongoing" | "waiting";
const workQueues: readonly WorkQueue[]; // the 12 rows of design §1.5, in that order
type QueueCount = { count: number | null; queue: WorkQueue }; // null: the count failed
countQueues(stage: QueueStage, payload: Payload, user: User, permissions: Permissions): Promise<QueueCount[]>;
type ListFilter = Record<string, Record<string, boolean | number | string>>;
listUrl(collection: CollectionSlug, filter?: ListFilter, search?: string): string;
// Task 13: shared/lib/list-search.util.ts
type SearchableCollection = "custom-orders" | "customers" | "inquiries" | "orders";
searchWords(text: string): string[];
searchWhere(collection: SearchableCollection, text: string): Where | null; // null: nothing to search
// Task 14: shared/lib/admin-view.util.ts and _admin-views.constants.ts
type ListView = { columns: string[]; hint?: string; search?: readonly string[]; tabs?: string[] }; // tabs: values of `status`
type AdminView = { form?: FormEntry[]; list: ListView }; // `form` comes with Task 27, FormEntry from admin-form-view.util.ts
applyListView(collection: CollectionConfig, list: ListView): CollectionConfig;
const adminViews: Record<string, AdminView>; // key: slug of the collection
// Task 15: admin/widgets/_load-widget.service.ts, widget-card.comp.tsx, dashboard.config.ts
type ShopWidgetSlug = "best-sellers" | "income" | "low-stock" | "oldest-orders" | "ongoing-work" | "system-health" | "waiting-work";
type WidgetResult<Data> = { data: Data; status: "ready" } | { status: "failed" };
loadWidget<Data>(slug: ShopWidgetSlug, load: () => Promise<Data>): Promise<WidgetResult<Data>>;
WidgetCard(props: { children?: ReactNode; empty?: string; failed?: boolean; help?: string; link?: { href: string; label: string }; title: string }): ReactNode;
const shopDashboard: DashboardConfig; // { widgets, defaultLayout }; Tasks 16 to 18 add to both
// Tasks 16 to 18: admin/widgets/_*.service.ts; `req` is the request of the widget, and nobody writes to it
readOldestOrders(req: PayloadRequest, limit = 5): Promise<{ buyer: string; collection: "custom-orders" | "orders"; createdAt: string; id: number; number: string; queueTitle: string }[]>;
readLowStock(req: PayloadRequest, limit = 5): Promise<{ rows: { id: number; product: string; stock: number; title: string }[]; threshold: number }>; // title: of the variant
readIncome(req: PayloadRequest, now = new Date()): Promise<{ days: 1 | 7 | 30; payments: number; received: number; returned: number }[]>;
readBestSellers(req: PayloadRequest, now = new Date(), limit = 5): Promise<{ product: string; quantity: number; title: string; variantId: string }[]>; // title: of the variant
readSystemHealth(req: PayloadRequest, now = new Date()): Promise<{ credit: number | null; creditReadAt: string | null; failedSms: number; smsEnabled: boolean; stuckPayments: number; unusualPayments: number }>;
// Task 19: admin/start-page/_find.service.ts
findEverywhere(payload: Payload, user: User, permissions: Permissions, text: string): Promise<{ collection: SearchableCollection; count: number | null }[]>;
// Task 23: next-step.types.ts
type NextStep<Action extends string> = { followUp?: string; mainAction: Action | null; sentence: string };
// Task 41: shared/lib/_admin-sdk-copy.constants.ts; the key of `fields` is the path of the field
type SdkFieldCopy = { description?: string; label?: string; options?: Record<string, string>; rows?: { plural: string; singular: string } };
type SdkEntityCopy = { description?: string; fields: Record<string, SdkFieldCopy>; labels: { plural: string; singular: string } };
```

---

## Phase 1. Repairs and light theme

_Tasks 1 to 5._ The panel works again before it changes its look: four lists that crash today open, percents are typed as percents, no wrong entry is saved in silence, and only the light theme is left.

### Task 1: Worktree, local panel, two test accounts

**Files:**

- Create in the worktree, never committed: `apps/{cms,api,web}/.env`, `apps/cms/.env.test`, `.superpowers/baseline.md`
- Modify: `.claude/launch.json` (new last entry), both spec files of 2026-12-23 and this plan (copied, see step 2)

**Interfaces:**

- Produces: worktree `<main checkout>/.worktrees/admin-panel-support` on branch `feat/admin-panel-support`; panel at `http://localhost:3011/admin` (entry `cms-admin`); databases `nexload_admin_panel` (panel) and `nexload_admin_panel_test` (`TEST_DATABASE_URL`); admin `+989120000000`, employee `+989120000001`.

- [x] **Step 1: Worktree** (superpowers:using-git-worktrees). The owner already chose a worktree. Use the git way, because the native tool picks its own base and branch name: `git worktree add .worktrees/admin-panel-support -b feat/admin-panel-support 00d4596f`, then enter that path. `.worktrees/` is already ignored. Check: `git rev-parse --short HEAD` prints `00d4596f`, `git branch --show-current` prints `feat/admin-panel-support`. From here on every command runs in the worktree. The main checkout is only read.
- [x] **Step 2: Current documents.** In the main checkout both spec files have changes that `00d4596f` does not hold (Part 3 with the widgets). Copy both spec files and this plan from the main checkout into the same paths. Do not copy `.enola/hooks.json`. Commit `docs(cms): bring the current panel design and plan into the branch`.
- [x] **Step 3: Env files, before any other command.** Copy `apps/cms/.env`, `apps/api/.env` and `apps/web/.env` with `cp`. Never print them; the cms file holds a key over several lines, so masking it line by line does not work. The copied `DATABASE_URL` points at a database that other sessions use. Rewrite it at once, in `apps/cms`:

```bash
node -e '
const fs = require("node:fs"); let text = fs.readFileSync(".env", "utf8");
const url = new URL(require("node:util").parseEnv(text).DATABASE_URL);
const to = (name) => { url.pathname = `/${name}`; return url.href; };
text = text.replace(/^TEST_DATABASE_URL=.*\n?/m, "").replace(/^DATABASE_URL=.*$/m, () => `DATABASE_URL=${to("nexload_admin_panel")}`);
fs.writeFileSync(".env", `${text.trimEnd()}\nTEST_DATABASE_URL=${to("nexload_admin_panel_test")}\n`);
// bun test reads .env.test over .env; without it the integration harness refuses to start
fs.writeFileSync(".env.test", `DATABASE_URL=${to("nexload_admin_panel_test")}\n`);'
node -p 'const e = require("node:util").parseEnv(require("node:fs").readFileSync(".env", "utf8")); [e.DATABASE_URL, e.TEST_DATABASE_URL].map((u) => new URL(u).host + new URL(u).pathname).join("\n")'
```

Expected: exactly `localhost:5432/nexload_admin_panel` and `localhost:5432/nexload_admin_panel_test`. With any other output, stop.

- [x] **Step 4: Databases.** Take the user name out of `DATABASE_URL` into a shell variable `owner` without printing it, then `createdb -h localhost -O "$owner" nexload_admin_panel` and the same for `nexload_admin_panel_test`. If a name exists already, stop and ask; never drop or reuse a database, and never run `db:reset`.
- [x] **Step 5: Install, migrate, seed.** `pnpm install --frozen-lockfile`, `pnpm -C apps/cms migrate`, `pnpm -C apps/cms seed`. The seed does not migrate by itself. Expected last line: "Complete KolahatBox CMS seed finished successfully." The test database needs nothing: `test/integration.ts` migrates it.
  - The seed makes one admin and three employees. All share the password of `scripts/seed/principals.ts:59` (`CMS_SEED_ADMIN_PASSWORD` is not set). No extra script is needed.
  - It makes four orders (`pending-payment`, `processing`, `delivered`, `cancelled`), one refund that is already `paid`, one approved and one pending review, three inquiries (one per status) and four discounts.
  - It makes **no** `paid` or `shipped` order, no custom order, no pending refund and no payment settlement. A later task that needs one creates it with `apps/cms/test/commerce-fixtures.ts` (`createFixtureOrder`, `createFixtureCustomOrder`, `createFixturePaidPayment`).
- [x] **Step 6: Baseline, before the first change of a source file.** Run every command of check 1 of the design, `bun test` in `apps/cms`, `packages/schema`, `packages/contracts` and `apps/api`, and `cd apps/cms && pnpm payload migrate:create schema-check --skip-empty`. Write command, exit code, number of tests and each failure into `.superpowers/baseline.md`. Repair nothing here: a later task must not add a failure to this list. Expected for the last command: no new file in `src/migrations`.
- [x] **Step 7: Launch entry.** The `dev` script pins `--port 3001`, so the entry calls Next directly:

```json
{
  "name": "cms-admin",
  "runtimeExecutable": "sh",
  "runtimeArgs": [
    "-c",
    "cd apps/cms && { [ -f .next/BUILD_ID ] && [ -z \"$(find src package.json ../../packages -newer .next/BUILD_ID -type f -not -path '*/node_modules/*' -not -path '*/dist/*' | head -1)\" ] || nice -n 10 pnpm build; } && NODE_ENV=production NODE_OPTIONS=--max-old-space-size=768 exec nice -n 10 ./node_modules/.bin/next start --port 3011"
  ],
  "port": 3011
}
```

Learned while building: `next dev` ends with "heap out of memory" at 1.5 GB, so the entry builds when a source is newer than the last build (two to three minutes) and then runs `next start`. A production start refuses short secrets, so the git-ignored `apps/cms/.env.production.local` holds five random ones (`CUSTOMER_ASSERTION_SECRET`, `PAYLOAD_SECRET`, `PAYMENT_SERVICE_TOKEN`, `SMS_SERVICE_TOKEN`, `WEB_REVALIDATION_SECRET`). `preview_start` read the `launch.json` of the main checkout, so the fallback below is the way: `.superpowers/base/panel.sh` runs the command of the entry.

To prove: `preview_start` with `cms-admin` reads the `launch.json` of the worktree (the page then comes from the worktree: `lsof -a -p <pid> -d cwd`). Fallback: run the same command as a background command in the worktree and open the URL in the Browser pane.

- [x] **Step 8: Both accounts log in** at `/admin/login`, one after the other. The menu of the employee has no «کاربران و دسترسی» entry for service accounts; add to the baseline what each of the two sees.
- [x] **Step 9: Commit** `chore(cms): add the cms-admin launch entry`

### Task 2: One field walker, Jalali dates in every list, explicit timestamps

**Files:**

- Create: `apps/cms/src/shared/lib/_map-fields.util.ts`, `apps/cms/src/shared/lib/_admin-field-components.util.ts`
- Modify: `apps/cms/src/shared/lib/admin-localization.util.ts:139-177` and `rich-text-editor.util.ts:25-73` (both recursions go, both use `mapFields`), `admin-presentation-plugin.config.ts:24-36`, `apps/cms/src/payload.config.ts` (`admin.dateFormat`), `apps/cms/src/app/(payload)/custom.css:1463`
- Test: `_map-fields.util.test.ts`, `_admin-field-components.util.test.ts` beside them; `payload-config.util.test.ts`

**Interfaces:**

- Produces: `mapFields(fields: Field[], visit: (field: Field, path: string) => Field, parentPath?: string): Field[]`; `attachFieldComponents(fields: Field[]): Field[]`; `withExplicitTimestamps(collection: CollectionConfig): CollectionConfig`

- [x] **Step 1: Write the failing test** `_map-fields.util.test.ts`. Fields: text `title`; a row with text `a`; group `tax` with number `rate`; array `rows` with text `b`; tabs with an unnamed tab (text `c`) and a tab named `meta` (text `d`).
  - "visits a container before its children, with dotted paths": the paths in order are `["title", "", "a", "tax", "tax.rate", "rows", "rows.b", "", "c", "meta.d"]`. A container without a name gets the path of its parent and adds nothing; a named tab adds its name.
  - "walks the children of the field that visit returned": a visitor that replaces the children of `tax` sees the new child.
  - "does not change its input": the input is `deepEqual` to a `structuredClone` made before.
  - No collection or global has a `blocks` field (checked), so blocks are not walked.
- [x] **Step 2: Write the failing test** `_admin-field-components.util.test.ts`, with `display = { dateStyle: "medium", digits: "persian", timeStyle: "short", timeZone: "Asia/Tehran" }`. (`medium` prints «۲ دی ۱۴۰۵، ۱۴:۳۰»; `long` adds the weekday.)
  - "a date gets the Jalali field and cell": for `{ name: "paidAt", type: "date", admin: { readOnly: true, date: { pickerAppearance: "dayAndTime" } } }`, `admin.components.Field` equals `{ path: "@nexload-sdk/payload-fields/admin/jalali-date-field#JalaliDateFieldComponent", clientProps: { appearance: "dayAndTime", display, readOnly: true, timeZone: "Asia/Tehran" } }` (`readOnly` only when `admin.readOnly` is true, because Payload gives a custom field `readOnly` from the form and the permissions only), `Cell` equals `{ path: "@nexload-sdk/payload-fields/admin/jalali-date-cell#JalaliDateCell", clientProps: { display, field: { name: "paidAt", type: "text", admin: {} } } }`, `readOnly` stays `true`, `disableListFilter` is `true` (§5.1, item 6).
  - "appearance": a date without `pickerAppearance` gets `"dayOnly"`; the four SDK values stay, so typing does not change.
  - "an SDK component is replaced": a date that already has the SDK Field and Cell with a `display` without time (as all shop dates have today) gets exactly the two objects above.
  - "a date that means a whole day shows no time": `updatedOn`, `transferredAt`, `startsAt` and `endsAt` have a `display` without `timeStyle`, in field and cell. (The last two exist only in `discounts`; Task 37 makes them whole days.)
  - "other fields and nested dates": a text field comes back `deepEqual`; a date inside a group is attached.
  - "timestamps": a collection without them gets `updatedAt`, then `createdAt`, as its last two fields: `type: "date"`, `index: true`, `admin: { disableBulkEdit: true, hidden: true, readOnly: true }` (a form that places `createdAt` later must not let anybody type it), and Payload's labels `({ t }) => t("general:updatedAt")` / `t("general:createdAt")`. One that declares either name, or has `timestamps: false`, comes back unchanged.
- [x] **Step 3: Extend** `payload-config.util.test.ts`: "every date of the shop has the Jalali cell". Walk the loaded config: every `date` field of every collection and global has the cell path above, with `field.type` `"text"`. Skipped, because Payload adds them after the plugins: collections and globals named `payload-*`, `updatedAt` and `createdAt` of every global (hidden, never shown), and `resetPasswordExpiration`, `resetPasswordRequestedAt`, `lockUntil`, `sessions.*` of `staff`.
- [x] **Step 4:** Run `cd apps/cms && bun test src/shared/lib`. Expected: FAIL with "Cannot find module './_map-fields.util'".
- [x] **Step 5: Implement.** In the plugin, `presentCollection` runs `localizeCollection`, then `withExplicitTimestamps`, then `attachFieldComponents` on `fields`; `presentGlobal` runs `localizeGlobal`, then `attachFieldComponents`. Set `admin.dateFormat: "d MMMM yyyy، HH:mm"` (§5.1, item 7). The SDK field always shows its calendar, and now the read-only dates of the payment and SMS forms use it too, so add to `custom.css`: `.jalali-date-field:has(> input[readonly]) .rdp-root { display: none; }`. Task 6 carries this rule over; it goes with Task 33.
- [x] **Step 6:** Run `cd apps/cms && bun test src/shared/lib`. Expected: PASS. Then `pnpm -C apps/cms generate:importmap`, `pnpm -C apps/cms generate:types` and `migrate:create schema-check --skip-empty`. Expected: no change in `importMap.js`, no migration file, and at most a new line order in `payload-types.ts` (the sorted lines of the old and the new file are equal).
- [x] **Step 7: Running panel**, 1280 px, as employee. To prove: `/admin/collections/customers`, `discounts`, `articles` and `notifications` open without an error (all four crash today). `createdAt` in the customers list reads like «۲ دی ۱۴۰۵، ۱۴:۳۰», an empty `readAt` in notifications reads «—». «شروع اعتبار» of a discount still takes a typed `۱۴۰۵/۱۰/۰۲`. As admin, the read-only `credit.readAt` in `/admin/globals/sms-settings` shows no calendar (the seed has no payment attempt and no SMS to look at). Fallback for a list that still crashes: a local cell in `admin/lists` that prints `formatJalaliDate(cellData, display) ?? "—"` without Payload's `DefaultCell`.
- [x] **Step 8: Commit** `fix(cms): show every date in Jalali and stop the crash of four lists`

### Task 3: Percent field, and an unreadable entry is refused

**Files:**

- Create: `apps/cms/src/admin/fields/percent-entry.util.ts`, `apps/cms/src/admin/fields/percent-field.comp.client.tsx`
- Delete: `apps/cms/src/admin/percentage-discount-field.comp.tsx`
- Modify: `_admin-field-components.util.ts`; `packages/schema/src/modules/`: `catalog/product-variant.entity.ts:16-19`, `custom-orders/settings.entity.ts:39-47,63-68,76-81`, `content/store-settings.entity.ts:114-117`, `orders/order.entity.ts:162`, `custom-orders/custom-order.entity.ts:102,124`; `apps/cms/src/modules/custom-orders/settings.global.ts:15`, `apps/cms/src/shared/lib/admin-localization.util.ts:70,77`; `custom.css`; `docs/architecture/NEXLOAD-SDK-ADOPTION.md:37` and `PROJECT-KNOWLEDGE-BASE.md:44` (they name the deleted file; name `percent-entry.util.ts`)
- Test: `apps/cms/src/admin/fields/percent-entry.util.test.ts`, `_admin-field-components.util.test.ts`

**Interfaces:**

- Consumes: `attachFieldComponents` (Task 2)
- Produces: `UNREADABLE_PERCENT: string` (value `"مقدار نامعتبر"`), `percentToBasisPoints(text: string): number | null | typeof UNREADABLE_PERCENT`, `basisPointsToPercentText(value: number | null | undefined): string`, `percentRangeText(minimum: number, maximum: number): string` (both in basis points), component `PercentField`

- [x] **Step 1: Write the failing test** `percent-entry.util.test.ts`:
  - `percentToBasisPoints`: `"15"`, `"۱۵"`, `"15%"`, `"۱۵٪"`, `" 15 % "` → `1500`; `"1.05"`, `"۱٫۰۵"` → `105`; `"0"` → `0`; `"101"` → `10100` (readable; the limit of the field refuses it); `""`, `"  "` → `null`; `"abc"`, `"15."`, `"1.055"`, `"-5"`, `"15 درصد"` → `UNREADABLE_PERCENT`. One percent sign at the end is allowed, at most two decimals, no minus.
  - `basisPointsToPercentText`: `1500` → `"۱۵"`, `105` → `"۱٫۰۵"`, `0` → `"۰"`, `null` and `undefined` → `""`.
  - `percentRangeText(1, 10_000)` → `"عددی بین ۰٫۰۱ تا ۱۰۰ وارد کنید."`; `percentRangeText(0, 10_000)` starts with `"عددی بین ۰ تا"`.
  - `UNREADABLE_PERCENT` has no digit: `Number.isNaN(Number.parseFloat(UNREADABLE_PERCENT))`.
- [x] **Step 2: Extend** `_admin-field-components.util.test.ts`: a number field named `basisPoints` and one named `rateBasisPoints` in a group get `admin.components.Field === "@/admin/fields/percent-field.comp.client#PercentField"`, `disableListColumn: true`, `disableListFilter: true`; a number named `price` comes back unchanged. The rule is: type `number` and a name that ends in `asisPoints`.
- [x] **Step 3:** Run `cd apps/cms && bun test src/admin/fields src/shared/lib/_admin-field-components.util.test.ts`. Expected: FAIL with "Cannot find module".
- [x] **Step 4: Implement** the functions with `toEnglishDigits` and `formatNumber` of `@nexload-sdk/persian/digits` (`toEnglishDigits` does not change `٫`), and `PercentField(props: NumberFieldClientProps)`:
  - Root `className="field-type text percent-field"`; `FieldLabel`, `FieldError`, one `<input inputMode="decimal" type="text">`, the sign `٪` with `aria-hidden`, `FieldDescription`. Help: `field.admin.description`, otherwise the first row of copy file, §درصد; none when read-only. No placeholder.
  - The typed text lives in a local draft `{ text, value }`, as in the SDK's date field: show `draft.text` while `draft.value` equals the form value, otherwise `basisPointsToPercentText`. This keeps `1.0` on the way to `1.05`, and keeps `abc` after a refused save. On blur the draft of a readable entry goes.
  - `onChange` sends the result of `percentToBasisPoints` to `setValue`, the sentinel included. Never send `NaN`: JSON turns it into `null` and clears the field in silence.
  - The entry is bad when it is the sentinel or outside `field.min`/`field.max`. Then the message is `percentRangeText`, shown after blur or a refused save. Never print the server's sentence for a number, because it counts in basis points. Only for an empty field show the server's message.
- [x] **Step 5: Texts that become false.** Remove both component paths from the entities. Give the ten percent fields the label and help of the copy file: `product-variants`, `store-settings`, `custom-order-settings`, `orders`, `custom-orders`. `order-items` and `discounts` have a true label already, but the shared help for `basisPoints` and `discountBasisPoints` in `fieldDescriptions` speaks of the stored scale and would win over the default help: delete these two keys here. The sentence at `settings.global.ts:15` comes from copy file, §۱۰, row «قواعد سفارش اختصاصی، پله‌ها». After this step `rg -n 'صدم|واحد پایه' apps/cms/src packages/schema/src` finds nothing outside generated files. In `custom.css`, place `٪` at the inline end inside the box; Task 6 carries this rule over.
- [x] **Step 6:** Run the command of step 3, then `cd packages/schema && bun test`. Expected: PASS. `rg "percentage-discount" apps packages docs/architecture` finds nothing after `generate:importmap`. `generate:types` changes only comment lines (the help texts stand there); commit the file. `migrate:create schema-check --skip-empty` creates no file.
- [x] **Step 7: One real save proves the way** (§5.1, check 13 for percent). 1280 px, employee, discount `welcome10` (10 percent), field «درصد تخفیف»:
  1. Type `abc` and save. Expected: `PATCH /api/discounts/<id>` answers 400; its body names `basisPoints`; the range sentence stands at the field; the box still shows `abc`; after a reload it shows «۱۰».
  2. `0` and `101` are refused in the same way. `1.05` is saved: `GET /api/discounts/<id>` has `basisPoints: 105`. Then save `15%`: `1500`. Put 10 back.
  3. As admin, in `store-settings`, the tax rate `0` is saved.

  Why it should hold (read in source): Payload turns the text into `NaN` with `parseFloat`, and the canonical hook of the SDK refuses `NaN` before the collection hook `validateDiscount` runs. Payload's own validator lets `NaN` pass on an optional field, so this hook is the only guard. Fallback if step 1 saves anything: `attachFieldComponents` puts a `beforeValidate` hook first on each percent field, which throws a `ValidationError` with `percentRangeText` when the value is `NaN`.

- [x] **Step 8: Commit** `feat(cms): type percents as percents and refuse unreadable ones`

### Task 4: Light only, no API tab, no help text by bare field name

**Files:**

- Modify: `apps/cms/src/payload.config.ts` (`admin`), `admin-presentation-plugin.config.ts`, `admin-localization.util.ts:67-106,150`, `apps/cms/src/app/(payload)/custom.css:121-178` (the only `[data-theme="dark"]` block; delete it)
- Test: `payload-config.util.test.ts`, `admin-localization.util.test.ts`

- [x] **Step 1: Write the failing tests.** In `payload-config.util.test.ts`:
  - "the panel is light only": `config.admin.theme === "light"`.
  - "no screen has an API tab": `admin.hideAPIURL === true` for every collection and global whose slug does not start with `payload-`.
  - "the edit tab shows only beside the versions tab": take `admin.components.views.edit.default.tab.condition`. For `orders` it returns `false`. For `articles` it returns `true` with `permissions.collections.articles.readVersions` and `false` without. For the global `store-settings` it returns `false`.

  In `admin-localization.util.test.ts`: the last assertion (`handle`) now expects `undefined`; the field gets its own text with the other shop texts in Task 40. New test "a bare field name brings no help text": `localizeCollection({ slug: "x", fields: [{ name: "status", type: "text", admin: {} }] })` leaves `admin.description` undefined, and a field with its own Persian description keeps it.

- [x] **Step 2:** Run `cd apps/cms && bun test src/shared/lib`. Expected: FAIL, first with `'all' !== 'light'`.
- [x] **Step 3: Implement.** `admin.theme: "light"`. The plugin sets `hideAPIURL` and the tab condition for collections and globals and keeps other `admin.components`. The condition repeats Payload's own rule for the versions tab: `versions` is on, and the person may read versions. Delete `fieldDescriptions` and its use. `adminFieldDescriptionOverrides`, `entityDescriptions`, `globalDescriptions` and the three label maps stay until Task 41.
- [x] **Step 4:** Run `cd apps/cms && bun test src/shared/lib`. Expected: PASS. Then `pnpm -C apps/cms generate:types`: only comment lines go, because the deleted help texts stand there; commit the file.
- [x] **Step 5: Running panel**, 1280 px (proves check 7). Emulate the dark system scheme, set the cookie `payload-theme=dark`, reload: `document.documentElement.dataset.theme` is `light`, the body is not dark, `/admin/account` has no theme switch. An order has no element `.doc-tabs .doc-tab`; an article has two. `/admin/collections/orders/<id>/api` shows the not-found page. To prove: the empty tab bar leaves no gap in the header (`.doc-tabs` has height 0). Fallback: hide `.doc-tabs:not(:has(.doc-tab))` in `custom.css`; Task 7 carries it over.
- [x] **Step 6: Commit** `feat(cms): keep the panel light and drop the API tab and generic help texts`

### Task 5: Persian validation messages that name the field

**Files:**

- Create: `apps/cms/src/shared/lib/_validation-messages.util.ts`, `apps/cms/src/shared/lib/validation-messages.config.ts`
- Modify: `apps/cms/src/payload.config.ts` (one call before `buildConfig`), `apps/cms/src/shared/lib/index.ts`, `admin-presentation-plugin.config.ts`
- Test: `apps/cms/src/shared/lib/_validation-messages.util.test.ts`, `payload-config.util.test.ts`

**Interfaces:**

- Consumes: `mapFields` (Task 2)
- Produces, in `_validation-messages.util.ts`: `UNNAMED_FIELD = "«این بخش»"`; `persianIssueMessage(issue: z.core.$ZodRawIssue): string | undefined`; `nameInvalidFields(fields: Field[]): Field[]`. In `validation-messages.config.ts`: `configurePersianValidation(): void`

Zod does not know the label of a field, and the SDK hook throws its `ValidationError` without label and translator. So staff read "The following field is invalid: basisPoints" today. The work has two halves: the Zod map writes the sentence with `UNNAMED_FIELD`, which also reads well alone, and a wrapper around the field hooks puts the label in.

- [x] **Step 1: Write the failing test** `_validation-messages.util.test.ts`. Run real Zod schemas with `safeParse(value, { error: persianIssueMessage })`. One case for each of the 13 rows of copy file, §پیام‌های اشتباه در پر کردن فرم, with «این بخش» as the name and Persian digits, for example `z.number()` with `NaN` → `"«این بخش» باید عدد باشد؛ مثلاً ۱۲."`, `z.number().max(10_000)` with `10_100` → `"«این بخش» باید ۱۰٬۰۰۰ یا کمتر باشد."`. These choices are not in the table:
  - Any `invalid_type` whose input is `undefined` or `null`, and a text with minimum 1 that is empty, get the sentence of «خالی مانده».
  - `datetime` and `date` get «تاریخ اشتباه»; `email` and `url` their own rows; every other `invalid_format` gets «شکل اشتباه».
  - An exclusive bound, an array that is too long and every other code return `undefined`, so Zod's Persian locale answers.
- [x] **Step 2: Extend** `payload-config.util.test.ts`: "a refused field is named in Persian". Call the `beforeValidate` hooks of `basisPoints` in `discounts` with `NaN`, `path: ["basisPoints"]` and a `req` whose `t` returns Payload's Persian text. The `ValidationError` has the message `"فیلد زیر نامعتبر است: درصد تخفیف"`, and `data.errors[0]` has `path: "basisPoints"`, `label: "درصد تخفیف"` and `message: "«درصد تخفیف» باید عدد باشد؛ مثلاً ۱۲."`. A schema with its own message keeps it: `trackingCode` of `orders` with `"کدرهگیری"` still says «فقط حروف و ارقام لاتین مجاز است.» With `"کد"` two rules fail; the result has one error for the path, the first (too short), and the toast names the field once.
- [x] **Step 3:** Run `cd apps/cms && bun test src/shared/lib`. Expected: FAIL with "Cannot find module './_validation-messages.util'".
- [x] **Step 4: Implement.** `configurePersianValidation` calls `z.config({ ...fa(), customError: persianIssueMessage })` with `fa` from `zod/locales`; `customError` comes before the locale, and a schema's own message comes before both. `nameInvalidFields` uses `mapFields` and wraps each function in `hooks.beforeValidate`. It catches only a `ValidationError`, replaces `UNNAMED_FIELD` in each message with «label», and throws `new ValidationError({ errors, req }, req.t)` with `label` in each error. A label can be a text, an object with `fa`, or a function of `{ i18n, t }`; without a label the sentence stays as it is. It keeps only the first error of each path. Every other error passes unchanged. In the plugin it runs right after the texts, for collections and globals.
- [x] **Step 5:** Run `cd apps/cms && bun test`. Expected: PASS, with no failure that `.superpowers/baseline.md` does not list. The Zod setting is global in the process, so a test elsewhere that pins an English Zod message or the English toast line would show here (none found by search).
- [x] **Step 6: Running panel**, 1280 px, employee, discount `welcome10`: type `0` in «سقف مصرف کل» (`usageLimit`) and save, then clear the code and save. An empty text passes the Zod hook, so Payload's own Persian sentence for a required field answers the second save. Expected each time: status 400, a toast that starts with «فیلد زیر نامعتبر است:» and ends with the visible label of the field, the sentence at the field, and no English word. At 1024 px and below the sentence at the field stays hidden until Task 8; the toast shows. Bulk edit in a list shows Payload's own count sentence without the name of the field, because its form reads only the top message of the answer; the new text of that sentence stands in the copy file (`error:unableToUpdateCount`) and comes with Task 42.
- [x] **Step 7: Commit** `feat(cms): name the field in Persian validation messages`
- [x] **Step 8: Added by the review of this task.** `iranianMobileField` and `postalCodeField` threw a plain `Error` inside a Zod transform, so a wrong mobile number or postal code answered 500 "Something went wrong.". Both schemas report an issue with their sentence now; `normalizeIranianMobile` and `normalizePostalCode` still throw for login and OTP. An address opens in the drawer of `/admin/collections/customers/<id>`, because its own page is hidden (404). Commit `fix(schema): refuse a wrong mobile number or postal code beside its field`

---

## Phase 2. Shell, menu and spacing

_Tasks 6 to 11._ Every page has the same two edges, one flat grey card with white fields, and a menu that shows support what waits for them.

### Task 6: Tokens, stylesheet files, token check

**Files:**

- Create in `apps/cms/src/admin/theme/`: `tokens.css`, `base.css`, `frame.css`, `rail.css`, `controls.css`, `form.css`, `list.css`, `overlay.css`, `panel.css`, `unlayered.css`
- Modify: `apps/cms/src/app/(payload)/custom.css` (every line goes, only imports stay), `apps/cms/src/admin/brand/_mark.comp.tsx:21`, `scripts/check-design-tokens.mjs:10-14,200-208,295-317`, `docs/design/DESIGN-SYSTEM.md:309`
- Test: `scripts/check-design-tokens.test.mjs`

**Interfaces:**

- Produces: the ten files, all in the layer `payload` except `unlayered.css`; the custom properties of step 4; `scanAdminTheme(path: string, source: string): { line: number; rule: "important" | "physical-direction" | "raw-colour"; text: string }[]`; `compareSharedTokens(storefrontCss: string, adminCss: string): string[]` (one message per difference)

- [x] **Step 1: Prove the layer first.** Create `tokens.css` with only `:root { --theme-bg: #ffffff; }` and put `@import "../../admin/theme/tokens.css" layer(payload);` in the first line of `custom.css`. Run `pnpm --filter cms build`, then `grep -l "@layer payload{" apps/cms/.next/static/css/*.css`. Expected: one file, and it holds the rule inside the layer. (Seen with the repository's PostCSS plugin alone; a full build was not run.) Fallback: plain imports, and each file wraps its own rules in `@layer payload { … }`.
- [x] **Step 2: Write the failing tests** in `check-design-tokens.test.mjs`:
  - `scanAdminTheme("apps/cms/src/admin/theme/list.css", …)`: `color: #fff`, `rgb(0 0 0)`, `hsl(…)`, `lab(…)` and `oklch(…)` each give `raw-colour`; `margin-left: 1px` and `left: 0` give `physical-direction`; `!important` gives `important`. The comment `/* focus ring, border, shadow */`, `color-mix(in srgb, var(--danger) 10%, var(--background))` and `margin-inline-start: 1px` give nothing. In `tokens.css` a hex value gives nothing.
  - `compareSharedTokens`: `--accent: var(--brand); --brand: lab(13 18 -46.96)` equals `#001b65`; `oklch(68% 0.19 42)` equals `#f46622`; `oklch(50% 0.16 40)` equals `#aa3700`; `.875rem` equals `14px`; `--muted: #596477` against `#596478` gives one message that names `--muted` and both values; a name that stands in only one file gives nothing.
- [x] **Step 3:** Run `bun test scripts/check-design-tokens.test.mjs`. Expected: FAIL, `scanAdminTheme` is not exported.
- [x] **Step 4: Write `tokens.css`** with the values of design §1.4, in px, on `:root`.
  - Names of `globals.css`: `--background`, `--field-background`, `--overlay`, `--surface-secondary` (card), `--surface-tertiary` (hover), `--foreground`, `--muted`, `--field-placeholder`, `--field-border` (`#8490a2`), `--border` (`#dce3ec`), `--accent`, `--focus`, `--event`, `--event-soft-foreground`, `--danger`, `--success-soft-foreground`, `--warning-soft-foreground`, `--radius-soft-sm|control|soft|card|surface`, `--spacing-control-sm|control|control-lg`, `--text-label|caption|body|section-title|page-title` with their `--font-weight`, `--duration-fast|base|slow`, `--ease-standard`.
  - New names: `--rail`, `--rail-text`, `--rail-group-title`, `--page-edge`, `--card-pad`, `--page-max`, `--nav-width`, `--space-4|8|12|16|24|32|48`, `--shadow-overlay`. Up to 768 px `--nav-width` is `100vw`: Payload uses the same name for the full-screen rail of the phone.
  - Payload's own names point at these: `--theme-bg`, `--theme-input-bg` → `--background`; `--theme-text` → `--foreground`; `--theme-border-color` → `--border`. `--theme-elevation-0` → `--background`, `50` → `--surface-secondary`, `100` → `--surface-tertiary`, `150`–`250` → `--border`, `300`–`350` → `--field-border`, `400`–`550` → `--muted`, `600`–`1000` → `--foreground`. For `error`, `success`, `warning`: `50`–`250` a 10 % `color-mix` with `--background`, `300`–`950` the text colour. `--style-radius-s|m|l` 8, 10, 14; `--accessibility-outline: 2px solid var(--focus)`; `--font-body` starts with `var(--font-sans)` (`layout.tsx`).
- [x] **Step 5: Write `base.css` and move what must survive.** `base.css`: `html { font-size: 13px }` at every width, body type 15/400, one focus ring, `prefers-reduced-motion`. From the old `custom.css` only these rules move, with tokens in place of `--kb-*`: the Jalali calendar (`.jalali-date-field .rdp-*`, lines 1438–1523; the package imports `react-day-picker/style.css`, which has no layer and beats every layer) → `unlayered.css`; the input of the date field, the rule of Task 2 for read-only dates and the `٪` rule of Task 3 → `controls.css`; Latin file names (1325–1332) and thumbnails (1312–1323) → `form.css`; `.admin-brand*`, `.admin-login-header*` (1367–1436) → `frame.css`. `_mark.comp.tsx` uses `var(--event)`. The other files start empty. `custom.css` imports nine files with `layer(payload)` and then `unlayered.css` without a layer.
- [x] **Step 6: Change the script.** `main()` also reads `apps/cms/src/admin/theme/*.css`. It runs `scanAdminTheme` on them, never the Tailwind class rules (they flag the bare words "ring" and "border" in a comment), and `compareSharedTokens` on `globals.css` and `tokens.css`. The first declaration of a name counts, one `var()` hop is followed, `rem` is × 16, colours become sRGB hex. The allowlist never gets an entry for this folder: every finding fails. Add this scope as one sentence to `DESIGN-SYSTEM.md:309`. CI already runs the script through `pnpm lint` (`apps/web`, `lint:tokens`).
- [x] **Step 7:** Run `bun test scripts/check-design-tokens.test.mjs` and `pnpm check-design-tokens`. Expected: PASS; "Design tokens match the allowlist."
- [x] **Step 8: Check in the panel**, `/admin/collections/orders`, employee, 390, 1024 and 1440 px: `getComputedStyle(document.documentElement).fontSize` is `13px`, the body is `rgb(255, 255, 255)`, `--theme-elevation-50` is `#f0f3f8`, the font is Vazirmatn. The panel looks plain until Task 8, and every page works.
- [x] **Step 9: Commit** `feat(cms): replace the admin stylesheet with tokens and small layered files`

### Task 7: Frame, page edges, header, end of the form card

**Files:**

- Modify: `apps/cms/src/admin/theme/frame.css`, `form.css` (only the card box and the side card), `unlayered.css`

**Interfaces:**

- Consumes: `--page-edge`, `--card-pad`, `--page-max`, `--nav-width` (Task 6)
- Produces: one page edge for every later part. No other file sets a page gutter.

- [x] **Step 1: Page edge.** `.template-default__wrap`: `padding-inline: max(var(--page-edge), calc((100% - var(--page-max)) / 2))`; `.drawer__content-children`: `padding-inline: var(--page-edge)`. Both set `--gutter-h: 0px`. The unit is needed: Payload uses the variable in `calc(100% + var(--gutter-h) * 2)`, and a bare `0` makes such a rule invalid.
- [x] **Step 2: Repair what lived from the gutter**, each with its own token: `.collapsible__content` up to 768 px gets no inner edge of its own and `.group-field--gutter` gets `--space-16` (corrected while building: `--card-pad` twice was too deep), `.payload-toast-container` keeps an offset of `--page-edge`, and the lines `.payload-settings::before`/`::after` go. In `unlayered.css`: only those of the 26 unlayered rules of `@payloadcms/next/css` that break an edge or a colour (`.no-results`, `.drawer-action-header`, `.drawer-content-container`, `.copy-locale-data`, `.select-locales-drawer`, `.close-modal-button`, `.icon--dots`, `.icon--grid-view`, `.icon--list-view`, `.forgot-password__form`).
- [x] **Step 3: Card.** `.document-fields__edit` and `.document-fields__sidebar-wrap` are cards: `--surface-secondary`, `--radius-card`, padding `--card-pad`. The card ends `--card-pad` below its last field, with 48 px of page below it (`--spacing-view-bottom`). No line between the form and the side card (`--main-border: none`, `--main-field-margin: 0px`). Its height follows its content (Payload gives it the height of the window). From 1281 px the side card is 320 px wide beside the form, gap 24. Up to 1280 px it stands under the form at full width, gap 24: Payload does this only up to 1024, so repeat the rules of `.document-fields--force-sidebar-wrap` for 1025–1280. An empty side card has no box: `:has(.document-fields__sidebar-fields > .render-fields:empty)`.
- [x] **Step 4: The two order pages.** Inside `.collection-edit--orders:has(.tabs-field)` and `.collection-edit--custom-orders:has(.tabs-field)` the form has no background and no padding, and the tab body (`.tabs-field__content-wrap`) is the card. No order page has tabs yet: until Task 27 adds them, both pages keep the normal grey form card.
- [x] **Step 5: Header.** `.doc-header__title` wraps and is cut after two lines (`-webkit-line-clamp: 2`; Payload has `white-space: nowrap`), 28/800, 20 px on phones. `li.doc-controls__value-wrap` is hidden (the two Gregorian dates); the status item has another class and stays. `.doc-controls` sticks at `top: 0` at every width (Payload moves it to `-56px` up to 1024), on a plain `--background`, without blur and line. The buttons sit at the inline end, also where the list of dates is empty (globals).
- [x] **Step 6: Check in the panel** at 390, 768, 1024, 1280 and 1440 px, both roles (proves check 6). Paste once, then call it with the selectors of the page:

```js
edges = (...names) =>
  names.map((n) => {
    const r = document.querySelector(n)?.getBoundingClientRect();
    return [n, r?.left.toFixed(1), r?.right.toFixed(1)];
  });
```

- List `/admin/collections/products`: `.list-header`, `.list-controls`, `.table`, `.page-controls`. Form `/admin/collections/products/<id>` and `/admin/globals/navigation`: `.doc-header`, `.doc-controls__wrapper`, `.document-fields__edit`; from 1281 px the end edge is that of `.document-fields__sidebar-wrap`. Expected: both values equal within 1 px, and `left`/`right` equal the page edge, or centre 1280 px.
- One list drawer (choose an image in a product) and one document drawer (edit a relation), with the drawer's own elements: the same result.
- At 1280 px the side card is under the form. At 390 px `document.documentElement.scrollWidth === innerWidth`, also with a long product title.
- To prove: no other element loses its inner space through the gutter of 0. Open an array row, a group, the versions page of an article and a toast at 390 px. Fallback: give that element its own padding in `form.css`; never bring the gutter back.
- [x] **Step 7: Commit** `feat(cms): give every admin page the same two edges and one card`

### Task 8: Controls, form, list and overlay styles

**Files:**

- Modify: `apps/cms/src/admin/theme/{controls,form,list,overlay,unlayered}.css`, `apps/cms/src/shared/lib/_admin-field-components.util.ts`
- Test: `apps/cms/src/shared/lib/_admin-field-components.util.test.ts`

**Interfaces:**

- Consumes: `attachFieldComponents` (Task 2), tokens (Task 6)
- Produces: the class `field-stored` on every field with `admin.readOnly: true` or with `access.update === serverOnlyField` (`principal.access.ts:58`). Later parts use it for "no box".

- [x] **Step 1: Write the failing test.** `attachFieldComponents` gives a text field with `admin: { readOnly: true, className: "x" }` the `className` `"x field-stored"`; without a class of its own, `"field-stored"`; a field with `access: { update: serverOnlyField }` gets the class, too; a field with neither stays unchanged; a read-only field inside a tab gets the class too.
- [x] **Step 2:** Run `cd apps/cms && bun test src/shared/lib/_admin-field-components.util.test.ts`. Expected: FAIL, `className` is `"x"`.
- [x] **Step 3: Implement** in `attachFieldComponents`. Reason: Payload marks every field `read-only` while a form loads or saves, so its own class cannot tell the two cases apart. Run the test again. Expected: PASS.
- [x] **Step 4: `controls.css`:** the state table of design §2.3 for text, number, textarea, select (`.rs__control`), date, upload, rich text, checkbox and radio. Boxes 44 px high, `--radius-control`; 16 px text with `(pointer: coarse)`. Rings are an inner `box-shadow` or an `outline`, never a border that moves the text; with `prefers-contrast: more` and `forced-colors: active` a real border.
  - "No box" applies to `.field-stored.read-only` always, and to other `.read-only` fields only inside `form[data-form-ready="true"]`. Exception of §2.3: inside `.collection-edit--orders:has(.tabs-field)` and `.collection-edit--custom-orders:has(.tabs-field)` stored values keep the white box.
  - The package fields draw their own markup, so the same box, ring and read-only rules also list `.money-field > input` and `.jalali-date-field > input`. `.money-field` is `position: relative`; its `span` («تومان») stands inside the box at the inline end, in `--muted`, without pointer events, and the input has enough padding there.
  - State rules match the box of the direct field only (`.field-type:not(.error) > … > input`). The old rule `.field-type:not(.error) input` also matches through an outer array field, so a refused box inside an array row does not turn red today (seen in Task 3).
  - `.field-error.tooltip` becomes normal text between label and box, `--danger`, without the arrow, at every width (Payload has `display: none` for tooltips up to 1024 px).
  - Buttons: the main button is `--accent` with white text, the second one a `--surface-tertiary` fill. 44 px high; 36 px only for table and row buttons with `(pointer: fine)`.
- [x] **Step 5: `form.css`:** label to field 8, field to field 24, group to group 32. `.row__fields` keeps its columns from 1025 px and stacks below. Groups, collapsibles and array rows inside the card have no second grey card: a heading 20/700 and space, array rows on white with `--radius-control`. Tabs are one line that scrolls inside itself; the active tab has a navy line.
- [x] **Step 6: `list.css` and `overlay.css`:** search box white on a `--surface-secondary` bar, a table without outer lines, rows 52 px, pager on the same edges; the selection bar at `--surface-tertiary`. Menu (`.popup__content`), select menu, drawer, dialog and toast: `--overlay`, `--radius-surface`, `--shadow-overlay`, no border. Drawers fill the screen up to 768 px and move with `--duration-slow`, `--ease-standard`. Tabs, status labels and phone cards of lists come in Task 34.
- [x] **Step 7: Check in the panel**, employee and admin:
  - `/admin/collections/products/create` at 390 and 1440 px: save with an empty title. The message is visible text between label and box, and the box has the red ring (the field half of check 14). The same for a refused box inside an array row, for example a percent in the quantity tiers of `/admin/globals/custom-order-settings`.
  - A discount at 1440 px: tab through all fields. Each has exactly one visible ring (check 15). At 390 px every `button`, `a` and `input` of the form is at least 44 px high or has a 44 px label around it.
  - No flash: record a review and a discount while they load and while they save, with "Slow 4G" in Chrome DevTools. No box appears or goes. `customers.phone` is refused by a rule of its own entity, so its box returns during a save; if that is visible, give it `admin.readOnly: true` in `customer.entity.ts`. To prove: `admin.className` and `read-only` reach the wrapper of every field type (read in the source only for text). Fallback for a type that drops them: its own selector in `controls.css`.
  - The price of a product model and the amount of a discount have the same 44 px box as a text field; at 390 and 1280 px a nine-digit amount does not touch «تومان».
  - With forced colours (Chrome DevTools, Rendering): every field has an edge. The toast is readable and has one shadow. To prove: the unlayered style of the toast library; fallback: its rules go to `unlayered.css` with a longer selector.
- [x] **Step 8: Commit** `feat(cms): style fields, forms, lists and overlays from the tokens`

### Task 9: Status tones, work queues, counts, list links, number formats

**Files** (under `apps/cms/src`):

- Create: `shared/lib/staff-format.util.ts`, `shared/lib/status-tones.constants.ts`, `admin/work-queues/queues.constants.ts`, `admin/work-queues/count.service.ts`, `admin/work-queues/list-url.util.ts`
- Test: `staff-format.util.test.ts`, `queues.constants.test.ts`, `count.service.test.ts`, `count.service.integration.test.ts`, `list-url.util.test.ts`, each beside its file

**Interfaces:**

- Produces: the names of these five files exactly as in the ledger, plus

```ts
export type QueueCollection =
  "custom-orders" | "inquiries" | "order-refunds" | "orders" | "reviews";
export type WorkQueue = {
  [Slug in QueueCollection]: {
    adminOnly?: true;
    collection: Slug;
    stage: QueueStage;
    status: NonNullable<Config["collections"][Slug]["status"]>;
    title: string;
  };
}[QueueCollection]; // Config from @/generated/payload-types
```

- Everybody imports these files by their own path. They are not added to `shared/lib/index.ts`: that index also loads the env and the logger, which must not reach a client bundle.
- `adminOnly` is information for readers and tests: an employee never sees this row. What decides is the read permission, and `order-refunds` refuses an employee already (checked with the real config).

- [x] **Step 1: Write the failing tests for the pure files.**
  - Formats, with `new Date("2026-12-23T11:00:00.000Z")`: `formatStaffDateTime` → `"۲ دی ۱۴۰۵، ۱۴:۳۰"`, `formatStaffDate` → `"۲ دی ۱۴۰۵"`, and `2026-12-23T21:00:00.000Z` → `"۳ دی ۱۴۰۵، ۰۰:۳۰"`. `formatStaffNumber(1250)` → `"۱٬۲۵۰"`. `formatToman(1_250_000)` → `"۱٬۲۵۰٬۰۰۰ تومان"`, `0` → `"۰ تومان"`, `1.5` throws `RangeError` (Toman are whole; a caller that reads an SQL sum turns it into a whole number first). `formatAge` with the first date as `now`: the same moment → `"همین حالا"`, 3 hours → `"۳ ساعت پیش"`, 25 hours → `"۱ روز پیش"`, 3 days → `"۳ روز پیش"`, 8 days → `"۲۴ آذر ۱۴۰۵"` (from a week on it is a date).
  - Queues: 12 rows; `collection:status`, `stage` and `title` in the order of design §1.5; only row 1 has `adminOnly`.
  - Tones (in `queues.constants.test.ts`): every row with stage `waiting` has `statusTone(collection, status) === "waiting"`, and no other status of these five collections has it; read their statuses from the built config (`flattenedFields`, field `status`, `options`), as `payload-config.util.test.ts` loads it. `("orders", "delivered")` → `success`, `("payment-refunds", "failed")` → `danger`, `("orders", "cancelled")`, `("orders", "nonsense")` and `("unknown", "paid")` → `neutral`.
  - Links: `listUrl("orders", { status: { equals: "paid" } })` === `"/admin/collections/orders?where[status][equals]=paid"`. Two conditions are joined with `&`. `listUrl("customers", undefined, "علی &")` === `"/admin/collections/customers?search=" + encodeURIComponent("علی &")`. `listUrl("orders")` has no `?`. A nested key such as `"product.status"` stays as it is inside the brackets.
- [x] **Step 2: Write the failing test** `count.service.test.ts` with a stub `payload.count`, `captureLogs("cms", "trace")` from `@repo/observability/testing`, and permissions of the form `{ collections: { orders: { read: true } } }`:
  - **"an employee gets no refund row and no refund count runs"**: permissions without `order-refunds`, and the stub throws when it is asked for that collection. Result: the seven rows 2–8, seven calls, nothing thrown, 0 log lines.
  - "an admin gets all eight waiting rows in order"; `ongoing` gives the four rows 9–12. Each call is exactly `{ collection, overrideAccess: false, user, where: { status: { equals: status } } }`.
  - "one failed count is null and the others stay": `inquiries` rejects → `count: null` in that row, numbers in the rest, one log record at `warn` with `event: "admin.work_queue.count_failed"`, `outcome: "failure"`, `stage: "waiting"`, `failedQueues: ["inquiries:new"]` and `err`.
  - "a database that is down writes one line": all calls reject → every row `null`, one record that names all queues. Without a user: `[]`, no call.
- [x] **Step 3:** Run `cd apps/cms && bun test src/shared/lib/staff-format.util.test.ts src/admin/work-queues`. Expected: FAIL with "Cannot find module".
- [x] **Step 4: Implement the formats** with `formatNumber` (`@nexload-sdk/persian/digits`), `formatMoney(money(value, "IRT"))` (`/money`), `formatJalali` with `format: "medium"`, `time: "short"` (`/date`; `long` adds the weekday) and `formatRelativeTime` (`/relative`), always `timeZone: "Asia/Tehran"`.
- [x] **Step 5: Implement the tones** as a map of the statuses that are not grey; everything else is `neutral`. Waiting: the eight statuses of rows 1–8. Success: `delivered` (orders, custom-orders), `paid` (order-refunds, payments, payment-invoices, payment-attempts), `approved` (reviews), `resolved` (inquiries), `succeeded` (payment-refunds, payment-tasks), `sent` (sms-messages), `published` (products). Danger: `failed` (payments, payment-attempts, payment-refunds, payment-tasks, sms-messages). `shared/lib` imports nothing from `admin/`, so the queues are repeated here and the test holds both together.
- [x] **Step 6: Implement `countQueues`** as `cache(async (stage, payload, user, permissions) => …)` with `cache` from `react`. A queue takes part when `permissions.collections?.[collection]?.read` is true; the check comes first, because `payload.count` throws `Forbidden` otherwise. All counts run in parallel (`Promise.allSettled`). After them, one `currentCmsLogger("work-queues").warn` for the whole run; load the `logger` skill first.
  - The cache key is the stage and the user id (corrected in Task 10). Next renders the not-found page beside every page, and Payload gives that one its own `user` and `permissions` objects, so a key of objects counted every queue twice. The first call decides what is counted, so every caller passes the full `permissions` of the signed-in person.
  - One "load" is one stage. The page asks for two stages, so with the database down it writes two lines, one per stage, and never one per queue.
- [x] **Step 7: Integration test:** with `createFixtureStaff(payload, role)` for both roles and `user = { ...staff, collection: "staff" }`: `req = await createLocalReq({ user }, payload)` and `permissions = await getAccessResults({ req })`, both from `payload`: the employee gets seven rows with numbers, the admin eight; one `paid` order from `createFixtureOrder` raises row 2 by 1.
- [x] **Step 8:** Run `cd apps/cms && bun test src/shared/lib/staff-format.util.test.ts src/admin/work-queues` and `pnpm check-types`. Expected: PASS. Then change one queue status to `"payed"`: `check-types` fails; undo it.
  - The test runner uses the client build of React, where `cache` does nothing. So sharing is proved in the panel, in Tasks 10 and 15.
- [x] **Step 9: Commit** `feat(cms): add work queues, their counts, status tones and staff formats`

### Task 10: Rail with daily links, counts, seven groups and B3

**Files** (under `apps/cms/src`):

- Create: `shared/lib/daily-collections.constants.ts`, `admin/rail/daily-links.comp.tsx`, `admin/rail/_daily-link.comp.client.tsx`
- Modify: `shared/lib/_admin-navigation.constants.ts` (whole file), `shared/lib/admin-presentation-plugin.config.ts:6-34`, `payload.config.ts:230-236`, `admin/theme/rail.css`
- Modify (names of copy file, §منو): `modules/custom-orders/custom-order.collection.ts:52`, `modules/reviews/review.collection.ts:127`, `modules/inquiries/inquiry.collection.ts:10`
- Modify (B3, `admin.hidden: hiddenUnlessAdmin` from `@/shared/lib`): `modules/custom-orders/{hat-model,fabric,hat-size,decoration-method}.collection.ts`, `modules/notifications/notification.collection.ts:44`, `modules/auth/staff.collection.ts:91`, `modules/custom-orders/settings.global.ts:65`, `modules/content/store-settings.global.ts:11`, `modules/settings/commerce-policy.global.ts:9`, `modules/content/legal-pages.global.ts:8`, `modules/content/managed-global.service.ts:6-14` (`ManagedGlobalInput` gets `admin?: GlobalConfig["admin"]` and passes it on)
- Test: `shared/lib/payload-config.util.test.ts:59-71,91-97`, `admin/rail/daily-links.comp.test.tsx`

**Interfaces:**

- Consumes: `countQueues`, `listUrl`, `formatStaffNumber` (Task 9)
- Produces: `dailyCollections = ["orders", "custom-orders", "reviews", "inquiries", "products", "customers"] as const`; `DailyLinks(props: ServerProps): Promise<ReactNode>` (`ServerProps` from `payload`); `DailyLink(props: { count?: number | null; href: string; label: string }): ReactNode`; `START_PAGE_LABEL = "شروع کار"` beside `dailyCollections` (the copy file names `_admin-navigation.constants.ts`, but a `_` file is private to `shared/lib`)

- [x] **Step 1: Change the config test.** "groups the admin nav by task": each of the six daily slugs has `admin.group === false`; every collection and global of the table in design §2.2 has its group, and no other visible one has a group; `custom-order-files` has none. New: "support does not see the ten pages of B3": `admin.hidden({ user })` is `true` for `fixtureStaffUser("employee")` and `false` for `fixtureStaffUser("admin")` (`test/commerce-fixtures.ts:449`; `isAdmin` needs an `id`), for the nine pages and `staff`. The order test keeps `wishlist-items` before `reviews` and adds `orders` before `custom-orders`: both pairs share an index name, and Postgres gives the second one a suffix.
- [x] **Step 2: Write the failing test** `daily-links.comp.test.tsx`. `await DailyLinks(props)` with a stub `payload` (`count`, and `collections[slug].config` with `labels.plural` and `admin`), rendered with `renderToStaticMarkup` inside `AppRouterContext.Provider` (`next/dist/shared/lib/app-router-context.shared-runtime`) and `PathnameContext.Provider` (`next/dist/shared/lib/hooks-client-context.shared-runtime`), both needed by Payload's `Link`:
  - The first link is «شروع کار» to `/admin`, then the six in the order of `dailyCollections`. `orders` 2 and 3 → «۵»; `custom-orders` 1, 0, 1 → «۲»; all 0 → no number element; one of its queues `null` → «؟» with the help text of copy file, §شروع کار, as `title` and as text for screen readers.
  - Without read permission for `customers`, or with `admin.hidden: true` or `() => true`, that link is missing. Path `/admin/collections/orders/7`: only `orders` has `aria-current="page"`; path `/admin`: only «شروع کار».
- [x] **Step 3:** Run `cd apps/cms && bun test src/admin/rail src/shared/lib/payload-config.util.test.ts`. Expected: FAIL with "Cannot find module" and `"سفارش‌ها" !== false`.
- [x] **Step 4: Implement the menu.** `adminNavGroups` holds the seven names of design §2.2 in that order. Both maps follow its table; `adminCollectionGroups: Record<string, AdminNavGroup | false>` gives `false` to `dailyCollections`. The plugin sets the group when it is not `undefined`, and `groupRank` gives `-1` for `false` and for no group. So the six stay with the hidden collections in declared order, and the index names stay. `custom-order-files` leaves the map: nobody may read it. Correct both header comments.
- [x] **Step 5: Implement the block.** `DailyLinks` calls `countQueues("waiting", payload, user, permissions)` with its props and sums per collection; one `null` makes the sum `null`. The slot gets neither `req` nor `visibleEntities`, so it checks `permissions.collections?.[slug]?.read` and `payload.collections[slug].config.admin.hidden` (a boolean, or a function of `{ user }`) itself. The names come from `labels.plural`. `DailyLink` uses `Link` of `@payloadcms/ui`, `usePathname` and Payload's class `nav__link`. Config: `beforeNavLinks: ["@/admin/rail/daily-links.comp#DailyLinks"]`.
- [x] **Step 6: `rail.css`:** `--rail` background, `--rail-text`, group titles `--rail-group-title` 12/600, rows 44 px, the active row white with navy text, numbers navy on `--event` (5.0:1; white on orange has 3.1:1). From 1025 px: `.template-default { grid-template-columns: var(--nav-width) auto }` and `.nav { display: unset; opacity: 1 }` whatever the state class says, so the first HTML already shows the rail. Up to 768 px the open rail fills the screen.
- [x] **Step 7:** Run `pnpm -C apps/cms generate:importmap`, `pnpm -C apps/cms generate:types`, the tests of step 3 and `pnpm check-types`. Expected: PASS; `payload-types.ts` changes only in order (the sorted lines are equal).
- [x] **Step 8:** Run `cd apps/cms && pnpm payload migrate:create schema-check --skip-empty`. Expected: no file. If it creates one, delete it, compare the names with `src/migrations/20261216_194156_baseline.json` (`customer_product_1_idx`, `customer_idempotencyKey_1_idx`) and repair the order; never keep the migration.
- [x] **Step 9: Check in the panel**, 1280 px:
  - Employee: the block and three groups, «محصولات و تخفیف», «محتوای سایت» and «تنظیمات فروشگاه» with only the shipping methods. Admin: seven groups. The number beside «سفارش‌ها» equals the sum of the totals of its two filtered lists.
  - An employee who opens `/admin/collections/fabrics` by its address gets Payload's not-found page: `hidden` closes the page, not only the entry. A custom order still shows its fabric and size names.
  - To prove: one count per page load. Add `logger: true` to `postgresAdapter({…})` for this check only and never commit it. One load of `/admin/collections/orders` runs each waiting count once. This shows only that the menu does not count twice. That menu and page share one count can be seen from Task 15 on: repeat the check there on `/admin`, where each waiting count must still run once. Fallback for both: a holder keyed by values, `cache((stage: QueueStage, userId: number | string) => ({ run: null as Promise<QueueCount[]> | null }))`.
  - Until Task 15 the old start page has no cards for the six daily collections, because it uses the same groups. The rail has them.
- [x] **Step 10: Commit** `feat(cms): put daily work first in the menu and count what waits`

### Task 11: Login, account, rail always open

**Files** (under `apps/cms/src`):

- Create: `admin/rail/_keep-open.comp.client.tsx`, `shared/lib/_admin-translations.constants.ts`
- Modify: `admin/rail/daily-links.comp.tsx`, `admin/brand/login-header.comp.tsx`, `admin/brand/logo.comp.tsx:10`, `payload.config.ts:229-284`, `shared/lib/admin-presentation-plugin.config.ts`, `admin/theme/frame.css`, `admin/theme/rail.css`
- Test: `shared/lib/payload-config.util.test.ts:15-29`, `admin/brand/login-header.comp.test.tsx`

**Interfaces:**

- Consumes: `DailyLinks` (Task 10)
- Produces: `KeepOpen(): null`; `BrandLoginHelp(): ReactNode` in `login-header.comp.tsx`; `adminTranslations: { fa: Record<string, Record<string, string>> }`, which Task 42 grows

- [x] **Step 1: Write the failing tests.** Config: `translations.fa` holds the new text for every key of copy file, §ورود به پنل, §خروج، پایان زمان ورود و نداشتن دسترسی and §حساب من و بخش رمز, except `authentication:forgotPasswordQuestion` and the rows «بدون تغییر», which do not go into the bundle; no value in the bundle is `""`; the keys `lexical` and `validation` of other sources are still there; `config.admin.avatar === "default"`. Components: `BrandLoginHeader` renders one `h1` and the new hint, `BrandLoginHelp` the sentence below the button, `BrandLogo` the shop's name once and no second line.
- [x] **Step 2:** Run `cd apps/cms && bun test src/shared/lib/payload-config.util.test.ts src/admin/brand`. Expected: FAIL: `"شماره همراه" !== "شماره موبایل"`, and `BrandLoginHelp` is not exported.
- [x] **Step 3: Implement the texts.** All of these strings live in `adminTranslations`; the object in `payload.config.ts` goes. The plugin merges the bundle into `config.i18n.translations.fa`, group by group. Set `admin.avatar: "default"`, `afterLogin: ["@/admin/brand/login-header.comp#BrandLoginHelp"]` and the new `meta.description` (copy file, §منو).
  - `forgotPasswordQuestion` has no text in the copy file, but Payload prints the **key** for an empty string. So leave this key out and hide the link: `.login__form > a { display: none }`. The page `/admin/forgot` still opens.
- [x] **Step 4: Login and account in `frame.css`.** `.template-minimal__wrap` is one card, at most 440 px, `--card-pad`; fields and button 52 px (`--spacing-control-lg`). The logout, forgot-password and "no access" pages use the same card. On the account page `.payload-settings__language` is hidden.
- [x] **Step 5: Implement `KeepOpen`** with `useNav` and `useWindowInfo` of `@payloadcms/ui`: when `breakpoints.m === false` (measured, and wider than 1024 px) and `navOpen` is `false`, it calls `setNavOpen(true)` inside `setTimeout(…, 0)`, cleared in the cleanup, in an effect that depends on both. The delay is needed: when the width changes, the effect of the parent `NavProvider` runs after this one in the same commit and sets `false`, and without a later call the rail stays `inert` at 1025 to 1440 px. Compare strictly: before the first measurement `breakpoints` is `{}`, and `!breakpoints.m` would open the full-screen menu on a phone. It must react to `navOpen`, because `NavProvider` closes the rail again at each change of width up to 1440 px and reads a stored "closed" above it. It renders nothing and stands first inside `DailyLinks`. CSS alone is not enough: a closed rail is `inert`.
- [x] **Step 6: Menu button.** Up to 1024 px the button of the template (`.template-default__nav-toggler`) is the only one, 44 × 44 px at the inline start; `.app-header__content` keeps 52 px free for it, and `.app-header__mobile-nav-toggler` is hidden: Payload gives that one `tabIndex={-1}`, so no keyboard reaches it. From 1025 px both are hidden.
- [x] **Step 7:** Run `pnpm -C apps/cms generate:importmap`, the tests of step 2 and `pnpm check-types`. Expected: PASS.
- [x] **Step 8: Check in the panel** as employee and as admin (proves check 8):
  - 1280 and 1440 px, after a reload and after three page changes: `document.querySelector("aside.nav").inert` is `false`, Tab reaches «شروع کار» and Enter opens it, the rail never disappears between pages. Widen the window from 820 to 1180 px without a reload: the rail opens by itself. Repeat at 1280 and at 1600 px after `await fetch("/api/payload-preferences/nav", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ value: { open: false } }) })` in the console: this is what a person who once closed the rail has stored. To prove: the time between first HTML and hydration shows no jump. Fallback: `rail.css` keeps the rail visible (Task 10) and only `inert` waits for the effect.
  - 390 and 768 px: after a reload the menu stays closed by itself. It opens with a click and with Enter, fills the screen at 390 and closes again. To prove: the button sits inside the header and covers no text. Fallback: show the header's own button up to 768 px and note the keyboard gap for the owner.
  - `/admin/login` at 390 and 1440 px: one card, the shop's name once, no link; a wrong password shows the new sentence.
  - `/admin/account` as employee opens, although `staff` is hidden since Task 10 (Payload's account view does not ask for visibility; read in the source). Fallback: remove `hidden` from `staff` again; its entry then stays in the menu of support, and the owner is told. The network list has no request to `gravatar.com`.
- [x] **Step 9: Commit** `feat(cms): simplify the login page and keep the menu open`

---

## Phase 3. Start page, widgets and search

_Tasks 12 to 20._ After the login a person sees the waiting work, the oldest orders and the low stock, an admin also money and faults, and one search box finds a customer by name or mobile.

### Task 12: Tehran day and read-only SQL

**Files:**

- Create: `apps/cms/src/shared/lib/tehran-day.util.ts`, `apps/cms/src/shared/lib/postgres-read.service.ts`
- Modify: `apps/cms/src/shared/lib/index.ts` (export both)
- Test: `tehran-day.util.test.ts`, `postgres-read.service.integration.test.ts` beside them

**Interfaces:**

- Consumes: `toJalali`, `fromJalali` from `@nexload-sdk/persian/date` (both default to `Asia/Tehran`); `type SQL` from `@payloadcms/db-postgres/drizzle`
- Produces: `startOfTehranDay(now: Date, daysBack = 0): Date`; `readPostgres<Row extends Record<string, unknown>>(payload: Payload, query: SQL): Promise<Row[]>`

- [x] **Step 1: Write the failing tests.**
  - Unit, ISO results: `2026-12-23T20:29:59Z` → `2026-12-22T20:30:00.000Z`; `2026-12-23T20:30:00Z` → `2026-12-23T20:30:00.000Z`; the second with `daysBack` 6 → `2026-12-17T20:30:00.000Z`, 29 → `2026-11-24T20:30:00.000Z`, -1 → `2026-12-24T20:30:00.000Z`.
  - Integration: ``readPostgres(payload, sql`SELECT ${1250}::int AS total`)`` gives `[{ total: 1250 }]`. Then `initTransaction(req)` and `claimDispatchKey(req, key)` (from `@/modules/sms`) with a random key: a select of that key from `sms_dispatch_keys` through `readPostgres` gives `[]`, because the pool does not see an open transaction. End with `killTransaction(req)`.
- [x] **Step 2:** Run `cd apps/cms && bun test src/shared/lib/tehran-day.util.test.ts && TZ=America/New_York bun test src/shared/lib/tehran-day.util.test.ts`. Expected: FAIL with "Cannot find module".
- [x] **Step 3: Implement.** Midnight of the Jalali parts of `now`, minus `daysBack` × 24 hours (Tehran has no clock change since 2022). `readPostgres` runs `payload.db.drizzle.execute(query)` and returns `rows`. Its doc comment says: numeric columns arrive as strings, and SQL knows no access rule, so the caller checks the role first.
- [x] **Step 4:** Run step 2 again, and the integration test with `TEST_DATABASE_URL`. Expected: PASS in both time zones.
- [x] **Step 5: Commit** `feat(cms): add the start of a Tehran day and a read-only SQL helper`

### Task 13: Search function and `searchWhere`

**Files:**

- Create: `apps/cms/src/shared/lib/list-search.util.ts`
- Modify: `apps/cms/src/shared/lib/index.ts`
- Test: `apps/cms/src/shared/lib/list-search.util.test.ts`

**Interfaces:**

- Consumes: `toEnglishDigits` from `@nexload-sdk/persian/digits`
- Produces: `SearchableCollection`, `searchWords`, `searchWhere` (ledger), and `listSearchFields: Record<SearchableCollection, readonly string[]>` with the search columns of design Appendix B. The view entries of Task 14 read it, so the fields have one source.

- [x] **Step 1: Write the failing test.** `searchWords`:

| Typed                                                                               | Words                     |
| ----------------------------------------------------------------------------------- | ------------------------- |
| `۰۹۱۲ ۱۲۳ ۴۵۶۷`, `+98912 123 4567`, `00989121234567`, `0912-123-4567`, `9121234567` | `["9121234567"]`          |
| `0912`, `+98912`, `912`                                                             | `["912"]`                 |
| `09121234567 احمدی`                                                                 | `["9121234567", "احمدی"]` |
| ` مریم   احمدی`                                                                     | `["مریم", "احمدی"]`       |
| `NXO-۱۰۲۴`                                                                          | `["NXO-1024"]`            |
| empty, `   `, `%`, `_ \`                                                            | `[]`                      |

`searchWhere("customers", "مریم احمدی")` deep-equals `{ and: [G("مریم"), G("احمدی")] }` with `G(w) = { or: [{ firstName: { like: w } }, { lastName: { like: w } }, { phone: { like: w } }] }`. `searchWhere("orders", "%")` and `searchWhere("orders", "   ")` are `null`.

- [x] **Step 2:** Run `cd apps/cms && bun test src/shared/lib/list-search.util.test.ts`. Expected: FAIL with "Cannot find module".
- [x] **Step 3: Implement**, in this order: Latin digits; if the text without spaces, dashes and parentheses matches `/^(?:\+98|0098|98|0)?9\d{9}$/`, the only word is its last ten digits; otherwise split at white space, `%`, `_` and `\`, and cut `+98`, `0098` or `0` from a word that matches `/^(?:\+98|0098|0)9\d*$/`. The three signs are separators because Payload's `like` does not escape them, so `%` would match every row. _Changed in Tasks 13, 14 and 19:_ invisible marks go first (`stripInvisible`); dots and long dashes count as separators of a whole number; a prefix goes only when at least two digits follow the `9`; and every word is read again until it stays the same, because the hook of Task 14 reads the words of the start page a second time.
- [x] **Step 4:** Run step 2 again. Expected: PASS.
- [x] **Step 5: Commit** `feat(cms): turn typed search text into a query for four lists`

### Task 14: List half of the view entries, search hook (B1)

**Files:**

- Create in `apps/cms/src/shared/lib/`: `admin-view.util.ts`, `list-search.service.ts`, `_admin-view-orders.constants.ts` (orders, custom-orders), `_admin-view-customers.constants.ts` (customers, inquiries), `_admin-views.constants.ts`
- Modify: `shared/lib/admin-presentation-plugin.config.ts` (`presentCollection`), `shared/lib/index.ts`, `modules/orders/order.collection.ts:48-63`, `modules/custom-orders/custom-order.collection.ts:60-75`, `modules/auth/customer.collection.ts:25-41`, `modules/inquiries/inquiry.collection.ts:18-23`
- Test: `admin-view.util.test.ts`, `list-search.service.test.ts`, `list-search.service.integration.test.ts` in `shared/lib`

**Interfaces:**

- Consumes: `searchWhere`, `listSearchFields` (Task 13), `isStaff`
- Produces: `ListView`, `AdminView`, `applyListView(collection, list)`, `adminViews`; `staffListSearch(collection: SearchableCollection): CollectionBeforeOperationHook`, exported from `@/shared/lib`. The file is `list-search.service.ts`: the closed role table (ST-07) has no `before-operation` role.

- [x] **Step 1: Write the failing tests.** Build every `where` with Payload's own `mergeListSearchAndWhere` and `combineWhereConstraints` from `payload/shared`, so an upgrade that changes the shape fails here.
  - Search «مریم احمدی» without a filter: the hook returns new args whose `where` deep-equals `searchWhere(...)`. With `{ status: { equals: "paid" } }`: `{ and: [{ status: { equals: "paid" } }, searchWhere(...)] }`. The input object is unchanged.
  - The same for the operations `read`, `count`, `update` and `delete`: bulk edit and bulk delete send this group too.
  - Text `%` or three spaces: the group becomes `{ id: { in: [] } }` (Drizzle writes `false`), so nothing is listed and nothing is deleted.
  - The same args object comes back for: a customer, a service account, no `where`, the filter `{ or: [{ and: [{ phone: { like: "x" } }] }] }`, a group with a missing field, a group with two different texts.
  - Integration, as employee with `overrideAccess: false`: a customer renamed to a random first and last name is found by "first last", and not by the first name with another last name. `0912…`, `۰۹۱۲ …`, `+98…` and `912…` of the same phone each give `totalDocs` 1. An inquiry stored with `0912…` is found by `+98912…`. `payload.delete` on `inquiries` with the group of `%` deletes 0 rows.
  - `applyListView`: sets `admin.defaultColumns`, `admin.listSearchableFields` and `admin.pagination` `{ defaultLimit: 25, limits: [25, 50, 100] }`; sets `admin.description` only when `hint` is given; keeps every other key. In the loaded config the four lists have their entry's columns.
- [x] **Step 2:** Run `cd apps/cms && bun test src/shared/lib/admin-view.util.test.ts src/shared/lib/list-search.service.test.ts`. Expected: FAIL with "Cannot find module".
- [x] **Step 3: Implement the hook.** The group is any entry of the top-level `where.and`, or the whole `where`: bulk edit puts it first, and bulk delete can send it twice, so every matching entry is replaced. It counts only when `req.user` is staff, its single key is `or`, its length equals `collection.admin.listSearchableFields.length`, and entry _i_ is exactly `{ [field i]: { like: text } }` with one same text. Then replace it with `searchWhere(...) ?? { id: { in: [] } }`. The hook does not look at `operation`.
- [x] **Step 4: Implement the entries.** Columns and tabs from Appendix B, search from `listSearchFields`. `tabs` is only stored; Task 34 reads it. Orders and custom orders keep the column `customer` in the place of `customerSnapshot`: Payload leaves out a group column without its own cell, so Task 34 swaps it together with the buyer cell. Remove `defaultColumns` and `listSearchableFields` from the four collection files, keep `defaultSort`, append the hook after `writeNullTaxSnapshot`, and set `admin.description` in the four collection files from the rows "نام صفحه" of the copy file (§ of each list); the entries set no `hint`.
- [x] **Step 5:** Run step 2 and the integration test. Expected: PASS. `migrate:create schema-check --skip-empty` creates no file.
- [x] **Step 6: Check in the panel** as employee at 1280: the orders list finds one order by «نام نام‌خانوادگی», `0912…` and «۰۹۱۲…», alone and with a status filter (check 18, list half). If the group is not recognised in the running list: remove the four hook lines, and give each entry the `hint` «یک بخش از نام یا شماره را بنویسید، نه نام کامل.» (add this row to the copy file in the same commit); the start page keeps the full search.
- [x] **Step 7: Commit** `feat(cms): find people by full name and any mobile form in four lists`

### Task 15: Widget card, error rule, registry, layout, the two queue widgets

**Files:**

- Create in `apps/cms/src/admin/widgets/`: `dashboard.config.ts`, `_load-widget.service.ts`, `widget-card.comp.tsx`, `_queue-rows.comp.tsx`, `waiting-work.comp.tsx`, `ongoing-work.comp.tsx`; `apps/cms/test/dashboard-fixtures.ts`
- Modify: `apps/cms/src/payload.config.ts:229-242` (`admin.dashboard`), `apps/cms/src/admin/theme/panel.css`
- Test: `_load-widget.service.test.tsx`, `_queue-rows.comp.test.tsx`, `dashboard.config.test.ts` in the same folder

**Interfaces:**

- Consumes: `countQueues`, `listUrl`, `formatStaffNumber` (Task 9); `WidgetServerProps` from `payload`
- Produces: `WidgetResult`, `loadWidget`, `WidgetCard`, `ShopWidgetSlug`, `shopDashboard` (ledger); `QueueRows(props: { counts: QueueCount[]; empty: string; stage: QueueStage })`; for tests `createWidgetProps(role: "admin" | "employee", payload: object): WidgetServerProps`, which uses `fixtureStaffUser` and grants read on everything

- [x] **Step 1: Write the failing tests.**
  - `loadWidget`: a value gives `{ data, status: "ready" }` and 0 log records. A load that throws gives `{ status: "failed" }` and **exactly one** record (level `warn`, event `admin.widget.failed`, field `widget` = the slug); `WidgetCard` with `failed` then holds its title and the sentence "وقتی یک کارت خوانده نشد" of the copy file. `notFound()` and `redirect("/x")` inside `load` are thrown again, with 0 records. Use `captureLogs("cms", "trace")` from `@repo/observability/testing`.
  - `WidgetCard`: `failed` hides children, `empty` and `link`; without children it shows `empty`.
  - `QueueRows`: counts 3, 0 and `null` give two rows. The first shows «۳» and links to `listUrl(collection, { status: { equals: status } })`; the last shows «؟» with the help of the copy file. Only zeros give the `empty` sentence.
  - `defaultLayout({ req })`: employee → `waiting-work` large, `ongoing-work` small; no widget named `collections`.
- [x] **Step 2:** Run `cd apps/cms && bun test src/admin/widgets`. Expected: FAIL with "Cannot find module".
- [x] **Step 3: Implement.** The first statement in the `catch` of `loadWidget` is `unstable_rethrow(error)` from `next/navigation`. Each widget is an async server component that wraps its read in `loadWidget`; the card title is an `h2`. The queue widgets call `countQueues(stage, props.req.payload, props.user, props.permissions)` with its props: the cache key is the stage and the user id, so the rail and the widgets count once. Prove it on `/admin` in the SQL log: one `count` per queue.
- [x] **Step 4: Register.** `widgets` holds `{ slug, Component: "@/admin/widgets/waiting-work.comp#WaitingWorkWidget" }` and its sibling. In `payload.config.ts` pass `{ ...shopDashboard, widgets: [...shopDashboard.widgets] }`: Payload pushes its own `collections` widget into the array it gets. Run `pnpm -C apps/cms generate:importmap` and `generate:types` before typing `defaultLayout`, because `WidgetInstance` comes from the generated types.
- [x] **Step 5: Style** in `panel.css`, with the tokens of Task 6: hide `.dashboard-breadcrumb-select`; card height 100 %; rows at least 56 px high; the number of a waiting row navy on orange, of an ongoing row neutral. Payload puts `padding: 6px` inline on `.widget`, so the gap of 24 is `.widget-content { padding: 6px }` plus `margin: -12px` on `.modular-dashboard`. `frame.css` already sets `margin-inline: -6px` on that element for the old start page: remove that rule, do not add a second one. The sentence for a failed count comes from `admin/work-queues`, where the rail reads it too.
- [x] **Step 6:** Run step 2, then `pnpm check-types`. Expected: PASS.
- [x] **Step 7: Check in the panel** at 390 and 1280, both roles: `getBoundingClientRect` of the two cards has equal `height` at 1280 and 24 px between them; their outer edges meet the page title within 1 px (check 6); no edit menu (check 21; a layout somebody saved earlier wins over ours, so `payload-preferences` must have no row with the key `dashboard-layout`); each number equals the total of the list it opens (check 9).
- [x] **Step 8: Commit** `feat(cms): show waiting and ongoing work as cards on the start page`

### Task 16: Oldest orders, low stock, the stock limit setting

**Files:**

- Create in `apps/cms/src/admin/widgets/`: `_oldest-orders.service.ts`, `oldest-orders.comp.tsx`, `_low-stock.service.ts`, `low-stock.comp.tsx`
- Modify: `dashboard.config.ts`; `packages/schema/src/modules/settings/commerce-policy.entity.ts:205-210`
- Test: `oldest-orders.comp.test.tsx`, `low-stock.comp.test.tsx`, `_low-stock.service.integration.test.ts`; `packages/schema/src/modules/settings/commerce-policy.entity.test.ts`; `apps/cms/src/shared/lib/payload-config.util.test.ts`

**Interfaces:**

- Consumes: `workQueues`, `listUrl`, `ListFilter`, `formatAge` (Task 9); `readCommercePolicy` from `@/modules/settings`; `loadWidget`, `WidgetCard`
- Produces: `readOldestOrders`, `readLowStock` (ledger); `lowStockFilter(threshold: number): ListFilter`

- [x] **Step 1: Write the failing tests.**
  - `readOldestOrders` with a stubbed `payload.find`: the statuses it asks for equal those of the `waiting` rows of `workQueues` for `orders` and `custom-orders`; rows of both lists come back mixed, oldest first, at most 5, each with the title of its queue. No rows → `[]`, and the card shows its empty sentence.
  - `readLowStock` with stubs, no saved setting (`findGlobal` gives `{}`) and no variant → `{ rows: [], threshold: 5 }`.
  - Integration, limit 10 000: a variant at the threshold is in; at threshold + 1, inactive, or of a draft product is out; the lowest stock comes first.
  - `OldestOrdersWidget` and `LowStockWidget`, each with a `payload.find` that rejects: title and failure sentence of the copy file, nothing thrown, exactly one log record. Stock 0 shows «ناموجود», 2 shows «۲ عدد».
  - Setting: in the entity, `lowStockThreshold` has the label and help of the copy file (§قواعد خرید و لغو سفارش). In the loaded config the field is in the global `commerce-policy`, not hidden, with the same two texts.
- [x] **Step 2:** Run `cd apps/cms && bun test src/admin/widgets src/shared/lib/payload-config.util.test.ts && cd ../../packages/schema && bun test src/modules/settings`. Expected: FAIL.
- [x] **Step 3: Implement.** Local API with `overrideAccess: false`, `user: req.user` and **no** `req`: the cards share one `req` at the same time, and a Local API call writes to the `req` it gets. `lowStockFilter` returns `{ active: { equals: true }, "product.status": { equals: "published" }, stockQuantity: { less_than_equal: threshold } }`; the read uses it as `where` and the card's link uses it in `listUrl("product-variants", …)`, so both show the same rows. An order row opens `${listUrl(collection)}/${id}`, a stock row its variant. The buyer is the first and last name in `customerSnapshot`.
- [x] **Step 4:** Register both as `medium`, after the queue widgets, for every staff member. Generate the import map and the types. Run step 2 and the integration test. Expected: PASS.
- [x] **Step 5: Check in the panel** as employee at 1280: four widgets (check 21); set the limit to 1 as admin and the card follows. To prove: the variants list keeps the filter `product.status` from the link, and its total equals the number of low models. Fallback: leave `product.status` out of the link only.
- [x] **Step 6: Commit** `feat(cms): show the oldest orders and low stock on the start page`

### Task 17: Income and best sellers

**Files:**

- Create in `apps/cms/src/admin/widgets/`: `_income.service.ts`, `income.comp.tsx`, `_best-sellers.service.ts`, `best-sellers.comp.tsx`
- Modify: `dashboard.config.ts`; `apps/cms/test/commerce-fixtures.ts:180-193` (`createdAt?: Date`, `status?: Order["status"]`)
- Test: `income.comp.test.tsx`, `best-sellers.comp.test.tsx`, `_income.service.integration.test.ts`, `_best-sellers.service.integration.test.ts`

**Interfaces:**

- Consumes: `readPostgres`, `startOfTehranDay` (Task 12); `isAdmin`; `formatToman`, `formatStaffNumber`
- Produces: `readIncome`, `readBestSellers` (ledger); fixture `createFixtureSettlement(payload, input: { amount: number; createdAt: Date; kind?: "late" | "mismatch" | "paid"; order: Order }): Promise<PaymentSettlement>`. It takes invoice and payment from `ensureTargetInvoice`, so two calls for one order are two captures of one payment. The order needs a `finalAmount` above 0.

- [x] **Step 1: Write the failing integration tests.** The test database is shared, so each file uses its own time: `now = new Date(Date.UTC(2100, 0, 1, 21) + randomInt(0, 580_000) * 86_400_000)`. `D = startOfTehranDay(now)` is that day at 20:30:00Z.

| Row in `payment_settlements`         | Amount          | Counts in |
| ------------------------------------ | --------------- | --------- |
| order 1, `D` − 1 s (20:29:59Z)       | 1 000           | 7, 30     |
| order 1 again, `D` (20:30:00Z)       | 2 000           | 1, 7, 30  |
| `D` − 6 days                         | 4 000           | 7, 30     |
| `D` − 6 days − 1 s                   | 8 000           | 30        |
| `D` − 29 days                        | 16 000          | 30        |
| `D` − 29 days − 1 s; `D` + 1 day     | 32 000; 256 000 | none      |
| kind `late`, `mismatch`, both at `D` | 64 000; 128 000 | none      |

Refunds by `transferredAt`: `paid` at `D` 100 (`return`); `paid` at `D` − 6 days 200 (cause `null`); `paid` at `D` − 7 days 3 200 (`other`). Left out, all at `D`: `verification-incident` 400, `pending` 800, `rejected` 1 600.

```ts
assert.deepEqual(await readIncome(req, now), [
  { days: 1, payments: 1, received: 2_000, returned: 100 },
  { days: 7, payments: 3, received: 7_000, returned: 300 },
  { days: 30, payments: 5, received: 31_000, returned: 3_500 },
]);
```

Empty: `now` in 2001 gives three rows of zeros (numbers, not strings) and `[]` from `readBestSellers`. Best sellers: model A sold 3 (`paid`) and 2 (`delivered`, `D` − 29 days), B 4 (`processing`), C 100 (`pending-payment` and `cancelled`), A 50 more one second before the window → A 5, B 4; with `limit` 1 only A. A title that changed between two orders shows the newer one.

- [x] **Step 2: Write the failing access test.** For `IncomeWidget` and `BestSellersWidget` as **employee**, which is what `render-widget` calls when somebody asks for the slug: the result is `null`, a spy on `payload.db.drizzle.execute` has 0 calls, and there are 0 log records. As admin with zeros: no «NaN», no "بازگشت وجه" line. As admin with an `execute` that rejects, for each of the two: title and failure sentence, nothing thrown, exactly one log record.
- [x] **Step 3:** Run `cd apps/cms && bun test src/admin/widgets`. Expected: FAIL with "Cannot find module".
- [x] **Step 4: Implement.** The first line of both widgets is `if (!isAdmin(req.user)) return null;`. Income is one statement with a `FILTER` per window, for `payment_settlements` and for `order_refunds`; every window ends at `startOfTehranDay(now, -1)`, because staff type `transferred_at`. Use `cause IS DISTINCT FROM 'verification-incident'`: `<>` would lose rows without a cause. Best sellers groups `order_items` by `product_snapshot_variant_id`, most pieces first, then by that id. Amounts are Toman.
- [x] **Step 5:** Register `income` (full) and `best-sellers` (medium) for admins only; extend the layout test: employee 4, admin 6. Generate the import map and the types. Run step 3 with `TEST_DATABASE_URL`. Expected: PASS.
- [x] **Step 6: Check in the panel** as admin: a paid test order raises «امروز» by its amount once, and sending the same payment event again changes nothing (check 22). At 390 the three tiles stand under each other.
- [x] **Step 7: Commit** `feat(cms): show received money and best sellers to admins`

### Task 18: System health

**Files:**

- Create in `apps/cms/src/admin/widgets/`: `_system-health.service.ts`, `system-health.comp.tsx`
- Rename: `apps/cms/src/modules/sms/_credit.service.ts` → `credit.service.ts` (a file with `_` may not leave its module, ST-05)
- Modify: `modules/sms/admin.operations.ts:7`, `modules/sms/index.ts` (export `readSmsCredit`), `dashboard.config.ts`
- Test: `system-health.comp.test.tsx`

**Interfaces:**

- Consumes: `readSmsSettings`, `readSmsCredit` from `@/modules/sms`; `startOfTehranDay`; `formatStaffDateTime`, `formatStaffNumber`
- Produces: `readSystemHealth` (ledger)

- [x] **Step 1: Write the failing test** with a stubbed payload and `now = 2026-12-23T12:00:00Z`. The three `payload.count` calls have `overrideAccess: false`, the admin as `user`, and exactly these conditions:
  - `sms-messages`: `status` equals `failed`, `updatedAt` greater than or equal `2026-12-22T12:00:00.000Z` (the time it failed, as in `_failing-alert.service.ts`);
  - `payment-settlements`: `kind` in `["late", "mismatch"]`, `createdAt` greater than or equal `2026-11-23T20:30:00.000Z`;
  - `payment-events`: `name` equals `onInvoicePaid`, `dispatchedAt` exists `false`, `createdAt` less than `2026-12-23T11:50:00.000Z`.

  Card: SMS on and three zeros → only the credit and "بدون مشکل"; a fault shows only its own row; SMS off → its sentence, and no "بدون مشکل"; credit `null` → the text for a missing value, never «۰» or «NaN». An employee gets `null`, 0 reads and 0 log records. A read that rejects: title and failure sentence, nothing thrown, exactly one log record.

- [x] **Step 2:** Run `cd apps/cms && bun test src/admin/widgets/system-health.comp.test.tsx`. Expected: FAIL with "Cannot find module".
- [x] **Step 3: Implement.** Local API, no SQL. Role check first, as in Task 17. Print the credit with «ریال», the unit of the SMS settings page. Texts: copy file, §کارت‌های دیگر شروع کار.
- [x] **Step 4:** Register it as `medium` for admins; the layout test ends at employee 4, admin 7, in the order of design §3.3. Generate the import map and the types. Run `bun test src/admin/widgets src/modules/sms`. Expected: PASS.
- [x] **Step 5: Check in the panel** at 768, 1024 and 1440, both roles: 4 and 7 cards, two cards in one row equally high. Make one service throw by hand: its card shows the sentence, the other six stay, the log has one line. Undo the change (proves check 21).
- [x] **Step 6: Commit** `feat(cms): show SMS and payment faults to admins`

### Task 19: Start page header: title, search, results, fresh numbers

**Files:**

- Create in `apps/cms/src/admin/start-page/`: `header.comp.tsx`, `_find.service.ts`, `_refresh-on-return.comp.client.tsx`
- Modify: `apps/cms/src/payload.config.ts` (`admin.components.beforeDashboard: ["@/admin/start-page/header.comp#StartPageHeader"]`), `apps/cms/src/admin/theme/panel.css`
- Test: `_find.service.test.ts`, `header.comp.test.tsx`

**Interfaces:**

- Consumes: `searchWhere` (Task 13), `listUrl` (Task 9), `WidgetCard` (Task 15); the slot gives `payload`, `user`, `permissions` and a resolved `searchParams`
- Produces: `StartPageHeader`, `findEverywhere` (ledger), `RefreshOnReturn(): null`

- [x] **Step 1: Write the failing tests.**
  - `findEverywhere`: the order is orders, custom-orders, customers, inquiries. Every count uses `searchWhere`, `overrideAccess: false` and `user`. A collection without read permission is missing, and nothing is counted for it. `%` and `   ` give `[]` with 0 counts. A count that throws gives `count: null` and one `warn` record `admin.search.failed` with the collection; no record holds the typed text.
  - `StartPageHeader`, rendered inside `AppRouterContext.Provider` (`next/dist/shared/lib/app-router-context.shared-runtime`): a `GET` form to `/admin` with the field `search`, which keeps the typed text. Without `search`, or with an empty one: no result card. Counts 2, 0, `null`, 1 → three rows: «۲», «؟», «۱», each linked to `listUrl(collection, undefined, text)`. `%`, three spaces, or only zeros → the sentence "بدون نتیجه". `search` given twice in the address → the first value.
- [x] **Step 2:** Run `cd apps/cms && bun test src/admin/start-page`. Expected: FAIL with "Cannot find module".
- [x] **Step 3: Implement.** Texts: copy file, §شروع کار and §جست‌وجو در شروع کار. The title is the only `h1`. The form needs no JavaScript. `RefreshOnReturn` calls `router.refresh()` when `visibilitychange` fires and the page is `visible`; no timer.
- [x] **Step 4:** Generate the import map. Run step 2. Expected: PASS.
- [x] **Step 5: Check in the panel** as employee at 390 and 1280: «مریم احمدی», `0912…` and «۰۹۱۲…» give the same numbers here and in the lists they open (check 18); title, search and cards share both edges within 1 px (check 6); the field is at least 44 px high. Change an order's status in a second tab and come back: the numbers change without a reload, and the typed text stays.
- [x] **Step 6: Commit** `feat(cms): search every order and person from the start page`

### Task 20: `orderLink` on refunds

**Files:**

- Create: `apps/cms/src/admin/lists/refund-order-link.comp.tsx`, `apps/cms/src/shared/lib/_admin-view-payments.constants.ts` (`order-refunds`; Task 39 adds the rest)
- Modify: `apps/cms/src/modules/refunds/payment-refund.collection.ts:8,31-33`, `apps/cms/src/shared/lib/_admin-views.constants.ts`
- Test: `apps/cms/src/admin/lists/refund-order-link.comp.test.tsx`

**Interfaces:**

- Consumes: `applyListView`, `adminViews` (Task 14), `listUrl`
- Produces: `RefundOrderLinkCell(props: DefaultServerCellComponentProps)`, `RefundOrderLinkField(props: UIFieldServerProps)`; the field `{ name: "orderLink", type: "ui", label, admin: { components: { Cell, Field } } }` as first field of the collection

- [x] **Step 1: Write the failing test.** A payment with `order: 7` → a link to `/admin/collections/orders/7` with the text of the copy file (§بازگشت وجه — `order-refunds`); with `customOrder: 9` → `/admin/collections/custom-orders/9`; payment not found → «—» and no link. The Field also shows the help text. The Field reads with `overrideAccess: false` and `req.user`; without an admin it renders nothing and reads nothing.
- [x] **Step 2:** Run `cd apps/cms && bun test src/admin/lists/refund-order-link.comp.test.tsx`. Expected: FAIL with "Cannot find module".
- [x] **Step 3: Implement.** Read `payments` by id with `depth: 0`, `disableErrors: true` and only `order` and `customOrder`. The list gives a Cell `payload` and `rowData`, but no user. So the Cell reads with `overrideAccess: true` and carries the comment "Deliberate overrideAccess exception: the Cell gets no user. `rowData` can be invented by any staff member in a hand-made call, so show only what all staff may read: the order of a payment." That is one small read per row, 25 rows per page. Columns and tabs from Appendix B, no `search`; `defaultColumns` leaves the collection file.
- [x] **Step 4:** Run `pnpm -C apps/cms generate:importmap`, `generate:types` and step 2. Expected: PASS. `migrate:create schema-check --skip-empty` creates no file, because a `ui` field has no column.
- [x] **Step 5: Check in the panel** at 1280: as admin, the refund row of «کارهای منتظر شما» opens the list, and one click there opens the right order, for a normal and a custom order. As employee, `/admin/collections/order-refunds` shows no refund, and the start page has no refund row.
- [x] **Step 6: Commit** `feat(cms): lead from a refund to its order`

---

## Phase 4. Orders and custom orders

_Tasks 21 to 27._ An order page says in one sentence what to do next and has one main button for it. The details stand in three tabs below.

### Task 21: Status words and field texts of the order entities

**Files:**

- Create: `packages/schema/src/modules/orders/labels.constants.ts`, `packages/schema/src/modules/custom-orders/labels.constants.ts`, `packages/schema/src/modules/payments/refund-labels.constants.ts`
- Modify: `packages/schema/package.json:19-36` (exports), the `index.ts` of the three modules (add `export * from` the new file)
- Modify (texts): `packages/schema/src/modules/orders/{order,item,event}.entity.ts`, `payments/{payment,refund}.entity.ts`, `custom-orders/{custom-order,event,file,adjustment}.entity.ts`, `customers/address.entity.ts:10-20`, `checkout/shipping-method.entity.ts:24-27,34-43,93`, `fields/semantic-fields.util.ts:192-204`
- Modify (names, page texts): `apps/cms/src/modules/orders/{order,item,event}.collection.ts`, `payments/payment.collection.ts`, `refunds/payment-refund.collection.ts`, `custom-orders/{custom-order,event,file,adjustment}.collection.ts`
- Test: `labels.constants.test.ts` beside each `labels.constants.ts`, `packages/schema/src/modules/payments/refund-labels.constants.test.ts`

**Interfaces:**

- Produces: `orderStatusLabels`, `orderEventLabels` (`@repo/schema/orders/labels`); `customOrderStatusLabels`, `customOrderEventLabels` (`@repo/schema/custom-orders/labels`); `refundStatusLabels`, `refundCauseLabels` (`@repo/schema/payments/refund-labels`). Each is `as const satisfies Record<Value, string>`.
- Produces: tuples `orderEventTypes` (`event.entity.ts`), `refundStatuses`, `refundCauses` (`refund.entity.ts`), with today's values in today's order; `inverseJoinField(collection: string, on: string, label?: string)`; `trackingUrlTemplateField(options?: { description?: string })`.

- [x] **Step 1: Write the failing tests.** For each map: its keys equal the tuple as a set, and every value matches `/[\u0600-\u06ff]/u`. For each select that uses a map (`status` and `type` of both domains, `fromStatus`, `toStatus`, refund `status` and `cause`): the options of `payloadFields(entity).all()` carry exactly the words of the map (pattern: `orders/order.entity.test.ts`). Pinned words: order `processing` «در حال آماده‌سازی», custom order `awaiting-balance` «در انتظار پرداخت باقی‌مانده», refund `pending` «در انتظار واریز».
- [x] **Step 2:** Run `cd packages/schema && bun test src/modules/orders src/modules/custom-orders src/modules/payments`. Expected: FAIL with "Cannot find module".
- [x] **Step 3: Implement the maps.** Words: copy file §۴. `customOrderStatusLabels` moves out of `custom-order.entity.ts:29-41`; the private `customOrderEventTypeLabels` (`event.entity.ts:30-48`) moves and becomes `customOrderEventLabels`. A labels file imports the value types with `import type` only; the entities import the maps. Add three exact lines to `exports`, for example `"./orders/labels": "./src/modules/orders/labels.constants.ts"`; without them the pattern `./orders/*` resolves to an entity file.
- [x] **Step 4: Set the other texts of copy file §۴.** Every field and option named there gets its label in the entity, also where the copy says «بدون تغییر» (then the word of the column «متن فعلی»). The marks «(فنی)» and «(خارج از فرم)» are places, not help texts. `addressSnapshotFields` and `shippingMethodSnapshotFields` are shared with other screens: they get labels only. `replacedAt` (`custom-orders/file.entity.ts:53-56`) also gets `admin: { readOnly: true }` in its `overrides`. `trackingUrlTemplateField()` prints no help in the order snapshot, and `shipping-method.entity.ts:93` passes today's sentence. Page names go into `labels`, page help into `admin.description`, and `orderActions` and `customOrderActions` get the label «کار بعدی». The message in `payment.collection.ts:33` stays.
- [x] **Step 5:** Run `cd packages/schema && bun test`, then `cd apps/cms && bun test src/shared/lib src/modules/orders src/modules/custom-orders`, then from the repo root `pnpm check-types` and `pnpm check-payload-schema-coverage`. Expected: PASS.
- [x] **Step 6:** Run `cd apps/cms && pnpm payload migrate:create schema-check --skip-empty`. Expected: no file.
- [x] **Step 7: Commit** `feat(schema): keep the order, custom order and refund words in one place`

### Task 22: Staff views return the receiver and the tracking link, and offer the code correction (B5)

**Files:**

- Modify: `packages/contracts/src/modules/customers/projection.schema.ts`, `customers/index.ts`, `cms/index.ts:19`, `orders/projection.schema.ts:54-86`, `custom-orders/custom-order.schema.ts:327-377`
- Create: `apps/cms/src/modules/orders/receiver.mapper.ts`
- Modify: `apps/cms/src/modules/orders/{index.ts,order.mapper.ts:60-64,_staff-view.operations.ts:61-98,lifecycle.service.ts:144-189}`, `apps/cms/src/modules/custom-orders/_staff-view.operations.ts:95-169`, `apps/cms/src/admin/order-actions/panel.comp.tsx:23-62,80-125`
- Test: `apps/cms/src/modules/orders/receiver.mapper.test.ts` (new), `orders/lifecycle.service.test.ts:335-339`, `orders/order.operations.integration.test.ts:79-101`, `custom-orders/_staff.operations.integration.test.ts:269-292`, `apps/cms/src/admin/custom-orders/panel.comp.test.tsx:12-81`

**Interfaces:**

- Produces: `staffReceiverSchema`, `type StaffReceiver = { address: string; mobile: string; name: string; postalCode: string }` (contracts, `customers`). `mobile` is `canonicalPhoneSchema`, `postalCode` is `canonicalPostalCode`, the other two are `z.string().min(1)`: outputs run through `z.encodeAsync`, so no field schema with a transform. The CMS imports the type with `import type { StaffReceiver } from "@repo/contracts/cms"`.
- Produces: `receiver` in `staffOrderViewSchema` and `customOrderStaffViewSchema`, for every status; `order.trackingUrl: z.url().nullable()` in `staffOrderViewSchema`; `"set-tracking-code"` as last member of `staffOrderActions`.
- Produces: `staffReceiver(snapshot: Order["shippingAddressSnapshot"]): StaffReceiver`, exported from `@/modules/orders`; `orderTrackingUrl(order: Order): string | null` becomes an export of `order.mapper.ts`.

- [x] **Step 1: Write the failing tests.**
  - `receiver.mapper.test.ts`: province «تهران», city «ری», line «خیابان آزادی», plaque `12`, unit `3` give the address «تهران، ری، خیابان آزادی، پلاک 12، واحد 3»; with `unit: null` the last part is missing; the name is first and last name with one space.
  - `lifecycle.service.test.ts:335`: for both roles a shipped order gives `["delivered", "set-tracking-code"]`; `processing` does not contain `"set-tracking-code"`.
  - Both integration tests: `view.receiver` equals the fixture address («تهران، تهران، خیابان آزمایش، پلاک 1»); the normal order also has `trackingUrl: null`.
- [x] **Step 2:** Run `cd apps/cms && bun test src/modules/orders/receiver.mapper.test.ts src/modules/orders/lifecycle.service.test.ts`. Expected: FAIL with "Cannot find module './receiver.mapper'" and with the missing `"set-tracking-code"`.
- [x] **Step 3: Implement** schema, mapper and both handlers. `customers/index.ts` exports schema and type; `cms/index.ts` exports only the type (`export type { StaffReceiver }`), so `public-surface.util.test.ts` stays as it is. `staffActions` adds the new action when `status === "shipped"`.
- [x] **Step 4: Keep the old panel compiling.** In `panel.comp.tsx`, `actionLabels` and `callAction` take `Exclude<StaffOrderAction, "set-tracking-code">`, and the list of buttons leaves this action out. No correction form here; Task 25 replaces the file. Add a `receiver` to `baseView` in the custom order panel test.
- [x] **Step 5:** Run `cd packages/contracts && bun test`, `cd apps/cms && bun test src/modules/orders src/modules/custom-orders src/admin` (with `TEST_DATABASE_URL`), then from the repo root `pnpm check-types`. Expected: PASS.
- [x] **Step 6: Commit** `feat(cms): return the receiver and the tracking link in the staff order views`

If the owner answers "no" to B5: leave out the action, its test and the narrowing of Step 4. The rest stays.

### Task 23: Next-step functions

**Files:**

- Create: `apps/cms/src/shared/ui/next-step.types.ts`, `apps/cms/src/admin/order-actions/_next-step.util.ts`, `apps/cms/src/admin/custom-orders/_next-step.util.ts`, `apps/cms/src/shared/ui/next-step.constants.ts` (texts that both order kinds share)
- Test: `_next-step.util.test.ts` beside each util

**Interfaces:**

- Consumes: `formatToman` (Task 9), `workQueues` (Task 9), `staffActions` (`modules/orders/lifecycle.service.ts`), `staffCustomOrderActions(status, role)` (`modules/custom-orders/lifecycle.service.ts`)
- Produces: `NextStep` as in the ledger, in `next-step.types.ts`. `sentence` holds the whole text, with «بعد از آن…». `followUp` is only the quiet line for an employee; for an admin it is `undefined`.

```ts
export type OrderMainAction = "delivered" | "processing" | "shipped";
export function orderNextStep(input: {
  hasOpenRefund: boolean;
  isAdmin: boolean;
  status: OrderStatus;
  trackingRequired: boolean;
}): NextStep<OrderMainAction>;
export type CustomOrderMainAction =
  | "awaiting-balance"
  | "delivered"
  | "design-review"
  | "in-production"
  | "shipped";
export function customOrderNextStep(input: {
  balanceDue: number;
  isAdmin: boolean;
  status: CustomOrderStatus;
  trackingRequired: boolean;
}): NextStep<CustomOrderMainAction>;
```

`OrderStatus` is `(typeof orderStatuses)[number]` (`@repo/schema/orders/order`); `CustomOrderStatus` comes from `@repo/schema/custom-orders/custom-order`.

- [x] **Step 1: Write the failing tests.** Loop over `orderStatuses` and `customOrderStatuses` with both roles:
  - The sentence is not empty and equals the row of the copy file, §جمله کار بعدی (both tables), for both values of `trackingRequired`.
  - `mainAction` is `null` or a member of the server's actions; every action of the server except `cancel`/`cancelled` and `set-tracking-code` equals `mainAction`. So there is at most one main button.
  - `followUp` for an employee is as in design §4.4, decision 7, and `undefined` in all other statuses.
  - `in-production` and `awaiting-balance` with `balanceDue: 1_250_000` contain `formatToman(1_250_000)`; `in-production` with `0` and with `-1` gives the sentence without an amount.
  - `cancelled` with `hasOpenRefund: true` gives the longer sentence to an admin only.
  - Queues: the statuses of `workQueues` for `orders` equal, each exactly once, the statuses where an employee has a `mainAction`; the same for `custom-orders`.
- [x] **Step 2:** Run `cd apps/cms && bun test src/admin/order-actions src/admin/custom-orders/_next-step.util.test.ts`. Expected: FAIL with "Cannot find module".
- [x] **Step 3: Implement** both with `match(status)…exhaustive()`.
- [x] **Step 4:** Run the command of Step 2. Expected: PASS.
- [x] **Step 5: Commit** `feat(cms): say the next step of each order status`

### Task 24: Shared panel pieces

**Files:**

- Create in `apps/cms/src/shared/ui/`: `staff-panel.hook.ts`, `panel-block.hook.ts`, `_panel-call.service.ts`, `panel-frame.comp.client.tsx`, `next-step-card.comp.client.tsx`, `confirm-block.comp.client.tsx`, `tracking-code-field.comp.client.tsx`, `panel-button.comp.tsx`, `summary-list.comp.tsx`, `timeline.comp.tsx`
- Create in `apps/cms/src/shared/lib/`: `operation-error-text.util.ts`, `tracking-code.util.ts`
- Modify: `apps/cms/src/admin/theme/panel.css`
- Test: `shared/ui/_panel-call.service.test.ts`, `shared/ui/staff-panel.comp.test.tsx`, `shared/lib/operation-error-text.util.test.ts`, `shared/lib/tracking-code.util.test.ts`

**Interfaces:**

- Consumes: `StaffReceiver` (type from `@repo/contracts/cms`, Task 22), `StatusTone`, `formatStaffDateTime` (Task 9), tokens and `panel.css` (Task 6)
- Produces (import each file itself; no index):

```ts
// staff-panel.hook.ts
export type PanelState<View> = { kind: "failed" } | { kind: "loading" } | { kind: "ready"; view: View };
export type PanelRefusal = { place: string; text: string };
export type RunPanelCall = (call: () => Promise<unknown>, options: { conflict?: string; done?: string; onLost?: () => void; onUnsent?: () => void; place: string }) => Promise<boolean>; // onUnsent: stopped in the browser with an `UnsentError` (`shared/lib/unsent.errors.ts`). onLost: nobody knows whether it is saved; the form forgets its text, and the sentence goes to `main`
export function useStaffPanel<View>(load: () => Promise<View>): { blocked: string | null; busy: boolean; dismiss: () => void; refusal: PanelRefusal | null; retry: () => void; run: RunPanelCall; state: PanelState<View> };
// panel-block.hook.ts: open and closed state of a block. Lives outside the block; `opener` is the `ref` of the button that opens it; a block that is no longer offered closes by itself and keeps its refusal
export type PanelBlock = { close: () => void; isOpen: boolean; open: () => void; opener: RefObject<HTMLButtonElement | null> };
export function usePanelBlock(dismiss: () => void, isOffered: boolean): PanelBlock;
// panel-notice.util.ts: the `notice` of the first card. `drawnPlaces`: the places that show their own refusal now
export function panelNotice(input: { drawnPlaces: readonly string[]; refusal: PanelRefusal | null }): string | null;
export function refusalAt(refusal: PanelRefusal | null, place: string): string | null;
// panel-blocked.provider.tsx: tells every button and box of a panel why it waits; `PanelBlockedNote` is the quiet line in a lower card
PanelBlockedProvider, usePanelBlocked, PanelBlockedNote
// _panel-call.service.ts
export function runPanelCall(call: () => Promise<unknown>, options: Parameters<RunPanelCall>[1], effects: { refresh: () => void; reload: (mayKeepOldView: boolean) => Promise<boolean>; toast: (text: string) => void }): Promise<PanelRefusal | null>; // reload: whether the read worked
export function stateAfterReload<View>(current: PanelState<View>, next: PanelState<View>, mayKeepOldView: boolean): PanelState<View>;
// shared/lib
export function operationErrorText(error: unknown, conflict?: string, unnamed?: string): string;
export function checkTrackingCode(text: string, required: boolean): { code: string; ok: true } | { message: string; ok: false };
// components
PanelFrame<View>({ children: (view: View) => ReactNode; className: string; refusal: PanelRefusal | null; retry: () => void; state: PanelState<View> })
NextStepCard({ children?: ReactNode; createdAt: string; followUp?: string; mainButton?: ReactNode; notice: string | null; quietButtons?: ReactNode; receiver?: StaffReceiver; sentence: string; status: { label: string; tone: StatusTone } })
ConfirmBlock({ busy: boolean; confirmLabel: string; consequence: string; onCancel: () => void; onConfirm: (reason: string) => void; reasonLabel: string; refusal: string | null })
TrackingCodeField({ busy: boolean; error: string | null; help?: string; id: string; onChange: (text: string) => void; onSaveOnly?: () => void; required: boolean; value: string })
TrackingCorrection({ block: PanelBlock; busy: boolean; canCorrect: boolean; code: string | null; onSave: (code: string) => Promise<boolean>; refusal: string | null; trackingUrl: string | null }) // same file as TrackingCodeField
PanelTextField({ action?: ReactNode; busy: boolean; error: string | null; help?: string; id: string; label: string; maxLength?: number; onChange: (text: string) => void; reading?: string; value: string }) // one line, left to right; added in Task 25
PanelReasonField({ busy: boolean; id: string; isMissing: boolean; label: string; onChange: (text: string) => void; ref?: Ref<HTMLTextAreaElement>; value: string }) // added in Task 26
CancelOrder({ block: PanelBlock; busy: boolean; consequence: string; onConfirm: (reason: string) => void; reasonLabel: string; refusal: string | null }) // the quiet button and its question; added in Task 26
PanelButton({ children: ReactNode; disabled?: boolean; sendsNothing?: boolean; kind: "danger" | "main" | "quiet"; onClick: () => void; ref?: Ref<HTMLButtonElement> }) // disabled: `aria-disabled` and an ignored click
SummaryList({ rows: { label: string; value: ReactNode }[] })
Timeline({ entries: { actor: string; actorType: "customer" | "service" | "staff" | "system"; at: string; code?: string; note?: string; title: string }[] })
```

- [x] **Step 1: Write the failing tests.** All texts: copy file, §کد رهگیری to §وقتی کاری انجام نمی‌شود.
  - `operationErrorText`: a `CMSOperationError` of each of the six codes gives its row; `CONFLICT` with a second argument gives that argument; `new Error("x")` gives the row «خطای بی‌نام».
  - `checkTrackingCode`: `" ۱۲۳۴-AB "` gives `{ code: "1234-AB", ok: true }`; `""` is ok when not required and the "empty" sentence when required; `"ab"`, 65 letters and `"کد۱۲"` give the "wrong code" sentence. `orderBounds.trackingCode` deep-equals `customOrderBounds.trackingCode`; the check reads the first.
  - `runPanelCall`: success with `done` calls `toast(done)`, `reload`, `refresh` once each, in this order; success without `done` calls none of them (file download); a certain refusal gives `{ place, text }`, calls `reload` once, and neither `toast` nor `refresh`; an unknown outcome and a `CONFLICT` also call `refresh`, once a read has worked.
  - `staff-panel.comp.test.tsx` (`renderToStaticMarkup`): the frame shows the waiting text, the failure with its button, and the view; the card shows the receiver's four rows only with `receiver`: `+989121234567` prints as `<bdi dir="ltr">0912 123 4567</bdi>` (`formatIranMobile`), the postal code with Latin digits in `<bdi dir="ltr">`; `notice` has `role="alert"`; `Timeline` renders `<details>` without `open`, prints «همکار» for `staff` and «سامانه» for `service` and `system`, and the empty text for `[]`; `TrackingCorrection` without `canCorrect` and without `trackingUrl` renders nothing.
- [x] **Step 2:** Run `cd apps/cms && bun test src/shared/ui src/shared/lib/operation-error-text.util.test.ts src/shared/lib/tracking-code.util.test.ts`. Expected: FAIL with "Cannot find module".
- [x] **Step 3: Implement.** Only `staff-panel.hook.ts` imports from `@payloadcms/ui` (`toast`, `useFormModified`, `useRouteCache`); it is the only place that calls `clearRouteCache()`.
  - A reload keeps the state `ready` until the new view is there, so typed text survives. `load` must be a stable callback. A failed first load sets `failed`; keep the comment of `panel.comp.tsx` on why the browser does not log.
  - `blocked` is the sentence for unsaved form changes, or `null`. The panels pass `notice = panelNotice(…)`: `blocked`, and every refusal that no block on the screen shows.
  - `ConfirmBlock` draws the open block; the parent owns open and closed. An empty reason shows its sentence and calls nothing; `maxLength` is 500; the reason is trimmed.
  - `TrackingCorrection`: the first click on the quiet button opens the field with the stored code and the help text; «ذخیره کد» then saves, and «انصراف» closes. An unchanged code closes without a call; `onSave` returning `true` closes.
- [x] **Step 4: Styles in `panel.css`**, tokens only: card padding `--card-pad`, 24 px between cards, 8 px from label to field; `kind="danger"` uses the danger token; up to 768 px the main button has `inline-size: 100%` and at least 44 px height, and quiet buttons sit under it; the loading shimmer has the height of the card and stops under `prefers-reduced-motion`. Run the token check of Task 6.
- [x] **Step 5:** Run the command of Step 2, `pnpm check-types`, `pnpm lint`. Expected: PASS.
- [x] **Step 6: Commit** `feat(cms): add the shared pieces of the order panels`

### Task 25: Normal order panel with the refund card

**Files:**

- Create: `apps/cms/src/admin/order-actions/_panel-view.comp.tsx`, `_refund-card.comp.tsx`, `_settlement-check.util.ts` and `_cancel-consequence.util.ts` with their tests, `_operations.adapter.test.ts`, `panel.comp.test.tsx` (same folder); `apps/cms/src/shared/ui/panel-text-field.comp.tsx`
- Modify: `panel.comp.tsx` (rewrite), `_events.comp.tsx` (maps events to `Timeline`)
- Delete: `_refund-list.comp.tsx`, `_pending-refund-forms.comp.tsx`

**Interfaces:**

- Consumes: everything of Tasks 21 to 24; `statusTone("orders", status)`; `isAdmin` from `@/shared/lib/principal.access` (this file, not the index with server code)
- Produces: `OrderPanelView(props: { blocked: string | null; busy: boolean; dismiss: () => void; isAdmin: boolean; refusal: PanelRefusal | null; run: RunPanelCall; view: StaffOrderView })`; `RefundCard({ blocked, busy, dismiss, orderedAt, refunds, refusal, rejection, run })`. The export `OrderActionsPanel`, its path and the root class `order-actions` stay: `order.collection.ts:57` and `form.css` find the panel by them.

- [x] **Step 1: Write the failing tests** (`renderToStaticMarkup`, a `baseView` with status `paid`):
  - Employee on `paid`: the sentence, one main button «شروع آماده‌سازی», the quiet line, no «لغو سفارش», no receiver. Admin with `actions: ["processing", "cancel"]`: «لغو سفارش», no quiet line.
  - `processing` with `trackingRequired: true`: receiver rows and the code field; with `false`: receiver rows, no code field. No other status shows the receiver.
  - `shipped` with `set-tracking-code` and a `trackingUrl`: «اصلاح کد رهگیری» and the link with `rel="noreferrer"`; without the action only the link.
  - A `mainAction` that is missing in `view.actions` draws no button. `blocked` disables every panel button and shows its sentence once.
  - Refund card: missing for an employee and for `refunds: []`; a pending refund shows amount, cause, status, the account and both fields; without an account the sentence of the copy file; a paid refund shows its reference and date and no field.
  - An event with `metadata.trackingCode` has the title «اصلاح کد رهگیری» and the code in `<bdi dir="ltr">`.
- [x] **Step 2:** Run `cd apps/cms && bun test src/admin/order-actions`. Expected: FAIL with "Cannot find module".
- [x] **Step 3: Implement the view.** Order on the page: `NextStepCard`, `RefundCard`, `Timeline`. `hasOpenRefund` is `view.refunds.some(({ status }) => status === "pending")`. Every member of `view.actions` has one place, through `match(action)…exhaustive()`. Texts and toasts: copy file §۳. `run` places: `main`, `cancel`, `tracking`, `refund-<id>-settle`, `refund-<id>-reject`; the refusal appears beside the button of its place.

| Deed             | Call (`panelOperationsClient()`, `shared/lib/panel-operations.adapter.ts`)                                                                               | Own `CONFLICT` sentence |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| Forward step     | `orders.transition({ orderId, status, trackingCode? })`; the code only for `shipped` and only when not empty                                             | no                      |
| Cancel           | `orders.cancelByStaff({ orderId, reason })`; consequence "unpaid" for `pending-payment`, "paid" for all others                                           | yes                     |
| Correct the code | `orders.setTrackingCode({ orderId, trackingCode })`                                                                                                      | no                      |
| Settle           | `payments.settleRefund({ refundId, transferReference, transferredAt })`; empty date = now, else `parseJalaliDate`, from the day of the order until today | yes                     |
| Reject           | `payments.rejectRefund({ note, refundId })`, through `ConfirmBlock`                                                                                      | no                      |

Before a call, `checkTrackingCode`, an empty reference and an unreadable date show their sentence and send nothing. Sheba and card number print through `formatSheba` and `formatCardNumber` (`@nexload-sdk/persian/bank`).

- [x] **Step 4: Implement `panel.comp.tsx`:** `useDocumentInfo().id` (no id: `null`), `useAuth()`, `useStaffPanel`, `PanelFrame` with class `order-actions`, `OrderPanelView`.
- [x] **Step 5:** Run the command of Step 2, `pnpm check-types`, `pnpm lint`. Expected: PASS.
- [x] **Step 6: Check in the running panel** at 390 and 1280 px. A grey panel card inside the grey form card is expected until Task 27 adds the tabs; do not repair it here. As employee: take a paid test order with the provider `post` to delivered with three clicks and one code; status, dates in the form and the menu count change without a reload; repeat an old step in a second tab and read the conflict sentence (proves check 10). As admin: cancel a paid order; the refund card appears and settles (proves check 11). At 390 px the main button is as wide as the card's content and at least 44 px high (`getBoundingClientRect`; part of checks 14 and 15).
- [x] **Step 7: To prove:** after `clearRouteCache()` the form fields show the new values. Fallback: the hook calls `window.location.reload()` instead of `clearRouteCache()`, for calls with `done` only.
- [x] **Step 8: Commit** `feat(cms): show the next step and the refund on the order page`

### Task 26: Custom order panel

**Files:**

- Create: `apps/cms/src/admin/custom-orders/_design-card.comp.tsx`, `_account-card.comp.tsx`, `_operations.adapter.test.ts` (same folder, as all below); `apps/cms/src/shared/ui/{cancel-order.comp.client.tsx,panel-reason-field.comp.tsx,order-deeds.constants.ts}`, which both order panels use
- Modify: `_panel-view.comp.tsx`, `panel.comp.tsx`, `_events.comp.tsx`, `_placements.comp.tsx`, `fabric-need.comp.tsx:14`
- Delete: `_transition-actions.comp.tsx`, `_money-section.comp.tsx`, `_adjustment-form.comp.tsx`, `_money.util.ts`, `_timestamp.util.ts`, `_panel.types.ts`
- Test: `panel.comp.test.tsx:83-235` (rewrite; the print card test at 238-273 keeps its assertions)

**Interfaces:**

- Consumes: Tasks 21 to 24; `formatToman`, `formatStaffDateTime`, `statusTone("custom-orders", status)` (Task 9)
- Produces: `CustomOrderPanelView` with the props of `OrderPanelView` (its `view` is `CustomOrderStaffView`) plus `filePreviews` and `onDownloadFile` as today; `DesignCard`, `AccountCard`; `parseAdjustmentAmount(raw: string): number | null` moves to `_adjustment-check.util.ts`, with its tests. `CustomOrderActionsPanel`, its path and the root class `custom-order-actions` stay.

- [x] **Step 1: Print the old card, then change the tests.** Before any change, open a custom order in the running panel (make one with `createFixtureCustomOrder` if there is none) and print its workshop card to `.superpowers/print-before.pdf`; Step 5 and check 16 need it. Then remove the assertions on the texts and the payments table that go. Add:
  - `design-review`, employee: main button «شروع تولید», the quiet line, no «تغییر مبلغ»; admin with `add-adjustment`: «تغییر مبلغ».
  - `ready-to-ship`: receiver rows, the code field with the stored code and «فقط ذخیره کد», for both values of `trackingRequired`; with `false` the label says «(اختیاری)».
  - «کلاه و طرح» is `<details open>` when `actions` has `replace-file`, else `<details>` without `open`.
  - Account with `depositPaid: 2_500_000`, `balanceAmount: 2_500_000`, `balancePaid: 1_000_000`: total `formatToman(5_000_000)`, paid `formatToman(3_500_000)`, left `formatToman(1_500_000)`; `adjustments: []` shows the empty text; the string «پرداختی ثبت نشده است.» is gone.
  - The tracking events of today's test keep both titles «ثبت کد رهگیری» and «اصلاح کد رهگیری» with their codes.
- [x] **Step 2:** Run `cd apps/cms && bun test src/admin/custom-orders`. Expected: FAIL in the changed tests (the old view has no «کلاه و طرح»); the print card test passes.
- [x] **Step 3: Implement.** Order on the page: `NextStepCard`, `DesignCard`, `AccountCard`, `Timeline`, `WorkshopPrintCard`. Texts: copy file §۳.
  - Call site: `balanceDue = view.balanceAmount - view.balancePaid`. Account: total `balanceAmount + depositPaid`, paid `depositPaid + balancePaid`, left `balanceDue`. A negative amount change prints `-` before the amount, as `formatSignedToman` does today. «تغییر مبلغ» opens the form in place; a saved change closes it.
  - The main button calls `transition({ customOrderId, status, trackingCode? })`, cancel calls `cancel({ customOrderId, reason })`, both code buttons call `setTrackingCode({ customOrderId, trackingCode })`. `cancel` has the `CONFLICT` sentence of the normal order. The match arm for `"ready-to-ship"` gives `null` with the comment that the server never offers it.
  - «چاپ کارت کارگاه» is a quiet button of the first card in every status. `print-card.comp.tsx` and `_color-size-table.comp.tsx` do not change, and the print card is never inside `<details>`, because a closed one does not print.
  - `replaceFile` keeps the chosen file and the reason when it is refused, and clears them when it is saved. `downloadFile` goes through `run` without `done`. The preview effect of `panel.comp.tsx:79-112` stays.
- [x] **Step 4:** Run `cd apps/cms && bun test src/admin`, `pnpm check-types`, `pnpm lint`; `rg "_money.util|_timestamp.util|_panel.types" apps/cms/src` finds nothing. Expected: PASS.
- [x] **Step 5: Check in the running panel** at 390 and 1280 px. A grey panel card inside the grey form card is expected until Task 27 adds the tabs; do not repair it here. As employee take a custom order from `deposit-paid` to `ready-to-ship`, save a code with «فقط ذخیره کد», ship it and correct the code; as admin change the amount and read the three numbers. Compare the print preview with a PDF printed before this task (proves check 16).
- [x] **Step 6: Commit** `feat(cms): show the next step, the design and the account of a custom order`

### Task 27: Form half of the view entries, entries of the orders domain

**Files:**

- Create: `apps/cms/src/shared/lib/admin-form-view.util.ts` (`applyFormView`, `FormEntry`)
- Modify: `apps/cms/src/shared/lib/admin-view.util.ts`, `_admin-view-orders.constants.ts`, `_admin-view-payments.constants.ts`, `_admin-views.constants.ts`, `admin-presentation-plugin.config.ts:22-34` (same folder); `apps/cms/src/admin/theme/form.css`
- Test: `apps/cms/src/shared/lib/admin-form-view.util.test.ts`, `admin-view.util.test.ts`, `payload-config.util.test.ts`

**Interfaces:**

- Consumes: `mapFields`, `withExplicitTimestamps` (Task 2); `applyListView` and the entries `orders` and `custom-orders` with their `list` (Task 14); the entry `order-refunds` with its `list`, and the field `orderLink` (Task 20)
- Produces, in `shared/lib/admin-form-view.util.ts`: `unlessSupport: Condition` (true for an admin, a service account and `null`; for a section, tab or row that support must not see), `applyFormView(fields: Field[], form: FormEntry[], slug: string): Field[]` and:

```ts
export type FormEntry =
  | string
  | [string, string, ...string[]] // a row
  | {
      description?: string;
      fields: FormEntry[];
      open?: boolean;
      section: string;
      when?: Condition;
    } // Condition from "payload"
  | { tabs: { fields: FormEntry[]; label: string; when?: Condition }[] }
  | { row: FormEntry[]; when: Condition } // no title: one of two rows shows, as in discounts
  | { sidebar: string[] }
  | { fields: FormEntry[]; group: string; label?: false }
  | { component: string; ui: string }
  | { canAdd?: boolean; columns: string[]; join: string; sort?: string }
  | { technical: FormEntry[] }
  | { offForm: string[] }
  | { removed: string[] };
```

- [x] **Step 1: Write the failing tests** of `applyFormView` with small hand-made fields and the slug `demo`:
  - Throws `admin view "demo": unknown field "x"`; `admin view "demo": field "a" is placed twice`, also when the second place is in another container; `admin view "demo": field "b" is not placed`, also for `"group.child"` inside a `{ group }`. A string that names a join throws `admin view "demo": join "items" needs { join }`.
  - A field with `admin.hidden: true` that the entry does not name does not throw and comes last, unchanged. A hidden field that the entry places becomes visible.
  - `["a", "b"]` is a `row`. A section without `open` is a `group` without `name`; with `open: false` or `true` a `collapsible` with `initCollapsed` `true` or `false`. Tabs have no `name`. `{ sidebar }` sets `admin.position` and throws below the top level.
  - `{ join }` sets `admin.defaultColumns`, `defaultSort` and `admin.allowCreate: false`; with `canAdd: true` it is `true`.
  - `{ technical }` is a closed `collapsible` «اطلاعات فنی»; its condition is `false` for an employee and `true` for an admin, a service account and `null`. It also works inside a `{ group }`.
  - `{ offForm }` sets only `admin.hidden: true`. `{ removed }` sets `admin.hidden`, `disabled`, `disableBulkEdit`, `disableListColumn` and `disableListFilter` to `true`.
  - `{ ui: "x", component: "@/a#B" }` creates `{ name: "x", type: "ui", admin: { components: { Field: "@/a#B" }, disableBulkEdit: true, disableListColumn: true } }` at its place; the name of a field that exists throws "is placed twice".
  - `when` is the same function as `admin.condition` of the section, of the tab and of the row. `{ row: ["a", "b"], when }` gives `type: "row"` and no condition on `a` or `b`. `description` becomes `admin.description` of the section; `label: false` on a `{ group }` removes the heading of that group.
  - After the call no field with a `name` has an `admin.condition` that it did not have before, and the input array is unchanged.
- [x] **Step 2:** Run `cd apps/cms && bun test src/shared/lib/admin-form-view.util.test.ts`. Expected: FAIL with "applyFormView" not found in the module.
- [x] **Step 3: Implement.** Names inside `{ group }` are relative to the group, and all its visible children must be placed; a group named by a plain string is placed whole. An unnamed container of the input (today only the tabs in `product.collection.ts:101`) is opened, and its fields are placed by name. What this would lose throws: a named tab, a container with a condition or a hidden one, two fields of one name. A field loses its own `admin.position`, unless `{ sidebar }` names it. `when` exists only on sections, tabs and untitled rows: on a named group or a required field, Payload makes the database column nullable. The plugin calls `applyFormView` after texts, timestamps and components and before `applyListView`, only when the entry has a `form`. This task wires collections; the first task with a global entry (Task 39) wires globals.
- [x] **Step 4: Write the entries.** `orders` and `custom-orders` get a `form`; `order-refunds` stays in `_admin-view-payments.constants.ts` and gets only its `form` (Appendix A). The other six are new in `_admin-view-orders.constants.ts`.
  - `orders`, `custom-orders`: design §4.3, table and the bullet "Address". `"orderActions"` and `"customOrderActions"` come first, at the top level. «لغو سفارش» has `when: (data) => data?.status === "cancelled"`. The bracketed names of `items`, `payment` and `payments` are the `columns` of `{ join }`; nested names have a dot (`productSnapshot.title`).
  - `custom-order-adjustments`: form of Appendix A, list of Appendix B.
  - `order-items`, `order-events`, `payments`, `custom-order-events`, `custom-order-files`: every visible field in entity order; the fields that copy file §۴ marks «(فنی)» go to `{ offForm }`, inside their `{ group }` when they are nested. `payments.refunds` is `{ join: "refunds", columns: ["id", "status", "amount", "cause", "transferredAt"] }` in a `{ row, when: unlessSupport }`, because only an admin may read refunds. Its first column is `id`: Payload hangs the open button on the first column only when it has no cell of its own. `list.columns`: Appendix B.
  - `form.css`: on the two order pages a top-level group or collapsible without tabs is a card like the tab body (`--surface-secondary`, `--radius-card`, `--card-pad`), 24 px between the cards. The panel field is excluded.
- [x] **Step 5: Pin the real config** in `payload-config.util.test.ts`: the first field of `orders` is `orderActions` and of `custom-orders` `customOrderActions`; both have one `tabs` field with the three labels of the copy file; the plugin count stays 8.
- [x] **Step 6:** Run `cd apps/cms && bun test src/shared/lib src/modules/orders src/modules/custom-orders`, then `pnpm -C apps/cms generate:importmap`, `pnpm -C apps/cms generate:types`, and from the repo root `pnpm check-types` and `pnpm check-payload-schema-coverage`. Expected: PASS; `payload-types.ts`, old and new, are equal after `sort`.
- [x] **Step 7:** Run `cd apps/cms && pnpm payload migrate:create schema-check --skip-empty`. Expected: no file.
- [x] **Step 8: Check in the running panel** at 390, 1024, 1025 and 1280 px: an employee sees no «اطلاعات فنی» on both order pages, an admin sees it closed and last; no sidebar; `firstName` and `lastName` have the same `top` at 1025 px and not at 1024 px; an order with status `cancelled` shows «لغو سفارش» above the tabs; this section and «اطلاعات فنی» have the same card and edges as the tab body (parts of checks 5, 6 and 14).
- [x] **Step 9: To prove:** an admin saves an order whose joins are `offForm`: the answer is 200 and nothing else changes. Fallback: `{ offForm }` gives a join `admin.condition: () => false` instead of `admin.hidden`; a join has no column, so this is safe.
- [x] **Step 10: Commit** `feat(cms): order the forms of the order pages by the work of the staff`

---

## Field release. `@nexload-sdk/payload-fields` 4.3.0

_Tasks 28 to 32._ Four repairs in the package of the owner. This part runs in another repository, at any time before phase 5, in a session of its own, and it ends before publishing.

### Task 28: The Jalali cell works in a list

**Repository:** this task runs in the SDK repository, the checkout `nexload-sdk` beside the shop's main checkout, on its `main`, with local commits only. Its tests are Node tests against `dist`. Of the Global Constraints, the worktree, the migration check and the check in the panel do not apply here.

**Files:**

- Modify: `packages/payload-fields/src/admin/jalali-date-cell.tsx:9-14`
- Test: `packages/payload-fields/test/validated-text-admin.test.mjs:33-45`

**Interfaces:**

- Produces: `JalaliDateCell`, same props; Payload's `DefaultCell` now always receives `field.type === "text"`

- [x] **Step 1:** Work in the SDK repository as the line above says: all paths are relative to it, the work goes on its `main` (its `AGENTS.md` wants no feature branch), commits stay local, and the tests are Node tests against `dist` (the `test` script builds first). Read its `AGENTS.md` and `skills/payload-fields/{jalali-date,money,slug}/SKILL.md`. Run `git status --short` (leave the untracked `docs/prompts/faralist-nexload-adoption.md` alone; stage by path in every task) and `enola doctor`.
- [x] **Step 2: Write the failing test** in the existing test "Jalali date cell forwards Payload cell props"; its call without `field` stays as it is:

```js
const cell = (field) =>
  JalaliDateCell({
    cellData: "2026-12-23T11:00:00.000Z",
    display: { timeStyle: "short" },
    field,
  }).props;
const dated = cell({
  name: "createdAt",
  type: "date",
  admin: { className: "x" },
});
assert.deepEqual(dated.field, {
  name: "createdAt",
  type: "text",
  admin: { className: "x" },
});
assert.equal(dated.cellData, "۲ دی ۱۴۰۵، ۱۴:۳۰");
assert.deepEqual(cell({ name: "createdAt", type: "text", admin: {} }).field, {
  name: "createdAt",
  type: "text",
  admin: {},
}); // the shop's workaround
```

- [x] **Step 3:** Run `pnpm -C packages/payload-fields test`. Expected: FAIL, `type: 'date'` instead of `'text'`.
- [x] **Step 4: Implement**: pass `field={{ ...props.field, type: "text" }}` (with a cast) to `DefaultCell`. Reason for the comment: Payload's own date cell parses `cellData` again and throws `RangeError: Invalid time value`.
- [x] **Step 5:** Run the test again and `pnpm -C packages/payload-fields lint`. Expected: PASS.
- [x] **Step 6: To prove** in Task 33: the lists of customers, discounts, articles and notifications open without the `field` workaround of Task 2. This is a trial: take the workaround out by hand, look at the lists, and put it back before the commit. Its removal is later work.
- [x] **Step 7: Commit** `fix(payload-fields): keep Payload's date cell away from formatted Jalali text`

### Task 29: An unreadable date or amount reaches the server

**Repository:** this task runs in the SDK repository, the checkout `nexload-sdk` beside the shop's main checkout, on its `main`, with local commits only. Its tests are Node tests against `dist`. Of the Global Constraints, the worktree, the migration check and the check in the panel do not apply here.

**Files:**

- Create: `packages/payload-fields/src/internal/unreadable-entry.ts`, `packages/payload-fields/test/admin-harness.mjs`, `packages/payload-fields/test/jalali-admin.test.mjs`
- Modify: `packages/payload-fields/src/index.ts`, `packages/payload-fields/src/admin/money-field.tsx:38`, `packages/payload-fields/src/admin/jalali-date-field.tsx:37-139`, `packages/payload-fields/README.md` (Caveats, and the exports in line 202), `skills/payload-fields/money/references/minor-unit-contract.md`, `skills/payload-fields/jalali-date/references/{picker-modes,ui-test-matrix}.md`
- Test: `packages/payload-fields/test/money.test.mjs:50-72`, `packages/payload-fields/test/validated-text-admin.test.mjs:49`, `packages/payload-fields/test/integration/sqlite.test.mjs`

**Interfaces:**

- Produces: `export const UNREADABLE_ENTRY = "ناخوانا"` from the package root. Both fields put it into the form state in place of a text they cannot read. An empty field stays `null`.
- Produces for tests: `mountAdmin(file, exportName, props, state?): Promise<{ all(): ReactElement[]; find(type): ReactElement | undefined; state }>`

- [x] **Step 1: Build the harness** on the pattern of `loadAdmin` in `money.test.mjs:32-48`, which holds only one state. New: it drops the line `import "react-day-picker/style.css";`; `useState`, `useRef` and `useEffect` keep one slot per call order (an effect runs on every render, after its previous cleanup); `all()` renders once and returns the flat list of elements; `find` takes a tag, a component or the name of a stubbed one. `state` holds `value`, `field` (what `useField` returns besides `value` and `setValue`), `data` (for `getDataByPath`), `fields` (for `useFormFields`) and `dispatched`.
- [x] **Step 2: Write the failing tests.** Date cases use `value: "2025-09-24T06:45:00.000Z"` (۱۴۰۴/۰۷/۰۲، ۱۰:۱۵) and `display: { digits: "latin", timeZone: "Asia/Tehran" }`:
  - `money.test.mjs:62` now expects `UNREADABLE_ENTRY`; line 64 stays and proves that the typed text stays visible. New: `125هزار` gives `UNREADABLE_ENTRY`, never `125`.
  - "an unreadable date is sent": in `dayAndTime`, typing `1404/07` gives `UNREADABLE_ENTRY`, the input still shows `1404/07`, and one `role="alert"` shows `messages.fa["date.invalid"]`. `DayPicker.onSelect(new Date(2025, 8, 25, 12))` then gives `2025-09-25T06:45:00.000Z`: the time survives.
  - "a half-typed time keeps the day": in `timeOnly`, `11:` and then `11:30` gives `2025-09-24T08:00:00.000Z`.
  - "after a remount" (Payload unmounts a hidden tab): `value: UNREADABLE_ENTRY` with `field: { initialValue: "2025-09-24T06:45:00.000Z" }` in `timeOnly` shows `UNREADABLE_ENTRY` and the alert; typing `11:30` gives `2025-09-24T08:00:00.000Z`.
  - "one message": with `field: { showError: true, errorMessage: "x" }` and an unreadable value, the alert shows and `FieldError` gets `showError: false`. Clearing the input gives `null` and no alert.
  - `validated-text-admin.test.mjs:49`: the dependency list in the pattern becomes `[invalidMessage]`.
  - `sqlite.test.mjs`, case 7, with a new collection `notes` (title, `credit`, `birthDate`, `versions: { drafts: { validate: true } }`): `create` with `UNREADABLE_ENTRY` in `credit`, then in `birthDate`, is refused with exactly that path in `err.data.errors`, in `customers` and as a draft (`draft: true`) in `notes`.
- [x] **Step 3:** Run `pnpm -C packages/payload-fields test`. Expected: FAIL, `UNREADABLE_ENTRY` is not exported.
- [x] **Step 4: Implement.** Load `skills/logger/SKILL.md` before the `catch` of `money-field.tsx:38` changes; a typing mistake is not logged. In the date field the client rule becomes "the value is `UNREADABLE_ENTRY`", and day, time and selection come from the **last readable value**: the newest value that was not `UNREADABLE_ENTRY`, at first `value`, or `initialValue` of `useField` after a remount. Without it a half-typed entry would lose the day or the time.
- [x] **Step 5: README caveat and skills**: a draft save skips validation unless `versions.drafts.validate` is `true`; without it an unreadable amount is stored as `null` and an unreadable date ends in a server error (measured with 4.2.0 on SQLite).
- [x] **Step 6:** Run `pnpm -C packages/payload-fields test`, `test:sqlite` and `lint`. Expected: PASS.
- [x] **Step 7: To prove** in Task 33: with the fixed word in a date field, a change of tab and back and a form-state refresh throw nothing. Fallback: a 4.3.1 that guards the failing read.
- [x] **Step 8: Commit** `fix(payload-fields): refuse unreadable dates and amounts instead of saving something else`

### Task 30: The calendar opens on demand and offers later years

**Repository:** this task runs in the SDK repository, the checkout `nexload-sdk` beside the shop's main checkout, on its `main`, with local commits only. Its tests are Node tests against `dist`. Of the Global Constraints, the worktree, the migration check and the check in the panel do not apply here.

**Files:**

- Modify: `packages/payload-fields/src/admin/jalali-date-field.tsx`, `packages/payload-fields/src/date/index.ts:15-25,67-176`, `docs/packages/PAYLOAD-SUITE.md:83`, `apps/docs/src/content/docs/packages/payload-fields/guides.mdx` (Jalali part), `skills/payload-fields/jalali-date/references/{picker-modes,ui-test-matrix}.md`
- Delete: `packages/payload-fields/src/date/index.scss` (imported nowhere; its class does not exist in the component)
- Test: `packages/payload-fields/test/jalali-admin.test.mjs`, `packages/payload-fields/test/jalali.test.mjs`

**Interfaces:**

- Consumes: `mountAdmin`, the last readable value (Task 29)
- Produces: option `calendarYearsAhead?: number` of `jalaliDateField` and `jalaliDateRangeField`, and the prop of the same name on `JalaliDateFieldComponent`. Default `0`, the range of today. The last selectable month is Esfand of the current Jalali year plus this number, computed in the browser. A fixed month in the config would be out of date after Nowruz.
- Produces for CSS: `jalali-date-field__control` (relative box around input and calendar), `__input`, `__calendar`, `__text`, `__clear`

- [x] **Step 1: Write the failing tests** in `jalali-admin.test.mjs`; the `dayAndTime` test of Task 29 now opens the calendar first. `globalThis.document = new EventTarget()` after mounting:
  - No `DayPicker` at first. `onClick` of the input opens it, and so does `onKeyDown` with `ArrowDown`. The input has `role="combobox"`, `aria-haspopup="dialog"` and the right `aria-expanded`; in `timeOnly` it has none of them and never opens.
  - A chosen day sets the value and closes. `DayPicker` has `required: true`: today a second click on the chosen day clears the date in silence.
  - `Escape` on `__control` closes and calls `event.nativeEvent.stopImmediatePropagation()` once; when the calendar is closed it does nothing, so a drawer still closes.
  - `pointerdown` and `focusin` on `document` close it when `ref.current.contains(target)` is false, and leave it open when it is true.
  - `calendarYearsAhead: 1`: `endMonth` is 1 Esfand of next Jalali year. With the value `2050-01-01T08:30:00.000Z` it is `{ year: 1428, month: 10, day: 1 }`: a later stored date widens the range.
  - `readOnly` prop: no input, no calendar, no button; `__text` shows `۲ مهر ۱۴۰۴، ۱۰:۱۵` (`digits: "persian"`, `dateStyle: "medium"`, `timeStyle: "short"`), and `—` for `null`. `field: { disabled: true }` keeps the input with `readOnly`, because Payload sets `disabled` during every save.
  - `jalali.test.mjs`: the option reaches `clientProps`, for both dates of a range too; without it the key is absent, so config snapshots of consumers stay equal; `-1` and `1.5` throw `/calendarYearsAhead/`.
- [x] **Step 2:** Run `pnpm -C packages/payload-fields test`. Expected: FAIL, the calendar is there before a click.
- [x] **Step 3: Implement.** Focus goes back to the input after a chosen day and after `Escape`. The calendar floats: inline `position: absolute; inset-block-start: 100%; inset-inline-start: 0; z-index: var(--z-popup); background: var(--theme-elevation-0)`. Everything else is left to the consumer's CSS.
- [x] **Step 4:** Run `pnpm -C packages/payload-fields test`, `test:tz` and `lint`. Expected: PASS.
- [x] **Step 5: To prove** in Task 33: (a) `Escape` in a document drawer closes only the calendar (fallback: a `keydown` listener on `window` in the capture phase while the calendar is open); (b) no drawer, array row or card cuts the calendar off (fallback: `position: static`, so it pushes the content down); (c) an editable date does not flash as plain text while a page loads or saves (fallback: `readOnly` counts only when `useField` reports no `formInitializing` or `formProcessing`).
- [x] **Step 6: Commit** `feat(payload-fields): open the Jalali calendar on demand and let it reach later years`

### Task 31: The slug field has one button and a follow rule

**Repository:** this task runs in the SDK repository, the checkout `nexload-sdk` beside the shop's main checkout, on its `main`, with local commits only. Its tests are Node tests against `dist`. Of the Global Constraints, the worktree, the migration check and the check in the panel do not apply here.

**Files:**

- Modify: `packages/payload-fields/src/slug/index.ts:8-34,77`, `packages/payload-fields/src/slug/format-slug.ts:5-10,67`, `packages/payload-fields/src/admin/slug-field.tsx`, `packages/payload-fields/src/i18n/messages.ts` (`ui.lock` goes), `packages/payload-fields/README.md:203` (exports), `docs/packages/PAYLOAD-SUITE.md:82`, `apps/docs/src/content/docs/packages/payload-fields/guides.mdx:38-42`, `skills/payload-fields/slug/references/{synchronization-contract,test-matrix}.md`
- Test: `packages/payload-fields/test/slug.test.mjs`, create `packages/payload-fields/test/slug-admin.test.mjs`

**Interfaces:**

- Consumes: `mountAdmin` (Task 29)
- Produces: `export type SlugFollowRule = boolean | ((storedDocument: Record<string, unknown>) => boolean)`, from the root and `./slug`; `regenerateOnSourceChange?: SlugFollowRule` (default `true`), asked with the document as it was before the save (the latest draft), only on an update with an active lock and a changed source; creating always builds the slug
- Produces: `labels?: { change?: { fa: string; en: string }; generate?: { fa: string; en: string } }`, defaults `ui.edit` and `ui.generateSlug`. `schemaFields.slug` gets both options through its types.

- [x] **Step 1: Write the failing hook tests** in `slug.test.mjs`. Rule `(doc) => !doc.publishedAt`, `unique: false`, update of the title to `نو`: stored `{ title: "کهنه", slug: "کهنه" }` gives `نو`; the same with `publishedAt` gives `کهنه`; stored `{ title: "", slug: null }` (saved by itself before the title) gives `نو`. `slugLock: false` with the value `لینک من` gives `لینک-من` and never asks the rule. `clientProps` holds no function, and `labels` only when given.
- [x] **Step 2: Write the failing component tests** in `slug-admin.test.mjs`, with `source: "title"`, `lockName: "slugLock"`, `value: "کهنه"`, `data: { title: "کلاه نمدی" }`, a true lock, and `labels.change.fa: "تغییر لینک"`, `labels.generate.fa: "ساخت خودکار از عنوان"`:
  - At first the slug is text (`slug-field-component__text`, `—` when empty), there is no `TextInput`, and exactly one `Button` «تغییر لینک». A click shows the `TextInput` and exactly one `Button` «ساخت خودکار از عنوان»; the click alone changes neither value nor lock.
  - That button sets `کلاه-نمدی` at once and dispatches `{ type: "UPDATE", path: "slugLock", value: false }`. Typing does the same with the typed text. An empty title changes nothing.
  - With `generator` it still posts to `/api/payload-fields/generate-slug` (stub `globalThis.fetch`) and sets the returned slug. `readOnly` shows no button.
  - `FieldError` gets `showError` and `errorMessage`, `FieldDescription` the description, `FieldLabel` `required`; 4.2.0 shows none of them.
- [x] **Step 3:** Run `pnpm -C packages/payload-fields test`. Expected: FAIL, two buttons and a function that counts as `true`.
- [x] **Step 4: Implement.** Open or closed is local state and starts closed, whatever lock is stored. The lock **stays false** after «ساخت خودکار از عنوان»: with a true lock and an unchanged title, `format-slug.ts:75` returns the stored slug and the new link is lost (measured). Without `generator` the browser uses `formatSlug` from `../slug/format-slug`.
- [x] **Step 5:** Run `pnpm -C packages/payload-fields test`, `test:sqlite` and `lint`. Expected: PASS.
- [x] **Step 6: To prove** in Task 33: «ساخت خودکار از عنوان» and a save with an unchanged title keep the new link after a reload. Fallback: a 4.3.1; until then the link is typed by hand.
- [x] **Step 7: Commit** `feat(payload-fields): give the slug field one button, labels and a follow rule`

### Task 32: Release notes and hand-over (STOP)

**Repository:** this task runs in the SDK repository, the checkout `nexload-sdk` beside the shop's main checkout, on its `main`, with local commits only. Its tests are Node tests against `dist`. Of the Global Constraints, the worktree, the migration check and the check in the panel do not apply here.

**Files:**

- Create: `.changeset/payload-fields-admin-repairs.md`
- Modify: `apps/docs/src/generated/**`, `apps/docs/public/**` (generators only)

- [x] **Step 1: Write the changeset by hand** (`"@nexload-sdk/payload-fields": minor`): the four repairs, the new names `UNREADABLE_ENTRY`, `calendarYearsAhead`, `SlugFollowRule` and `labels`, the draft caveat, and "no data, option or import path changes". It also names what changes in the admin without an option: the calendar is closed at first, a read-only date is text, a click cannot unselect a day, and a slug cannot be locked again by hand. The owner judges whether that is still a minor version. Do not run `pnpm changeset` or `changeset version`; do not touch `CHANGELOG.md` or a version number.
- [x] **Step 2:** Run `pnpm build`, then `pnpm --filter docs content:api:write` and `pnpm --filter docs content:llms:write`: CI compares these files. Only `payload-fields` entries may differ in content.
- [x] **Step 3:** Run `pnpm lint`, `pnpm test`, `pnpm skills:check`, `pnpm -C packages/payload-fields test:sqlite`, `pnpm -C packages/payload-fields test:tz`, `pnpm --filter docs content:examples`, `pnpm --filter docs test`. Expected: PASS.
- [x] **Step 4:** Run `enola --generate`, then `enola check`. Expected: exit 0. Exit 3 (baseline not comparable, as `enola doctor` said on 2026-12-23) goes into the report; never pin the owner's baseline again.
- [x] **Step 5: Commit** `chore(changeset): add the payload-fields 4.3.0 notes`. Then `pnpm exec changeset status --verbose` lists `@nexload-sdk/payload-fields` with `4.3.0`.
- [x] **Step 6: STOP.** Nobody but the owner runs `changeset version`, publishes, tags or pushes. Report the commits, the test results, and these points: the changeset exists already, but `pnpm cublish` always starts the interactive `changeset` step and then runs `git add .`, which also stages the untracked file of Task 28, so the owner runs the steps of that script one by one, without a second changeset and with only the release files staged; after `changeset version` the version is new, so `pnpm --filter docs content:llms:write` runs once more (as in `f4e0728`), or the Docs workflow fails; this repository has no Payload panel, so list, drawer and focus behaviour is first seen in the shop in Task 33, and a fault found there needs a 4.3.1; Task 33 waits for `npm view @nexload-sdk/payload-fields version` to print `4.3.0`.

---

## Phase 5. The other forms and lists

_Tasks 33 to 39._ Every other screen gets its order: status tabs, readable cells, cards on a phone, forms by job, discounts for whole days, and one entry per screen.

### Task 33: Adopt payload-fields 4.3.0 (dates, amounts, links; B6)

**Gate:** the owner has published the version of Task 32: `npm view @nexload-sdk/payload-fields version` prints `4.3.0` (it printed `4.2.0` on 2026-12-23).
If not, start with Task 34, finish the rest of phase 5 and do this task last. Never copy the fields into this repository to save time.

**Files:**

- Modify: `apps/cms/package.json:29`, `packages/schema/package.json:51`, `pnpm-lock.yaml` (through `pnpm install`)
- Modify: `packages/schema/src/modules/fields/canonical-slug.util.ts:12-37`, `content/article.entity.ts:7-18`, `content/article-category.entity.ts:5-16`, `custom-orders/hat-model.entity.ts:5-8` (all in `packages/schema/src/modules`)
- Modify: `apps/cms/src/modules/content/{article,page}.collection.ts` (`publishedAt`), `apps/cms/src/shared/lib/_admin-field-components.util.ts`, `apps/cms/src/admin/theme/controls.css`, `docs/architecture/NEXLOAD-SDK-ADOPTION.md:21-22`
- Test: create `packages/schema/src/modules/fields/canonical-slug.util.test.ts`; extend the resolver test of Task 2

**Interfaces:**

- Consumes from 4.3.0: `calendarYearsAhead?: number`, `SlugFollowRule = boolean | ((storedDocument) => boolean)` for `regenerateOnSourceChange`, `labels?: { change?; generate? }` with `{ fa, en }`, the class names of Tasks 30 and 31
- Produces: `canonicalSlug(options?: SlugFieldOptions)`, same name and return type. New defaults: the link does not follow the title; label, help text, lock label and both button labels come from the copy file, §لینک صفحه. `options` override each of them.

- [x] **Step 1:** Set both versions to exactly `4.3.0`, run `pnpm install`, then `pnpm check-types`. Expected: PASS before any other change.
- [x] **Step 2: Write the failing tests.** `canonical-slug.util.test.ts` compiles an entity with `payloadFields(entity).field("slug")` and runs its `beforeValidate` hooks without `req` (then no database is asked):

| Case                                     | Stored                                              | Sent                             | Result          |
| ---------------------------------------- | --------------------------------------------------- | -------------------------------- | --------------- |
| create                                   | none                                                | title «کلاه زمستانی», lock true  | `کلاه-زمستانی`  |
| update, default rule                     | title «کلاه زمستانی», slug `کلاه-زمستانی`           | title «کلاه تابستانی», lock true | `کلاه-زمستانی`  |
| update, `articleEntity`, never published | the same, `publishedAt: null`                       | the same                         | `کلاه-تابستانی` |
| update, `articleEntity`, published once  | the same, `publishedAt: "2026-12-01T08:00:00.000Z"` | the same                         | `کلاه-زمستانی`  |
| typed by hand                            | the same                                            | slug `My Cap`, lock false        | `My-Cap`        |

Also: the label is «لینک صفحه», for `hatModelEntity` «لینک مدل», the help of `articles.slug` is its own text, for all seven screens the lock label «قفل لینک». In the resolver test every `date` field that is not read-only has `calendarYearsAhead: 1` in the `clientProps` of its `Field` component.

- [x] **Step 3:** Run `cd packages/schema && bun test src/modules/fields/canonical-slug.util.test.ts`. Expected: FAIL, the second and fourth case give `کلاه-تابستانی`.
- [x] **Step 4: Implement.** `canonicalSlug` puts `regenerateOnSourceChange: false` and the texts before `options`; `overrides.slug` and `overrides.lock` are merged key by key. Articles pass `(stored) => stored.publishedAt == null`: `publishedAt` is written at the first publication and survives taking the article off the site (`article-publication.before-change.ts:38-51`). Articles and article categories lose their own «نامک» labels. `articles` passes its own help (copy file, §مقاله‌ها, row `slug`) as `overrides.slug.admin.description`; hat models pass the label «لینک مدل».
  - In the same commit `articles.publishedAt` and `pages.publishedAt` get `admin.readOnly: true`. Both collections save drafts without validation, so an unreadable date would reach the database and end in a server error.
- [x] **Step 5:** In `controls.css` replace the rules for the always-open calendar and the two slug buttons by rules for the new class names: the box, ring and read-only rules of Task 8 move from `.jalali-date-field > input` to `.jalali-date-field__input`, because the input is no longer a direct child; the calendar floats with the shadow token of the overlays, the link is ink text, its button is a quiet button of at least 44 px on touch. The rule that hides the calendar of read-only dates (Task 2, step 5) goes, because 4.3.0 shows them as text. The date-cell workaround of Task 2 stays; the design lists its removal under "Later".
- [x] **Step 6:** Run `generate:importmap`, `generate:types`, the migration check, `bun test` in `packages/schema` and `apps/cms`, `pnpm check-nexload-adoption`. Expected: PASS, no migration file. Set `4.3.0` in the two adoption rows.
- [x] **Step 7: Check in the panel**, 390 and 1280 px, as employee (a new product, its variant, a discount) and as admin (an article):
  - An unreadable date and `125هزار` as a price refuse the save, the reason stands beside the field and the typed text stays (proves check 13 for dates and amounts).
  - `publishedAt` of an article and of a page is text and cannot be typed.
  - The sentence beside a wrong date comes from the package: «تاریخ معتبر نیست.». Task 29 has no option for this text, so a longer sentence cannot be set from here. The copy file has the short sentence of the package; do not wrap the component.
  - The calendar opens on a click, reaches Esfand 1406 and closes on a chosen day, Escape and an outside click. Inside a drawer the first Escape closes only the calendar.
  - A new article typed slowly gets its link from the whole title; after publication a new title keeps the link (proves check 17). A new title of a saved product keeps its link.
  - «ساخت خودکار از عنوان», then save and reload: the new link is there.
  - To prove: every point above and the points that Tasks 28 to 31 hand to this task, each with its fallback there; the package was never seen in a panel before. Any fallback inside the package needs a 4.3.1 from the owner: write the fault down, set both versions back to `4.2.0` and leave this task open. No local repair.
- [x] **Step 8: Commit** `feat(cms): adopt payload-fields 4.3.0 and keep public links stable`

### Task 34: Status tabs, cells and phone cards

**Files** (under `apps/cms/src`):

- Create in `admin/lists/`: `status-tabs.comp.client.tsx`, `_status-tabs.util.ts`, `status-cell.comp.client.tsx`, `_status-cell.util.ts`, `buyer-cell.comp.client.tsx`, `customer-cell.comp.client.tsx`, `number-cell.comp.client.tsx`
- Modify: `shared/lib/admin-view.util.ts` (`applyListView`), `shared/lib/_admin-field-components.util.ts`, `shared/lib/_admin-view-orders.constants.ts` (the column `customer` becomes `customerSnapshot` in both lists; Task 14 left it for this task), `admin/theme/list.css`
- Test: create `admin/lists/_status-tabs.util.test.ts`, `admin/lists/_status-cell.util.test.ts`, `admin/lists/buyer-cell.comp.test.tsx`; extend the tests of `applyListView` and of the resolver

**Interfaces:**

- Consumes: `applyListView`, `attachFieldComponents`, `mapFields`, `statusTone`, `StatusTone`, `formatStaffNumber`; from `@payloadcms/ui` 3.94.2 `useListQuery()` with `query: ListQuery` and `handleWhereChange?: (where: Where) => Promise<void>`, `useListRelationships()`, `DefaultCell`
- Produces:

```ts
export type StatusTab = { label: string; value: string }; // _status-tabs.util.ts
export function tabWhere(value: string | null): Where; // null is «همه» → {}; else { status: { equals: value } }
export function activeTab(where: Where | undefined): string | null | undefined; // null: no filter; undefined: any other filter
export function StatusTabs(props: {
  label: string;
  tabs: StatusTab[];
}): ReactNode; // status-tabs.comp.client.tsx
export function statusCellView(
  props: Pick<
    DefaultCellComponentProps,
    "cellData" | "collectionSlug" | "field"
  >,
): { text: string; tone: StatusTone };
// StatusCell, BuyerCell, CustomerCell, NumberCell: (props: DefaultCellComponentProps) => ReactNode
```

- [x] **Step 1: Write the failing tests.**
  - `activeTab`: `undefined`, `{}` and `{ or: [] }` (what Payload leaves after the last filter is removed) give `null`. `{ status: { equals: "paid" } }` and `{ or: [{ and: [{ status: { equals: "paid" } }] }] }` (the form of the filter panel) give `"paid"`. `{ status: { in: ["paid"] } }` and status plus a second condition, in either form, give `undefined`.
  - `applyListView` for `orders`: `admin.components.beforeListTable` is exactly one entry, `@/admin/lists/status-tabs.comp.client#StatusTabs`, whose `clientProps.tabs` have the values of Appendix B and the words of the copy file, §زبانه‌های بالای فهرست‌ها. A collection that already has a `SavedFilters` entry there keeps only ours. A tab that is no option of `status` throws an error naming the collection and the tab. Without `tabs` the slot is untouched. The columns of `orders` and `custom-orders` now equal Appendix B.
  - `statusCellView`: status `paid` of `orders` gives the option's label and `waiting`; an unknown value prints itself; `null` gives «—», `neutral`. `active`, `isActive`, `isEnabled`: true «فعال» `success`, false «غیرفعال» `neutral`. `published`: «منتشرشده» `success`, «پیش‌نویس» `neutral`. `showOnHome`: «در صفحه اصلی» and «—», both `neutral`.
  - `BuyerCell`, static markup: `{ firstName: "مریم", lastName: "احمدی", phone: "+989121234567" }` shows «مریم احمدی» and, in an element with `dir="ltr"`, `0912 123 4567`; `null` shows «—».
  - Resolver: each row of this table; a field with a `Cell` of its own (amounts, dates) keeps it.

| Field                                                                                  | Cell                                                                                                |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| select `status`; checkbox `active`, `isActive`, `isEnabled`, `published`, `showOnHome` | `StatusCell`                                                                                        |
| group `customerSnapshot`                                                               | `BuyerCell` (Payload offers a group as a column only when it has a cell)                            |
| text `phone`, `recipientPhone`                                                         | `@nexload-sdk/payload-fields/admin/formatted-cell#FormattedCell`, `clientProps: { kind: "mobile" }` |
| relationship with `relationTo: "customers"`                                            | `CustomerCell`: the mobile of the loaded customer, same form, `dir="ltr"`                           |
| every other `number`                                                                   | `NumberCell`: `formatStaffNumber`, «—» when empty                                                   |

- [x] **Step 2:** Run `cd apps/cms && bun test src/admin/lists src/shared/lib`. Expected: FAIL, "Cannot find module './_status-tabs.util'".
- [x] **Step 3: Implement the tabs:** a `role="group"` named by the label of the `status` field, with one `<button type="button" aria-pressed>` per tab, «همه» first. A click calls `handleWhereChange?.(tabWhere(value))`: it replaces the filters of the panel and keeps the typed search. Always the short form of `tabWhere`; the long form would open Payload's filter panel after a reload. No counts. `applyListView` finds `status` with `mapFields`, because the layout step has already put it into a container.
- [x] **Step 4: Implement the cells.** `StatusCell` and `NumberCell` render `DefaultCell` with the finished text and `field: { name, type: "text", admin: {} }`, so the link survives when a person moves the column to the front. `StatusCell` passes `className="status-label status-label--<tone>"`. `CustomerCell` asks `getRelationships([{ relationTo: "customers", value: id }])` once and reads `documents.customers?.[id]`; «—» while it loads or when it may not be read.
- [x] **Step 5: Write `list.css`,** colours only from tokens:
  - `status-label` with four tones; `.cell-_status .selected--published` looks like `success`, `.selected--draft` and `.selected--changed` like `neutral` (Payload adds `_status` after our plugin). `.cell-phone > *` and `.cell-recipientPhone > *`: `direction: ltr; unicode-bidi: isolate`, or the three number groups swap places.
  - Tabs: one line that scrolls inside itself; 44 px high on touch.
  - Up to 768 px one rule for every `.table table` (lists, drawers, tables inside a page): `thead` only for screen readers, each `tr` a two-column grid card with `position: relative`. Count cells with `:nth-child(n of :not(.cell-_select))`, which also works when the select box is missing: 1 and 2 share the first line, 3 the second, 4 and 5 the third, 6 and later are hidden. `.cell-_select` stands at the end of the second line. The link or button of cell 1 gets `::after { position: absolute; inset: 0 }`, so the whole card opens the document; `.cell-_select` lies above it with 44 px.
  - The short words of the copy file, §فهرست‌ها و جدول‌های داخل صفحه, as `::before` of `.cell-stockQuantity`, `.cell-quantity` and `.cell-totalQuantity`, `.cell-minimumOrderQuantity`, `.cell-rating`, `.cell-tries`; only up to 768 px.
  - In an empty `.relationship-table` the `h3` of the no-results block is hidden, so one sentence stays.
- [x] **Step 6:** Run `generate:importmap`, the tests of Step 2, `pnpm check-types`, `node scripts/check-design-tokens.mjs`. Expected: PASS.
- [ ] **Step 7: Check in the panel.** First press «برگشت چیدمان پنل به حالت اول» on the account page of both users: saved columns win over the new defaults. Then as employee, `orders` and `custom-orders`, at 390, 768 and 1280 px: a tab filters, `?where[status][equals]=…` survives a reload with the same tab pressed, the filter panel stays closed, a typed search stays, «همه» shows everything again. A link of the start page presses its tab. At 390 px `document.documentElement.scrollWidth === innerWidth`, and an order card shows number, state, buyer, amount and date (proves check 14 for lists, 15 for tabs).
  - A customer without an address shows one sentence in the empty table.
  - To prove: `:nth-child(… of …)` and the stretched link in Safari on an iPhone simulator. Fallback: mark the cells with `.cell-_select ~ td:nth-child(…)` in a second rule set.
- [x] **Step 8: Commit** `feat(cms): add status tabs, readable cells and phone cards to every list`

### Task 35: Customers, reviews (B4) and messages

**Files:**

- Create in `apps/cms/src/admin/reviews/`: `moderation-actions.comp.client.tsx`, `_moderation-choices.util.ts`, `_operations.adapter.ts`
- Create: `apps/cms/test/admin-form.ts`
- Modify: `apps/cms/src/shared/lib/_admin-view-customers.constants.ts` (and `_admin-views.constants.ts` for new slugs), `apps/cms/src/modules/{auth/customer,customers/address,reviews/review,inquiries/inquiry,carts/cart,carts/item,wishlist/item}.collection.ts`
- Modify in `packages/schema/src/modules/`: `auth/customer.entity.ts`, `customers/address.entity.ts`, `reviews/review.entity.ts`, `inquiries/inquiry.entity.ts`, `carts/*.entity.ts`, `wishlist/item.entity.ts`, `fields/virtual-full-name.util.ts:14`
- Test: create `apps/cms/src/shared/lib/_admin-view-customers.constants.test.ts`, `apps/cms/src/admin/reviews/_moderation-choices.util.test.ts`; extend `apps/cms/src/modules/reviews/review.operations.integration.test.ts`

**Interfaces:**

- Consumes: `FormEntry`, `applyFormView` (Task 27); the entries `customers` and `inquiries` with their `list` (Task 14); `inverseJoinField(collection, on, label?)` (Task 21); `useStaffPanel(load)` → `{ blocked, busy, refusal, run }` with `run(call, { done, place })`, `PanelButton` (Task 24); the existing operation `reviews.moderate({ reviewId, status: "approved" | "rejected" })` → `{ reviewId, status }` (`packages/contracts/src/modules/reviews/cms.contract.ts:30-46`)
- Produces: `formOutline(fields: Field[]): unknown[]` in `test/admin-form.ts`: visible fields only; a name for a field, an array for a row, `{ [label]: […] }` for a section or tab, `{ sidebar: […] }` first. Tasks 36 to 39 use it. A named group is `{ [name]: […] }`, a technical part `{ "اطلاعات فنی": […] }`, a row with `when` an array, each tab an object of its own, a list (`array`) one name. It throws for a section or tab without a plain label; the test skips what Payload adds later.
- Produces: `moderationChoices(status: Review["status"] | null | undefined): readonly ("approved" | "rejected")[]`

- [x] **Step 1: Write the failing config tests** against `await configPromise` of `payload.config.ts`. For `customers`, `reviews`, `inquiries` the outline equals the row of Appendix A, and columns, search and tabs equal the row of Appendix B; for `addresses`, `carts`, `cart-items`, `wishlist-items` the outline is the entity order. One written out, the others in the same way:

```ts
assert.deepEqual(formOutline(collection("reviews").fields), [
  {
    نظر: [
      "rating",
      "title",
      "body",
      "moderationActions",
      "status",
      "moderatedBy",
      "moderatedAt",
    ],
  },
  {
    "خریدار و محصول": [
      ["customer", "product"],
      "orderItem",
      "verifiedPurchase",
      "createdAt",
    ],
  },
]);
```

Further asserts: `admin.readOnly: true` on `phoneVerifiedAt` of customers, on `status`, `moderatedBy` and `moderatedAt` of reviews and on `createdAt` of reviews and inquiries; those three fields of reviews also have `admin.disableBulkEdit: true`; `moderationActions` is a `ui` field with `disableBulkEdit` and `disableListColumn`; the section «فرستنده» has the help text of the copy file; the condition of «همکاری» is true for `{ kind: "supplier" }`, false for `{ kind: "contact" }`, and no data field inside has one; `allowCreate` is true only for the join `addresses`; the columns of the join `carts` are `id`, `updatedAt`, `status`; `anonymousSessionId` is not in the outline of `carts`.

- [x] **Step 2: Write the other tests.** `moderationChoices`: `pending` gives both, `approved` only `rejected`, `rejected` only `approved`, `null` and `undefined` none. Integration (needs `TEST_DATABASE_URL`): "moderate records the person and the time": for `pendingReview(payload, 4)`, `reviewHandlers.moderate` with `req.user = { ...await createFixtureStaff(payload, "employee"), collection: "staff" }` stores `moderatedBy` = that id and a `moderatedAt` of the last minute, and the product has `{ ratingSum: 4, reviewCount: 1 }`; with `fixtureServiceUser()` it rejects with `code: "FORBIDDEN"`.
- [x] **Step 3:** Run `cd apps/cms && bun test src/shared/lib/_admin-view-customers.constants.test.ts src/admin/reviews src/modules/reviews`. Expected: the config tests and `moderationChoices` FAIL; the integration test PASSES at once, because the operation exists.
- [x] **Step 4: Write the entries** from Appendix A and B; `customers` and `inquiries` get only their `form`. In the other five `defaultColumns` and `listSearchableFields` leave the collection files; default sorts stay. The four collections that open only from a parent name all their fields, because the helper throws on a missing one. Why the carts table starts with `id`: Payload hangs its open button on the first column only when that column has no cell of its own, and every date and status has one.
- [x] **Step 5: Make system fields read-only.** `phoneVerifiedAt` (`auth/customer.entity.ts:109-117`) gets `readOnly: true` inside its `overrides.admin`. The decision fields of a review, too, in `review.entity.ts` (`admin.readOnly`, `admin.disableBulkEdit`): a status changed by hand or in bulk would record nobody. Payload's bulk edit ignores `admin.readOnly`. Access rules stay, so the existing panel tests still pass.
- [x] **Step 6: Implement the buttons.** `ModerationActions` reads the id from `useDocumentInfo()` and `status` from `useFormFields`; without an id it renders nothing. One button per choice, «تأیید نظر» primary and «رد نظر» quiet, each with its help line; the one that would change nothing is absent, not disabled. `run` with `place: "main"` calls `reviews.moderate(…)` through an adapter like `admin/order-actions/_operations.adapter.ts`, with the shared client `panelOperationsClient()` of `shared/lib/panel-operations.adapter.ts`; the hook shows the toast and refreshes form and rail. This page loads nothing of its own, so `load` is a constant of the module that resolves to `null`. Under the buttons stands `blocked ?? refusal?.text`, and `blocked` also disables them. The entry places the component as `{ ui: "moderationActions", component }`; `review.collection.ts` gets no field.
- [x] **Step 7: Set the final texts** of these seven collections (copy file, chapter ۵, «مشتریان» to «نظرها», and «پیام‌ها»): labels, options and help texts in the entities, names and descriptions in the collection files, join labels through the third argument of `inverseJoinField`. `phone`, `email` and `website` of inquiries get `admin: { className: "ltr-field", rtl: false }`; the stored text stays as typed.
- [x] **Step 8:** Run `generate:importmap`, `generate:types`, the migration check, the tests of Step 3 and `bun test` in `packages/schema`. Expected: PASS, no migration file.
- [x] **Step 9: Check in the panel** at 390, 768 and 1280 px, as employee and as admin (proves check 5 for these screens): approving a waiting review shows the toast, the status, the person and the time, and lowers the number beside «نظرها» without a reload; only «رد نظر» is left. With a changed title in the form the buttons say to save first. The bulk edit of reviews offers no status. A supplier message shows «همکاری», a contact message does not. In «فعالیت» of a customer the pencil opens a cart.
- [x] **Step 10: Commit** `feat(cms): order the customer, review and message screens and record who decides on a review`

### Task 36: Catalogue screens

**Files:**

- Create: `apps/cms/src/shared/lib/_admin-view-catalog.constants.ts`; add it to `_admin-views.constants.ts`
- Modify in `apps/cms/src/modules/catalog/`: `product.collection.ts:66-157`, `product-variant.collection.ts`, `category.collection.ts`, `tag.collection.ts`, `media.collection.ts:48-92`, `product-media.collection.ts`, `product-category.collection.ts`, `product-tag.collection.ts`
- Modify: the eight entities in `packages/schema/src/modules/catalog/`, `packages/schema/src/modules/fields/semantic-fields.util.ts:192-204`
- Test: create `apps/cms/src/shared/lib/_admin-view-catalog.constants.test.ts`

**Interfaces:**

- Consumes: `applyFormView`, `applyListView`, `formOutline`, the cells of Task 34, `PercentField` through the resolver
- Produces: `inverseJoinField(collection: string, on: string, label?: string, description?: string)`, because the four joins of `products` have a help text; entries for `products`, `product-variants`, `categories`, `tags`, `media`, `product-media`, `product-categories`, `product-tags`

- [x] **Step 1: Write the failing test** in the manner of Task 35: outlines equal Appendix A (the three join collections: entity order), columns and search equal Appendix B. Further asserts:
  - `slug` stands in the main area of all three screens. The package puts it into the side card by default (`admin.position: "sidebar"`), and Payload obeys that for a field at the top level (tags). `applyFormView` clears `admin.position` of every field that no `{ sidebar }` names, also of a hidden one (built and tested in Task 27).
  - `seoTitle` and `seoDescription` (products, categories), `ratingSum` and `caption` still exist, and are out of form, columns, filters and bulk edit.
  - `allowCreate` is true for all six joins of products and categories. `tags.defaultSort` is `"title"`; the sorts of products, variants and categories are unchanged.
  - `products.description` still has an editor of its own.
  - `media`: `filename` may be a column; `url`, `thumbnailURL`, `mimeType`, `filesize`, `width`, `height` and everything under `sizes` have `disableListColumn` and `disableListFilter`.
- [x] **Step 2:** Run `cd apps/cms && bun test src/shared/lib/_admin-view-catalog.constants.test.ts`. Expected: FAIL, products still have the tab «اطلاعات اصلی».
- [x] **Step 3: Implement.** In `product.collection.ts` everything from `availableProductFields` to its closing check goes; `fields` becomes `configureRichTextEditor(payloadFields(productEntity).all(), "description", "product-description")`, and the entry holds the tabs (Task 38 changes the preset). Columns and search leave the collection files, and `tag.collection.ts` gets `defaultSort: "title"`.
- [x] **Step 4: Quiet the file columns.** Payload adds the upload fields after our plugin and merges a field of the same name into its own. So `media.collection.ts` appends six fields `{ name, type, admin: { hidden: true, disableListColumn: true, disableListFilter: true } }` (without `hidden` the entry would have to place them), and each `imageSizes` entry gets `admin: { disableGroupBy: true, disableListColumn: true, disableListFilter: true }`.
- [x] **Step 5: Set the final texts:** copy file, chapter ۶, «محصولات» to «برچسب‌های محصول», without the rows of `slug` and `slugLock` (Task 33); the row name of `pricingTiers` as `payload.labels` in the entity; the twelve refusals of these collections in chapter ۱۰.
- [x] **Step 6:** Run `generate:types`, the migration check, `bun test` in `apps/cms` and `packages/schema`, `pnpm check-payload-schema-coverage`. Expected: PASS, no migration file.
- [x] **Step 7: Check in the panel** as employee at 390, 768 and 1280 px (proves check 5 for these screens): create a product, add a variant, a category and a picture from its tabs, publish it. Publishing too early shows the new sentence of chapter ۱۰. The variants list finds a variant by its product's name.
  - To prove (check 20): `۲۵` typed into the stock field is saved as 25. Payload uses `<input type="number">`, and a browser may refuse Persian digits. Fallback: the help text of `stockQuantity` ends with «عدد را با رقم انگلیسی وارد کنید.», in the copy file too, in the same commit.
- [x] **Step 8: Commit** `feat(cms): order the catalogue screens by job`

### Task 37: Discounts (B2, targets on the page)

**Files:**

- Modify in `apps/cms/src/modules/checkout/`: `discount.collection.ts:12-63`, `discount.service.ts:37-45,53-60`, `_discount-target.before-change.ts:23-36`, `_discount-scope.before-change.ts:23-51`, `_discount-target-delete.service.ts:23-29`, `_discount-target.service.ts:16`, `discount-product.collection.ts`, `discount-category.collection.ts`, `discount-redemption.collection.ts`
- Modify in `apps/cms/src/shared/lib/`: `tehran-day.util.ts`, `_admin-view-catalog.constants.ts`, `_admin-views.constants.ts`
- Modify in `packages/schema/src/modules/checkout/`: `discount.entity.ts:15-59`, `discount-product.entity.ts`, `discount-category.entity.ts`, `discount-redemption.entity.ts`
- Test: create `discount.collection.test.ts`, `discount.service.integration.test.ts` and `_discount-target.before-change.test.ts` in `modules/checkout`; extend `tehran-day.util.test.ts` and `_admin-view-catalog.constants.test.ts`

**Interfaces:**

- Consumes: `startOfTehranDay(now, daysBack?)` (Task 12), `applyFormView`, `FormEntry` with its `{ row, when }` (Task 27), `formOutline` (Task 35), `PercentField` through the resolver
- Produces: `endOfTehranDay(day: Date): Date`, the last millisecond of that day in Tehran, exported from `@/shared/lib`
- Produces: two virtual join fields of `discounts`: `targetProducts` and `targetCategories`

- [x] **Step 1: Write the failing unit tests.**
  - `endOfTehranDay(new Date("2026-12-24T08:30:00.000Z"))` is `2026-12-24T20:29:59.999Z`, and the same for its own result.
  - `discount.collection.test.ts` calls `Discounts.hooks.beforeValidate[0]` with a percentage of 1500:

| `startsAt` sent            | `endsAt` sent              | Result                                                                             |
| -------------------------- | -------------------------- | ---------------------------------------------------------------------------------- |
| `2026-12-24T08:30:00.000Z` | `2026-12-24T08:30:00.000Z` | `2026-12-23T20:30:00.000Z` and `2026-12-24T20:29:59.999Z` (a code for one day)     |
| `2026-12-23T20:30:00.000Z` | `2026-12-24T20:29:59.999Z` | the same two values: a second save moves nothing                                   |
| `2026-12-24T08:30:00.000Z` | `2026-12-23T08:30:00.000Z` | `APIError` 400 with the sentence of the copy file, §خطاهای هنگام ذخیره, "تاریخ‌ها" |
| missing, or no date        | any                        | no error from this hook and the value unchanged; the field's own check answers     |

- `validateDiscountTargetChange("products")` with a stubbed `req.payload.findByID` asks for `discounts` with `joins: false`.
- [x] **Step 2: Write the integration test** (needs `TEST_DATABASE_URL`). Create that one-day code with a random code, 1500 basis points, `minSubtotal: 0`, `scope: "all"`, `active: true`. The buyer is `createFixtureCustomer`, the only item one piece of `createFixtureVariant({ published: true, stockQuantity: 1 })`. `resolveDiscountEvaluation` with `req.user = fixtureServiceUser()` gives, by `now`:
  - `2026-12-23T20:29:59.000Z`: `rejected`, reason `not-started`.
  - `2026-12-24T04:30:00.000Z` (08:00), `2026-12-24T19:30:00.000Z` (23:00) and `2026-12-24T20:29:30.000Z`: `applied`.
  - `2026-12-24T20:30:00.000Z`: `rejected`, reason `expired`.
  - With and without `lockDiscount: true` `discount.targetProducts` and `discount.targetCategories` are `undefined`.
  - `payload.update` of only `active` leaves both stored dates as they are. (Checked with the real config: field hooks and validators accept both instants unchanged, in two server time zones.)
- [x] **Step 3: Write the failing config test:** the outlines of `discounts` and of its three child collections (entity order) equal Appendix A, the columns equal Appendix B. The amount row shows for `{ kind: "fixed" }` only, the percent row for `{ kind: "percentage" }` only, each table for its own `scope` only. Both joins have `on: "discount"`, `allowCreate: true` and the columns `["product"]` and `["category"]`. `basisPoints` has the Persian label and help of the copy file.
- [x] **Step 4:** Run `cd apps/cms && bun test src/modules/checkout src/shared/lib`. Expected: FAIL with "endOfTehranDay" not found.
- [x] **Step 5: Implement the dates** in `validateDiscount`, before the comparison: `startsAt` becomes `startOfTehranDay(day)`, `endsAt` becomes `endOfTehranDay(day)`, both as ISO text. Test with `Number.isNaN(date.getTime())` first: an invalid date must never reach `Intl`, or the person gets a server error. The end is 23:59:59.999 and not 23:59:00, because `packages/schema/src/modules/checkout/discount-evaluation.service.ts:178` refuses from `endsAt` on; the last minute would be lost. Codes that are stored today keep 12:00 until their next save.
- [x] **Step 6: Implement the tables.** The collection gets `fields: [...payloadFields(discountEntity).all(), <two joins>]`; keep that call as it is, `check-payload-schema-coverage` searches for it. The three reads pass `joins: false`. The read in `_discount-target-delete.service.ts:13` stays: it loads the discount through `depth: 1`, runs only when a person removes a target, and needs its `active`.
- [x] **Step 7: Write the four entries and the final texts:** copy file, §کدهای تخفیف to §استفاده از کد تخفیف, and the rows "کد تخفیف" of chapter ۱۰. `defaultColumns` and `listSearchableFields` leave the collection file, the sort stays.
- [x] **Step 8:** Run `generate:importmap`, `generate:types`, the migration check, the tests of Step 4, the same again with `TZ=America/New_York`, and `pnpm check-payload-schema-coverage`. Expected: PASS, no migration file. `payload-types.ts` differs after `sort` here, and only in `discounts`: it gets the two joins.
- [x] **Step 9: Check in the panel** as employee at 390 and 1280 px (proves check 12 and, for this screen, 5 and 13):
  - A new code, `15` percent, «فقط بعضی محصولات», switched off, today as first and last day: save. Add one product in the table, switch the code on, save, all on one page. `GET /api/discounts/<id>?depth=0` prints `basisPoints: 1500` and the two dates of today.
  - Switching it on before the product is there, and removing the only product of an active code, each show the new sentence.
  - The form still shows the chosen day for both dates after a reload, without a time (Task 2).
  - To prove: a table inside a conditional row has the full width of the card. Fallback: the join gets the condition itself in the collection file; a join has no column, so nothing drifts.
- [x] **Step 10: Commit** `feat(cms): let a discount run for whole days and pick its products on the page`

### Task 38: Custom order options, content, editor, B8

**Files:**

- Create in `apps/cms/src/shared/lib/`: `_admin-view-custom-order-options.constants.ts`, `_admin-view-content.constants.ts`; add both to `_admin-views.constants.ts`
- Modify: `apps/cms/src/shared/lib/rich-text-editor.util.ts`, `apps/cms/src/shared/lib/index.ts:54`, `apps/cms/src/payload.config.ts:84,88,250`, `apps/cms/src/admin/theme/frame.css`, `apps/cms/src/admin/custom-orders/bolt-capacity.comp.tsx`
- Modify in `apps/cms/src/modules/`: `custom-orders/{hat-model,fabric,hat-size,decoration-method}.collection.ts`, `content/{article,article-category,page,faq}.collection.ts`, `content/legal-pages.global.ts:10`, `content/_reserved-slug.before-validate.ts:35`, `catalog/product.collection.ts` (the preset)
- Modify the eight entities in `packages/schema/src/modules/{custom-orders,content}/`
- Test: create `rich-text-editor.util.test.ts`, `_admin-view-custom-order-options.constants.test.ts`, `_admin-view-content.constants.test.ts` in `shared/lib`; change `apps/cms/src/modules/custom-orders/catalog.collection.test.ts:71`

**Interfaces:**

- Consumes: `applyFormView`, `formOutline`, `mapFields`; `createEditor`, `defineEditorPreset` from `@nexload-sdk/payload-editor` 2.1.0
- Produces, for Task 42, which wraps the texts of the editor in this one place:

```ts
export type ShopEditorPreset = "long" | "short";
export function createShopEditor(
  preset: ShopEditorPreset,
): ReturnType<typeof createEditor>;
export function configureRichTextEditor(
  fields: Field[],
  fieldName: string,
  preset: ShopEditorPreset,
): Field[];
```

`editorFeatures` and its export go.

- [x] **Step 1: Write the failing editor test** on the loaded config: the sorted keys of `field.editor.editorConfig.resolvedFeatureMap`.

| Editor                                                                            | Keys                                                                             |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `faqs.answer` and the root editor `config.editor`                                 | `bold, link, orderedList, paragraph, toolbarFixed, toolbarInline, unorderedList` |
| `products.description`, `articles.content`, `pages.content`, each legal `content` | the same plus `blockquote, heading, upload`                                      |

`heading` has `sanitizedServerFeatureProps.enabledHeadingSizes` `["h2", "h3"]`. `link` has the fields `text, linkType, url, newTab` and one option in `linkType`: no internal links.

- [x] **Step 2: Write the failing config tests** in the manner of Task 35: outlines of the eight collections equal Appendix A, columns and search equal Appendix B, default sorts are unchanged. Further asserts:
  - `articles.publishedAt` and `articles.publishedBy`: `admin.readOnly` and `admin.disableBulkEdit` are `true`, because Payload's bulk edit ignores `readOnly`. `publishedAt` still has `index: true` (`article.collection.ts:19-23` stays).
  - `pages.publishedAt` exists and is out of form, columns, filters and bulk edit.
  - `articles` still has `versions.drafts.schedulePublish: true` and `autosave: true`. Removing the first changes a database enum.
  - `hat-models.boltCapacityPreview` has a label, `disableBulkEdit` and `disableListColumn`.
- [x] **Step 3:** Run `cd apps/cms && bun test src/shared/lib src/modules/custom-orders`. Expected: FAIL, `faqs.answer` still has `blockquote`, `italic`, `relationship` and `upload`.
- [x] **Step 4: Implement the editor.** Two module constants made with `defineEditorPreset`. `short`: `paragraph`, `bold`, `unorderedList`, `orderedList`, `link: { allowedCollections: [], maxDepth: 1 }`, both toolbars. `long` adds `heading: { sizes: ["h2", "h3"] }`, `blockquote`, `upload: { allowedCollections: ["media"], maxDepth: 1 }`. FAQ and root use `short`; product, article, page and legal pages use `long`.
- [x] **Step 5: Write the eight entries** from Appendix A and B. `articles.publishedAt` and `publishedBy` get `admin: { disableBulkEdit: true, readOnly: true }` (`publishedAt` is read-only already if Task 33 has run). `defaultColumns` and `listSearchableFields` leave the eight collection files. No screen needs the word `technical`.
- [x] **Step 6: B8.** In `frame.css`: `#action-save-popup { display: none; }`. This is the arrow beside «انتشار»; its menu holds only the later publication, because the panel has no second language. `.btn--withPopup > #action-save` gets the button radius token on all corners, because Payload flattens the end side. `display: none` also takes the arrow out of the tab order.
- [x] **Step 7: Set the final texts:** copy file, §مدل‌های کلاه to §روش‌های چاپ و گلدوزی, §مقاله‌ها to §پرسش‌های متداول, the first seven rows of §ابزارهای «مدل‌های کلاه» و «تنظیمات پیامک», and in chapter ۱۰ the reserved link, the short bolt and the colour code. `slug` and `slugLock` belong to Task 33. Page and FAQ have no label in their entity today, so every field gets one, the four FAQ options too.
- [x] **Step 8:** Run `generate:importmap`, `generate:types`, the migration check, the tests of Step 3, and `bun test` in `packages/schema`. Expected: PASS, no migration file.
- [x] **Step 9: Check in the panel**, 390 and 1280 px, as employee (content) and as admin (options). Proves check 5 for these screens.
  - Article: the button «انتشار» has four round corners and no arrow, before and after the first save. Typing saves by itself, `publishedAt` cannot be typed, and publishing fills it.
  - The link dialog asks for text, address and new tab only.
  - Hat model: the bolt line answers with the new sentences without fabrics, without a length and with a bolt that is too short.
  - To prove: old texts still open. An editor fails on a stored block that it no longer knows. The seed writes only paragraphs, headings and quotes (`scripts/seed/rich-text.ts:21-60`), but a text made by hand may hold a line or a linked document. Search `articles`, `pages`, `products`, `faqs` and `legal_pages` of the plan's own database for `"type":"horizontalrule"` and `"type":"relationship"`, and `faqs` also for `heading`, `quote` and `upload`. Fallback, only if something is found: give that preset `horizontalRule: true` or `relationship: true` and correct the design, §5.1 item 13.
  - To prove: an image, a quote and a heading of a new article show on its storefront page (`apps/web` on a free port, never 3000–3003). Fallback, when no storefront runs: `GET /api/articles/<id>` holds the nodes `upload`, `quote` and `heading`; `apps/web/src/shared/ui/cms-rich-text.comp.tsx` renders with Payload's default converters, which know all three.
- [x] **Step 10: Commit** `feat(cms): order the content and custom order screens and reduce the text editor to two sets`

### Task 39: Settings, access, payments, reports; every screen has an entry

**Files:**

- Create in `apps/cms/src/shared/lib/`: `_admin-view-settings.constants.ts` (shipping-methods, sms-providers and five globals), `_admin-view-access.constants.ts` (staff, service-accounts), `_admin-view-reports.constants.ts` (notifications, payment-verifications, payment-tasks, payment-events, sms-messages)
- Create: `apps/cms/src/admin/staff/login-note.comp.tsx`
- Modify in the same `shared/lib`: `_admin-view-payments.constants.ts` (invoices, attempts, refunds, settlements, methods), `_admin-view-content.constants.ts` (navigation, legal-pages), `_admin-views.constants.ts`, `admin-presentation-plugin.config.ts` (`presentGlobal`), `index.ts`
- Modify in `apps/cms/src/modules/`: `checkout/shipping-method.collection.ts:20-21`, `auth/{staff,service-account}.collection.ts`, `notifications/notification.collection.ts:45`, `payments/settlement.collection.ts:17`, `content/{navigation,legal-pages,contact-channels,store-settings}.global.ts`, `settings/commerce-policy.global.ts:11`, `custom-orders/settings.global.ts`, `sms/settings.global.ts:9-25`
- Modify the entities of these screens in `packages/schema/src/modules/`, and there `content/contact-channel-kinds.constants.ts:26-31`, `content/contact-channel-handle.util.ts:49-69`, `notifications/sms-template.schema.ts:30-50`; `apps/cms/src/admin/sms-settings/{credit,test-send}.comp.tsx`; `apps/cms/src/admin/theme/{form,list,overlay}.css`
- Test: create `_admin-views.constants.test.ts` in `shared/lib` and `apps/cms/src/admin/staff/login-note.comp.test.tsx`; extend `admin-form-view.util.test.ts`. Pinned texts change in `admin-localization.util.test.ts:25-38`, `contact-channel-handle.util.test.ts:43,65,77`, `contact-channels.entity.test.ts:70`, `shipping-method.entity.test.ts:108`

**Interfaces:**

- Consumes: `applyFormView`, `applyListView`, `formOutline`, the two presets of Task 38, `lowStockThreshold` with its final texts (Task 16)
- Produces: `adminGlobalViews: Record<string, FormEntry[]>` in `_admin-views.constants.ts`. A global has no list, so `AdminView`, whose `list` is required, stays as it is.
- Produces: `StaffLoginNote(props: UIFieldServerProps): ReactNode`; `staffLoginTexts` from `@/shared/lib` (the two sentences that the copy file gives to `_admin-view-access.constants.ts`); `staffUsernameHelp` from `packages/schema/src/modules/auth/staff.entity.ts`

- [x] **Step 1: Write the failing test** "every screen of the menu has an entry and every visible field is placed once" on the loaded config. `applyFormView` already stops the load for a missing or doubled field, so the real config proves the second half by loading, and this test pins who has an entry:

```ts
const collectionsWithoutForm = config.collections
  .map(({ slug }) => slug)
  .filter((slug) => !adminViews[slug]?.form)
  .sort();
assert.deepEqual(collectionsWithoutForm, [
  "auth-challenges",
  "outbox-events",
  "payload-jobs",
  "payload-kv",
  "payload-locked-documents",
  "payload-migrations",
  "payload-preferences",
  "sms-dispatch-keys",
]);
assert.deepEqual(
  config.globals
    .map(({ slug }) => slug)
    .filter((slug) => !adminGlobalViews[slug]),
  ["payload-jobs-stats"],
);
```

Every key of both records is a slug of the config. A small global with a field that its entry forgets throws `admin view "demo": field "b" is not placed`.

- [x] **Step 2: Write the failing layout tests:** the outlines of the fourteen collections and seven globals equal Appendix A; columns, search and tabs equal Appendix B. Payload adds `_status`, `sessions`, the API key fields, `email` and the timestamps of globals after our plugin; the test leaves them out. Further asserts:
  - `commerce-policy`: `inventory.lowStockThreshold` is visible with the texts of the copy file. `returns`, `inventory.hideOutOfStock`, `reviews.storeReviewsEnabled`, `cart.cartLifetimeDays`, `store-settings.defaultSeoTitle` and `defaultSeoDescription`, `sms-settings.events.otp` and `events.adminLowStock` still exist and have the five switches of `{ removed }`.
  - `staff.username` stands at the top level and is out of columns and search. In a row, Payload would add its own second `username`.
  - `payment-methods` has no row and no section. `sealedCredentials` and `authorityKey` stay hidden. The conditions of `refundAction`, `reviewActions` and `retryAction` are the ones of the packages.
  - `notifications.createdAt` and `readAt` are read-only.
- [x] **Step 3: Write the failing test of the note** with `renderToStaticMarkup`. It is a server component and reads `id` and `user` from its props; compare both ids as text:

| `id`                        | `user.id` | Shown                                                   |
| --------------------------- | --------- | ------------------------------------------------------- |
| none (create form)          | 1         | `staffUsernameHelp` and the password sentence           |
| 2                           | 1         | the sentence about the mobile and the password sentence |
| 1 (own page, «حساب من» too) | 1         | only the sentence about the mobile                      |

- [x] **Step 4:** Run `cd apps/cms && bun test src/shared/lib src/admin/staff`. Expected: FAIL with "adminGlobalViews" not found; without that import the first list also holds the fourteen collections.
- [x] **Step 5: Implement the globals.** `presentGlobal` calls `applyFormView` after `attachFieldComponents` when `adminGlobalViews` has the slug. Three layouts need a word:
  - `legal-pages`: one `{ tabs }`, each tab with one `{ group, label: false }` (the tab already carries the name) in the order of Appendix A and without a section. The tab words come from a new constant `legalPageLabels` in the entity. `legalPageDefaultTitles` stays unchanged: customers see it.
  - `sms-settings`: `enabled` and `credit` in the sidebar. `events` has no section around it, because its own label is the heading. The event labels are `smsTemplateLabels`, and only this screen uses them.
  - `store-settings`, `commerce-policy`: groups that lose a field are written out with `{ group, fields: [..., { removed }] }`; the others are placed by name.
- [x] **Step 6: Implement staff.** Payload draws the mobile and the password itself, above our fields, and shows the mobile only on the create form, because nobody may read it. It never prints our help text there. So the entry starts with `{ ui: "loginNote", component: "@/admin/staff/login-note.comp#StaffLoginNote" }`, which stands right below that block, then `["firstName", "lastName"]`, `"username"`, the sidebar and `{ offForm: ["fullName"] }`. In `form.css`: `#force-unlock:disabled { display: none; }`. This button needs read access to the mobile, so it can never be pressed; a lock ends by itself after 15 minutes.
- [x] **Step 7: Write the other entries** from Appendix A and B. The buttons and conditions of the payment and SMS packages are placed by plain name. `defaultColumns` and `listSearchableFields` leave the four collection files. `notifications.readAt` (`notification.entity.ts:98-100`) also gets `admin: { readOnly: true }`.
  - Payload prints the internal number of a colleague in two places. Dialog, in `overlay.css`: `.document-locked__content p:first-of-type > strong { display: none; }`. Tooltip of the lock in a list, in `list.css`: number and words are one text, so `.locked__tooltip` gets `font-size: 0` and a `::before` with the whole sentence of the copy file (§وقتی همکار دیگری همان صفحه را باز کرده است) at 13 px; `::after` is the arrow.
- [x] **Step 8: Set the final texts** of the shop's own screens: copy file, chapter ۸, §منوی سایت, §قوانین و حریم خصوصی, §اعلان‌های مشتریان, §همکاران, §حساب‌های اتصال فنی, the SMS rows of §ابزارهای «مدل‌های کلاه» و «تنظیمات پیامک», and in chapter ۱۰ the rows of shipping, trust badges and contact channels. `payment-settlements` belongs to the shop, so §دریافتی‌های ثبت‌شده comes here too. The nine screens of the payment and SMS packages keep today's words until Task 41, which builds `adminSdkCopy` and its test; only their section words come now.
- [x] **Step 9:** Run `generate:importmap`, `generate:types`, the migration check, `bun test` in `apps/cms` and `packages/schema`, `pnpm check-types`, `pnpm check-payload-schema-coverage`. Expected: PASS, no migration file.
- [x] **Step 10: Check in the panel** as admin at 390 and 1280 px, and every screen that support sees as employee (proves check 5 for these screens, check 14 for forms, check 19):
  - An admin creates a colleague, then sets a new password for that person; the colleague logs in with it in a private window. The page of the colleague shows no mobile, no dead button and both sentences.
  - Save `commerce-policy` with a new stock limit. `GET /api/globals/commerce-policy` before and after differs only in that limit and `updatedAt`: the removed settings keep their values.
  - Invoices, attempts and messages show our tabs and no English filter button.
  - An employee finds shipping methods, contact ways and the site menu, and gets the page for a hidden address for `staff` and `store-settings`.
  - With an admin and an employee on the same order, neither the dialog nor the lock in the list shows a number.
  - The pages of design §5.4 (versions and publish bar, bulk edit, bulk delete, account), once per role at both widths.
  - To prove: the columns `amount.amount`, `methodSnapshot.title` and `payableAmount.amount` show values. Payload prints both labels in such a heading («مبلغ > مبلغ»); that stays. Fallback: a column that stays empty leaves the entry and Appendix B.
- [x] **Step 11: Commit** `feat(cms): give every settings, access, payment and report screen one ordered entry`

---

## Phase 6. Titles and descriptions

_Tasks 40 to 44._ Every word in the panel is plain Persian and has one home, a test guards it, and the whole branch is checked once more.

### Task 40: Every shop screen owns its texts

**Files:**

- Create: `apps/cms/test/panel-texts.ts`, `apps/cms/test/panel-texts.test.ts`; never committed: `.superpowers/copy-audit.ts` (the folder is in `.gitignore`)
- Modify: the entities in `packages/schema/src/modules/` and the `*.collection.ts` / `*.global.ts` in `apps/cms/src/modules/` that the audit names; `packages/schema/src/modules/fields/semantic-fields.util.ts:36-37,171-174,185-186`, `fields/ltr-text.util.ts:9`; `packages/contracts/src/modules/custom-orders/custom-order.schema.ts:26`, `cms.contract.ts:48`; the files named in Step 5

**Interfaces:**

- Consumes: `commerceCollections`, `commerceGlobals` of `payload.config.ts` (the shop's config before any plugin, "raw") and its default export ("built")
- Produces, in `test/panel-texts.ts`: `type PanelScreen = CollectionConfig | GlobalConfig`; `visibleFields(screen: PanelScreen): { field: Field; path: string }[]` (every field whose label a person can meet; path with dots, `pricingTiers.minimumQuantity`; unnamed tabs, rows and sections add nothing to it); `textsNotOwned(raw: readonly PanelScreen[], built: readonly PanelScreen[]): string[]`

- [x] **Step 1: Write the failing test** `panel-texts.test.ts`, "every shop screen owns its texts": `assert.deepEqual(textsNotOwned([...commerceCollections, ...commerceGlobals], [...config.collections, ...config.globals]), [])`. `visibleFields` leaves out a field with `hidden` or `admin.disabled` and everything below it, a field named `id`, and a field with `admin.hidden`, `disableListColumn` and `disableListFilter` together. `admin.hidden` alone is **not** enough: Payload hides such a field in the form only and still offers it in the column and filter panels (`fieldIsHiddenOrDisabled`), so `{ offForm }` fields need their texts. A task that touched a screen gave it its final texts; this test finds what still borrows from the maps that Task 41 deletes. For each path that is visible in the built config and exists in the raw one, the raw field has a label with a Persian letter, each raw option too, and each raw `array` has Persian `labels`. A `ui` field with `admin.disableListColumn` needs none: its label shows nowhere. Each raw screen has a Persian name and a Persian `admin.description`. One line per finding: `faqs.question: label`, `faqs.category: option shipping`, `navigation.items: row name`, `faqs: page help`. Left out: `auth-challenges`, `outbox-events`, `sms-dispatch-keys`, which nobody can open. The other hidden collections stay in, because joins and drawers show them.
- [x] **Step 2:** Run `cd apps/cms && bun test test/panel-texts.test.ts`. Expected: FAIL with the list of what is left (on `main`: 220 labels, 52 options, 7 row names, 48 page helps). If the list is empty, go on: Step 3 compares the words, not only their presence.
- [x] **Step 3: Write the audit script.** `cd apps/cms && bun ../../.superpowers/copy-audit.ts <domain>` parses the copy file by its own §راهنمای خواندن جدول‌ها and prints `line | screen.path | part | now | wanted` for each difference. `orders`, `people`, `catalogue`, `options`, `content` and `settings` read the raw config, `sdk` the built one, `bundle` the file `_admin-translations.constants.ts`. It is a tool and not a test, because a document is no fixture. Four traps. (a) Help «—» means **no** help, so the default help of a factory is a finding. The marks «(فنی)», «(خارج از فرم)» and «(فقط مدیر)» are no text; a sentence behind a mark is one. (b) «همه `*.amount`» means paths with a dot only: the groups `payment-invoices.amount` and `payment-refunds.amount` have rows of their own. (c) «↳ گزینه‌های دیگر» lists labels without values: compare them as a set with the options that have no row. (d) Rows without a path in backticks (tabs, sections, buttons) are skipped: the outline tests of phases 4 and 5 pin them.
- [x] **Step 4: Repair domain by domain, one commit each.** Run the audit, set each text in the file of the last column, repeat until it prints 0 rows; then `pnpm -C apps/cms generate:types`, `cd packages/schema && bun test`, `cd apps/cms && bun test src/shared/lib`, and commit `feat(cms): finish the texts of <domain>`. A domain with 0 rows at the start gets no commit.
  - `orders`: chapter ۴ (Task 21 set most). `people`: chapter ۵ (Task 35; `notifications`, `staff`, `service-accounts` Task 39). `catalogue`: chapter ۶, `products` to `discount-redemptions` (Tasks 36, 37). `options`: chapter ۶, `hat-models` to `decoration-methods` (Task 38). `content`: chapter ۷ (Task 38). `settings`: chapter ۸, and `payment-settlements` of chapter ۹ (Task 39).
  - A row name stands as `payload.labels` in the entity, as in Task 36, also where the copy file names the collection or the global. `iranianMobileField` and `postalCodeField` lose their default help and get the default labels «شماره موبایل» and «کد پستی». Screens that need a help text (`customers`, `addresses`, `sms-settings`) pass their own. The texts of Appendix ۲ stay: the diff touches none of its files, except labels in `legal-pages.entity.ts`, whose three titles in lines 14-18 stay.
- [x] **Step 5: The last sentences of chapter ۱۰.** Five rows belong to no screen of phase 5: mobile number, Latin text, postal code, the amount of zero in a price change, and the numbers of the custom order settings (`apps/cms/src/modules/custom-orders/settings.global.ts:16-17,34`). First change the tests that pin old sentences, and see them fail: `packages/schema/src/modules/fields/semantic-fields.util.test.ts:13-14` and two cases of Task 5 in `apps/cms/src/shared/lib/payload-config.util.test.ts`: `trackingCode`, and the refused mobile number and postal code. Then set the five rows. The amount of zero stands in three files, `adjustment.entity.ts:21` and the two of `packages/contracts`; all get the new sentence. Read the other rows of the chapter against their files too. Run `bun test` in `packages/schema`, `packages/contracts`, `apps/cms` and `apps/api`. Expected: PASS. Commit `feat(cms): say in plain words why a form was not saved`.
- [x] **Step 6:** Run the test of Step 1, `pnpm check-types`, `pnpm check-payload-schema-coverage` and the migration check. Expected: PASS, no migration file. Commit `test(cms): prove that every shop screen owns its texts`.

### Task 41: Texts of the SDK collections; the three label maps go

**Files** (under `apps/cms/src/shared/lib`):

- Create: `_admin-sdk-copy.constants.ts`, `_admin-sdk-copy.util.ts`, `_admin-sdk-copy.util.test.ts`
- Modify: `admin-presentation-plugin.config.ts`, `index.ts:1`; `docs/architecture/decisions/2026-12-admin-localization.md`
- Delete: `_admin-field-labels.constants.ts`, `_admin-option-labels.constants.ts`, `_admin-entity-labels.constants.ts`, `admin-localization.util.ts`, `admin-localization.util.test.ts`

**Interfaces:**

- Consumes: `mapFields` (Task 2). The section words of these nine screens stand in their view entries already (Task 39).
- Produces: `SdkFieldCopy`, `SdkEntityCopy`, `adminSdkCopy`; `applySdkCopy(collections: CollectionConfig[], copy?: Record<string, SdkEntityCopy>): CollectionConfig[]`, default `adminSdkCopy`

- [x] **Step 1: Save today's words before anything is deleted.** «بدون تغییر» in chapter ۹ often means a text that comes from the maps, and «گزینه‌های دیگر» gives no values. A one-time script writes label, options with values, and row names of the nine collections, by path, from the built config into `.superpowers/sdk-texts.json`.
- [x] **Step 2: Write the failing test** with a hand-made collection `demo`. Label, help, options and row names are set by path, also inside a group and an array. A field without `description` in the copy loses the help of the SDK, because that one is English. The page gets `labels` and `admin.description`. A collection without an entry comes back as the same object; the input is unchanged. It throws `sdk copy: unknown collection "x"`, `sdk copy "demo": unknown field "x"`, `sdk copy "demo": unknown option "y" of "status"`, `sdk copy "demo": no text for field "z"` and `sdk copy "demo": no text for option "b" of "status"`. Only a field with `hidden` or `admin.disabled` needs no text: `sealedCredentials` and `authorityKey` have `admin.hidden` and still stand in the column panel.
- [x] **Step 3:** Run `cd apps/cms && bun test src/shared/lib/_admin-sdk-copy.util.test.ts`. Expected: FAIL with "Cannot find module './_admin-sdk-copy.util'".
- [x] **Step 4: Implement, fill, delete.** Nine entries from chapter ۹ of the copy file; unchanged words from the file of Step 1. Every key is an exact path; the 12 money pairs (`*.amount` with `*.unit`) use two local constants. In the plugin, `applySdkCopy` takes the place of `localizeCollection`, so it still runs before `nameInvalidFields`, the timestamps and the view entries. `localizeGlobal` has no successor. The page helps by slug go with the five files, because each shop screen has its own since Task 40. The decision file gets the status "Superseded by the design of 2026-12-23": the decision to keep every map is replaced by design Part 6, item 1. The part about unique slugs stays.
- [x] **Step 5:** Run `cd apps/cms && bun ../../.superpowers/copy-audit.ts sdk`: 0 rows. Then `bun test src/shared/lib` (the test of the SDK collections in `payload-config.util.test.ts:73-89` stays as it is), `pnpm -C apps/cms generate:types`, `pnpm check-types`, `pnpm lint` and the migration check. Expected: PASS, no migration file. `rg 'admin(Field|Option|Row|Collection)Label|localize(Collection|Global)' apps packages` finds nothing.
- [x] **Step 6: Check in the panel** as admin, 1280 px: `payment-methods`, `payment-attempts`, `sms-providers` and `sms-messages`, the list with its column panel and one form. No English label, no «فیلد …», no «گزینه …».
- [x] **Step 7: Commit** `feat(cms): keep the texts of the SDK screens in one map by path`

### Task 42: Payload and editor strings

**Files** (under `apps/cms/src`):

- Modify: `shared/lib/_admin-translations.constants.ts`, `shared/lib/rich-text-editor.util.ts`, `modules/auth/service-account.collection.ts`; Test: `shared/lib/payload-config.util.test.ts`

**Interfaces:**

- Consumes: `adminTranslations` and its merge in the plugin (Task 11); `createShopEditor(preset: ShopEditorPreset): ReturnType<typeof createEditor>` (Task 38), which every editor of the panel uses
- Produces, in `_admin-translations.constants.ts`: `editorTranslations: Record<string, Record<string, string>>` (the groups under `lexical`); the signature of `createShopEditor` stays

- [ ] **Step 1: Write the failing test** against the built config. `i18n.translations.fa` has `lexical.link.label` «لینک», `lexical.heading.label` «تیتر {{headingLevel}}», `error.followingFieldsInvalid_one` «این بخش را درست کنید:» and `authentication.apiKey` «کلید اتصال»; `i18n.translations.en.lexical.link.label` still exists; `service-accounts.hasAPIKey` has the label of the copy file. In the test of Task 5, `t` reads the merged bundle, so the toast line becomes «این بخش را درست کنید: درصد تخفیف».
- [ ] **Step 2:** Run `cd apps/cms && bun test src/shared/lib/payload-config.util.test.ts`. Expected: FAIL with `'پیوند' !== 'لینک'`.
- [ ] **Step 3: Grow `adminTranslations`** with every row of the copy file whose last column is «bundle», not only chapter ۱۱. Easy to miss: chapter ۲, and the end of the table `service-accounts`. Some rows name a field instead of a key: `enableAPIKey` and `apiKey` are `authentication:enableAPIKey` and `authentication:apiKey`; `_status` and its options are `version:status`, `version:draft`, `version:published`. Not included: rows «بدون تغییر», `authentication:forgotPasswordQuestion` (Task 11), and §انتشار مقاله در زمان دیگر, which is needed only if B8 is a "no".
- [ ] **Step 4: `hasAPIKey`.** Payload gives this field no label and has no key for it, so the column panel shows its bare name. `service-account.collection.ts` appends `{ name: "hasAPIKey", type: "checkbox", virtual: true, label, admin: { hidden: true } }`; Payload merges a field of the same name into its own.
- [ ] **Step 5: Editor strings.** `editorTranslations` holds chapter ۱۲. The editor's own texts win over the config, so a merge in the plugin has no effect. `createShopEditor` therefore wraps the async provider that `createEditor` returns: same arguments, and the adapter comes back with all its properties and `i18n: { fa: { lexical: editorTranslations } }`. `rg 'createEditor\(' apps/cms/src` finds calls in this file only.
- [ ] **Step 6:** Run `cd apps/cms && bun test src/shared/lib` (with the editor test of Task 38) and `bun ../../.superpowers/copy-audit.ts bundle`, which prints only what Step 3 leaves out; then `generate:importmap`, `generate:types`, the migration check, `pnpm check-types` and `pnpm check-nexload-adoption`. Expected: PASS, no migration file.
- [ ] **Step 7: Check in the panel**, 390 and 1280 px. Restart it first: Payload keeps the translations in memory. As employee: a filtered list without a result, the search boxes of customers, orders and messages (each reads as one correct sentence), the lock dialog of Task 39, the filter and column panels, the leave-without-saving window, a refused save; in an article the placeholder, the «/» menu, the heading button (never «[SKIPPED]») and the link window.
  - To prove, as admin: a service account with a key still shows its key box, and making a new key works. Fallback: remove the stub of Step 4 and make `service-accounts.hasAPIKey` the one exemption of rule 1 in Task 43.
- [ ] **Step 8: Commit** `feat(cms): say the panel's own strings in plain Persian`

### Task 43: The text test

**Files:**

- Modify: `apps/cms/test/panel-texts.ts`, `apps/cms/src/modules/custom-orders/file.collection.ts`; Test: `apps/cms/test/panel-texts.test.ts`

**Interfaces:**

- Consumes: `visibleFields` (Task 40), `adminSdkCopy` (Task 41), `adminTranslations`, `editorTranslations` (Task 42)
- Produces: pure rules that return findings as `string[]`: `missingTexts(screens, i18n: I18n)`, `oldWords(texts: Record<string, string>)`, `repeatedHelp(screens, allowed: readonly (readonly string[])[])`, `doubledTexts(raw, built, sdkSlugs: string[])`, `brokenOverrides(overrides: Record<string, string>, known: Record<string, string>)` with keys like `general:save`; `screens`, `raw` and `built` are `readonly PanelScreen[]`; the key of a text and each finding name the place, `demo.status: no Persian label`

- [ ] **Step 1: Write the failing tests** of the rules with small hand-made screens, a right one and a wrong one for each sentence below:
  1. **Missing text.** Screen name, page help, and the label of each visible field (also `ui`), option, row name, tab and section have a Persian letter. A label that is a function is called with `{ i18n, t: i18n.t }`. A named field without a label is a finding, with two exceptions: a `ui` field with `admin.disableListColumn`, and a group with `label: false` that stands alone in its tab (the legal pages).
  2. **Old words**, in the texts of rule 1, in help texts and in our overrides; never in Payload's untouched strings, which still hold some. Forbidden anywhere: «تنوع», «بازپرداخت», «شماره همراه», «در حال پردازش», «تسویه», «دیدگاه», «پیام یا درخواست همکاری», «رسانه», «تعدیل», «نامک», «Slug», «نشانی صفحه», «کارمند», «مرجوعی», «رمز عبور», «تیراژ», «جایگاه چاپ», «محل چاپ», «پیوند», «URL», «API», «صدم درصد», «واحد پایه», «سرویس‌دهنده», «ارائه‌دهنده», «جدید», «تکرارناپذیری», «داشبورد», «فیلد», «آپلود», «لغو انتشار», «لطفا», «با موفقیت». Forbidden as a whole word only, because right words contain them (a joiner, U+200C, is part of a word): «مانده» (باقی‌مانده), «سئو» (مسئول), «سند» (نویسنده). «تصویر» is forbidden only at the start of the label of a field whose name ends in `Snapshot`.
  3. **Repeated help.** One help sentence of a field, a section or a page on two screens is a finding, unless all its places stand in one group of the allowed list. Twice on one screen is no finding.
  4. **A text in two places.** No slug of `adminSdkCopy` is a shop screen. For every shop field, name, option and help that has a raw text, the built text is the same, or `false` where rule 1 allows it: no later layer writes over an entity.
  5. **Overrides.** Each key exists in `fa.translations` of `@payloadcms/translations/languages/fa`, or for the editor in `config.i18n.translations.en.lexical`. No value is empty, because Payload then prints the key. No value of `adminTranslations` equals Payload's own text. The `{{names}}` are a subset of those in Payload's text, and its `<1>` tags stay. No value under `fa.lexical` of the built config is `[SKIPPED]`.
- [ ] **Step 2:** Run `cd apps/cms && bun test test/panel-texts.test.ts`. Expected: FAIL, `missingTexts` is not exported by `test/panel-texts.ts`.
- [ ] **Step 3: Implement the rules**, then add one test per rule on the real config, each `assert.deepEqual(…, [])`. `i18n` is `await initI18n({ config: config.i18n, context: "client", language: "fa" })` of `@payloadcms/translations`. Left out are `payload-*` and the three collections of Task 40. One more test guards the walk itself: 57 screens and more than 600 visible fields. The allowed list, and nothing more:

```ts
const at = (field: string, ...places: string[]) =>
  places.map((place) => `${place}.${field}`); // help of the same field on several screens
const repeatedHelpAllowed = [
  at(
    "slug",
    "products",
    "categories",
    "tags",
    "hat-models",
    "article-categories",
    "pages",
  ),
  at(
    "active",
    "categories",
    "hat-models",
    "fabrics",
    "hat-sizes",
    "decoration-methods",
    "article-categories",
  ),
  at(
    "sortOrder",
    "categories",
    "product-media",
    "product-categories",
    "hat-models",
    "fabrics",
    "hat-sizes",
    "decoration-methods",
    "faqs",
    "navigation.items",
    "shipping-methods",
    "payment-methods",
  ),
  ...["seoTitle", "seoDescription"].map((field) =>
    at(
      field,
      "articles",
      "pages",
      "legal-pages.terms",
      "legal-pages.privacy",
      "legal-pages.returns",
    ),
  ),
  [
    "product-variants.pricingTiers.discountBasisPoints",
    "discounts.basisPoints",
    "custom-order-settings.quantityTiers.discountBasisPoints",
  ],
  ["order-events", "custom-order-events"], // page help
  ["orders.paymentDeadline", "store-settings.paymentTimeoutMinutes"],
  ["reviews.title", "reviews.body", "inquiries.message"],
  ["addresses.recipientPhone", "sms-settings.adminPhones.phone"],
  at("title", "shipping-methods", "payment-methods"),
  ["shipping-methods.active", "payment-methods.isEnabled"],
];
```

- [ ] **Step 4:** Run the command of Step 2. Expected: the rules pass on the small screens; on the real config rule 1 names `url`, `thumbnailURL` and `mimeType` of `custom-order-files`, which Payload labels in English. `modules/custom-orders/file.collection.ts` gets the quiet fields that `media` has since Task 36, Step 4, with the same literal. Repair any other finding where its text lives, and in the copy file too if the sentence itself is wrong. Run again: PASS, and the migration check creates no file. A longer allowed list needs the owner's yes.
- [ ] **Step 5: Words outside the config.** Run `rg -n 'تنوع|بازپرداخت|شماره همراه|دیدگاه|رسانه|تعدیل|تسویه|کارمند|رمز عبور|سرویس‌دهنده' apps/cms/src packages/schema/src packages/contracts/src -g '!**/generated/**' -g '!**/migrations/**' -g '!*.test.*'`. What stays is a row of Appendix ۲ of the copy file or a text that nobody sees in the panel; repair the rest from the copy file.
- [ ] **Step 6: Commit** `test(cms): guard the words of the panel`

### Task 44: Final verification, documents

**Files:**

- Modify: `docs/architecture/NEXLOAD-SDK-ADOPTION.md:22,28,37`, `docs/architecture/PROJECT-KNOWLEDGE-BASE.md:44,90,103`, `docs/architecture/SERVICE-BOUNDARIES.md:46,74`, `docs/operations/PAYMENTS.md:194`, `docs/product/REMEDIATION-BACKLOG.md:703-709`, the status lines of both spec files

- [ ] **Step 1: Repeat all 22 checks of the design** on the last commit, 1 to 4 first; stop the panel before `build:ci`. The others run as employee and as admin at 390, 768, 1024, 1280 and 1440 px, unless the row says less. Orders in a missing state come from `apps/cms/test/commerce-fixtures.ts`. Write each result with its number into `.superpowers/final.md`. A failure goes back to the task in the last column.

| Check | Command, or page, role and width                                                                                    | First proved in                         |
| ----- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| 1     | the commands of the design and `pnpm check-design-tokens`; no failure that `.superpowers/baseline.md` does not list | Task 1                                  |
| 2     | `cd apps/cms && pnpm payload migrate:create schema-check --skip-empty`: no file                                     | Tasks 2, 27, 35 to 39                   |
| 3     | `bun test` in `apps/cms`; no test is skipped with "TEST_DATABASE_URL is not set"                                    | Tasks 2, 3, 9, 12 to 18, 23, 37, 39, 43 |
| 4     | the named tests exist and pass; only `admin-localization.util.test.ts` is gone                                      | Tasks 4, 11, 25, 26, 40, 41             |
| 5     | every menu entry, its list and one form                                                                             | Tasks 27, 35 to 39                      |
| 6     | `/admin`, orders, one order, one product with a list drawer and a document drawer: `getBoundingClientRect`          | Tasks 7, 15, 19                         |
| 7     | `/admin`, `/admin/account` with a dark system; 1280 px                                                              | Task 4                                  |
| 8     | the rail on any three pages, mouse and keyboard                                                                     | Task 11                                 |
| 9     | `/admin`, each row against the total of its list; 1280 px                                                           | Task 15                                 |
| 10    | a paid order in two tabs, employee; 390 and 1280 px                                                                 | Task 25                                 |
| 11    | a paid order, admin; 1280 px                                                                                        | Task 25                                 |
| 12    | a new discount, employee; 1280 px. The hours: `cd apps/cms && bun test src/modules/checkout`                        | Task 37                                 |
| 13    | a discount (percent, date) and a variant (amount), employee; 1280 px                                                | Tasks 3, 33, 37                         |
| 14    | the lists of the daily links and one form with an empty required field; 390 px                                      | Tasks 8, 25, 34, 39                     |
| 15    | orders, one order, one product; 390 px, and with Tab at 1280 px                                                     | Tasks 8, 25                             |
| 16    | print preview of a custom order beside the PDF printed before Task 26; 1280 px                                      | Task 26                                 |
| 17    | a new article, employee; 1280 px                                                                                    | Task 33                                 |
| 18    | `/admin` and the lists of orders, custom orders and customers; 390 and 1280 px                                      | Tasks 14, 19                            |
| 19    | the page of a colleague, admin; then the login of that colleague; 1280 px                                           | Task 39                                 |
| 20    | the stock field of a variant, employee; 1280 px                                                                     | Task 36                                 |
| 21    | `/admin`; one widget fails as in Task 18, Step 5                                                                    | Tasks 15 to 18                          |
| 22    | `/admin`, admin, 1280 px; and `cd apps/cms && bun test src/admin/widgets`                                           | Task 17                                 |

- [ ] **Step 2: Documents.** Read each place first; earlier tasks may have changed it. Commit `docs: describe the panel for the support staff`.
  - `NEXLOAD-SDK-ADOPTION.md`: `payload-fields` is 4.3.0; `payload-editor` belongs to `rich-text-editor.util.ts` alone (since Task 38); `persian` in `apps/cms` names `staff-format.util.ts`, also in row 44 of `PROJECT-KNOWLEDGE-BASE.md`. Lines 90 and 103 there: one presentation plugin, one entry per screen (`_admin-view-*.constants.ts`), queues, widgets by role, and where a text lives (design Part 6, items 1 and 2).
  - `SERVICE-BOUNDARIES.md:46` names the review buttons and the custom order panel too; beside line 74 stands the same for normal orders, with the code correction after shipping (B5). `PAYMENTS.md:194`: an admin settles or rejects a refund on the order page; there is still no manual refund. Backlog, P-ORD-1: what the start page and the status tabs cover, and that the bulk action does not exist. Backlog, O-2, P-RPT-1 and the panel list of P-INV-1: the start page shows received money for 1, 7 and 30 days, five best sellers and low stock, on the owner's order of 2026-12-23; a report per period, product and category stays open. The `persian` row of `apps/cms` in the adoption document also names `list-search.util.ts` and `tehran-day.util.ts`. Design: status "built", with the date and the answers to B1 to B8. Copy file: the sentence «هنوز چیزی در پنل عوض نشده است.» goes.
- [ ] **Step 3: One review of the whole branch**, `git diff 00d4596f...HEAD`, with the skill `superpowers:requesting-code-review` and the model and effort of "Running this plan". The reviewer gets the design, the copy file and the Review Focus. Each finding is repaired in a commit of its own, or answered with a reason. Then repeat checks 1 to 3 and each panel check that a repair touches.
- [ ] **Step 4: Tell the owner**, short and in Persian: the result of each check, what was not checked, what was decided on the way, and pictures of the start page, an order, a custom order and a product at 390 and 1280 px. One note: whoever used the panel before presses «برگشت چیدمان پنل به حالت اول» in «حساب من» once, because old column choices are stored per person.
- [ ] **Step 5: STOP.** No merge, no push, no pull request, no deployment, no cleanup of the worktree or its two databases. The owner decides.

---

## Running this plan

### Model and effort

| Work                                | Model             | Effort   | Why                                                                                                                                            |
| ----------------------------------- | ----------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 1, session and sub-agents     | `claude-opus-5-6` | `medium` | The documented starting level of this model. Five small tasks, each decided by a test, so this phase also measures whether `medium` is enough. |
| Phases 2 to 5 and the field release | `claude-opus-5-6` | `high`   | Tasks build on names from earlier tasks, and much is judged by eye in the running panel. A skipped check there reaches the support staff.      |
| Phase 6 (texts)                     | `claude-opus-5-6` | `medium` | The texts exist; the work is to put each one in its place, and a test checks it.                                                               |
| The one review of the whole branch  | `claude-opus-5-6` | `xhigh`  | One pass over many files that depend on each other. Not worth it for single tasks.                                                             |

- `high` for phases 2 to 5 is a judgement, not a measurement. After phase 1, compare: if the reviews found no important fault, try `medium` in phase 2 too; if they found several, stay with `high`.
- `max` is not advised: no gain is measured here, and it uses far more tokens.
- The owner may choose otherwise: `claude-fable-5-2` is the most capable model at twice the price of Opus; `claude-sonnet-5-6` costs half of Opus and suits phase 6.
- One session per phase. The plan, the two spec files and the commits carry the state, so a new session loses nothing.

In a terminal, for phase 1 (phases 2 to 5 and the field release with `--effort high`, phase 6 with `medium` again). In the desktop app, choose the same two values beside the message box:

```bash
claude --model claude-opus-5-6 --effort medium
```

### Start prompt

For the next phases, only the phase in the first line changes, and the session starts in the worktree `<main checkout>/.worktrees/admin-panel-support`, not in the main checkout: only there are the ticks, the copy file, `cms-admin` in `launch.json` and `.superpowers/` up to date. The sentence about B1–B8 is the owner's approval; change it if one of them is a "no". The line «روش اجرا» names the advised way; for a build without a reviewer after each task, write `superpowers:executing-plans` there.

```text
از این برنامه فقط فاز ۱ را بساز:
docs/superpowers/plans/2026-12-23-admin-panel-support-redesign.md

هدف: پشتیبان‌های فروشگاه دانش فنی ندارند. وقتی پنل را باز می‌کنند، باید بدون پرسیدن از کسی بفهمند چه کاری منتظر آن‌هاست و کدام دکمه را بزنند. هر جا برنامه ساکت بود، راهی را انتخاب کن که برای آن‌ها ساده‌تر است.

مرجع تصمیم‌ها:
- طراحی: docs/superpowers/specs/2026-12-23-admin-panel-support-redesign-design.md
- متن‌های پنل: docs/superpowers/specs/2026-12-23-admin-panel-support-redesign-copy.md
اگر برنامه با طراحی جور نبود، طراحی درست است. اگر طراحی با کد واقعی جور نبود، کد را بررسی کن، تصمیم بگیر و آن را در گزارش بنویس.

طراحی و هر هشت مورد B1 تا B8 را تأیید می‌کنم.
روش اجرا: superpowers:subagent-driven-development

حد و مرزها:
- فقط در worktree و شاخه‌ی خود برنامه کار کن. نشست‌های دیگری در پوشه‌ی اصلی باز هستند.
- کامیت محلی آزاد است. push، merge، انتشار بسته و استقرار نه.
- فقط دیتابیس‌های محلی تازه‌ای که خود برنامه می‌سازد. هیچ دیتابیس دیگری را تغییر نده.
- هیچ رمز یا کلیدی را در پاسخ، لاگ یا کامیت ننویس.

بایست و از من بپرس اگر: تغییری به migration نیاز داشت، دسترسی نقش‌ها باید عوض می‌شد، یا کاری بیرون از worktree لازم بود.

تمام شدن یعنی: همه‌ی تسک‌های این فاز کامیت شده‌اند، دستورهای بررسی AGENTS.md بخش ۷ و تست‌های apps/cms سبز هستند، و صفحه‌های این فاز با نقش پشتیبان و مدیر در پنل در حال اجرا دیده شده‌اند. در پایان به فارسی و کوتاه بگو چه عوض شد، چه چیزی را خودت تصمیم گرفتی، چه چیزی بررسی نشد، و از صفحه‌های اصلی عکس بفرست. بعد بایست تا من فاز را ببینم.
```

The field release runs in another repository, so its session starts in the checkout `nexload-sdk`, which stands beside the shop's main checkout, with the first line «از این برنامه فقط بخش «Field release» را بساز:» and the full paths of this file and of both spec files. Three more lines of the prompt change: the first limit becomes «فقط در مخزن nexload-sdk و روی main محلی آن کار کن.», the stop line becomes «بایست و از من بپرس اگر کاری بیرون از این مخزن لازم بود.», and the first sentence of the last paragraph becomes «تمام شدن یعنی: تسک‌های ۲۸ تا ۳۲ کامیت شده‌اند و بررسی‌های Task 32 سبز هستند.» It ends before publishing: the owner publishes version 4.3.0.
