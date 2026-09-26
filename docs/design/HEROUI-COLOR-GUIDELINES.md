# HeroUI Color and Variant Guidelines for KolahatBox Web

This document governs color decisions in `apps/web`. It applies to the Persian RTL storefront and HeroUI React v3.1.0. HeroUI's official API and token behavior are described in its [Theming](https://heroui.com/en/docs/react/getting-started/theming), [Colors](https://heroui.com/en/docs/react/getting-started/colors), [Button](https://heroui.com/en/docs/react/components/button), and [Chip](https://heroui.com/en/docs/react/components/chip) guides. The usage rules below are KolahatBox decisions, not additional HeroUI APIs.

## Brand and theme contract

- Web has one light theme. Set `class="light"`, `data-theme="light"`, and `color-scheme: light` at the document root. Do not add a dark switch, system-theme listener, or a second page-level palette.
- Keep `--accent: oklch(55% 0.22 264)`, `--accent-foreground: oklch(99.11% 0 0)`, and `--focus: oklch(55% 0.22 264)` unchanged. Keep the browser and manifest `theme_color` at `#191f67`. These are existing brand decisions with different roles.
- Use the cool-neutral palette for the canvas, content surfaces, controls, and separators. The palette lives in `apps/web/src/styles/globals.css`; the table below documents intent, not a second token source.
- Product colors in the custom-order demo are selectable merchandise data. Do not replace them with theme tokens.

| HeroUI variable | Value | Role |
| --- | --- | --- |
| `--background` | `#f7f9fc` | Storefront canvas |
| `--surface`, `--overlay` | `#ffffff` | Cards and floating content |
| `--surface-secondary` | `#f0f3f8` | Product image wells and inset areas |
| `--surface-tertiary`, `--default` | `#e9edf4` | Deeper inset area and neutral controls |
| `--foreground` | `#202638` | Primary text |
| `--muted`, `--field-placeholder` | `#596477` | Secondary text and input hints |
| `--border` | `#dce3ec` | Decorative surface boundaries |
| `--field-border` | `#7e8999` | Input and outlined-control boundaries |
| `--separator` | `#e7ecf2` | Low-emphasis dividers |

The filled status colors retain the HeroUI hue roles, except `--danger` is `#c8292e` so white text on a destructive button reaches 4.5:1. The readable soft text roles `--success-soft-foreground: #246f4c` and `--warning-soft-foreground: #795525` are deliberate overrides: the default calculated values failed or nearly failed on the light inset surfaces.

HeroUI maps these variables to Tailwind classes such as `bg-background`, `bg-surface`, `text-foreground`, and `text-muted`. The package also derives hover and soft colors from the semantic bases. Keep local overrides in `@layer base` after the HeroUI import so their cascade order is explicit. Do not create a parallel raw-color palette in components. `text-muted-foreground` is not a mapped HeroUI v3 utility in this project; use `text-muted`.

## Choose a Button variant by action intent

HeroUI's `secondary` is a component variant backed by neutral `--default`; it is not a second brand hue. Its foreground has an accent tint. Use at most one primary action in a local action group, and make destructive intent explicit.

| Variant | Use in this storefront | Avoid |
| --- | --- | --- |
| `primary` | Purchase, pay, apply filters, submit an authentication or address form | Repeating it for every adjacent option |
| `secondary` | Alternative action such as continue shopping, edit a selection, or sign out | Destructive action or a second primary CTA |
| `tertiary` | Cancel, dismiss, clear, or a low-priority companion to a primary action | The only visible route to a key task |
| `ghost` | Compact navigation and low-emphasis icon actions | A critical action that needs a visible hit area or boundary |
| `outline` | Neutral control whose boundary must remain visible, such as pagination | Using the border to imply an error |
| `danger` | Delete, cancel an order, or confirm a destructive dialog | Ordinary validation errors or harmless removal of a filter |

```tsx
<Button onPress={submitOrder} variant="primary">ثبت سفارش</Button>
<Button onPress={closeDialog} variant="tertiary">انصراف</Button>
<Button onPress={confirmCancellation} variant="danger">لغو سفارش</Button>
```

