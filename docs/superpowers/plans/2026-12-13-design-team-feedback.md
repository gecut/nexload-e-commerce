# Design team feedback (2026-12-13)

One plan, phases as sections. Owner answers to the first review decide the scope.

## Dropped

- Animated hat watermark: the owner fixed it.
- Category images: the owner replaces them later.

## Phase 1. Browser chrome and page end

1. Safari bar colour follows the screen: navy while the home hero or the top banner holds the top, white on every other page and after the home page scrolls. Static `themeColor` becomes white; a small client effect sets `<meta name="theme-color">` to navy only while the header is on the hero.
2. No white past the footer: the root background behind the overscroll turns accent at the page end, and the reserved space for the fixed mobile bars moves inside the footer instead of after it.

## Phase 2. Home page

3. Mobile hero: shorter, hats larger and nearer the copy, one clear primary action, title size checked at 375px.
4. "What's new" carousel: smaller cards (two visible on a phone, four to five on desktop), less vertical space.
5. Product card, lighter: image, title, one price line and a real «مشاهده محصول» button. The tier caption and the struck base price leave the card (the product page shows tiers).
6. A brand placeholder built from the logo (`BrandPlaceholder`) for products and articles without a photo.
7. Custom-order call to action: concept from a design subagent, better slot on the page, plus a «سفارش اختصاصی» navigation entry in the header and the drawer.

## Phase 3. Chrome

8. Footer: the Gecut typography image in an all-white box, and a continuous Gecut-green line at the very end of the footer.
9. Drawer: category tiles take the system radius (`rounded-soft`), the sign-in row becomes a primary button for a guest.

## Phase 4. Auth (subagent)

10. Tidy the auth card and its elements, taller phone field (control-lg), the form half takes the light card grey (`surface-secondary/40`).

## Phase 5. Magazine

11. Index header: visible title and one line of intro, search beside the filter.
12. Article body text darker (rich-text paragraphs from 72% to 88% foreground).

## Verification

`bun test` in `apps/web`, `pnpm check-types`, `pnpm lint`, `pnpm check-workspace-boundaries`, then the dev server at 375px and desktop.
