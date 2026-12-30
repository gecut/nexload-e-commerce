# Web design system

This is the one design guideline for `apps/web`. It governs colour, type, space, radius, elevation, layers, controls, motion, RTL, icons and images in the Persian RTL storefront. The storefront uses HeroUI React 3.2.8 (`@heroui/react` and `@heroui/styles` 3.2.8) on Tailwind CSS 4. HeroUI's official API and token behavior are described in its [Theming](https://heroui.com/en/docs/react/getting-started/theming), [Colors](https://heroui.com/en/docs/react/getting-started/colors), [Button](https://heroui.com/en/docs/react/components/button), and [Chip](https://heroui.com/en/docs/react/components/chip) guides. The usage rules below are decisions of this repository, not additional HeroUI APIs.

All tokens live in `apps/web/src/styles/globals.css`. The tables below document intent; they are not a second token source. When a value here and the stylesheet differ, the stylesheet wins and this file must be corrected.

`apps/web/src/styles/heroui.css` is generated: it imports only the HeroUI component styles that the storefront uses. Run `pnpm --filter web styles:build` after the first use, or the last removal, of a HeroUI component. The web lint fails when the file does not match.

## Colour

### Brand and theme contract

- Owner rule (2026-12-06, `docs/design/DESIGN-SKILLS.md` §1.1): the page background is pure white `#ffffff` in every state, and there is no dark mode. Both `--background` and `--background-secondary` are `#ffffff`. The approved accent areas are the home hero, the footer and the `band` variant of the products section on the home page.
- Web has one light theme. Set `class="light"`, `data-theme="light"`, and `color-scheme: light` at the document root. Do not add a dark switch, system-theme listener, or a second page-level palette.
- The two colours of a shop are `--brand` and `--event`. They stand in `shopIdentity.colors` (`packages/schema/src/modules/content/shop-identity.constants.ts`) and again in the stylesheets; `pnpm brand:check` fails when the places differ. `--accent` and `--focus` take `--brand`, `--accent-foreground` is `oklch(99.11% 0 0)`, and the `theme_color` of the browser and the manifest is the brand colour.
- Use the cool-neutral palette for the canvas, content surfaces, controls, and separators.
- Colours of product variants are merchandise data. Do not replace them with theme tokens.

| HeroUI variable                   | Value                        | Role                                                                            |
| --------------------------------- | ---------------------------- | ------------------------------------------------------------------------------- |
| `--background`                    | `#ffffff`                    | Storefront canvas, pure white by owner rule                                     |
| `--background-secondary`          | `#ffffff` (overrides HeroUI) | Kept white so no section band appears                                           |
| `--surface`, `--overlay`          | `#ffffff`                    | Cards and floating content                                                      |
| `--surface-secondary`             | `#f0f3f8`                    | Product image wells and inset areas                                             |
| `--surface-tertiary`, `--default` | `#e9edf4`                    | Deeper inset area and neutral controls                                          |
| `--foreground`                    | `#202638`                    | Primary text                                                                    |
| `--muted`                         | `#596477`                    | Secondary text                                                                  |
| `--field-placeholder`             | `#6b7689`                    | Input hints (4.59:1 on white, visibly lighter than `--field-foreground`)        |
| `--border`                        | `#dce3ec`                    | HeroUI default border colour; flat UI draws no decorative border with it        |
| `--field-border`                  | `#8490a2`                    | Form-field boundaries, the flat exception (3.23:1 on white)                     |
| `--separator`                     | `#e7ecf2`                    | Row hairlines of a data table only (flat exception 4)                           |
| `--event`                         | `#f46622`                    | Event colour: borders and fills of moments (tier price, discount, added, saved) |
| `--event-soft-foreground`         | `oklch(50% 0.16 40)`         | Event-colour text on white                                                      |

`--background-secondary` is defined by HeroUI 3.2.8 and redeclared as `#ffffff` in `globals.css`, because the owner rule forbids tinted page bands. Separate consecutive sections with spacing, not a band and not a hairline: text stands in space, and spacing separates. The event colour (`text-event-soft-foreground`, `border-event`, `bg-event`, `tone-event`) marks moments only and is never a button, a surface or a section.

The filled status colors retain the HeroUI hue roles, except `--danger` is `#c8292e` so white text on a destructive button reaches 4.5:1. The readable soft text roles `--success-soft-foreground: #246f4c` and `--warning-soft-foreground: #795525` are deliberate overrides: the default calculated values failed or nearly failed on the light inset surfaces.

HeroUI maps these variables to Tailwind classes such as `bg-background`, `bg-surface`, `text-foreground`, and `text-muted`. The package also derives hover and soft colors from the semantic bases. Keep local overrides in `@layer base` after the HeroUI import so their cascade order is explicit. Do not create a parallel raw-color palette in components. `text-muted-foreground` is not a mapped HeroUI v3 utility in this project; use `text-muted`.

### Choose a Button variant by action intent

HeroUI's `secondary` is a component variant backed by neutral `--default`; it is not a second brand hue. Its foreground has an accent tint. Use at most one primary action in a local action group, and make destructive intent explicit.

| Variant       | Use in this storefront                                                      | Avoid                                                       |
| ------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `primary`     | Purchase, pay, apply filters, submit an authentication or address form      | Repeating it for every adjacent option                      |
| `secondary`   | Alternative action such as continue shopping, edit a selection, or sign out | Destructive action or a second primary CTA                  |
| `tertiary`    | Cancel, dismiss, clear, or a low-priority companion to a primary action     | The only visible route to a key task                        |
| `ghost`       | Compact navigation and low-emphasis icon actions                            | A critical action that needs a visible hit area or boundary |
| `outline`     | Soft neutral control, such as pagination: renders as the soft style (below) | Using it to imply an error                                  |
| `danger`      | Delete, cancel an order, or confirm a destructive dialog                    | Ordinary validation errors or harmless removal of a filter  |
| `danger-soft` | Remove a cart line in place (the quantity stepper at its minimum)           | Confirming an irreversible action (use `danger`)            |

