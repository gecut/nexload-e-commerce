# Custom-order app shell on phones — design

Date: 2026-12-13. Status: awaiting owner approval.

## Intent

On a phone, `/custom-order` should feel like an app: the page itself never scrolls, the top
and the bottom stay put, only the step content changes. The desktop layout (two columns, the
estimator aside) stays exactly as it is.

## Goals

- Below `lg` (64rem) the wizard fills the screen: a fixed top area, a middle area that scrolls on
  its own when a step is taller than the screen, and the existing price bar at the bottom.
- The phone's Back button moves one step back instead of leaving the page.
- One «ادامه» on a phone (today the step's own button row and the bottom bar both show one).

## Non-goals

- Splitting long steps into sub-screens (option «ب»). Owner chose «الف» on 2026-12-13; it may come later.
- Any change at `lg` and up.
- Changing the steps' content, validation or pricing.

## Anti-goals

- The body scrolling or rubber-banding behind the shell.
- A layout jump on load (normal page first, shell after hydration).
- Content hidden behind the bottom bar or the iPhone home indicator.

## Measured (375×812, 2026-12-13)

Space left for step content inside the shell: ~640px. Steps: «کلاه» 823px after a model is
picked, «رنگ و سایز» 966px with 2 colours × 2 sizes (grows with each colour), «طرح» and
«پرداخت» also taller. So the middle area scrolls internally on every step; that is accepted.

## Approaches

- **الف — shell only (chosen).** Fixed shell, step content unchanged, middle area scrolls inside.
  Least change and risk; the content still scrolls.
- **ب — shell plus sub-screens.** Each long step split in two short screens. Closer to zero
  scroll, more taps and changes to `_wizard-flow.util` and per-screen validation. Deferred.
- Horizontal swipe between steps (`scroll-snap`): rejected; it fights «ادامه» validation and the
  matrix's own horizontal gestures.

## Design

1. **Shell marker in the route, not the client.** `wizard-route.page.server.tsx` wraps its content
   in an element with `data-app-shell`, below `lg`: `fixed inset-0 flex flex-col bg-background`
   (static from `lg`). Because it is in the server render, the skeleton, the empty states and the
   wizard all render inside it from the first paint: no jump.
2. **Site chrome hidden in the shell.** `globals.css`, below `lg` only, under
   `body:has([data-app-shell])`: hide the top banner, the site header, the footer and the contact
   FAB; `html` and `body` get `overflow: hidden` and `overscroll-behavior: none`.
3. **Top bar (route, server).** Replaces the PageHeader on a phone (PageHeader becomes `lg` only):
   one compact row with the title «سفارش اختصاصی کلاه» as the phone's `h1` and an exit link to `/`
   (close icon, `aria-label="خروج از سفارش اختصاصی"`, 44px target). Safe-area top padding.
4. **Wizard (client) below `lg`:** root `flex min-h-0 flex-1 flex-col`; the step list stays at the
   top (not scrolling); a back arrow in that area does «مرحله قبل» (hidden on the first step);
   the step body is the scroll area (`min-h-0 flex-1 overflow-y-auto overscroll-contain`), reset to
   the top on each step change; the step's own button row is hidden below `lg`.
   From `lg` the current grid, aside and button row are unchanged.
5. **Bottom bar.** `CustomOrderMobileBar` stops being `fixed`: it is the shell's last row
   (`shrink-0`), keeps its safe-area padding, the estimate sheet and the primary button. It no longer
   needs the footer reserve.
6. **Back button.** Moving forward pushes a history entry carrying the stage; `popstate` with a
   stored stage goes to that stage (direction "back"). At every width.
7. **Keyboard.** The route's `viewport` sets `interactiveWidget: "resizes-content"` so Android
   Chrome shrinks the shell above the keyboard; focus reveals (`revealWizardTarget`) scroll inside
   the middle area.
8. **Browser colour.** With the banner hidden, `useBrowserThemeColor` already falls back to white;
   verify only.

## Left to the builder

Exact class names and icons (Solar, Linear), whether the back arrow lives in the step-list row or
the top bar, how the scroll area resets (ref + `scrollTop = 0` is fine), tests for the history
behaviour and the hidden button row, the skeleton's phone shape.
