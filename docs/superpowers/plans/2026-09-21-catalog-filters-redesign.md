# Catalog Filters Redesign & Usability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform the e-commerce catalog filter system with debounced instant filtering, collapsible multi-expandable accordions, sticky desktop sidebar, dynamic price auto-bounds and separated inputs, compact category/tag ergonomics, zero layout-shift loading, and fix the category slug 404 routing error.

**Architecture:**
- **Desktop Auto-Commit:** Local state with auto-flush; categories and tags flush immediately to `useCatalogCommands().commit`, price changes update local slider at 60fps and auto-flush via 400ms debounce (or instant on input Blur/Enter).
- **Mobile Drawer Isolation:** Retain `CatalogFilterDraftProvider` and manual "اعمال" footer button in mobile drawers to prevent background fetch thrashing.
- **Accordions:** Independent collapsible sections for Categories, Price, and Tags (all default open, rotating chevron, active count badge).
- **Zero Layout-Shift:** Fixed-position top loading indicator + 60% opacity transition on product cards + `sr-only` aria-live text.
- **Routing & Bounds:** Full URI decoding for Persian category slugs and dynamic step calculation for price bounds.

**Tech Stack:** Next.js 16 (App Router), React 19, `@heroui/react`, `@heroui/styles`, Tailwind CSS v4, `nuqs`, Node test runner (`tsx --test`).

---

### Task 1: Fix Category 404 Routing & Slug Normalization

**Files:**
- Modify: `apps/web/src/modules/shop/shop-page.tsx`
- Modify: `apps/web/src/app/(storefront)/shop/c/[slug]/page.tsx`
- Modify: `apps/web/src/modules/shop/_catalog-state.ts`
- Test: `apps/web/src/modules/shop/_catalog-state.test.ts`

- [ ] **Step 1: Write test for URL-encoded Persian category slug roundtrip and decoding in `_catalog-state.test.ts`**

```ts
test("navigating with Persian category slug matches decoded and encoded paths", () => {
  const persianSlug = "کلاه-کپ-و-بیسبالی";
  const encodedSlug = encodeURIComponent(persianSlug);
  const result = catalogNavigation("/shop", "", { type: "filters", patch: { category: persianSlug } });
  assert.equal(result.pathname, `/shop/c/${encodedSlug}`);

  const fromEncoded = catalogNavigation(`/shop/c/${encodedSlug}`, "", { type: "filters", patch: { min: 1000 } });
  assert.equal(decodeURIComponent(fromEncoded.pathname), `/shop/c/${persianSlug}`);
});
```

- [ ] **Step 2: Run test to verify it passes or highlights gaps**

Run: `npx tsx --test apps/web/src/modules/shop/_catalog-state.test.ts`
Expected: PASS

- [ ] **Step 3: Implement decoded slug normalization in `shop-page.tsx` and `_catalog-state.ts`**

In `apps/web/src/modules/shop/shop-page.tsx`:
```tsx
const normalizedCategorySlug = categorySlug ? decodeURIComponent(categorySlug) : undefined;

const selectedCategory = normalizedCategorySlug
  ? facets.categories.find(
      (category) =>
        category.slug === normalizedCategorySlug ||
        decodeURIComponent(category.slug) === normalizedCategorySlug,
    )
  : undefined;

if (normalizedCategorySlug && !selectedCategory) notFound();
```

In `apps/web/src/app/(storefront)/shop/c/[slug]/page.tsx`:
```tsx
export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  return <ShopPage categorySlug={decodedSlug} pathname={`/shop/c/${slug}`} searchParams={searchParams} />;
}
```

- [ ] **Step 4: Verify curl returns HTTP 200 for Persian category route**

Run: `curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:3000/shop/c/%DA%A9%D9%84%D8%A7%D9%87-%DA%A9%D9%BE-%D9%88-%D8%A8%DB%8C%D8%B3%D8%A8%D8%A7%D9%84%DB%8C"`
Expected: 200

---

