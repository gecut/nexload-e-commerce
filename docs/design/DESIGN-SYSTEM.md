# KolahatBox Web Design System

This is the one design guideline for `apps/web`. It governs colour, type, space, radius, elevation, layers, controls, motion, RTL, icons and images in the Persian RTL storefront. The storefront uses HeroUI React 3.2.8 (`@heroui/react` and `@heroui/styles` 3.2.8) on Tailwind CSS 4. HeroUI's official API and token behavior are described in its [Theming](https://heroui.com/en/docs/react/getting-started/theming), [Colors](https://heroui.com/en/docs/react/getting-started/colors), [Button](https://heroui.com/en/docs/react/components/button), and [Chip](https://heroui.com/en/docs/react/components/chip) guides. The usage rules below are KolahatBox decisions, not additional HeroUI APIs.

All tokens live in `apps/web/src/styles/globals.css`. The tables below document intent; they are not a second token source. When a value here and the stylesheet differ, the stylesheet wins and this file must be corrected.

## Colour

### Brand and theme contract

- Web has one light theme. Set `class="light"`, `data-theme="light"`, and `color-scheme: light` at the document root. Do not add a dark switch, system-theme listener, or a second page-level palette.
- Keep `--accent: oklch(55% 0.22 264)`, `--accent-foreground: oklch(99.11% 0 0)`, and `--focus: oklch(55% 0.22 264)` unchanged. Keep the browser and manifest `theme_color` at `#191f67`. These are existing brand decisions with different roles.
- Use the cool-neutral palette for the canvas, content surfaces, controls, and separators.
- Product colors in the custom-order demo are selectable merchandise data. Do not replace them with theme tokens.

| HeroUI variable                   | Value                                                                      | Role                                                                              |
| --------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `--background`                    | `#f7f9fc`                                                                  | Storefront canvas                                                                 |
| `--background-secondary`          | HeroUI: `color-mix(in oklab, var(--background) 96%, var(--foreground) 4%)` | Alternate page band                                                               |
| `--surface`, `--overlay`          | `#ffffff`                                                                  | Cards and floating content                                                        |
| `--surface-secondary`             | `#f0f3f8`                                                                  | Product image wells and inset areas                                               |
| `--surface-tertiary`, `--default` | `#e9edf4`                                                                  | Deeper inset area and neutral controls                                            |
| `--foreground`                    | `#202638`                                                                  | Primary text                                                                      |
| `--muted`                         | `#596477`                                                                  | Secondary text                                                                    |
| `--field-placeholder`             | `#6b7689`                                                                  | Input hints (4.59:1 on white, visibly lighter than `--field-foreground`)          |
| `--border`                        | `#dce3ec`                                                                  | Decorative surface boundaries                                                     |
| `--field-border`                  | `#8490a2`                                                                  | Input and outlined-control boundaries (3.07:1 on `--background`, 3.23:1 on white) |
| `--separator`                     | `#e7ecf2`                                                                  | Low-emphasis dividers                                                             |

`--background-secondary` is defined by HeroUI 3.2.8 (`@heroui/styles` `themes/default/variables.css`) and mapped to `bg-background-secondary` (`themes/shared/theme.css`). Do not redeclare it. Use it for a full-width page band that alternates with the `--background` canvas, so that consecutive sections separate without a border or a card. Do not use it for cards, wells or controls: those keep `surface`, `surface-secondary` and `default`.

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
| `outline`     | Neutral control whose boundary must remain visible, such as pagination      | Using the border to imply an error                          |
| `danger`      | Delete, cancel an order, or confirm a destructive dialog                    | Ordinary validation errors or harmless removal of a filter  |
| `danger-soft` | Remove a cart line in place (the quantity stepper at its minimum)           | Confirming an irreversible action (use `danger`)            |

```tsx
<Button onPress={submitOrder} variant="primary">ثبت سفارش</Button>
<Button onPress={closeDialog} variant="tertiary">انصراف</Button>
<Button onPress={confirmCancellation} variant="danger">لغو سفارش</Button>
```

Use HeroUI `Button` and its `onPress` event for interactive actions. Where a navigation link is styled with HeroUI's `buttonVariants`, keep the same hierarchy. Do not override a semantic variant with a conflicting raw background or foreground utility. Verify any variant beyond the table against the installed component types before use.

