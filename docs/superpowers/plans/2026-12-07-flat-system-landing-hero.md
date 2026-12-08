# Flat System and Landing Hero Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the storefront flat (no resting shadows or decorative borders), give every pressable a pill shape and a 44px touch area, and rebuild the home hero as a full-blue, floating-hats scene ending in a white curve with a down arrow.

**Architecture:** A lint guard (`scripts/check-design-tokens.mjs`) gains two rules whose allowlist may only shrink; the HeroUI layer in `globals.css` changes radius and elevation globally; sweep tasks drive the allowlist down module by module. The hero is rebuilt inside `apps/web/src/modules/landing/`, and the header learns a white-on-blue state for `/`.

**Tech Stack:** Next.js 16, React 19, HeroUI v3, Tailwind 4, Bun test runner (`node:test` style), ts-pattern.

**Spec:** `docs/superpowers/specs/2026-12-07-flat-system-landing-hero-design.md`

## Global Constraints

- **Never commit or stage.** The owner commits. Every "Commit" step below is replaced by: leave the changes in the working tree and list the files in the report.
- Page background `#ffffff`; no dark mode, no `dark:` classes; headings weight 600, no `font-bold`; no eyebrows; no invented data; event colour for moments only.
- On an accent background buttons are white with accent text; everywhere else the accent is the only filled button colour.
- Pressables are pill (`9999px`). Containers keep `--radius-card` 1rem and `--radius-surface` 1.5rem. Nested: `max(0.5rem, outer − padding)`.
- Every pressable is ≥44×44 CSS px on a coarse pointer, by padding plus `min-height`/`min-width`, never a clipping fixed height; ≥8px between neighbouring hit areas; inline text links exempt.
- Flat exceptions only: floating layers use `shadow-overlay`; form fields keep a 3:1 boundary (`--field-border`); focus rings; data-table row hairlines. Each kept exception in a component carries a comment `/* flat-exception: <which> */` next to it.
- RTL logical properties only. Motion: only `transform`/`opacity`, curve `cubic-bezier(0.23, 1, 0.32, 1)` (`ease-standard`), `motion-safe:` or reduced-motion off.
- Follow `nexload-way` for file roles and names (`pnpm check-doctrine-names`), `ts-pattern` for unions.
- Checks after each task: `cd apps/web && bun test`, `pnpm --filter web check-types`, `pnpm --filter web lint` (runs `check-design-tokens`), `pnpm check-doctrine-names`.

## Review Focus

1. A text field or select that lost its border on white: must still show a 3:1 edge (WCAG 1.4.11) — Task 2 keeps `--field-border` on fields; Task 4/5/6 reviewers check no field `border` was swept.
2. Keyboard focus after removing `ring-*`/`outline` classes: focus must stay visible — Task 1's guard passes `focus-visible:`/`focus:`/`data-[focus-visible…]:` variants, with a test.
3. A long Persian button label in a pill: must wrap or grow, not clip — Task 2 uses `min-height`, never `height`, with a browser check at 375px.
4. The hero on a short landscape phone (e.g. 812×375): headline, actions and arrow must not overlap the hats or each other — Task 3 browser check at 812×375.
5. The transparent home header on blue with an overlay open (menu/search sheet): content must return to the dark-on-white state — Task 3 test on the header's state helper.

---

### Task 1: Flat guard in the design-token check

**Files:**
- Modify: `scripts/check-design-tokens.mjs` (the `classRules` array)
- Modify: `scripts/check-design-tokens.test.mjs`
- Modify: `scripts/design-token-allowlist.json` (regenerate with `--update`)

**Interfaces:**
- Produces: rule names `resting-shadow` and `decorative-border`, reported per file in the allowlist. Later tasks shrink their counts.

- [ ] **Step 1: Write the failing tests** in `scripts/check-design-tokens.test.mjs`:

```js
test("a resting shadow is reported and the overlay shadow passes", () => {
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="shadow-surface"'), ["resting-shadow"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="shadow-raised"'), ["resting-shadow"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="drop-shadow-xl"'), ["resting-shadow"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="shadow"'), ["resting-shadow"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="shadow-overlay shadow-none"'), []);
});

test("a border that draws a line is reported; a colour alone is not", () => {
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="border"'), ["decorative-border"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="border-t"'), ["decorative-border"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="border-b-2"'), ["decorative-border"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="divide-y"'), ["decorative-border"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="ring-2"'), ["decorative-border"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="border-border/60 border-accent border-0 border-none"'), []);
});

test("focus rings and focus borders pass", () => {
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", 'className="focus-visible:ring-2 focus:border data-[focus-visible=true]:ring-2"'),
    [],
  );
});
```

