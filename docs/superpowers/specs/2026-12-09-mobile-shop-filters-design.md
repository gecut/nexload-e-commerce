# Mobile shop filters — design

Date: 2026-12-09. Owner picked the white sheet.

## Intent

Bring the mobile shop page in line with the new desktop filters (grouped features, promo chips) so
products show sooner and filtering on a phone feels light and tidy.

## Approaches

- **Navy sheet, like the desktop panel:** one look everywhere, but a near-full-height navy layer is
  heavy on a phone and covers the whole view.
- **White sheet with grey section cards (picked):** light, matches the cart and menu sheets. The
  brand colour shows only on selections and the main button.

## Decisions

- **Promo chips:**
  - Below `lg`, one horizontally scrolling row instead of three wrapped rows.
  - Desktop keeps the wrap.
- **Filter sheet:**
  - Nearly full height, so the groups are not squeezed into half the screen.
  - Each section (category, price, features) sits in a `form-card` grey card.
  - Cards are separated by space, with no lines; fields lose their border lines.
  - Every feature group starts closed on mobile and shows its selected count; a group with a
    selection opens.
  - The price heading reads «قیمت هر عدد (تومان)», as on desktop.
- **Footer:**
  - «نمایش نتایج» (apply) and «پاک کردن» stay.
  - The live result count for an unapplied draft is left out: it would need a query on every
    change (builder's call).

## Non-goals

No change to the filter logic, the URL, or the bottom filter and sort bar.

## Left to the builder

Exact spacing; verify at 375 and 1440.