```tsx
<Button onPress={submitOrder} variant="primary">ثبت سفارش</Button>
<Button onPress={closeDialog} variant="tertiary">انصراف</Button>
<Button onPress={confirmCancellation} variant="danger">لغو سفارش</Button>
```

Use HeroUI `Button` and its `onPress` event for interactive actions. Where a navigation link is styled with HeroUI's `buttonVariants`, keep the same hierarchy. Do not override a semantic variant with a conflicting raw background or foreground utility. Verify any variant beyond the table against the installed component types before use.

A disabled primary button keeps a readable label: background `var(--default)`, text `var(--muted)`, full opacity (`.button--primary:disabled` in `@layer components`). Inside a `.form-card` it keeps the brand colour, faded, with a white label.

Every button has the soft radius, about 32% of its height (set on `.button` in `@layer components`). Sizes: `sm` 40px, `md` 44px, `lg` 52px minimum height with 1rem / 1.25rem / 1.5rem inline padding; on a coarse pointer nothing is under 44px. The flat language has no outlined button: `.button--outline` renders as the **soft style**, a transparent 1px border, a `--surface-secondary` fill, and `--surface-tertiary` on hover (fine pointer only) and on press. Ghost stays transparent at rest, so the two remain distinct.

**White on accent:** the accent is the only filled button colour, with one exception decided by the owner on 2026-12-07: on accent-coloured ground (the home hero) a button is white with accent text. The exception applies only on accent ground.

### Choose Chip color by meaning

Chip `color` conveys category or status; Chip `variant` controls visual strength. Use `soft` for routine status and selected-filter labels, `primary` only when a filled status needs strong emphasis, and neutral `default` for informational labels. Keep the label text visible; color alone must never identify an order or validation state.

| Meaning                                                    | Recommended Chip                                          |
| ---------------------------------------------------------- | --------------------------------------------------------- |
| Applied catalog filter or selected product facet           | `color="accent" variant="soft"`                           |
| Neutral metadata, including an informational product badge | `color="default" variant="soft"` or `variant="secondary"` |
| Confirmed or completed state                               | `color="success" variant="soft"`                          |
| Pending action or caution                                  | `color="warning" variant="soft"`                          |
| Failed, cancelled, or critical state                       | `color="danger" variant="soft"`                           |

`OrderStatusChip` in `apps/web/src/modules/orders/status-chip.comp.tsx` is the reference for order-state labels. Product-option swatches and merchandise colors are not status Chips.

```tsx
<Chip color="accent" variant="soft"><Chip.Label>فیلتر انتخاب‌شده</Chip.Label></Chip>
<Chip color="default" variant="soft"><Chip.Label>اطلاعات محصول</Chip.Label></Chip>
<Chip color="success" variant="soft"><Chip.Label>پرداخت‌شده</Chip.Label></Chip>
```

### Surfaces, forms, focus, and feedback

