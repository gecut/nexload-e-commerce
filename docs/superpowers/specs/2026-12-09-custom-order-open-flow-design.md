# Custom order: an open, four-step flow with the simple path first

> Status: **Draft for owner approval**, 2026-12-09.
> Scope: `apps/web/src/modules/custom-orders` (the `/custom-order` wizard) and one rule in
> `docs/design/DESIGN-SKILLS.md`. Pricing, contracts, the CMS and the create request do not change.
> Builds on: `2026-12-09-custom-order-quantity-clarity-design.md` (steady price, quantity chips,
> «پارچهٔ کامل» copy), which is implemented and stays.
> Business source: `2026-12-06-custom-order-business-design.md` §4.1. This document changes its UX
> steps (five steps become four), not its business rules.

## Why

The owner finds the custom-order page heavy. Two things, in the owner's words:

1. The main part is shut inside one grey box. Freeing it gives the design room: a clean stepper,
   tidier options, shorter steps.
2. **The flow shows every capability to every customer.** A customer who orders one colour in one
   size should not see five inputs or a progress bar. Capabilities appear only when the customer's
   choice needs them.

Success: a customer ordering one colour in one size goes from the page to the payment step without
typing anything except the quantity.

## Goals

1. Four steps: «کلاه»، «رنگ‌ها»، «طرح»، «پرداخت».
2. The main column sits on the white page. Only options, fields and the price panel have a surface.
3. A clean stepper that shows where the customer is and lets them go back.
4. The simple path is the default. Splitting over colours and sizes, artwork placements and notes
   appear only when the customer asks for them by their choices.
5. The colour × size split never asks for a balancing number: the last cell fills itself.

## Non-goals

- The payment step's content (address, shipping, deposit text, the duplicate pay button on a
  phone). It moves into the new shell unchanged; its redesign is part F of the critique, later.
- The price panel's content and title (part G).
- Any pricing, validation-rule or contract change, and the account pages.

## Anti-goals

- A customer can reach payment with a split that does not match the total.
- A disabled «ادامه». The submit stays solid and explains what is missing.
- Hidden capabilities that cannot be found: every capability is one press away from the simple path.

## Constraints

- White page, one accent, no dark mode, flat (DESIGN-SKILLS §1.1, Depth and shape).
- **Rule change:** DESIGN-SKILLS «Forms and task pages» says one `.form-card` per form. This flow is
  the written exception: *a multi-step builder sits on the page; its options and fields carry the
  surface, and its summary panel stays a panel.* Add this line to DESIGN-SKILLS with this spec as
  its source.
- Fields on the white page take the `surface-secondary` fill with no edge, the same flat field as
  inside `.form-card` but one plane lower. Done as one scoped class in `globals.css` (for example
  `.form-open`), not per field.
- The draft in `localStorage` (`nexload.custom-order.draft.v1`) must still restore an older draft.
- Touch targets 44 px on a coarse pointer; Persian digits; RTL.

## Approaches considered

1. **Rebuild in place (picked).** Keep the wizard's state, reducer, draft storage, price rule and
   create request. Change the stages, the shell and the step components, in three phases.
   Each phase can be tested and seen on its own.
2. A new wizard beside the old one, swapped at the end. Rejected: state, draft, focus and payment
   would be written twice, and nothing could be seen until the end.
3. The shell only, simplification later. Rejected: it misses the owner's main point (capabilities
   out of the main path) and puts the same complexity in a new frame.

## Decisions

### The shell (phase 1)

- The wizard `section` loses `form-card bg-surface-secondary rounded-surface p-6 sm:p-8`. It is a
  plain column on the page with the `.form-open` field scope.
- **Stepper** at the top of the column, full column width:
  - desktop: four labelled steps, each with its number (a check when done) above or beside a thin
    segment bar; the bars of done and current steps are accent, future ones `surface-secondary`;
  - phone: the four thin bars and one line «مرحلهٔ ۲ از ۴ · رنگ‌ها»;
  - done steps are pressable to go back (as today); future steps are not.
- **Each step's heading is the customer's question** (DESIGN-SKILLS, headings):
  «چه کلاهی می‌خواهید؟»، «چه رنگ و سایزی؟»، «طرح می‌خواهید؟»، «بازبینی و پرداخت». One muted
  line under it only where it adds something.
