# Chrome, shop filters and product page polish — design

Date: 2026-12-08. Owner request in one message; owner asked to brainstorm and execute.

## Intent

Tighten details the owner flagged after the category/mega-menu/footer pass, give the shop filters a
brand identity, fix the dead feature chips, and reorder the product page so the buyer decides in the
order price is actually set: quantity tier, then model, then one place that shows unit price and total.

## Decisions

### Site chrome
- **Footer:** more room between the lowest point of the inverted curve and the content
  (container `pt-block` → `pt-section`). Curve shape unchanged.
- **Header:** every desktop nav item (links and the categories trigger) is `h-control`, the height of
  the login button. Before: links were `min-h-control-sm` + padding, categories `min-h-control-sm`.
- **Mega menu:**
  - Child rows lose their thumbnails; only the parent keeps a photo.
  - «همهٔ محصولات فروشگاه» becomes an inset button inside the popover padding. Its radius is
    concentric with the popover: `rounded-surface` (1.25rem) minus the 0.5rem inset gives
    `rounded-control` (0.625rem, close to the 0.75rem target).

### Shop filters
- **Desktop panel:** brand navy box: `bg-accent`, `rounded-surface`, with padding.
  - Contrast is solved once, by token inversion, not per component. A new `tone-on-accent` utility
    redefines the semantic variables for its subtree:
    - foreground and accent become white;
    - accent-foreground becomes navy (`--brand`);
    - muted becomes white at 72%;
    - surfaces, fields and borders become white at low alpha;
    - focus becomes white.
  - Radios, chips, inputs and the slider then render correctly on navy with no forked styles.
  - The mobile drawer stays white and uses the same components.
  - New root token: `--brand` holds the navy, and `--accent: var(--brand)`, so the inversion can
    still name the navy.
- **Slider redesign (flat):**
  - Track: thicker, soft (`foreground` at 12%).
  - Fill: accent.
  - Thumb: a solid accent disc with an accent-foreground centre dot, no border line.
  - Hover scales the thumb; dragging adds a soft halo.
- **Feature chips:**
  - Bug: the HeroUI v3 `Checkbox` needs `Checkbox.Content` to render its input, so pressing did
    nothing. Wrap the chip content in `Checkbox.Content`.
  - Selected state is fully filled: `bg-accent text-accent-foreground`. The old `bg-accent-soft`
    pointed at a token that does not exist.
- **Category filter is collapsible:**
  - Closed by default. The trigger row shows the current choice («همهٔ دسته‌ها» or the category
    title) with a chevron.
  - The tree opens only on request. This lives inside `CatalogCategoryFields`, so desktop and mobile
    both get it.

### Product page
- **Columns:** the gallery takes about 40% (`lg:col-span-5` of 12) with a max width of `max-w-xl`.
  The buy column takes the rest.
- **Buy column:** a filled card (`bg-surface-secondary rounded-surface`, padded). This follows the
  owner rule that forms sit in a card, flat, with no lines.
- **Share button:** removed entirely; the component file is deleted.
- **Reading order inside the card:**
  1. Title and categories.
  2. The quantity-tier ruler, which sets the price per unit.
  3. Model (variant).
  4. One unified summary: unit price (with the saving against base and the stock line), the total
     for the chosen quantity, then the stepper and the add button.
- The top `PriceBlock` is folded into the summary, so price is read once, where the decision lands.
- Products without tiers start at the model step.

## Non-goals
- No change to cart, pricing logic, the mobile purchase bar's behaviour, or CMS data.

## Left to the builder
- Exact spacing inside the cards, verified in the browser at 1440 and 375 widths.
