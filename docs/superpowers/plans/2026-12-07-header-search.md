# Header, Mobile Drawer and Search Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make product search the primary, always-reachable entry point of the storefront: a two-row mobile header with a pinned search field and a full-screen search sheet, a single-row desktop header with a wide search field and a suggestion panel, a shopper-first mobile drawer, and Persian-tolerant server search.

**Architecture:**
- **Server:** `apps/cms` stores a normalized `searchKey` on each product, defined in `packages/schema`. The storefront listing matches every query token against it.
- **Suggestions:** the browser reads them through the existing `browserApi.catalog.listing`, so no new endpoint is needed.
- **Web:** a new `apps/web/src/modules/search` module owns the suggestion state, recent searches, highlighting, the desktop panel and the mobile sheet. `site-chrome` composes them into the header and drawer.

**Tech Stack:** Next.js 16, HeroUI v3.2.8, React Aria Components 1.23, Tailwind 4, Payload 3, `@nexload-sdk/payload-schema`, `@nexload-sdk/persian/text`, ts-pattern, Bun test.

**Spec:** `docs/superpowers/specs/2026-12-07-header-search-design.md` (Persian). Executors read both documents. Section numbers below (§5.4 and so on) refer to the spec.

## Global Constraints

**Owner and repository rules**
- Do not commit. The owner commits.
- Before code, every implementer loads and summarises the skills listed in its task, plus `nexload-way` and `tdd`. Run `review-animations` on every motion diff.

**Visual system** (`docs/design/DESIGN-SYSTEM.md`)
- Pure white page `#ffffff` and no dark mode. The accent is the only filled button colour. No event colour (orange) in the header.
- Motion values:
  - Durations: `duration-fast` 120ms, `duration-base` 200ms, `duration-slow` 320ms.
  - Easing: `--ease-standard` = `cubic-bezier(0.23, 1, 0.32, 1)`.
  - Animate only `transform` and `opacity`, and make every exit faster than its entrance.
- Keyboard-opened UI (`/`, ⌘K, Ctrl+K) and per-keystroke result updates have **no animation**.
- Reduced motion keeps opacity only and removes every translate and scale.
- Hover effects sit behind `pointer-fine:`.
- Touch targets are at least 44px (`h-control`, `size-control`).
- Logical properties only (RTL). Icons are Solar Linear.

**Token lint** (`scripts/check-design-tokens.mjs`)
- No arbitrary sizes, no `font-bold`, no `text-*/<n>`.
- No native `<input>`, `<button>`, `<select>` or `<textarea>` outside `src/shared/ui/`.

**Boundaries**
- Only `apps/cms` touches Payload or Postgres. The browser talks to `apps/api` only.
- Persian normalisation comes only from `@nexload-sdk/persian/text`.

**Values the spec pins**
- Suggestion counts:
  - desktop `pageSize: 6`, mobile `pageSize: 8`
  - debounce 180ms, minimum 2 characters after normalisation
  - in-memory cache of the last 20 queries
- Recent searches:
  - `localStorage` key `kb:recent-searches`, at most 6, newest first
  - deduplicated by `toSearchKey`
- Desktop header:
  - breakpoint `lg` (1024px)
  - nav keeps only `/shop` and `/blogs` plus the categories menu
  - search field `flex-1 min-w-64 max-w-xl h-control rounded-full bg-surface-secondary`
  - placeholder «جست‌وجو در کلاه‌ها…»
- Mobile header:
  - row 1 `h-14`, row 2 `h-11` plus `pb-2`
  - collapse `translateY(-3.5rem)` after `scrollY > 64` and a downward delta above 8px; it returns on an upward delta above 8px
  - `pt-header-clear` is `8.5rem` below `64rem` and `8rem` from `64rem`
- Copy:
  - «دیدن همهٔ N نتیجه برای «…»»
  - «برای «…» چیزی پیدا نشد.»
  - «پیشنهادها الان در دسترس نیست. Enter را بزنید تا همهٔ نتیجه‌ها را ببینید.»
  - «جست‌وجوهای اخیر»، «پاک کردن»، «دسته‌ها»، «جست‌وجو در محصولات» (accessible label)

## Review Focus