Use HeroUI `Button` and its `onPress` event for interactive actions. Where a navigation link is styled with HeroUI's `buttonVariants`, keep the same hierarchy. Do not override a semantic variant with a conflicting raw background or foreground utility. The installed v3.1.0 Button API supports `primary`, `secondary`, `tertiary`, `outline`, `ghost`, and `danger`; verify any additional variant against the installed component types before use.

## Choose Chip color by meaning

Chip `color` conveys category or status; Chip `variant` controls visual strength. Use `soft` for routine status and selected-filter labels, `primary` only when a filled status needs strong emphasis, and neutral `default` for informational labels. Keep the label text visible; color alone must never identify an order or validation state.

| Meaning | Recommended Chip |
| --- | --- |
| Applied catalog filter or selected product facet | `color="accent" variant="soft"` |
| Neutral metadata, including an informational product badge | `color="default" variant="soft"` or `variant="secondary"` |
| Confirmed or completed state | `color="success" variant="soft"` |
| Pending action or caution | `color="warning" variant="soft"` |
| Failed, cancelled, or critical state | `color="danger" variant="soft"` |

The existing `StatusChip` in `apps/web/src/modules/profile/_account-ui.tsx` is the reference for order-state labels. Product-option swatches and merchandise colors are not status Chips.

```tsx
<Chip color="accent" variant="soft"><Chip.Label>فیلتر انتخاب‌شده</Chip.Label></Chip>
<Chip color="default" variant="soft"><Chip.Label>اطلاعات محصول</Chip.Label></Chip>
<Chip color="success" variant="soft"><Chip.Label>پرداخت‌شده</Chip.Label></Chip>
```

## Surfaces, forms, focus, and feedback

- Use `background` for the page, `surface` for ordinary cards, `surface-secondary` for content wells, and `overlay` for floating dialogs and menus. Use `*-foreground` with a filled semantic background. Do not use a translucent tint to replace an essential boundary.
- Use `default` for neutral controls. Reserve `accent` for the main action, selected state, meaningful link, and keyboard focus. A neutral page does not need blue on every heading or card.
- Decorative card borders may be subtle. Input and outlined-button borders use `--field-border` so the control boundary stays visible against white and cool-neutral surfaces.
- Prefer HeroUI `TextField` with visible `Label`, `Input` or `InputGroup`, and `FieldError`. Both HeroUI fields and the local `.field` use the same `--field-border` and `--field-radius`. Keep helper/error text adjacent to its field.
- `Input` and `InputGroup` support `primary` and `secondary` in the installed version. Use `primary` for a white field on an inset background; use `secondary` for a tinted field within a white card, as in the authentication form. Keep one field treatment within each form. Do not use Button variants to describe form fields.
- Preserve a visible focus indicator. HeroUI state selectors and the global `:focus-visible` rule use `--focus`. Do not remove the ring to achieve a cleaner appearance.
- Use `Alert status="success" | "warning" | "danger"` for the corresponding feedback. Use text plus color. A plain text warning or success message should use the readable soft-foreground role rather than the bright filled-background color if contrast on white is insufficient.
- Keep HeroUI's calculated `*-hover`, `*-soft`, and `*-soft-foreground` tokens unless a measured contrast failure calls for changing a semantic base or a local foreground role. Do not enable `data-vibrant-palette` without a contrast audit.
- Text must reach WCAG AA 4.5:1 against its actual background; control boundaries and focus indicators must reach 3:1. Check normal, hover, focus, disabled, error, and loading states at supported mobile and desktop widths. Opacity utilities can lower effective contrast even when the base token passes.

## Before adding or changing a color

1. Identify the meaning: brand action, neutral hierarchy, status, or actual merchandise color.
2. Reuse the matching HeroUI token and component variant. Add a local exception only when the meaning is genuinely unique.
3. Inspect the rendered element's computed foreground and background, including opacity and its parent surface.
4. Check contrast and RTL/mobile appearance. Keep approved product imagery, data, routes, and action behavior intact.