### Task 2: Price Dynamic Step, Exact Bounds Calculation & Separated Numeric Inputs

**Files:**
- Modify: `apps/web/src/modules/shop/_catalog-price.ts`
- Modify: `apps/web/src/modules/shop/_catalog-price-field.tsx`
- Test: `apps/web/src/modules/shop/_catalog-price.test.ts`

- [ ] **Step 1: Write tests for dynamic step and exact min/max bounds in `_catalog-price.test.ts`**

```ts
test("derives dynamic step and bounds matching catalog products", () => {
  const stepUnder100k = priceSliderStepToman(89_900);
  assert.equal(stepUnder100k, 1_000);

  const stepUnder1M = priceSliderStepToman(450_000);
  assert.equal(stepUnder1M, 10_000);

  const stepOver1M = priceSliderStepToman(2_500_000);
  assert.equal(stepOver1M, 50_000);

  const minPrice = 9_000; // 900 toman
  const maxPrice = 899_000; // 89,900 toman
  const [min, max] = priceSliderValues({
    minimumAvailablePrice: minPrice,
    maximumAvailablePrice: maxPrice,
  });
  assert.equal(min, 0);
  assert.equal(max, 90_000);
});
```

- [ ] **Step 2: Implement dynamic step formula in `_catalog-price.ts`**

```ts
export function priceSliderStepToman(highestPriceToman: number): number {
  if (highestPriceToman <= 100_000) return 1_000;
  if (highestPriceToman <= 1_000_000) return 10_000;
  return 50_000;
}

export function priceSliderMinimumToman(minimumAvailablePrice: number): number {
  if (minimumAvailablePrice <= 0) return 0;
  const toman = tomanFromRials(minimumAvailablePrice);
  const step = priceSliderStepToman(toman);
  return Math.floor(toman / step) * step;
}

export function priceSliderMaximumToman(maximumAvailablePrice: number, selectedMaximumPrice = 0): number {
  const highestPrice = Math.max(maximumAvailablePrice, selectedMaximumPrice, 0);
  const toman = tomanFromRials(highestPrice);
  const step = priceSliderStepToman(toman);
  return Math.max(step, Math.ceil(toman / step) * step);
}
```

- [ ] **Step 3: Update `_catalog-price-field.tsx` with separated "از" and "تا" inputs**
- Clean numeric inputs above the slider track.
- Fast local state synchronized with slider and blur/enter triggers.
- Run `npx tsx --test apps/web/src/modules/shop/_catalog-price.test.ts` to verify all tests pass.

---

### Task 3: Compact & Aligned Attribute Tag Chips

**Files:**
- Modify: `apps/web/src/modules/shop/_catalog-tag-fields.tsx`

- [ ] **Step 1: Update layout styles in `CatalogTagFields`**
- Set container to `flex flex-wrap gap-2 pt-1` (symmetric gap-2 horizontally and vertically).
- Add `flex-1 min-w-[70px] justify-center text-center` to each tag checkbox.
- Compact dimensions: `min-h-8 px-2.5 py-1 text-xs font-medium rounded-full`.
- Keep check icon inline and text centered with `wrap-anywhere`.

- [ ] **Step 2: Run typecheck and lint**
Run: `pnpm -F web check-types`
Expected: 0 errors

---

### Task 4: Compact Category List Spacing & Ergonomics

**Files:**
- Modify: `apps/web/src/modules/shop/_catalog-category-field.tsx`

- [ ] **Step 1: Reduce vertical spacing in `CatalogCategoryField`**
- Set list container to `flex flex-col gap-1`.
- Update item styling to `min-h-8 py-1.5 px-2.5 text-xs sm:text-sm rounded-lg`.
- Maintain active background `bg-accent/10 font-bold text-accent` and checkmark indicator.

- [ ] **Step 2: Verify keyboard navigation and focus rings**

---

### Task 5: Desktop Collapsible Multi-Expandable Accordions with Active Badges

**Files:**
- Modify: `apps/web/src/modules/shop/_catalog-filters.tsx`