1. **Query of only spaces, punctuation, or emoji:** no request is sent, the panel shows the empty state, and nothing is saved to recent searches. Test in Task 4.
2. **Query longer than the contract's 200 characters:** clamp it to 200 before calling `catalog.listing`, never surface a Zod error, and keep Enter working. Test in Task 4.
3. **`localStorage` unavailable or holding corrupt JSON** (private mode throws on access): recent searches read as empty and writes fail silently. Test in Task 4.
4. **Responses that arrive out of order during fast typing:** the shown list always belongs to the latest query. Test in Task 4.
5. **`/` typed inside another field** (price filter, textarea, contenteditable): the shortcut does not steal focus. Test in Task 6.

---

## Phase 1 — Server search

### Task 1: `searchKey` on products

**Skills:** `payload-schema-use`, `payload-fields-iranian-fields`, `persian`, `payload`.

**Files:**
- Create: `packages/schema/src/modules/fields/search-key.util.ts`, `packages/schema/src/modules/fields/search-key.util.test.ts`
- Modify: `packages/schema/src/modules/fields/index.ts`, `packages/schema/src/modules/catalog/product.entity.ts` (add `searchKey: searchKeyFromField("title")` after `slugLock`)
- Create: CMS migration under `apps/cms/src/migrations/`. Generate it with `pnpm --filter cms payload migrate:create product_search_key`, then add a backfill that loads every product and stores `toSearchKey(title)`.
- Regenerate: `pnpm --filter cms generate:types`. Never hand-edit `apps/cms/src/generated/`.

**Interfaces:**
- Produces: `searchKeyFromField(source: string): ReturnType<typeof field.native>`.
  - It returns a Payload `text` field with `index: true`, `admin.hidden: true`, and `access.update` returning false for API writes.
  - A `beforeChange` hook sets the value to `toSearchKey(siblingData[source])` (the empty string when the source is not a string).
  - Follow the `field.native` pattern in `ltr-text.util.ts` and the hook pattern in `virtual-full-name.util.ts`.
- Produces: column `products.search_key`, and the type `Product["searchKey"]`.

- [ ] **Step 1: Write the failing tests.** File `search-key.util.test.ts`:
  - `searchKeyFromField computes the key from the source field`: run the field's `beforeChange` hook with `siblingData = { title: "كلاه نقاب‌دار ي" }` and expect it to equal `toSearchKey("كلاه نقاب‌دار ي")`.
  - Assert that result contains no `ك`, no `ي` and no U+200C.
  - `a missing source gives an empty key`: `siblingData = {}` gives `""`.
  - `the field is hidden and indexed`: `payload.admin.hidden === true` and `payload.index === true`.
- [ ] **Step 2: Run** `cd packages/schema && bun test src/modules/fields/search-key.util.test.ts`. Expect a FAIL because the module is missing.
- [ ] **Step 3: Implement** `searchKeyFromField` and add it to `product.entity.ts`.
- [ ] **Step 4: Run** the test above. Then run `pnpm check-payload-schema-coverage` and `cd packages/schema && bun test`. Expect a PASS.
- [ ] **Step 5: Create and run the migration.** Run `pnpm --filter cms migrate` against the local DB. Then confirm `select count(*) from products where search_key is null or search_key = ''` returns `0` for products with a title.

### Task 2: Token search in the storefront listing

**Skills:** `persian`, `payload`, `tdd`.

**Files:**
- Create: `apps/cms/src/modules/catalog/_search-query.util.ts`, `apps/cms/src/modules/catalog/_search-query.util.test.ts`
- Modify: `apps/cms/src/modules/catalog/_storefront-products.operations.ts:15`. Replace the `title contains` line with `filters.push(...searchFilters(input.query))`.