A disabled primary button keeps a readable label: background `var(--default)`, text `var(--muted)`, full opacity (`.button--primary:disabled` in `@layer components`).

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

- Use `background` for the page, `background-secondary` for an alternate page band, `surface` for ordinary cards, `surface-secondary` for content wells, and `overlay` for floating dialogs and menus. Use `*-foreground` with a filled semantic background. Do not use a translucent tint to replace an essential boundary.
- Use `default` for neutral controls. Reserve `accent` for the main action, selected state, meaningful link, and keyboard focus. A neutral page does not need blue on every heading or card.
- Decorative card borders may be subtle. Input and outlined-button borders use `--field-border` so the control boundary stays visible against white and cool-neutral surfaces.
- Build fields from the set in `shared/ui/form-controls.comp.client.tsx`: `FormField` (a HeroUI `TextField` with a visible label, a `description` hint, an `error` text and an `isRequired` mark), `FormSelect`, `FormCheckbox` and `FormNumberInput` (`dir="ltr"`, numeric keyboard). React Aria binds the hint and the error with `aria-describedby`. Native `<input>`, `<select>`, `<textarea>` and `<button>` are allowed only inside `shared/ui`.
- `Input` and `InputGroup` support `primary` and `secondary` in the installed version. Use `primary` for a white field on an inset background; use `secondary` for a tinted field within a white card, as in the authentication form. Keep one field treatment within each form. Do not use Button variants to describe form fields.
- Preserve a visible focus indicator. HeroUI state selectors and the global `:focus-visible` rule use `--focus`. Do not remove the ring to achieve a cleaner appearance.
- Show inline feedback with `StatusMessage` (`shared/ui/status-message.comp.tsx`) and pass its `tone` (`danger`, `info`, `success`, `warning`) from the caller's own state; never choose the tone by searching the message text. `danger` is announced as an alert, the other tones as a polite status. Use text plus color. A plain text warning or success message should use the readable soft-foreground role rather than the bright filled-background color if contrast on white is insufficient.
- An inline status message, a status badge or the active state of a status toggle uses one tone utility: `tone-danger`, `tone-success` or `tone-warning`. Each sets a 10% tint of the status colour as background, a 20% tint as border colour and the `*-soft-foreground` text colour. Add `border` when the element is framed. Do not rebuild the treatment from `bg-<status>/<n>`, `text-<status>-soft-foreground` and `border-<status>/<n>`.
- Keep HeroUI's calculated `*-hover`, `*-soft`, and `*-soft-foreground` tokens unless a measured contrast failure calls for changing a semantic base or a local foreground role. Do not enable `data-vibrant-palette` without a contrast audit.
- Text must reach WCAG AA 4.5:1 against its actual background; control boundaries and focus indicators must reach 3:1. Check normal, hover, focus, disabled, error, and loading states at supported mobile and desktop widths. Opacity utilities can lower effective contrast even when the base token passes.

### Before adding or changing a color

1. Identify the meaning: brand action, neutral hierarchy, status, or actual merchandise color.
2. Reuse the matching HeroUI token and component variant. Add a local exception only when the meaning is genuinely unique.
3. Inspect the rendered element's computed foreground and background, including opacity and its parent surface.
4. Check contrast and RTL/mobile appearance. Keep approved product imagery, data, routes, and action behavior intact.

## Type

The six steps are value variables in `@theme static` (`--text-<step>`, `--text-<step>--line-height`, `--text-<step>--font-weight`). Markup uses only the `type-<step>` utilities. Never write `text-display`, `text-page-title`, `text-section-title`, `text-body`, `text-caption` or `text-label` in markup: tailwind-merge (in `cn` and in every HeroUI slot `className`) reads `text-<custom>` as a colour and drops it next to `text-muted`. The `type-` prefix is never merged.

| Utility              | Size, line height, weight | Role                                                     |
| -------------------- | ------------------------- | -------------------------------------------------------- |
| `type-display`       | 1.75rem below 48rem, 2.5rem from 48rem; 1.25, 800 | Hero headline of a landing surface; at most one per page |
| `type-page-title`    | 1.75rem, 1.35, 800        | The page `h1`                                            |
| `type-section-title` | 1.25rem, 1.45, 700        | Section headings inside a page                           |
| `type-body`          | 0.9375rem, 1.9, 400       | Running text and descriptions                            |
| `type-caption`       | 0.8125rem, 1.7, 400       | Secondary metadata, helper text, prices in lists         |
| `type-label`         | 0.75rem, 1.6, 600         | Field labels, badges, compact control text               |