- [ ] **Step 1: Build collapsible accordion section component**
Each section (Categories, Price Range, Tags) has:
- Header button with section title and chevron icon (`ChevronDownIcon` with `transition-transform duration-200` rotating -90deg or 180deg when closed/open).
- Active count badge in the header:
  - Categories: shows "۱" if category selected.
  - Price: shows "فعال" if custom min/max is set.
  - Tags: shows Persian count e.g. "۲" if 2 tags selected.
- Multi-expandable: each section manages its own `isOpen` (defaulting to `true` on initial load).

- [ ] **Step 2: Verify smooth open/close transitions and layout integrity**

---

### Task 6: Desktop Real-time Debounced Auto-Filtering & Header Reset Button

**Files:**
- Modify: `apps/web/src/modules/shop/_catalog-filters.tsx`

- [ ] **Step 1: Implement auto-commit with price debounce in `_catalog-filters.tsx`**
- Categories: call `commit({ type: "filters", patch: { category } })` immediately.
- Tags: call `commit({ type: "filters", patch: { tag } })` immediately.
- Price: update local state immediately; debounce calling `commit({ type: "filters", patch: { min, max } })` by 400ms. If user hits Enter or Blurs an input, commit immediately.
- Sidebar Header: Place "فیلترها" title on the right, and "پاک کردن همه" (Reset) on the left that appears only when `hasActiveFilters` is true.
- Remove manual "اعمال فیلترها" button from desktop view.

- [ ] **Step 2: Ensure mobile drawer retains isolated draft lifecycle**
Verify that `apps/web/src/modules/shop/_catalog-mobile-filters.tsx` continues to work cleanly with its "اعمال" footer button.

---

### Task 7: Sticky Desktop Sidebar & Zero Layout-Shift Loading

**Files:**
- Modify: `apps/web/src/modules/shop/shop-page.tsx`
- Modify: `apps/web/src/modules/shop/_catalog-results.tsx`

- [ ] **Step 1: Make desktop sidebar sticky**
In `shop-page.tsx`:
```tsx
<aside className="bg-surface hidden rounded-2xl border p-5 lg:block lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:overscroll-contain">
  <CatalogFilters />
</aside>
```

- [ ] **Step 2: Implement zero layout-shift loading feedback in `_catalog-results.tsx`**
```tsx
export function CatalogResults({ children }: { children: ReactNode }) {
  const { pending, error } = useCatalogStatus();

  return (
    <div className="relative">
      {/* Screen-reader accessible loading text without taking physical height */}
      <p aria-live="polite" className="sr-only">
        {pending ? "در حال به‌روزرسانی محصولات…" : ""}
      </p>

      {/* Top indeterminate progress bar during pending */}
      <div
        className={`absolute -top-3 inset-x-0 h-0.5 overflow-hidden rounded-full bg-border/40 transition-opacity duration-200 ${
          pending ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="h-full w-1/3 animate-pulse rounded-full bg-accent" />
      </div>

      {error ? (
        <p className="text-danger text-sm mb-3" role="alert">
          {error}
        </p>
      ) : null}

      {/* Product cards container with smooth opacity transition */}
      <div
        aria-busy={pending}
        className={`transition-opacity duration-200 ${
          pending ? "opacity-60 pointer-events-none" : "opacity-100"
        }`}
      >
        {children}
      </div>
    </div>
  );
}
```

---

### Task 8: Full Verification & Automated Checks

- [ ] **Step 1: Run all unit tests**
Run: `npx tsx --test apps/web/src/modules/shop/*.test.ts`
Expected: 100% PASS

- [ ] **Step 2: Run TypeScript check**
Run: `pnpm -F web check-types`
Expected: 0 errors

- [ ] **Step 3: Run ESLint**
Run: `pnpm -F web lint`
Expected: 0 errors

- [ ] **Step 4: Live browser check**
Verify `/shop` and `/shop/c/[slug]` for instant filtering, sticky sidebar, accordion toggles, zero layout shifts, and mobile drawer functionality.