- **Options** (model, fabric, colour, size, quantity chips, method): `bg-surface-secondary` on the
  page. Tiles (model, fabric) selected: `bg-accent/10` with the accent title, as today. Chips
  (colour, size, quantity) selected: solid accent, as in the filters.
- The price panel (aside on desktop, bottom bar on a phone) is unchanged.
- **Stages:** `base`, `matrix`, `placements`, `review`. The `notes` stage goes; its field moves into
  `placements` (phase 3). Internal ids stay, so storage, focus and tests change least.

### Colours and sizes (phase 2)

- Two chip rows: «چه رنگی؟» (available colours, multi-select) and «چه سایزی؟» (the model's sizes,
  multi-select). Both keep the swatch edge rules already built.
- The draft gains `sizeIds: number[]`, the chosen sizes in the model's size order. An older stored
  draft without it restores with `sizeIds` = the sizes that hold a quantity.
- **Full grid (owner decision, 2026-12-09):** every chosen colour gets every chosen size. A colour
  that skips a size leaves its cell empty (zero); there is no per-colour size list.
- **Cells** are the chosen colours × chosen sizes, in colour-choice order then size order. **The last
  cell is automatic:** it holds `total − sum(other cells)` and is shown as a value, not an input,
  with the caption «خودکار».
- **One colour × one size:** no cell is shown at all. One line says what will be made:
  «۱۵۰ عدد مشکی، سایز M». The single cell holds the total.
- **More than one cell:** a compact table of the chosen cells only (a phone: per colour, a 2-column
  grid). The customer types every cell except the last.
- **Over the total:** if the typed cells exceed the total, the last cell shows ۰ and one danger
  message under the table: «N عدد بیشتر از تعداد کل». No progress bar in any state; the
  `SplitProgress` row built earlier is removed.
- The automatic value is stored in the draft like any other cell, so pricing, validation and the
  create request read the same `colors[].sizes` as today. It is recomputed on every change of a
  cell, the chosen colours, the chosen sizes or the total.
- Adding a colour or size: existing cells keep their values; the new last cell takes the rest.
  Removing one: its quantity returns to the new last cell.
- **Total on this step:** shown as «۱۵۰ عدد» with «تغییر» beside it; pressing it turns the line into
  the total field in place (the business spec allows changing the total here).
- **Price on this step (builder's call, from the builder check):** with the last cell automatic,
  the split always matches the total (except when over), so `isSplitComplete` is true from the
  first press and the real split is priced live. The quantity and the tier discount do not move;
  only a full-fabric saving a colour earns or loses changes the price, which is a real change, not
  the half-typed jump the quantity-clarity spec removed. The steady rule stays for the over case.
- **Full-fabric nudge:** shown under a colour only when that colour is within 10% of its next full
  bolt (missing hats ≤ 10% of the colour's quantity, at least 1). Otherwise nothing inline; the
  saving still shows in the price panel when earned.

### Artwork and notes (phase 3)

- The step opens with two tiles: «بدون طرح» and «طرح دارم».
- «طرح دارم» reveals the placements list (switch per placement, then method and file, as today, but
  flat: no inner white card around each placement; placements are rows on the page separated by
  space).
- «بدون طرح» clears any placements.
- The draft gains `decoration: "none" | "custom" | null`; a new draft starts at `null`. Restore
  (builder's call): a stored `decoration` is kept; an older draft without the field restores as
  `"custom"` when it has placements, else `"none"`, so a returning customer is not sent back to
  the artwork step for a choice they never had.
- Validation: `"custom"` with no placement turned on shows «حداقل یک جایگاه را انتخاب کنید»;
  `null` on «ادامه» shows «یکی را انتخاب کنید».
- Under the tiles, a «+ افزودن توضیح» text button reveals the notes field. It opens on its own
  when the draft already has notes.

## Left to the builder

- Exact spacing, stepper sizes and the transition between steps, within the spacing scale and
  existing motion tokens.
- Component split and file names, following `nexload-way`.
- Which existing tests move or merge as `notes` leaves the stage list.