A `leading-*` or `font-*` class next to a `type-*` utility overrides its line height or weight (the utility reads `--tw-leading` and `--tw-font-weight` first).

**Weight roles:** the `type-*` utilities carry their own weight: 400 for body and caption, 600 for label, 700 for section title and 800 for display and page title. A weight class in markup may only be `font-normal` (400), `font-semibold` (600) or `font-extrabold` (800); no other weight class is allowed. The 700 step exists only inside `type-section-title`.

## Space

| Token               | Classes                     | Value                               | Role                                                                 |
| ------------------- | --------------------------- | ----------------------------------- | -------------------------------------------------------------------- |
| `--spacing-section` | `py-section`, `gap-section` | 3.5rem below 48rem, 5rem from 48rem | Vertical rhythm between page sections                                |
| `--spacing-block`   | `gap-block`, `space-y-block`, `p-block` | 2rem                    | Gap between blocks inside a section; padding of a large card or surface |
| `--spacing-inline`  | `gap-inline`, `px-inline`   | 0.75rem                             | Gap between inline items (icon and label, chips, buttons in a group) |

For any other distance, use the Tailwind spacing scale (`p-4`, `gap-6`). Do not use an arbitrary value.

### Page geometry

These `@utility` classes in `globals.css` name a page-level measure once, so the reason for the value lives in one place.

| Class                   | Value                              | Role                                                                                     |
| ----------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------- |
| `pt-header-clear`       | 7rem below 48rem, 8rem from 48rem  | Top padding of a page wrapper: clears the fixed 5rem (`h-20`) header plus the first gap |
| `page-state-min-height` | 70svh                              | Minimum height of a whole-page loading, empty, error or result state                    |
| `hero-min-height`       | 54svh below 48rem, 64svh from 48rem | Minimum height of a page hero band below the header                                     |
| `sticky-aside-max-height` | calc(100svh - 7rem)              | Height cap of a `lg:sticky lg:top-28` aside; pair with `lg:overflow-y-auto` so a tall aside scrolls inside |
| `carousel-slide-width`  | 78vw                               | One slide of a mobile horizontal carousel; breakpoint classes replace it on wider screens |
| `purchase-bar-safe-padding` | max(0.75rem, env(safe-area-inset-bottom)) | Bottom padding of the fixed mobile purchase bar; clears the device safe area |
| `drawer-footer-safe-padding` | max(1rem, env(safe-area-inset-bottom), var(--drawer-keyboard-inset, 0px)) | Bottom padding of a drawer footer (sheet and side drawer); clears the safe area and the on-screen keyboard |
| `radius-inherit` | border-radius: inherit | A placeholder or skeleton layer inside a rounded frame keeps the frame's corners |

A fixed bar at the bottom of the viewport covers the end of the page. The product page's mobile purchase bar carries `data-mobile-purchase-bar`; a base rule in `globals.css` then gives the body `calc(5rem + env(safe-area-inset-bottom))` of bottom padding below 64rem, so the last footer line stays above the bar. A new fixed bottom bar follows the same pattern.

A value that no scale token can express (a `max(…, env(safe-area-inset-bottom))` padding, a `calc()` against the viewport, an inherited radius) gets a named `@utility` in `globals.css` with a comment that says why, and a row in this table. Markup does not use an arbitrary value for it; the design token allowlist stays empty.

## Radius

| Token              | Class             | Value   | Role                                                            |
| ------------------ | ----------------- | ------- | --------------------------------------------------------------- |
| `--radius`         | (HeroUI base)     | 0.5rem  | HeroUI derives its component radii from it; do not use directly |
| `--radius-control` | `rounded-control` | 0.75rem | Buttons, inputs, chips, small interactive elements              |
| `--radius-card`    | `rounded-card`    | 1rem    | Cards and product tiles                                         |
| `--radius-surface` | `rounded-surface` | 1.5rem  | Large surfaces: popovers, modals, drawers, hero panels          |