- Use `background` for the page (pure white), `surface` for ordinary cards, `surface-secondary` for content wells, and `overlay` for floating dialogs and menus. Use `*-foreground` with a filled semantic background. Do not use a translucent tint to replace an essential boundary.
- Use `default` for neutral controls. Reserve `accent` for the main action, selected state, meaningful link, and keyboard focus. A neutral page does not need blue on every heading or card.
- Cards, panels, containers and form fields have no border and no resting shadow (see [Elevation and borders](#elevation-and-borders)). Owner rule 2026-12-08: every form sits in one `.form-card` (`surface-secondary`, `rounded-surface`), and `.form-card` in `globals.css` turns its fields into white fills with no edge, no prefix separator and no shadow, with a 2px accent outline on focus. Every field keeps a visible label, because the white-on-`surface-secondary` boundary alone is below 3:1. Rules and patterns: `docs/design/DESIGN-SKILLS.md` §5, Forms and task pages.
- Build fields from the set in `shared/ui`: `FormField` (a HeroUI `TextField` with a visible label, a `description` hint, an `error` text and an `isRequired` mark), `FormInput`, `FormTextArea`, `FormSelect` and `FormNumberInput` (`dir="ltr"`, numeric keyboard). React Aria binds the hint and the error with `aria-describedby`. Native `<input>`, `<select>`, `<textarea>` and `<button>` are allowed only inside `shared/ui`.
- `Input` and `InputGroup` support `primary` and `secondary` in the installed version. Inside a `.form-card` the variant only sets the white fill (the card rule overrides both); keep one variant within each form. Do not use Button variants to describe form fields.
- Preserve a visible focus indicator. HeroUI state selectors and the global `:focus-visible` rule use `--focus`. Do not remove the ring to achieve a cleaner appearance.
- Show inline feedback with `StatusMessage` (`shared/ui/status-message.comp.tsx`) and pass its `tone` (`danger`, `info`, `success`, `warning`) from the caller's own state; never choose the tone by searching the message text. `danger` is announced as an alert, the other tones as a polite status. Use text plus color. A plain text warning or success message should use the readable soft-foreground role rather than the bright filled-background color if contrast on white is insufficient.
- An inline status message, a status badge or the active state of a status toggle uses one tone utility: `tone-danger`, `tone-success` or `tone-warning`. Each gives a tinted fill (a 10% tint of the status colour) and the `*-soft-foreground` text colour. Status messages and badges never add `border`: the fill alone frames them (flat language). Do not rebuild the treatment from `bg-<status>/<n>` and `text-<status>-soft-foreground`. `tone-event` is the same treatment for a moment, such as the discount chip of a sale: its fill is opaque, because the chip can lie over a product photo.
- Keep HeroUI's calculated `*-hover`, `*-soft`, and `*-soft-foreground` tokens unless a measured contrast failure calls for changing a semantic base or a local foreground role. Do not enable `data-vibrant-palette` without a contrast audit.
- Text must reach WCAG AA 4.5:1 against its actual background; control boundaries and focus indicators must reach 3:1. Check normal, hover, focus, disabled, error, and loading states at supported mobile and desktop widths. Opacity utilities can lower effective contrast even when the base token passes.

### Before adding or changing a color

1. Identify the meaning: brand action, neutral hierarchy, status, or actual merchandise color.
2. Reuse the matching HeroUI token and component variant. Add a local exception only when the meaning is genuinely unique.
3. Inspect the rendered element's computed foreground and background, including opacity and its parent surface.
4. Check contrast and RTL/mobile appearance. Keep approved product imagery, data, routes, and action behavior intact.

## Type

The one font is Vazirmatn (`next/font`, in `apps/web/src/modules/site-chrome/root.layout.server.tsx`). Only the Arabic subset is preloaded; the browser loads the Latin file when a page needs it. Do not add a subset: each one competes with what the first paint waits for.

The six steps are value variables in `@theme static` (`--text-<step>`, `--text-<step>--line-height`, `--text-<step>--font-weight`). Markup uses only the `type-<step>` utilities. Never write `text-display`, `text-page-title`, `text-section-title`, `text-body`, `text-caption` or `text-label` in markup: tailwind-merge (in `cn` and in every HeroUI slot `className`) reads `text-<custom>` as a colour and drops it next to `text-muted`. The `type-` prefix is never merged.

| Utility              | Size, line height, weight                         | Role                                                     |
| -------------------- | ------------------------------------------------- | -------------------------------------------------------- |
| `type-display`       | 1.75rem below 48rem, 2.5rem from 48rem; 1.25, 800 | Hero headline of a landing surface; at most one per page |
| `type-page-title`    | 1.75rem, 1.35, 800                                | The page `h1`                                            |
| `type-section-title` | 1.25rem, 1.45, 700                                | Section headings inside a page                           |
| `type-body`          | 0.9375rem, 1.9, 400                               | Running text and descriptions                            |
| `type-caption`       | 0.8125rem, 1.7, 400                               | Secondary metadata, helper text, prices in lists         |
| `type-label`         | 0.75rem, 1.6, 600                                 | Field labels, badges, compact control text               |

A `leading-*` or `font-*` class next to a `type-*` utility overrides its line height or weight (the utility reads `--tw-leading` and `--tw-font-weight` first).

**Weight roles:** the `type-*` utilities carry their own weight: 400 for body and caption, 600 for label, 700 for section title and 800 for display and page title. A weight class in markup may only be `font-normal` (400), `font-semibold` (600) or `font-extrabold` (800); no other weight class is allowed. The 700 step exists only inside `type-section-title`.

## Space

| Token               | Classes                                 | Value                               | Role                                                                    |
| ------------------- | --------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| `--spacing-section` | `py-section`, `gap-section`             | 3.5rem below 48rem, 5rem from 48rem | Vertical rhythm between page sections                                   |
| `--spacing-block`   | `gap-block`, `space-y-block`, `p-block` | 2rem                                | Gap between blocks inside a section; padding of a large card or surface |
| `--spacing-inline`  | `gap-inline`, `px-inline`               | 0.75rem                             | Gap between inline items (icon and label, chips, buttons in a group)    |

For any other distance, use the Tailwind spacing scale (`p-4`, `gap-6`). Do not use an arbitrary value.

### Page geometry

These `@utility` classes in `globals.css` name a page-level measure once, so the reason for the value lives in one place.

| Class                        | Value                                                                          | Role                                                                                                          |
| ---------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `pt-header-clear`            | 5.25rem below 64rem, 8rem from 64rem                                           | Top padding of a page wrapper: clears the sticky header (3.5rem, 5rem from 64rem) plus the first gap          |
| `scroll-mt-header`           | 3.5rem below 64rem, 5rem from 64rem                                            | An in-page anchor target stops exactly below the sticky header                                                |
| `page-state-min-height`      | 70svh                                                                          | Minimum height of a whole-page result: error, not found, payment result                                       |
| `page-loading-min-height`    | 100svh                                                                         | Minimum height of a page that still loads (see [Loading states](#loading-states))                             |
| `top-header-sticky`          | 7rem                                                                           | Offset of a sticky aside: `lg:sticky lg:top-header-sticky`                                                    |
| `sticky-aside-max-height`    | calc(100svh - 7rem)                                                            | Height cap of that aside; pair with `lg:overflow-y-auto` so a tall aside scrolls inside                       |
| `carousel-slide-width`       | 78vw                                                                           | One slide of a mobile horizontal carousel; breakpoint classes replace it on wider screens                     |
| `product-slide-width`        | 44vw                                                                           | The same for a product: two cards and the edge of a third                                                     |
| `purchase-bar-safe-padding`  | max(0.75rem, env(safe-area-inset-bottom))                                      | Bottom padding of the fixed mobile purchase bar; clears the device safe area                                  |
| `drawer-footer-safe-padding` | max(1rem, env(safe-area-inset-bottom), var(--drawer-keyboard-inset, 0px))      | Bottom padding of a drawer footer (sheet and side drawer); clears the safe area and the on-screen keyboard    |
| `radius-inherit`             | border-radius: inherit                                                         | A placeholder or skeleton layer inside a rounded frame keeps the frame's corners                              |
| `radius-nested`              | max(0.5rem, var(--outer-radius) - var(--outer-padding))                        | A rounded child inside a rounded, padded container; the container sets `--outer-radius` and `--outer-padding` |
| `card-fluid`                 | padding and corner from the card's width (see [Card geometry](#card-geometry)) | A card whose padding and radii follow its own width; the parent is `@container`                               |
| `card-fluid-gap`             | padding-top: calc(var(--outer-padding) * 0.8)                                  | Gap between a `card-fluid` card's media frame and its text                                                    |
| `radius-inner`               | border-radius: var(--inner-radius)                                             | The media frame inside a `card-fluid` card                                                                    |
| `radius-outer`               | border-radius: var(--outer-radius)                                             | An overlay inside a `card-fluid` card (the stretched link's focus layer) that takes the card's corner         |
| `hero-cutout-{1,2}-inset-{lg,xl}` | inset-inline-end 2% / 8% (first), inset-inline-start 7% / 12% (second) | Home hero cutouts from lg and xl: a share of the hero width from its inline edge |

A fixed bar at the bottom of the viewport covers the end of the page. The purchase bar of the product page and the cart carries `data-mobile-purchase-bar`, the filter bar of the shop `data-mobile-filter-bar`; a base rule in `globals.css` then gives the footer `calc(5rem + env(safe-area-inset-bottom))` of bottom padding below 64rem, so its last line stays above the bar. A new fixed bottom bar follows the same pattern.

A value that no scale token can express (a `max(…, env(safe-area-inset-bottom))` padding, a `calc()` against the viewport, an inherited radius) gets a named `@utility` in `globals.css` with a comment that says why, and a row in this table when another page can use it. Markup does not use an arbitrary value for it.

### Loading states

- A skeleton mirrors its page: the same container, grid, card geometry and fold at each breakpoint, so nothing moves when the content arrives. What is known before the data (a breadcrumb, a fixed title) stands as text. A path that is not known yet is `BreadcrumbsSkeleton`; the shape of one line of text is `type-<step> h-lh`, so it follows the type scale.
- A skeleton that can be shorter than the screen takes `page-loading-min-height`, so the footer never shows under it and then jumps away. A state that replaces the skeleton in the open page (the empty cart) keeps the same class.
- The shapes are fills (`surface-secondary`, `bg-default/<n>`) with `motion-safe:animate-pulse` and `aria-hidden`; one `sr-only` sentence with `role="status"` says what loads.
- A control whose code comes later is drawn at once by a plain stand-in with the same classes (`useLazyPart` in `shared/lib`, `StandInButton` and `StandInSearchInput` in `shared/ui`).
- A page without a skeleton of its own uses `RouteLoading`.

## Radius

| Token              | Class             | Value    | Role                                                                                                       |
| ------------------ | ----------------- | -------- | ---------------------------------------------------------------------------------------------------------- |
| `--radius`         | (HeroUI base)     | 0.375rem | HeroUI derives its component radii from it; do not use directly                                            |
| `--radius-soft-sm` | `rounded-soft-sm` | 0.5rem   | Pressables and round things about 24–36px tall: chips, tags, small icon wells, count labels                |
| `--radius-soft`    | `rounded-soft`    | 0.875rem | Pressables about 40–48px tall: buttons, single-line fields, the search bar, icon buttons, tabs, nav links  |
| `--radius-soft-lg` | `rounded-soft-lg` | 1.125rem | Pressables and round things about 52–64px tall: large buttons, floating bars, tab tracks, large icon wells |
| `--radius-control` | `rounded-control` | 0.625rem | Multi-line pressables only: textareas and other pressable boxes that wrap to several lines                 |
| `--radius-card`    | `rounded-card`    | 0.875rem | Small and medium containers: thumbnails, cards, product tiles, popovers, menus                             |
| `--radius-surface` | `rounded-surface` | 1.25rem  | Large containers: panels, sheets, drawers, section-sized blocks                                            |

Owner decision 2026-12-08: every radius was cut by about 15%, rounded to the 2px grid (soft ratio 0.38 → 0.32, `--radius` 0.5 → 0.375rem, the card's inner radius `clamp(0.625rem, 5cqi, 1.0625rem)`).

Radius has two families, chosen by what an element _is_. A pressable is soft, not a pill: its radius is about 32% of its height, one step short of fully round, so it feels soft without becoming a capsule. Pick the soft step by the element's height. A HeroUI `.button` computes it from its own minimum height (`calc(var(--button-min-height) * var(--soft-radius-ratio))`), so every button size keeps the same proportion. A container takes the card or surface role by size. A thing that is not pressable never uses `rounded-control`; it moves to `rounded-card`.

**Nesting:** a rounded element inside a rounded container with padding `p` uses `max(0.5rem, outer − p)`, so the two curves stay concentric. The container sets `--outer-radius` and `--outer-padding`; the child adds the `radius-nested` utility and computes no number by hand. The catalog quantity ruler is the reference: its 0.875rem track with 0.25rem padding gives its two-line segments and their indicator 0.625rem (its CSS in `globals.css` uses the same formula on HeroUI's own classes).

`@layer components` gives HeroUI's `.button` its proportional soft radius, `.tabs__tab`, `.toggle-button` and the single-line fields (`.input`, `.input-group`, `.select__trigger`, `.search-field__group`, `.autocomplete__trigger`) `--radius-soft`, and `.card` `--radius-card`. The fields set `--field-radius: var(--radius-soft)` on themselves, so an input group's inner input, its autofill clip and its focus ring follow the same outline; `.textarea` sets it back to `--radius-control`. The global `--field-radius` is 0.625rem. `rounded-full` is kept only for things that are truly round: dots, progress bars, slider tracks and thumbs, the drawer handle, colour swatches and tiny count badges.

**Page container.** `site-container` steps like Tailwind's standard `container mx-auto px-6` (owner decision 2026-12-08, matching the choobino storefront): content is `100% - 3rem` below `sm`, then 37 / 45 / 61 / 77 / 93rem at `sm` / `md` / `lg` / `xl` / `2xl`. It is written as a width, not padding, so a filled band that pads itself keeps its own inset.

## Card geometry

A card's padding and radii come from **the card's own width, not the viewport** (owner decision 2026-12-08). The same card sits in a dense two-column phone grid, a four-column desktop grid and a wide carousel slide; a breakpoint cannot tell those apart, a container query can.

- The card's wrapper is an inline-size container (`@container`); the card carries `card-fluid`.
- `--outer-padding` = `clamp(0.625rem, 6cqi, 1.25rem)` and `--inner-radius` = `clamp(0.625rem, 5cqi, 1.0625rem)`. Both reach their ceiling at about 340px of card width.
- The card's corner is `inner radius + padding / 2`, not `inner + padding`. Strict concentric math left the inner corner looking sharp beside the outer one (12px inside 32px); half the padding keeps the two curves visually alike. `radius-nested` stays the rule for controls (the quantity ruler), where the padding is small.

| Card width               | Padding | Card corner | Media corner |
| ------------------------ | ------- | ----------- | ------------ |
| ~158px (phone grid)      | 10px    | 15px        | 10px         |
| 336px (landing carousel) | 20px    | ~27px       | ~17px        |

**Surface.** A card on the white page is `muted`: `surface-secondary` at 40% at rest, full `surface-secondary` on pointer hover, white media frame. A card on a coloured band (the landing products band) is `raised`: opaque white, `surface-secondary` media frame; a translucent fill would turn into a tint of the band. No resting shadow in either case (see Elevation).

**Content.** The title is `type-body`: one line with an ellipsis on a product card, two lines on an article card. On a product card the price is the emphasis. The title link stretches over the card (`after:absolute after:inset-0 after:radius-outer`) so in-card buttons (wishlist) stay real buttons.

**View cue.** A product card ends in a full-width «مشاهده محصول» that looks like a small `secondary` button, filled with the photo frame's colour so it reads on both surfaces. It is decorative (`aria-hidden`): the stretched link is the action. On pointer hover it fills with the accent. No add-to-cart on the card: products have variants, chosen on the product page.

**Price and state.** The price is `CardPrice`: one amount, and the normal price struck through in `text-muted` while a sale gives it. One chip lies over the lower start corner of the photo: «ناموجود» on white, or the discount percent in `tone-event`. The row keeps the room of the struck price and the chip lies on the photo, so a sale that starts or ends in an open page moves nothing.

`ProductCard` (`shared/ui/product-card.comp.tsx`, `surface="muted" | "raised"`) is the reference. A new card (article, category, order) uses the same utilities rather than its own padding and radius.

## Home page

The home page is closed (owner decision 2026-12-27). Staff choose the order of the sections, one of the ready-made variants, what is shown, and the banner photo. Texts, colours and layout are code. The sections and variants are in `packages/schema/src/modules/content/home-sections.constants.ts`; `LandingView` in `apps/web/src/modules/landing` draws them.

- **Hero:** always first. `full` takes 80svh, 90svh from `lg` (`landing-hero-min-height`); `compact` is the same hero without a height of its own. The arrow leads to the first section that is drawn.
- **Every section works at every place.** A section brings its own outer space (`py-section`) and never relies on a neighbour. The rules that need a neighbour stand in `_composition.util.ts`: the accent band of the products gets white space when it is first or last, so it never touches the curve of the hero or of the footer.
- **A section without enough content is not drawn:** no categories, products, articles or questions, or fewer than three brand logos.
- **Banner:** the words stand on a solid panel, never on the photo, because staff can change the photo. The slot has its height before the photo arrives.
- **Brand row:** a moving row has a visible stop button, and it stands still under reduced motion.

## Printed pages

The receipt of an order is an A4 page in its own route group `(print)`, without header and footer. Its buttons are not printed (`print:hidden`).

## Listing header

The shop and the magazine share one order: breadcrumb → header → results, with `mt-8` before the results, the same on phone and desktop.

- **Shop:** no visible title on the index. The section's name repeats the header navigation, so the `h1` stays `sr-only`. A category shows its name at `type-section-title`, because it tells the visitor where they are; an editor-written description may follow in `text-muted type-caption`. The categories stand in the filters. The quantity ruler («قیمت‌ها را برای خرید چند عدد ببینم؟») is hidden (owner decision 2026-12-08); its code stays in `apps/web/src/modules/catalog/_quantity-ruler.comp.client.tsx`.
- **Magazine:** the title at `type-page-title`, one line about it, the search on the end side, then one step for the topic.
- **A step is a short question as its label, with one control under it.** Label: `type-caption mb-2 font-semibold`, and the control is named by it (`aria-labelledby`). The topic step of the magazine («درباره چه چیزی بخوانید؟») is the reference.
- **The result count summarises what is chosen** and sits on the results: the count and the noun in `font-semibold`, then ` · {detail}` in `text-muted` (shop: «۶۰ مدل لباس · قیمت برای ۲۴+ عدد»). A count alone, floating between sections, has no meaning. No generated summary sentence.

## Elevation and borders

The storefront is flat (owner decision 2026-12-07). Depth comes from three colour planes: page white, then `surface-secondary`, then the accent. Resting UI has no shadow and no border, and spacing, not a hairline, separates list rows and sections.

| Token              | Class            | Source                                                            | Role                                                                                                        |
| ------------------ | ---------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `--shadow-overlay` | `shadow-overlay` | HeroUI 3.2.8 (`var(--overlay-shadow)`)                            | The one shadow: floating layers over content (popover, menu, drawer, sheet, toast, the sticky purchase bar) |
| `--shadow-surface` | `shadow-surface` | HeroUI 3.2.8 (`var(--surface-shadow)`)                            | Retired from components; HeroUI keeps it                                                                    |

Do not redeclare `--shadow-surface` or `--shadow-overlay`; HeroUI already defines them, and a copy would drift. `--background-secondary` (white, owner rule) and `--field-shadow` (HeroUI's own shadow-free value, so fields stay flat) are the deliberate overrides. `globals.css` also sets HeroUI's own resting shadows on `.card`, the tab indicator and the quantity ruler indicator to none.

A shadow or a border is decorative unless it is one of these four exceptions (the list is complete):

1. **Floating layers** over content use `shadow-overlay`.
2. ~~**Form-field boundaries:** a field keeps a 1px `--field-border` edge~~. Superseded on 2026-12-08: fields sit in a `.form-card` as white fills with no edge; focus is a 2px accent outline. A field outside a form card (a lone search or discount-code field) may keep its `--field-border` edge with a `flat-exception` comment until it moves into one.
3. **Focus rings** are always visible; they are not decoration.
4. **Data tables** (order history, tier price tables) may keep row hairlines where columns would otherwise misalign when scanning.

Every kept border or shadow outside a focus variant carries a `/* flat-exception: … */` comment that names its exception. Everything else goes: dividers and hairlines between rows or sections, card and panel outlines, the header's bottom hairline, avatar rings, outlined chips and decorative patterns such as checker grids. The replacements: outline buttons, outlined chips and pagination take the soft style (`surface-secondary` fill); the rich-text quote is a `surface-secondary` block that keeps the accent text colour; `tone-*` status messages keep their tinted fill and drop the border.

## Layers

Layers are `@utility` classes, not theme variables. Never declare `--z-index-*`: HeroUI owns `--z-index-toast` (100001) for its own toasts.

| Class          | `z-index` | Role                                             |
| -------------- | --------- | ------------------------------------------------ |
| `z-header`     | 30        | Site header                                      |
| `z-sticky-bar` | 40        | Fixed bars and buttons at the foot of the screen |
| `z-drawer`     | 50        | Drawers and side sheets                          |
| `z-toast`      | 70        | What stands above a drawer: the skip link        |

`z-0` and `z-10` stay allowed for local stacking inside one component. HeroUI modals and popovers stack themselves; there is no local modal layer.

## Controls and the 44 px touch rule

| Token                  | Classes                               | Value                                     | Role                                                               |
| ---------------------- | ------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------ |
| `--spacing-control-sm` | `h-control-sm`, `size-control-sm`     | 2.25rem; 2.75rem when `(pointer: coarse)` | Compact control on a fine pointer (icon button, small chip action) |
| `--spacing-control`    | `h-control`, `size-control`           | 2.75rem                                   | Default control height                                             |
| `--spacing-control-lg` | `min-h-control-lg`, `size-control-lg` | 3.25rem                                   | Primary call to action on a purchase, checkout or result surface   |

Every interactive target is at least 44 × 44 px (2.75rem) on a touch device; on a fine pointer the floor is `control-sm` (2.25rem) for dense desktop UI. Size comes from padding plus `min-height` and `min-width`, never a fixed `height` that clips a long Persian label. Neighbouring targets keep at least 8 px between their hit areas. Inline links inside running text are exempt (WCAG 2.5.8). In `@layer components` a coarse-pointer block gives HeroUI's buttons, fields, tabs and toggle buttons `min-height: var(--spacing-control)` and icon-only buttons `min-width: var(--spacing-control)`. A chip is not pressable by itself: a pressable chip sits in a link or a button that carries `min-h-control-sm`. Use the control tokens for height and size; `control-sm` grows to 2.75rem on a coarse pointer by itself. When the visible element must stay smaller (an inline icon), extend its hit area with padding or a pseudo-element to 44 px; do not shrink the hit area below it. For a button drawn as inline text or a bare icon, use `TextButton` (`shared/ui/text-button.comp.tsx`): its `hit-area` utility keeps the visible box on the content and adds a `::after` layer that grows the target to 44 px on a coarse pointer. Do not reset a HeroUI `Button` with `h-auto px-0` or `min-w-0` by hand. An icon-only `TextButton` must carry an `aria-label`. Keep at least (44 px − visible size) / 2 of free space around a `TextButton` so neighbouring hit areas do not overlap.

## Motion

| Token             | Class           | Value                            | Role                                                     |
| ----------------- | --------------- | -------------------------------- | -------------------------------------------------------- |
| `--duration-fast` | `duration-fast` | 120ms                            | Hover, press, colour changes                             |
| `--duration-base` | `duration-base` | 200ms                            | Opening and closing small elements: popovers, accordions |
| `--duration-slow` | `duration-slow` | 320ms                            | Large movements: drawers, modals, page bands             |
| `--ease-standard` | `ease-standard` | `cubic-bezier(0.23, 1, 0.32, 1)` | Default easing for every transition                      |

The `--duration-*` variables on `:root` are the one source: the `duration-*` utilities read them, and CSS uses them directly (`transition: border-color var(--duration-fast) var(--ease-standard)`). Do not use Tailwind's built-in `ease-in`, `ease-out` or `ease-in-out`, a literal duration or `ease`. Never write `transition-all`: name what animates with `transition-colors`, `transition-opacity`, `transition-shadow`, `transition-transform`, Tailwind's `transition` (colours, opacity, shadow, transform and filter together), or `transition-[<property>]` for a property outside that set (width, grid rows). The global `prefers-reduced-motion: reduce` rule in `globals.css` covers the animations declared there (`--animate-<name>`). Any other `animate-*` class needs the `motion-safe:` variant.

## RTL

The storefront is RTL-only. Use logical properties only: `ps-*`, `pe-*`, `ms-*`, `me-*`, `inset-s-*`, `inset-e-*`, `text-start`, `text-end`, `border-s`, `border-e`, `rounded-s-*`, `rounded-e-*`, and in CSS `padding-inline-start`, `margin-inline-end`, `inset-inline-start`. Never write `pl-`, `pr-`, `ml-`, `mr-`, `left-`, `right-`, `text-left`, `text-right`, `border-l`, `border-r`, `rounded-l-*`, `rounded-r-*`, or the CSS properties `padding-left`, `margin-right`, `left`, `right`.

When converting existing physical classes, keep the rendering unchanged: in RTL the physical left is the logical end. Outside a `dir="ltr"` subtree, `left`→`inset-e`, `right`→`inset-s`, `pl`→`pe`, `pr`→`ps`, `ml`→`me`, `mr`→`ms`, `text-left`→`text-end`, `text-right`→`text-start`, `border-l`→`border-e`, `border-r`→`border-s`, and the same for `rounded-*`. Inside a `dir="ltr"` subtree (mobile numbers, card numbers, code) use the literal mapping (`pl`→`ps`). Use `inset-s-*` and `inset-e-*`, not `start-*` and `end-*`. Physical gradients (`bg-gradient-to-r`) are not scanned.

To show an LTR value inside RTL text, use `Ltr` (`shared/ui/ltr.comp.tsx`: a `<span dir="ltr">` with the `ltr-isolate` utility) for a mobile number, and `CodeText` (`shared/ui/code-text.comp.tsx`: `Ltr` with tabular digits) for a SKU, an order number, a tracking code or a discount code. Inputs keep their own `dir="ltr"` attribute; `Ltr` is for display only. `Ltr` and `CodeText` show canonical Latin digits on purpose; every other number goes through `formatNumber` for Persian digits.

## Icons

Use one icon set: `@solar-icons/react-perf`, Linear style only, imported per category (`@solar-icons/react-perf/category/<category>/Linear`):

```tsx
import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
```

Do not add another icon library, another Solar style (Bold, Outline, Broken), or a text glyph used as an icon (`✓ ← → ✕ ×`). A decorative icon gets `aria-hidden`; an icon-only control gets an accessible name.

## Images

- Preload only what can be the LCP: the largest image above the fold gets `preload`, and nothing else on that page. A product listing preloads the photos of its first two cards (`preloadedCardCount` in `product-grid.comp.tsx`), the first row of a phone.
- Sources, sizes and formats: `docs/architecture/IMAGE-GUIDELINES.md`.
- Every `fill` image has a `sizes` attribute that matches its rendered width at each breakpoint (for example `sizes="(width >= 48rem) 33vw, 100vw"`). A `fill` image without `sizes` downloads the full-width variant.
- A decorative image has `alt=""`; a product or content image has a Persian `alt` that describes it.

## Shared primitives

Use these components before building the same thing by hand. Paths are relative to `apps/web/src`.

| Component         | Use it for                                                                                                         | File                                         |
| ----------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| `ProductCard`     | A product in a grid or row; `surface="raised"` on a coloured band. Geometry: [Card geometry](#card-geometry)       | `shared/ui/product-card.comp.tsx`            |
| `PageHeader`      | The page `h1` with an optional description and actions; `size="display"` for a landing hero                         | `shared/ui/page-header.comp.tsx`             |
| `SectionHeader`   | A section `h2` inside a page, with an optional description and actions                                             | `shared/ui/section-header.comp.tsx`          |
| `Breadcrumbs`     | The trail of `next/link` anchors above a page header                                                               | `shared/ui/breadcrumbs.comp.tsx`             |
| `CardPrice`       | The one price of a card, with the struck normal price during a sale                                                | `shared/ui/card-price.comp.client.tsx`       |
| `Marquee`         | A moving row; it needs a stop button that sets `data-marquee-paused` on an ancestor                                | `shared/ui/marquee.comp.tsx`                 |
| `EmptyState`      | A list or page with nothing to show: title, description, decorative icon and one action                            | `shared/ui/empty-state.comp.tsx`             |
| `Pagination`      | Page links for a URL-paged list, or page buttons for a state-paged list                                            | `shared/ui/pagination.comp.tsx`              |
| `LinkButton`      | A navigation link styled as a button: one anchor, never a button inside a link                                     | `shared/ui/link-button.comp.tsx`             |
| `IntentLink`      | A link that loads one step more when a pointer, a finger or the focus reaches it. `idle="frame"` for a page that is stored complete (product and article cards), `idle="nothing"` for a link on every page that few visitors follow (footer) | `shared/ui/intent-link.comp.client.tsx`      |
| `RouteLoading`    | The skeleton of a page that has none of its own                                                                    | `shared/ui/route-loading.comp.tsx`           |
| `QuantityStepper` | Increase, decrease or remove a quantity within its minimum and maximum                                             | `shared/ui/quantity-stepper.comp.client.tsx` |
| `StatusMessage`   | Inline feedback; the caller passes the `tone`, and `StatusMessageState` (`{ text, tone }`) holds the pair in state | `shared/ui/status-message.comp.tsx`          |
| `FormField`       | A labelled text field with hint, error and required mark; put `FormInput` or `FormTextArea` inside it              | `shared/ui/form-field.comp.client.tsx`       |
| `OrderStatusChip` | The label and colour of an order status                                                                            | `modules/orders/status-chip.comp.tsx`        |

## Forbidden patterns and the allowed replacement

`scripts/check-design-tokens.mjs` scans `apps/web/src` (except `*.test.ts` and `*.test.tsx`) for these patterns. Variant prefixes (`md:`, `hover:`, `data-[…]:`, `aria-[…]:`) are removed before the test. It also scans the admin theme `apps/cms/src/admin/theme/*.css` for `!important`, physical directions and raw colours outside `tokens.css`, and compares the tokens that `tokens.css` shares with `globals.css`; that folder has no allowlist, so every finding fails.

| Rule                 | Forbidden                                                                                                                                                                                                                                                      | Allowed replacement                                                                                                                                                                                                                                           |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `arbitrary-size`     | An arbitrary value for size, space, radius or position: `text-[11px]`, `leading-[…]`, `w-[…]`, `h-[…]`, `min-*`/`max-*`, `size-[…]`, `p*-[…]`, `m*-[…]`, `gap-[…]`, `space-*-[…]`, `rounded-[…]`, `inset-[…]`, `top-[…]`, `bottom-[…]`, `start-[…]`, `end-[…]` | A `type-*` utility, a space token (`py-section`, `gap-block`, `px-inline`), a control token (`h-control`, `size-control-sm`), a radius role (`rounded-control`, `rounded-card`, `rounded-surface`), or the Tailwind scale                                     |
| `arbitrary-shadow`   | `shadow-[…]`                                                                                                                                                                                                                                                   | `shadow-overlay` for a floating layer; otherwise no shadow (see [Elevation and borders](#elevation-and-borders))                                                                                                                                              |
| `layer`              | Any numeric `z-<n>` other than `z-0` and `z-10` (`z-20`, `z-50`), and `z-[…]`                                                                                                                                                                                  | `z-header`, `z-sticky-bar`, `z-drawer`, `z-toast`; `z-0` and `z-10` for local stacking                                                                                                                                                                        |
| `text-opacity`       | A text colour with opacity: `text-foreground/60`                                                                                                                                                                                                               | `text-muted` for secondary text, or a soft-foreground role. Background opacity (`bg-foreground/5`) is allowed                                                                                                                                                 |
| `font-weight`        | `font-black`, `font-bold`, `font-medium`, `font-light`, `font-thin`                                                                                                                                                                                            | `font-normal`, `font-semibold`, `font-extrabold`, or the weight of the `type-*` step                                                                                                                                                                          |
| `physical-direction` | `pl-`, `pr-`, `ml-`, `mr-`, `left-`, `right-`, `text-left`, `text-right`, `border-l`/`r`, `rounded-l`/`r`/`tl`/`tr`/`bl`/`br`; in CSS `padding-left`/`right`, `margin-left`/`right`, `left:`, `right:`                                                         | The logical equivalent (see [RTL](#rtl))                                                                                                                                                                                                                      |
| `native-control`     | `<button`, `<input`, `<select`, `<textarea` outside `src/shared/ui/`                                                                                                                                                                                           | HeroUI `Button`, `TextField`/`Input`, `Select`, `TextArea`, or a primitive in `src/shared/ui/`                                                                                                                                                                |
| `raw-icon`           | `✓ ← → ✕ ×` as JSX text                                                                                                                                                                                                                                        | A Solar Linear icon (see [Icons](#icons))                                                                                                                                                                                                                     |
| `motion-guard`       | `animate-*` without `motion-safe:`, unless the name is declared as `--animate-<name>` in `globals.css` (built-in `animate-pulse` and `animate-spin` are flagged)                                                                                               | `motion-safe:animate-*`, or declare the animation in `globals.css`, where the reduced-motion rule covers it                                                                                                                                                   |
| `resting-shadow`     | `shadow`, `shadow-2xs`/`xs`/`sm`/`md`/`lg`/`xl`/`2xl`/`inner`, `shadow-surface`, `shadow-raised`, `inset-shadow-*` (not `inset-shadow-none`), `drop-shadow*`                                                                                                   | `shadow-overlay` for a floating layer (popover, modal, toast). Otherwise no shadow: separate a surface with spacing or a `surface-secondary` fill.                                                                                                            |
| `decorative-border`  | `border`, `border-x`/`y`/`t`/`b`/`s`/`e`, a width (`border-b-2`), `divide-x`/`divide-y`, `ring`, `outline` (not `border-0`, `border-none` or a colour alone such as `border-accent`)                                                                           | Spacing or a `surface-secondary` fill. Four exceptions, each marked with a `flat-exception` comment: floating layers (use `shadow-overlay`), form-field boundaries, focus rings (any `focus` variant passes without a comment), and data-table row hairlines. |

## Running and tightening the check

The allowlist `scripts/design-token-allowlist.json` maps `"<repo-relative file>": { "<rule>": <count> }` and records the violations that existed when the check was added. It may only shrink.

```bash
# From the repo root: run the check
pnpm check-design-tokens

# The web lint runs it after ESLint
pnpm --filter web lint

# The tests of the check itself
bun test scripts/check-design-tokens.test.mjs
```

- A file with more violations of a rule than its allowed count fails, and the script prints `file:line rule text` for each one. Fix the new code with the allowed replacement; do not raise the count.
- A file with fewer violations than its allowed count also fails, with `tighten the allowlist: node scripts/check-design-tokens.mjs --update`. Run that command after you remove violations, and commit the smaller allowlist with the change.
- `--update` writes the current counts (sorted keys, zero counts removed). It refuses to write and exits 1 if any count would rise. It creates the file when it is missing.
- What is left is deliberate: a marked exception, the glow of the hero cutouts, and words that the scan mistakes for a class.
