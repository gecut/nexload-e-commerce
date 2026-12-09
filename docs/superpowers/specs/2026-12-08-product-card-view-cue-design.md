# Product card "view product" cue — design

Date: 2026-12-08 · Size: small change · Surface: `apps/web` `ProductCard` (every grid and row)

## Intent

The card reads as information only; the owner wants a soft sign that it leads somewhere, without
adding noise to the flat card.

## Approaches

- **Add to cart on the card:** rejected by the owner. Every product has variants, so one tap cannot
  add the right item; a variant sheet would bring the product page's noise onto the card.
- **Full-width «مشاهده و خرید» button:** adds a row to every card and repeats the card's own link.
- **Quiet "view" icon in the price row (picked):** no new row, no new control.

## Design (approved by the owner)

- In the price row, on the end opposite the price: a small white disc (`bg-surface`, no edge, no
  shadow) holding Solar Linear `ArrowLeftUp` (the RTL mirror of an "open" arrow), `text-muted`.
- Low contrast at rest; on card hover the icon turns accent and nudges 2px toward its point
  (colour only under reduced motion).
- Decorative: `aria-hidden`, not focusable. The title link already stretches over the card.
- Card height and the tier line are unchanged; a long price wraps before it runs under the disc.

## Builder's calls

- The icon choice (`ArrowLeftUp`): the owner asked for a fitting Solar icon; the diagonal arrow
  says "open this" more than a back/next chevron does.
- Disc size steps with the card width (`size-8` / `@3xs:size-9`).