**Small tiles:** a non-interactive icon tile or number badge up to 2.5rem (`size-7`, `size-8`, `size-9`, a `type-label` badge) uses `rounded-control`. At that size `rounded-card` would read as a circle; the control radius keeps the tile's corners in the same family as the controls around it. Larger non-interactive tiles use `rounded-card`.

`@layer components` maps HeroUI `.button` to `--radius-control` and `.card` to `--radius-card`. `--field-radius` (0.75rem) stays HeroUI's field radius and equals the control role. `rounded-full` remains allowed for circular avatars, dots and pills.

## Elevation

| Token              | Class            | Source                                                            | Role                                                                |
| ------------------ | ---------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------- |
| `--shadow-surface` | `shadow-surface` | HeroUI 3.2.8 (`var(--surface-shadow)`, `themes/shared/theme.css`) | Resting cards on the canvas                                         |
| `--shadow-overlay` | `shadow-overlay` | HeroUI 3.2.8 (`var(--overlay-shadow)`, `themes/shared/theme.css`) | Floating content: popovers, menus, modals, drawers                  |
| `--shadow-raised`  | `shadow-raised`  | `globals.css`: `0 12px 40px rgb(20 28 105 / 0.1)`                 | A lifted element: hover lift of a product tile, sticky purchase bar |

Do not redeclare `--shadow-surface`, `--shadow-overlay` or `--background-secondary`; HeroUI already defines them, and a copy would drift.

## Layers

Layers are `@utility` classes, not theme variables. Never declare `--z-index-*`: HeroUI owns `--z-index-toast` (100001) for its own toasts.

| Class          | `z-index` | Role                                             |
| -------------- | --------- | ------------------------------------------------ |
| `z-header`     | 30        | Site header                                      |
| `z-sticky-bar` | 40        | Sticky bars: mobile purchase bar, sticky filters |
| `z-drawer`     | 50        | Drawers and side sheets                          |
| `z-toast`      | 70        | Local toasts and notices above a modal           |

`z-0` and `z-10` stay allowed for local stacking inside one component. HeroUI modals and popovers stack themselves; there is no local modal layer.

## Controls and the 44 px touch rule

| Token                  | Classes                           | Value                                     | Role                                                               |
| ---------------------- | --------------------------------- | ----------------------------------------- | ------------------------------------------------------------------ |
| `--spacing-control-sm` | `h-control-sm`, `size-control-sm` | 2.25rem; 2.75rem when `(pointer: coarse)` | Compact control on a fine pointer (icon button, small chip action) |
| `--spacing-control`    | `h-control`, `size-control`       | 2.75rem                                   | Default control height                                             |
| `--spacing-control-lg` | `min-h-control-lg`, `size-control-lg` | 3.25rem                               | Primary call to action on a purchase, checkout or result surface   |

Every interactive target is at least 44 × 44 px (2.75rem) on a touch device. Use the control tokens for height and size; `control-sm` grows to 2.75rem on a coarse pointer by itself. When the visible element must stay smaller (an inline icon), extend its hit area with padding or a pseudo-element to 44 px; do not shrink the hit area below it. For a button drawn as inline text or a bare icon, use `TextButton` (`shared/ui/text-button.comp.tsx`): its `hit-area` utility keeps the visible box on the content and adds a `::after` layer that grows the target to 44 px on a coarse pointer. Do not reset a HeroUI `Button` with `h-auto px-0` or `min-w-0` by hand. An icon-only `TextButton` must carry an `aria-label`. Keep at least (44 px − visible size) / 2 of free space around a `TextButton` so neighbouring hit areas do not overlap.

## Motion

