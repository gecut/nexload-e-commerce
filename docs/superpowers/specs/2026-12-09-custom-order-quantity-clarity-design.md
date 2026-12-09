# Custom order: first step and colour × size, made clear

> Status: **Approved by the owner on 2026-12-09** (parts C and D of the custom-order page critique).
> Scope: `apps/web/src/modules/custom-orders`, presentation and the local price estimate only.
> Business source: `2026-12-06-custom-order-business-design.md` §4.1.

## Why

The owner finds the custom-order page confusing. The critique found that the price, the quantity and
the discounts do not read as one story:

- The customer sees a price on step 1. On step 2 the price turns into «—» and then changes while
  they split the hats over colours and sizes, so it looks as if the price changed.
- The quantity lives in two places on step 2 (the total field again and «باقی‌مانده» in a warning
  box), and the price follows a third number (the table's sum).
- The quantity discount is invisible until the customer types a number that reaches a tier.
- «طاقه» is workshop language; the customer does not know why 20 more hats are cheaper.
- Selected colours look paler than unselected ones, a white swatch is invisible, typed digits are
  Latin, and a phone shows four full-width fields per colour.

## Goals

1. The customer sees one price that does not jump while they split hats over colours and sizes.
2. One quantity: the total, with a plain «N از M تقسیم شد» line under the table.
3. The quantity discount is a visible choice on step 1, not a caption.
4. Discount language a customer understands.
5. The colour × size step is short on a phone.

## Non-goals

- Parts A, B, E, F and G of the critique (how-it-works line, four steps, artwork, payment timeline,
  price panel title). They come later.
- Any change to pricing rules, the CMS quote, the contracts or the create request.
- A stepper for every matrix cell.

## Anti-goals

- A price that differs from what the server charges for a complete split.
- A disabled «ادامه»: the submit stays solid and explains what is missing (DESIGN-SKILLS, task pages).

## Decisions

### C. Step 1: model, fabric, quantity

- **Model tiles:** `grid-cols-2 sm:grid-cols-3`, image `aspect-[4/3]`. Three models fit one row on
  desktop, so the fabric and quantity come up sooner.
- **Quantity chips under the total field:** the model's minimum, then each
  `catalog.settings.quantityTiers` minimum above it, at most four chips. A tier chip has a second
  line «X٪ تخفیف». The chip whose quantity equals the total is selected. Pressing a chip sets the
  total. Style: the soft chip of the shop filters (`bg-surface` on the card, selected `bg-accent
  text-accent-foreground`).
- The tier hint («رساندن به N عدد») stays as it is.

### D. Step 2: colour and size

- **Price does not jump.** While the table's sum is not equal to the total, the estimate prices the
  total as one colour, the same as step 1. Once the sum equals the total, it prices the real split.
  This rule lives in `toPricingInput` and applies to every stage after `base`.
  The CMS quote at payment uses the real split, which the matrix rule makes complete before review.
- **One quantity line instead of the warning box and the second total field.** Under the table, one
  row on the card plane:
  - a progress bar (accent on `surface`, `rounded-full`) and «۱۳۰ از ۱۵۰ تقسیم شد»;
  - when complete, a check icon and «همه تقسیم شد»;
  - when over, the danger text «۲۰ عدد بیشتر از تعداد کل»;
  - at its end, a compact total field labelled «تعداد کل» (still editable on this step, as the
    business spec asks).
- **Colour toggles:** selected is `bg-accent text-accent-foreground font-semibold`, unselected
  `bg-surface`, like the filter chips.
- **Swatch edge for light colours:** a colour whose relative luminance is above 0.85 gets an inset
  1px `black/12%` edge so white is visible. It is a `flat-exception` (content legibility), in one
  shared utility class in `globals.css`.
- **Persian digits in quantity fields:** the shown value is Persian digits without grouping;
  typing accepts Latin, Persian and Arabic-Indic (`parseQuantityInput`, already in use).
- **Phone layout:** per colour, the sizes sit in a `grid-cols-2` grid of labelled number fields,
  so four sizes take two rows instead of four.
- **Discount language:** the customer copy says «پارچهٔ کامل», never «طاقه».
  - Under a colour that is short of a full bolt: «با N عدد دیگر از این رنگ، X٪ تخفیف پارچهٔ کامل»
    and the button «افزودن N عدد».
  - When full: «پارچهٔ کامل — X٪ تخفیف».
  - The estimator row becomes «تخفیف پارچهٔ کامل — {رنگ}».

## Approaches considered

1. **Keep the price on the total until the split is complete (picked).** One rule in the pure
   pricing-input function; no new UI state; the price only changes when the customer changes the
   total or completes a split that earns a bolt discount.
2. Freeze the step-1 price until review. Rejected: hides real bolt savings the customer earns on
   step 2, which is the point of the bolt nudge.
3. Price the partial split and label it «موقت». Rejected: the number still jumps, and a label does
   not stop the doubt.

## Left to the builder

- Exact spacing inside the quantity row and the chip row, within the spacing scale.
- Whether the progress row wraps under 360 px.
