# Shop header as two matching steps — design

Date: 2026-12-08 · Size: small change · Surface: `apps/web` `/shop` and `/shop/c/[slug]`

## Intent

The band from the breadcrumb to the result count (`۶۰ مدل`) reads as five unrelated pieces,
worst on mobile, where they stack and push the first product almost a full screen down. The owner
finds the page title and its price-range sentence redundant, the category rail unlabelled, and the
count without identity. The quantity ruler is the one piece that works on both mobile and desktop;
it becomes the pattern the rest of the band follows: a short question as the label, one control
under it.

## Goals

- The header reads as two steps with one visual language: quantity, then category.
- The count becomes the summary of those two choices, attached to the results.
- Less height before the first product, on mobile above all.

## Non-goals

- No change to the quantity ruler's look or behaviour.
- No change to the filter column, sort chips, mobile bottom bar, grid, or pagination.

## Anti-goals

- Losing the page's `h1` (SEO, screen readers).
- A count line that grows into a second toolbar.

## Approaches

- **A. Compact strip:** smaller title with the count beside it, then ruler, then categories with
  a plain «دسته‌بندی‌ها» heading. Least change; the title stays redundant and the category heading
  does not match the ruler.
- **B. Two matching steps (picked):** hide the shop title visually, give the categories a
  question label styled like the ruler's, move the count into a summary line above the grid.
  One rhythm for every piece; the word «فروشگاه» is no longer shown large.
- **C. B with the count in the mobile bottom bar:** even shorter top, but the count drifts away
  from the grid and the bar gets crowded.

The owner picked **B**.

## Design

1. **Title.** On `/shop` the `h1` «فروشگاه کلاه» stays in the DOM as `sr-only`; the price-range
   sentence is removed. On a category page the category title stays visible, smaller than today
   (section-title size, not display), because it tells the visitor where they are; the CMS
   description, when present, shows under it in muted caption text. *(Builder's call: the
   description stays because it is editor content, not generated copy.)*
2. **Order, both widths:** breadcrumb → ruler → categories → results. The ruler no longer sits
   beside the title on desktop; it keeps its `lg:w-104` width, start-aligned.
3. **Category label.** Above the rail, a label in the ruler's style (`type-caption font-semibold`,
   same bottom gap): «چه نوع کلاهی می‌خواهید؟». The rail's `nav` is labelled by it
   (`aria-labelledby`) instead of its own `aria-label`.
4. **Count line.** `CatalogToolbar`'s `h2` becomes a summary:
   `{count} مدل{ category title when one is active } · {quantity phrase}`, where the quantity phrase
   is «قیمت تکی» at 1 and «قیمت برای {n}+ عدد» above. Count in `font-semibold`, the rest muted.
   Sort chips stay beside it on desktop.
5. **Spacing.** One consistent step between breadcrumb, ruler, categories and count line
   (replacing today's `mt-10` / `mt-12` mix), so the band reads as one block.

## Left to the builder

Exact gap token for item 5, the skeleton (`_shop.skeleton.tsx`) update to match, and test updates
for the toolbar text.