| Token             | Class           | Value                        | Role                                                     |
| ----------------- | --------------- | ---------------------------- | -------------------------------------------------------- |
| `--duration-fast` | `duration-fast` | 120ms                        | Hover, press, colour changes                             |
| `--duration-base` | `duration-base` | 200ms                        | Opening and closing small elements: popovers, accordions |
| `--duration-slow` | `duration-slow` | 320ms                        | Large movements: drawers, modals, page bands             |
| `--ease-standard` | `ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Default easing for every transition                      |

The `--duration-*` variables on `:root` are the one source: the `duration-*` utilities read them, and CSS uses them directly (`transition: border-color var(--duration-fast) var(--ease-standard)`). Do not use Tailwind's built-in `ease-in`, `ease-out` or `ease-in-out`, a literal duration or `ease`. Never write `transition-all`: name what animates with `transition-colors`, `transition-opacity`, `transition-shadow`, `transition-transform`, Tailwind's `transition` (colours, opacity, shadow, transform and filter together), or `transition-[<property>]` for a property outside that set (width, grid rows). The global `prefers-reduced-motion: reduce` rule in `globals.css` covers the animations declared there (`--animate-<name>`). Any other `animate-*` class needs the `motion-safe:` variant.

## RTL

The storefront is RTL-only. Use logical properties only: `ps-*`, `pe-*`, `ms-*`, `me-*`, `inset-s-*`, `inset-e-*`, `text-start`, `text-end`, `border-s`, `border-e`, `rounded-s-*`, `rounded-e-*`, and in CSS `padding-inline-start`, `margin-inline-end`, `inset-inline-start`. Never write `pl-`, `pr-`, `ml-`, `mr-`, `left-`, `right-`, `text-left`, `text-right`, `border-l`, `border-r`, `rounded-l-*`, `rounded-r-*`, or the CSS properties `padding-left`, `margin-right`, `left`, `right`.

When converting existing physical classes, keep the rendering unchanged: in RTL the physical left is the logical end. Outside a `dir="ltr"` subtree, `left`→`inset-e`, `right`→`inset-s`, `pl`→`pe`, `pr`→`ps`, `ml`→`me`, `mr`→`ms`, `text-left`→`text-end`, `text-right`→`text-start`, `border-l`→`border-e`, `border-r`→`border-s`, and the same for `rounded-*`. Inside a `dir="ltr"` subtree (mobile numbers, card numbers, code) use the literal mapping (`pl`→`ps`). Use `inset-s-*` and `inset-e-*`, not `start-*` and `end-*`. Physical gradients (`bg-gradient-to-r`) are not scanned.

To show an LTR value inside RTL text, use `Ltr` (`shared/ui/ltr.comp.tsx`: a `<span dir="ltr">` with the `ltr-isolate` utility) for a mobile number, and `CodeText` (`shared/ui/code-text.comp.tsx`: `Ltr` with tabular digits) for a SKU, an order number, a tracking code or a discount code. Inputs keep their own `dir="ltr"` attribute; `Ltr` is for display only. `Ltr` and `CodeText` show canonical Latin digits on purpose; every other number goes through `formatNumber` for Persian digits.

## Icons

Use one icon set: `@solar-icons/react-perf`, Linear style only, imported per category (`@solar-icons/react-perf/category/<category>/Linear`) and renamed with an `Icon` suffix:

```tsx
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
```

Do not add another icon library, another Solar style (Bold, Outline, Broken), or a text glyph used as an icon (`✓ ← → ✕ ×`). A decorative icon gets `aria-hidden`; an icon-only control gets an accessible name.

## Images

- One preloaded image per page: the largest image above the fold (the LCP candidate) gets `preload` on `next/image`. No other image on that page is preloaded.
- Every `fill` image has a `sizes` attribute that matches its rendered width at each breakpoint (for example `sizes="(width >= 48rem) 33vw, 100vw"`). A `fill` image without `sizes` downloads the full-width variant.
- A decorative image has `alt=""`; a product or content image has a Persian `alt` that describes it.

## Shared primitives

Use these components before building the same thing by hand. Paths are relative to `apps/web/src`.

| Component         | Use it for                                                                                                         | File                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| `PageHeader`      | The page `h1` with an optional eyebrow, description and actions; `size="display"` for a landing hero               | `shared/ui/page-header.comp.tsx`            |
| `SectionHeader`   | A section `h2` inside a page, with an optional eyebrow, description and actions                                    | `shared/ui/section-header.comp.tsx`         |
| `Breadcrumbs`     | The trail of `next/link` anchors above a page header                                                               | `shared/ui/breadcrumbs.comp.tsx`            |
| `EmptyState`      | A list or page with nothing to show: title, description, decorative icon and one action                            | `shared/ui/empty-state.comp.tsx`            |
| `Pagination`      | Page links for a URL-paged list, or page buttons for a state-paged list                                            | `shared/ui/pagination.comp.tsx`             |
| `LinkButton`      | A navigation link styled as a button: one anchor, never a button inside a link                                     | `shared/ui/link-button.comp.tsx`            |
| `QuantityStepper` | Increase, decrease or remove a quantity within its minimum and maximum                                             | `shared/ui/quantity-stepper.comp.client.tsx`       |
| `StatusMessage`   | Inline feedback; the caller passes the `tone`, and `StatusMessageState` (`{ text, tone }`) holds the pair in state | `shared/ui/status-message.comp.tsx`         |
| `FormField`       | A labelled text field with hint, error and required mark; put `FormInput` or `FormTextArea` inside it               | `shared/ui/form-controls.comp.client.tsx`          |
| `OrderStatusChip` | The label and colour of an order status                                                                            | `modules/orders/status-chip.comp.tsx` |

## Forbidden patterns and the allowed replacement

`scripts/check-design-tokens.mjs` scans `apps/web/src` (except `*.test.ts` and `*.test.tsx`) for these patterns. Variant prefixes (`md:`, `hover:`, `data-[…]:`, `aria-[…]:`) are removed before the test.

| Rule                 | Forbidden                                                                                                                                                                                                                                                      | Allowed replacement                                                                                                                                                                                                       |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `arbitrary-size`     | An arbitrary value for size, space, radius or position: `text-[11px]`, `leading-[…]`, `w-[…]`, `h-[…]`, `min-*`/`max-*`, `size-[…]`, `p*-[…]`, `m*-[…]`, `gap-[…]`, `space-*-[…]`, `rounded-[…]`, `inset-[…]`, `top-[…]`, `bottom-[…]`, `start-[…]`, `end-[…]` | A `type-*` utility, a space token (`py-section`, `gap-block`, `px-inline`), a control token (`h-control`, `size-control-sm`), a radius role (`rounded-control`, `rounded-card`, `rounded-surface`), or the Tailwind scale |
| `arbitrary-shadow`   | `shadow-[…]`                                                                                                                                                                                                                                                   | `shadow-surface`, `shadow-overlay`, `shadow-raised`                                                                                                                                                                       |
| `layer`              | Any numeric `z-<n>` other than `z-0` and `z-10` (`z-20`, `z-50`), and `z-[…]`                                                                                                                                                                                  | `z-header`, `z-sticky-bar`, `z-drawer`, `z-toast`; `z-0` and `z-10` for local stacking                                                                                                                         |
| `text-opacity`       | A text colour with opacity: `text-foreground/60`                                                                                                                                                                                                               | `text-muted` for secondary text, or a soft-foreground role. Background opacity (`bg-foreground/5`) is allowed                                                                                                             |
| `font-weight`        | `font-black`, `font-bold`, `font-medium`, `font-light`, `font-thin`                                                                                                                                                                                            | `font-normal`, `font-semibold`, `font-extrabold`, or the weight of the `type-*` step                                                                                                                                      |
| `physical-direction` | `pl-`, `pr-`, `ml-`, `mr-`, `left-`, `right-`, `text-left`, `text-right`, `border-l`/`r`, `rounded-l`/`r`/`tl`/`tr`/`bl`/`br`; in CSS `padding-left`/`right`, `margin-left`/`right`, `left:`, `right:`                                                         | The logical equivalent (see [RTL](#rtl))                                                                                                                                                                                  |
| `native-control`     | `<button`, `<input`, `<select`, `<textarea` outside `src/shared/ui/`                                                                                                                                                                                           | HeroUI `Button`, `TextField`/`Input`, `Select`, `TextArea`, or a primitive in `src/shared/ui/`                                                                                                                            |
| `raw-icon`           | `✓ ← → ✕ ×` as JSX text                                                                                                                                                                                                                                        | A Solar Linear icon (see [Icons](#icons))                                                                                                                                                                                 |
| `motion-guard`       | `animate-*` without `motion-safe:`, unless the name is declared as `--animate-<name>` in `globals.css` (built-in `animate-pulse` and `animate-spin` are flagged)                                                                                               | `motion-safe:animate-*`, or declare the animation in `globals.css`, where the reduced-motion rule covers it                                                                                                               |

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
- The goal is an empty allowlist. Each sweep of a module removes that module's entries.