- [ ] **Step 2: Run** `bun test scripts/check-design-tokens.test.mjs`. Expected: the three new tests FAIL.
- [ ] **Step 3: Implement** two entries in `classRules`:
  - `resting-shadow`: base matches `^shadow(-(sm|md|lg|xl|2xl|surface|raised))?$` or `^drop-shadow(-.+)?$`.
  - `decorative-border`: base matches `^border(-[xytbse])?(-\d+)?$`, `^divide-[xy](-\d+)?$`, `^ring(-\d+)?$`, or `^outline(-\d+)?$`; it passes when `variants` includes `focus`, `focus-visible`, `focus-within` or starts with `data-[focus`.
- [ ] **Step 4: Run** the tests. Expected: PASS. Then `node scripts/check-design-tokens.mjs --update` to record today's counts, and `pnpm check-design-tokens`. Expected: exit 0.
- [ ] **Step 5:** Update the forbidden-patterns table in `docs/design/DESIGN-SYSTEM.md` with both rules and their allowed replacements (`shadow-overlay` for floating layers; spacing or a `surface-secondary` fill; the four exceptions with the `flat-exception` comment).

### Task 2: Global flat layer, pill pressables and docs

**Files:**
- Modify: `apps/web/src/styles/globals.css` (`@theme` radius/shadow tokens, `@layer components`, utilities)
- Modify: `docs/design/DESIGN-SKILLS.md` §5 "Depth and shape", §5 "Layout" hairline line, §6 "Decided by the owner" (primary action, home hero)
- Modify: `docs/design/DESIGN-SYSTEM.md` (radius roles, elevation table, borders, buttons)