**Interfaces:**
- Consumes: the `searchKey` column from Task 1.
- Produces: `searchFilters(query: string | undefined): Where[]`, which returns one `{ searchKey: { contains: token } }` per token.
  - Tokens come from `toSearchQuery(query, { escape: false })` (or the SDK's equivalent switch), split on spaces, with empty tokens dropped and at most 8 kept.
  - An empty result means no filter.
  - Escape exactly once: whichever of the SDK and Payload `contains` escapes, the other must not.

- [ ] **Step 1: Write the failing tests.**
  - `"کلاه نقابدار"` gives 2 filters, with the tokens `toSearchKey("کلاه")` and `toSearchKey("نقابدار")`.
  - `"نقاب‌دار"` (with ZWNJ) gives the same token as `"نقابدار"`.
  - `"كلاه"` (Arabic kaf) gives the same token as `"کلاه"`.
  - `"   "`, `""` and `undefined` give `[]`.
  - Ten words give 8 filters.
  - `"50%_off"` gives a token with no doubled backslashes.
- [ ] **Step 2: Run** `cd apps/cms && bun test src/modules/catalog/_search-query.util.test.ts`. Expect a FAIL.
- [ ] **Step 3: Implement** `searchFilters` and wire it into the operation.
- [ ] **Step 4: Run** `cd apps/cms && bun test`. Expect a PASS.
- [ ] **Step 5: Check by hand.** With the CMS dev server on port 3001, open `http://localhost:3000/shop?q=نقاب‌دار` and `?q=نقابدار`. Both must return the same, non-empty product list.
- [ ] **Step 6: Rate limit (spec §7).** Search `apps/api/src` for an existing rate-limit middleware on public procedures. If one exists, apply it to `catalog.listing`. If none exists, change nothing and report it as a follow-up.

### Task 3: Category images in site chrome

**Skills:** `payload-operations-server`, `zod`.

**Files:**
- Modify: `packages/contracts/src/modules/content/cms.contract.ts:81`. Change it to `categoryProjectionSchema.pick({ id: true, image: true, slug: true, title: true })`.
- Modify: `apps/cms/src/modules/content/site.operations.ts:192-207`. Read categories with `depth: 1`, and map `image` with the catalog media mapper (`toMedia` from `apps/cms/src/modules/catalog/media.mapper.ts`, passing the request URL the way the catalog operations do).
- Modify: `apps/web/src/modules/content/site-chrome-fallback.constants.ts` if its type needs it, plus the tests that build chrome fixtures.

**Interfaces:**
- Produces: `HeaderCategory = { id; image: MediaProjection | null; slug; title }`, from `apps/web/src/modules/site-chrome/_navigation.types.ts`, which already derives it from the contract.

- [ ] **Step 1: Write the failing test.** In the existing site-operations test (or a new `site.operations.test.ts`), `getSiteChrome returns category images`: given a category whose `image` relation is populated, expect `categories[0].image.url` to be defined.
- [ ] **Step 2: Run it.** Expect a FAIL.
- [ ] **Step 3: Implement** the contract and CMS change.
- [ ] **Step 4: Run** `pnpm check-types`, then `bun test` in `packages/contracts` and `apps/cms`. Expect a PASS.

## Phase 2 — Search module (web)

### Task 4: Suggestion state, recent searches, highlighting

**Skills:** `nexload-way`, `ts-pattern`, `persian`, `logger`, `tdd`.

**Files** (new module `apps/web/src/modules/search/`):
- Create: `_recent-searches.util.ts` + test
- Create: `_highlight.util.ts` + test
- Create: `_suggestions.util.ts` + test (the pure reducer and cache)
- Create: `_suggestions.hook.client.ts` (the effect wiring)
- Create: `index.ts` and `client.ts`, following the module door convention in `nexload-way`'s `structure.md`

**Interfaces:**
- Produces from `_recent-searches.util.ts`:
  - `readRecentSearches(storage?: Storage | null): string[]`
  - `addRecentSearch(query: string, storage?: Storage | null): string[]`
  - `clearRecentSearches(storage?: Storage | null): void`
  - The key is `kb:recent-searches`, with at most 6 entries.
  - Every access to `storage` sits inside `try`, and a failure returns `[]`.
- Produces from `_highlight.util.ts`: `highlightParts(title: string, query: string): { text: string; match: boolean }[]`.
  - Matching runs on `toSearchKey` of each character window, while the original characters are returned.
  - The concatenated `text` always equals `title`.
- Produces from `_suggestions.util.ts`:
  - `type SuggestionState = { status: "idle" } | { status: "loading"; previous: ProductCard[] } | { status: "ready"; items: ProductCard[]; total: number; query: string } | { status: "empty"; query: string } | { status: "error"; query: string }`
  - `normalizeSuggestionQuery(raw: string): string | null`. It returns `null` below 2 characters after `toSearchQuery`, or when no letters or digits remain. Otherwise it returns the query clamped to 200 characters.
- Produces from `_suggestions.hook.client.ts`: `useSuggestions(raw: string, pageSize: 6 | 8): SuggestionState`.
  - It debounces for 180ms.
  - Each request gets an increasing sequence number, and a response whose number is lower than the latest is dropped. Requests are **never** aborted, because the API client logs every aborted fetch.
  - An LRU `Map` holds 20 entries keyed by `${pageSize}:${normalized}`.
  - It calls `browserApi.catalog.listing({ query, page: 1, pageSize })`.
  - The UI shows the `loading` branch only after 300ms. Before that it keeps the previous items, which the UI dims with `opacity-60`.

- [ ] **Step 1: Write the failing tests.**
  - recent searches:
    - `add puts the newest first and dedupes by search key` (`"كلاه"` then `"کلاه"` leaves 1 entry)
    - `keeps at most 6`
    - `corrupt JSON reads as []`
    - `a storage that throws reads [] and add does not throw`
  - highlight:
    - `marks the matched span` (`highlightParts("کلاه نقاب‌دار", "نقابدار")` has exactly one `match: true` part, whose text is `"نقاب‌دار"`)
    - `parts join back to the title`
    - `no query gives one unmatched part`
  - suggestions:
    - `"   "`, `"؟؟"` and `"😀😀"` normalize to `null`
    - `"ک"` normalizes to `null`
    - a 250-character query normalizes to 200 characters
    - `a stale response is ignored`: a reducer test that feeds response #1 after response #2 and expects the state to stay on #2
- [ ] **Step 2: Run** `cd apps/web && bun test src/modules/search`. Expect a FAIL.
- [ ] **Step 3: Implement** the three utils and the hook. Branch on `SuggestionState` with `match(...).exhaustive()`.
- [ ] **Step 4: Run** the same command. Expect a PASS.

### Task 5: Result row and panel body (shared by desktop and mobile)

**Skills:** `heroui-react`, `nexload-design`, `emil-design-eng`, `persian`.

**Files:**
- Create: `apps/web/src/modules/search/_result-row.comp.tsx`, `_search-body.comp.client.tsx`, and their tests.

**Interfaces:**
- Consumes: `SuggestionState`, `highlightParts`, `readRecentSearches`/`clearRecentSearches`, and `HeaderCategory[]` (Task 3).
- Produces: `SearchBody({ state, query, categories, recent, onClearRecent, onPickRecent, variant: "panel" | "sheet" })`. It renders:
  - **idle:** recent searches (hidden when empty) and category tiles.
    - Panel: 4 columns, 64px images.
    - Sheet: one horizontal row of the same tile style as the shop's category rail.
  - **ready:** rows plus the footer link «دیدن همهٔ N نتیجه برای «…»» to `/shop?q=<encoded>`.
  - **empty:** «برای «…» چیزی پیدا نشد.» plus the category tiles.
  - **error:** the error copy.
  - It also renders a polite live region that reads «N پیشنهاد».
- Produces: `SearchResultRow({ product, query })`.
  - A 48px image with `rounded-control`, the title with `truncate` and the matched part `font-semibold`, and the price `formatNumber(minimumPrice)` plus `TomanIcon`, `text-muted`.
  - Minimum height 56px.
  - The active row uses `data-focused:bg-surface-secondary` with **no** transition.
- Use the list primitive that the builder picks in Task 6 (React Aria `ListBox`/`ListBoxItem` or the HeroUI `ListBox`), so keyboard virtual focus works.

- [ ] **Step 1: Write the failing tests** (`renderToStaticMarkup`):
  - `ready state renders rows and the see-all link with the total` (the href contains `/shop?q=`, and the text contains the Persian total)
  - `empty state renders the not-found copy and category tiles`
  - `idle with no recent searches hides that section`
- [ ] **Step 2: Run** them. Expect a FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** them. Expect a PASS, then run `pnpm lint` in `apps/web`.

## Phase 3 — Desktop header

### Task 6: Desktop header, search field, panel, category popover

**Skills:** `heroui-react` (read `node_modules/@heroui/react/docs/components/autocomplete.md`, `popover.md`, `search-field.md`, `kbd.md` first), `emil-design-eng`, `animate`, `nexload-design`, `fix-layout-shift`, `review-animations`.

**Files:**
- Modify: `apps/web/src/modules/site-chrome/_header-navigation.util.ts` (+ test). Add `desktopNavigation(items: readonly NavigationItem[]): NavigationItem[]`, which keeps `url === "/shop" || url === "/blogs"`.
- Modify: `apps/web/src/modules/site-chrome/_header-bar.comp.client.tsx`.
  - Change the hamburger's `xl:hidden` to `lg:hidden`.
  - The nav uses `desktopNavigation`.
  - The scrolled surface becomes `bg-surface border-b border-border` with no blur and no `shadow-overlay`.
  - The search slot becomes `<DesktopSearch categories={…} />`.
- Modify: `apps/web/src/modules/site-chrome/_header-category-menu.comp.tsx`. It becomes a `Popover` with a 4-column grid of tiles (64px image with `rounded-card`, title under it, roughly 32rem wide, `rounded-surface`, `shadow-overlay`), opened on press.
- Create: `apps/web/src/modules/search/desktop-search.comp.client.tsx` (exported from `client.ts`).
  - A `form` with `role="search" action="/shop" method="get"` wraps a combobox input named `q`, so search works without JavaScript.
  - It opens the panel on focus.
  - Its `Kbd` «/» is visible only on `pointer-fine` while the field is not focused.
- Create: `apps/web/src/modules/search/_shortcut.hook.client.ts` (+ test). `useSearchShortcut(focus: () => void)` handles `/`, ⌘K and Ctrl+K, and ignores events whose target is an input, a textarea, a select or `[contenteditable]`.
- Modify: `apps/web/src/modules/site-chrome/_header-search.comp.tsx`, or delete it if `DesktopSearch` and Task 7's form replace both of its uses (update its test either way).
- Modify: `apps/web/src/styles/globals.css`. Add panel and popover motion in `@layer components`:
  - enter: `opacity` 0 to 1, `translateY(-4px)` to 0, `scale(.98)` to 1, 180ms (popover 160ms), `--ease-standard`, `transform-origin: var(--trigger-anchor-point)` (React Aria) or top-start
  - exit: 120ms
  - `[data-instant]` sets the duration to 0, and is set when the panel was opened by the shortcut
  - reduced motion keeps opacity only

**Interfaces:**
- Consumes: `useSuggestions(q, 6)`, `SearchBody`, `addRecentSearch`, and `HeaderCategory[]`.
- Enter behaviour:
  - Enter on an active row goes to `/shop/<slug>` and calls `addRecentSearch(q)`.
  - Enter with no active row submits the form and calls `addRecentSearch(q)`.
- Esc behaviour: the first Esc closes the panel, and a second Esc clears the field.

- [ ] **Step 1: Write the failing tests.**
  - `desktopNavigation keeps only shop and blogs` (input: the 7 fallback items; output: the 2 URLs, in their original order)
  - `shortcut ignores "/" typed in an input` (dispatch a `keydown` whose `target` is an `<input>` and expect `focus` not to be called)
  - `shortcut focuses on "/" from the body`
  - `shortcut focuses on ctrl+k`
  - `DesktopSearch renders a GET form to /shop with an input named q` (static markup)
- [ ] **Step 2: Run** `cd apps/web && bun test src/modules/site-chrome src/modules/search`. Expect a FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests and `pnpm lint` (in `apps/web`). Expect a PASS.
- [ ] **Step 5: Check in the browser** at 1440 and 1024:
  - no hamburger
  - the field is centred and wide
  - with `q=نقاب`, the panel shows at most 6 rows and the see-all link
  - ↑/↓/Enter/Esc work
  - `/` opens the panel with no animation
  - the category popover shows image tiles

## Phase 4 — Mobile header, sheet, drawer

### Task 7: Two-row mobile header with scroll collapse

**Skills:** `mobile-native`, `fix-layout-shift`, `emil-design-eng`, `nexload-design`, `review-animations`.

**Files:**
- Create: `apps/web/src/modules/site-chrome/_scroll-collapse.hook.client.ts` (+ test). Pure part: `nextCollapsed(previous: boolean, lastY: number, y: number): boolean`.
  - It collapses when `y > 64 && y - lastY > 8`.
  - It expands when `lastY - y > 8` or `y <= 64`.
  - Otherwise it keeps `previous`.
  - The hook reads `scrollY` inside a `requestAnimationFrame` and sets state only when the result changes.
- Modify: `_header-bar.comp.client.tsx`.
  - Below `lg`, the header has two rows.
  - Row 2 is a mobile search form: a GET form to `/shop` with an input named `q`, `rounded-full bg-surface-secondary h-11`, and the accessible label «جست‌وجو در محصولات».
  - The header gets `-translate-y-14` when collapsed, with `transition-transform duration-base ease-standard`. It never collapses while an overlay is open, and never from `lg` up.
  - On the home page, row 2 keeps a white field while the header is transparent.
- Modify: `header.comp.server.tsx` (`HeaderFallback`) so it renders the same two-row layout below `lg` and the single row from `lg`. Change its `xl:hidden` to `lg:hidden`.
- Modify: `apps/web/src/styles/globals.css`: `pt-header-clear` becomes `8.5rem` below `64rem` and `8rem` from `64rem`.
  - Check every `top-*` or offset that assumes a 5rem header below `lg`: the shop's sticky aside, `sticky-aside-max-height`, the mobile filter bar and any `scroll-mt`. Fix the ones that would overlap.

**Interfaces:**
- Produces: `useScrollCollapse(enabled: boolean): boolean`.
- Produces: the mobile search input carries `data-search-trigger`. Task 8 hands focus from it to the sheet.

- [ ] **Step 1: Write the failing tests** for `nextCollapsed`:
  - `(false, 100, 120)` returns `true`
  - `(true, 120, 100)` returns `false`
  - `(false, 10, 40)` returns `false`
  - `(true, 200, 204)` returns `true` (below the threshold)
  - `(true, 80, 60)` returns `false` (at the top region)
- [ ] **Step 2: Run** them. Expect a FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests. Then check in the browser at 375×812:
  - two rows
  - scrolling down hides row 1 while the search row stays pinned
  - scrolling up restores row 1
  - no layout shift (CLS 0 in the Performance panel)
  - the page title is not hidden under the header on `/shop` and `/`

### Task 8: Full-screen mobile search sheet

**Skills:** `mobile-native`, `emil-design-eng`, `choreograph`, `heroui-react`, `review-animations`.

**Files:**
- Create: `apps/web/src/modules/search/mobile-search-sheet.comp.client.tsx` (exported from `client.ts`), plus `_focus-handoff.util.ts` and its test.
- Modify: `apps/web/src/shared/ui/overlay.provider.client.tsx`. Add `"search"` to the `OverlayId` union.
- Modify: `apps/web/src/styles/globals.css`. Add sheet motion:
  - enter: `opacity` and `translateY(12px)` to 0 over 220ms
  - exit: `opacity` and `translateY(8px)` over 160ms
  - body group: a single 40ms delayed `opacity` + `translateY(6px)` over 200ms
  - idle and results crossfade with `opacity` over 120ms
  - reduced motion keeps opacity only

**Behaviour** (spec §5.5):
- The sheet is portalled to `document.body` and stays mounted while closed: `opacity-0 pointer-events-none`, `aria-hidden="true"`, never `inert`, so its input is focusable inside the tap gesture.
- On `focus` or `pointerdown` of `[data-search-trigger]`, it calls `openOverlay("search")` and **synchronously** calls `sheetInput.focus()`. `_focus-handoff.util.ts` exposes `handOffFocus(from: HTMLElement, to: HTMLElement): void`, which copies the typed value and selection and then focuses `to`.
- While open, a React Aria `FocusScope contain restoreFocus` is active, Esc closes it, and the phone's Back button closes it through `useOverlay`.
- Top row: the back button (44px, `AltArrowRight` icon in RTL), the field (`enterKeyHint="search"`, `inputMode="search"`, `autoComplete="off"`) and the clear button (44px).
- The body is `SearchBody variant="sheet"` with `useSuggestions(q, 8)`. The see-all link is a full-width `LinkButton`.
- The first `touchmove` in the result list blurs the input, which closes the keyboard. The list has `overscroll-contain`.
- Enter submits to `/shop?q=` and saves the query to recent searches.

- [ ] **Step 1: Write the failing tests.**
  - `handOffFocus copies the value and focuses the target` (DOM test with two inputs)
  - `sheet stays mounted while closed and is aria-hidden` (static markup contains the input and `aria-hidden="true"`)
- [ ] **Step 2: Run** them. Expect a FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests. Then check in the browser at 375×812:
  - tapping the header field opens the sheet with the caret in its input
  - typing shows up to 8 rows
  - Back or Esc closes it and focus returns to the trigger
  - reduced motion leaves only fades
  - If an iOS Simulator is available, confirm that one tap opens the keyboard. Otherwise report that this was not verified.

### Task 9: Shopper-first drawer and the two bugs

**Skills:** `systematic-debugging`, `nexload-design`, `emil-design-eng`, `mobile-native`.

**Files:**
- Modify: `apps/web/src/modules/site-chrome/_mobile-navigation-drawer.comp.client.tsx`. New order:
  1. head (logo and name, close button)
  2. account row (one row with an icon, «ورود یا ثبت‌نام» or the user name, and a chevron)
  3. category tiles in a 2-column grid (square image with `rounded-card`, title under it, accent outline when `aria-current`)
  4. a divider
  5. page links
  6. «Powered by GecutWeb»
  
  Remove `HeaderSearch` from the drawer.
- Modify: `apps/web/src/modules/site-chrome/_mobile-navigation-links.comp.tsx`. Page links become plain text rows (`type-body`, `min-h-control`), with no icon tiles and no chevrons. The current page is `text-accent font-semibold`. Rows press with `active:scale-[0.98] transition-transform duration-fast`.
- Modify: `apps/web/src/shared/ui/drawer.css`. The right drawer's width becomes `min(86vw, 22.5rem)`.
- **Bug: empty logo.** Find why `StaticImage src={siteAssets.logo}` renders empty in the header and drawer (see `apps/web/src/shared/lib/assets-manifest.json:186`) and fix the cause.
- **Bug: backdrop.** The backdrop does not cover the bottom of the viewport at 375×812. `DrawerSide` already portals (`drawer-side.comp.client.tsx:70`). Find the real cause and fix it there.

- [ ] **Step 1: Reproduce both bugs** in the browser at 375×812. Record each root cause in one sentence.
- [ ] **Step 2: Write a failing test where one is possible.** For example, `drawer renders categories before page links and has no search form` (static markup order).
- [ ] **Step 3: Implement** the reorder and the two fixes.
- [ ] **Step 4: Run** `cd apps/web && bun test src/modules/site-chrome`. Expect a PASS. Then check in the browser that the logo is visible, the backdrop covers the full height, the drawer order is right and the press feedback works.

## Phase 5 — Verification

### Task 10: Whole-change verification

**Skills:** `verification-before-completion`, `impeccable` (detector), `review-animations`.

- [ ] **Run** from the repo root:
  - `pnpm check-types`
  - `pnpm lint`
  - `pnpm check-workspace-boundaries`
  - `pnpm check-cycles`
  - `pnpm check-payload-schema-coverage`
  - `bun test` in `apps/web`, `apps/cms`, `packages/schema` and `packages/contracts`
  - `.claude/skills/impeccable/scripts/impeccable detect --json --changed` from `apps/web`
  
  All must pass, and the detector must print `[]`.
- [ ] **Check in the browser** at 375, 768, 1024 and 1440:
  - the header layout
  - search with `نقابدار`, `نقاب‌دار` and `كلاه`
  - keyboard navigation
  - the shortcut with no animation
  - reduced motion
  - no horizontal overflow
  - no console errors except the known API-down auth calls
- [ ] **Report** each check as passed, failed or not run, with the iOS keyboard check stated explicitly.