**Interfaces:**
- Produces: utility `radius-nested` that reads `--outer-radius` and `--outer-padding` set on the parent and resolves to `max(0.5rem, var(--outer-radius) - var(--outer-padding))`.
- Produces: utility `rounded-pill` is not added; pressables use Tailwind `rounded-full`.
- Produces: `shadow-raised` token removed from `@theme` (no remaining consumer after the sweep; until then Task 1's allowlist tracks the uses — keep the token defined until Task 6 removes the last use, then delete it there).

- [ ] **Step 1:** In `@layer components`:
  - `.button` → `border-radius: 9999px`. `.button--outline` → `border-color: transparent; background: var(--surface-secondary)` (soft), hover/press slightly darker via `--surface-tertiary`.
  - Single-line fields `.input`, `.input-group`, `.select__trigger`, `.search-field` (whichever of these HeroUI classes exist — check `node_modules/@heroui/styles`) → `border-radius: 9999px`; they keep the `--field-border` edge. `.textarea`/`.text-area` keep `var(--radius-control)`.
  - The `.input-group:has(prefix)` rule keeps its flat inner edge but radius follows the pill outer.
  - `.card` → `box-shadow: none; border: none`.
  - `.quantity-ruler__indicator` → `box-shadow: none` (the white block on the grey track remains the selection).
  - `.catalog-price-slider .slider__thumb` → no `box-shadow` at rest; keep the 4px accent halo only while dragging (it is state feedback, not elevation).
  - `.rich-text blockquote` → no border; `background: var(--surface-secondary); border-radius: var(--radius-card); padding: 1rem 1.25rem`; text keeps the accent colour.
  - `.tabs__tab`, `.toggle-button` single-line → `border-radius: 9999px`.
- [ ] **Step 2:** Coarse-pointer block: add `min-width: var(--spacing-control)` to `.button--icon-only` if missing and confirm `.chip` pressables reach `--spacing-control` height via padding (`padding-block`), not `height`.
- [ ] **Step 3:** Add the `radius-nested` utility with a comment citing the spec §1.1.
- [ ] **Step 4:** Docs: write the rules from spec §1.1–1.4 into both design docs: radius families, touch rule, flat rule with the four exceptions, white-on-accent buttons, the superseded 2026-12-06 hero line, "spacing separates" instead of hairlines.
- [ ] **Step 5: Verify** in the browser (dev server `web-dev-local-cms`, port 3000) at 375×812 and 1440×900 on `/`, `/shop`, a product page and `/cart`: buttons and fields are pill; a long label wraps; field edges visible; Tab focus ring visible. Run the Global Constraints checks.

### Task 3: Landing hero rebuild and header on blue

**Files:**
- Modify: `apps/web/src/modules/landing/_hero.comp.tsx`, `_hero-content.comp.tsx`, `_hero.comp.test.tsx`
- Delete: `apps/web/src/modules/landing/_hero-artwork.comp.tsx`
- Create: `apps/web/src/modules/landing/_hero-hats.comp.tsx` (the floating hats, from a list)
- Create: `apps/web/src/modules/landing/_hero-curve.comp.tsx` (the SVG curve and the arrow link)
- Modify: `apps/web/src/modules/landing/_about.comp.tsx` (`id="about"`, `scroll-mt-*`)
- Modify: `apps/web/src/styles/globals.css` (replace `hero-content-width`, `hero-artwork-width`, `hero-hat-overhang-*` with `landing-hero-min-height` = `min-height: 90svh`, and a `--animate-hat-float` keyframe)
- Modify: `apps/web/src/shared/lib/site.constants.ts` (drop `heroPerson`); delete `apps/web/assets/source/kolahatbox/hero-person.png` and regenerate the assets manifest with `pnpm --filter web assets:build` (then `assets:check` must pass)
- Modify: `apps/web/src/modules/site-chrome/_header-bar.comp.client.tsx` (and the header children that set text/icon colour)

**Interfaces:**
- Produces: `type HeroHat = { alt: string; src: string; size: "lg" | "md" | "sm"; slot: 1 | 2 | 3 | 4 | 5 | 6 }` and `const heroHats: readonly HeroHat[]` in `_hero-hats.comp.tsx`; today two entries (`grayHat` lg, `orangeHat` md). Size and slot map to classes with `match().exhaustive()`.
- Produces: header state `onHero` = `isHomePath && !scrolled && !open && activeOverlay === null`; when true, logo/links/icons use `text-accent-foreground`, the mobile search field stays white.

- [ ] **Step 1: Write the failing tests** in `_hero.comp.test.tsx` (replace the three current tests, keeping the `pt-header-clear` one):

```tsx
test("the hero is full accent blue, at least 90svh, with no grid pattern", () => {
  assert.match(markup, /bg-accent/);
  assert.match(markup, /landing-hero-min-height/);
  assert.doesNotMatch(markup, /linear-gradient/);
});

test("the hero ends in a curve with a down arrow linking to the about section", () => {
  assert.match(markup, /<svg[^>]*aria-hidden="true"/);
  assert.match(markup, /href="#about"[^>]*aria-label="ادامه صفحه"|aria-label="ادامه صفحه"[^>]*href="#about"/);
});

test("the hero shows the hats from the list and no person photo", () => {
  assert.equal((markup.match(/data-hero-hat/g) ?? []).length, 2);
  assert.doesNotMatch(markup, /hero-person/);
});

test("the primary action is a white button with accent text", () => {
  assert.match(markup, /href="\/shop"[^>]*class="[^"]*bg-white[^"]*text-accent|class="[^"]*bg-white[^"]*text-accent[^"]*"[^>]*href="\/shop"/);
});
```

  Plus, for Review Focus 5, a test of the pure helper `isHeaderOnHero({ isHomePath, scrolled, overlayOpen }): boolean` in a new `_header-on-hero.util.ts` (+ `.test.ts`): true only for `(true,false,false)`; false when any overlay is open or scrolled or not home.
- [ ] **Step 2: Run** `cd apps/web && bun test src/modules/landing src/modules/site-chrome`. Expected: new tests FAIL.
- [ ] **Step 3: Implement** per spec Part 2 "Layout", "Header over the hero", "Motion":
  - Section: `bg-accent text-accent-foreground landing-hero-min-height relative isolate overflow-hidden flex flex-col`; content start-aligned, vertically centred between header clearance and curve.
  - Supporting line: `text-accent-foreground` with an opacity that keeps ≥4.5:1 on the accent (measure; if none does, use full opacity).
  - Primary: white pill, accent text, the arrow icon. Secondary: ghost, white text, no border, `bg-white/15` on hover (fine pointer) and press.
  - Hats: absolutely positioned per slot, no shadow, `motion-safe:animate-hat-float` with per-slot `animation-delay`; phones keep hats in the lower half so they never cover the headline. Only the `lg` hat gets `preload`. Rendered widths ≤ 260px.
  - Curve: one asymmetric arc SVG in `fill-background`, about 3rem tall on phones and 5rem from `md`.
  - Arrow: white circle ≥56px (`size-14`), accent `ArrowDown` icon, centred on the arc apex, overlapping blue/white; one bounce after load (`motion-safe`), press scale 0.97.
  - Header: use `isHeaderOnHero` to switch the transparent state's foreground to white; the scrolled header drops `border-b`/`border-border` (flat), keeps `bg-surface`.
- [ ] **Step 4: Run** the tests. Expected: PASS. Run the Global Constraints checks.
- [ ] **Step 5: Verify** in the browser on `/` at 375×812, 812×375, 768×1024, 1440×900: hero ≥ 90% of the viewport; curve and arrow visible on desktop without scrolling; header legible over blue and dark again after scroll or with the menu/search open; tapping the arrow lands the about title below the header; reduced motion (emulate) → static; no layout shift on load. Screenshot each width.

### Task 4: Flat sweep — shared UI, site chrome, landing

**Files:** every `.tsx` under `apps/web/src/shared/ui/`, `apps/web/src/modules/site-chrome/`, `apps/web/src/modules/landing/` that the allowlist lists for `resting-shadow` or `decorative-border`.

**Interfaces:**
- Consumes: Task 1 rules; Task 2 global layer (pill `.button`, soft outline).

- [ ] **Step 1:** For each file, remove resting shadows and decorative borders: dividers and hairlines become spacing (`gap-*`, `space-y-*`) or a `surface-secondary` fill; card outlines go; outlined chips/pagination become soft; `tone-*` messages drop `border`. Floating layers switch to `shadow-overlay`. Keep only the four exceptions, each with a `/* flat-exception: … */` comment.
- [ ] **Step 2:** Single-line pressables that use `rounded-control` → `rounded-full`; non-pressable containers using `rounded-control` → `rounded-card`. Nested rounded children in padded rounded parents use `radius-nested`.
- [ ] **Step 3:** Touch: every pressable here reaches 44px on coarse pointers (control tokens, padding, or `hit-area`); fix fixed `h-8`/`size-8` pressables.
- [ ] **Step 4:** Remove the footer's checker-grid layer (`footer.comp.server.tsx`).
- [ ] **Step 5:** `node scripts/check-design-tokens.mjs --update`; the counts for these folders may only fall; whatever remains is an exception with its comment. Run the Global Constraints checks; browser check `/` and the mobile drawer at 375px.

### Task 5: Flat sweep — catalog and search

**Files:** the allowlisted `.tsx` under `apps/web/src/modules/catalog/` and `apps/web/src/modules/search/`.

- [ ] **Steps 1–3, 5:** as Task 4 Steps 1–3 and 5. Tier price tables may keep row hairlines (exception 4). The product tile hover lift becomes a `scale`/colour change (no `shadow-raised`). Browser check `/shop`, a product page, and the search sheet at 375px and 1440px.

### Task 6: Flat sweep — commerce and content modules

**Files:** the allowlisted `.tsx` under `apps/web/src/modules/{carts,checkout,orders,account,auth,custom-orders,reviews,inquiries,articles,content}/`.

- [ ] **Steps 1–3, 5:** as Task 4. Order-history tables may keep row hairlines. The sticky purchase bar is a floating layer (`shadow-overlay`). When no component uses `shadow-raised` any more, delete the `--shadow-raised` token from `globals.css` and its row in `DESIGN-SYSTEM.md`. Browser check `/cart`, checkout, an account page and an article at 375px.

### Task 7: Final verification

- [ ] **Step 1:** Run `cd apps/web && bun test`, `pnpm --filter web check-types`, `pnpm --filter web lint`, `pnpm check-doctrine-names`, `pnpm check-cycles`. All exit 0.
- [ ] **Step 2:** `grep -rnE "shadow-(surface|raised)|drop-shadow" apps/web/src --include='*.tsx'` returns nothing; every remaining `decorative-border` allowlist entry has a `flat-exception` comment in its file.
- [ ] **Step 3:** Contrast: white-on-accent button text, ghost button text and the hero supporting line ≥4.5:1; field border 3:1 on white.
