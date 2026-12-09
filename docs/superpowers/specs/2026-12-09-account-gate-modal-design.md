# Account gate modal — design

Date: 2026-12-09. Owner request; owner picked approach B.

## Intent

A signed-out visitor who presses an account-only action (like, checkout, write a review) is
thrown to `/auth` today and loses their place. Instead, a clean modal explains that this action
needs an account, says why for this action, says it takes under a minute, and lets them sign in
right there. Once signed in, the action they wanted completes by itself.

- **Goal:** no surprise page jump; the visitor understands why an account is needed, and the
  action finishes after sign-in.
- **Non-goals:**
  - no new auth method;
  - no change to the `/auth` page or the API;
  - no gate for flows that already have their own inline sign-in (custom orders).
- **Anti-goals:**
  - a modal that nags: no auto-open on page load, no timers;
  - a false time promise: SMS sign-in takes about 30 seconds, so the copy says «کمتر از یک دقیقه».

## Approaches

- **A. Invite, then the auth page:** the modal explains and links to `/auth`, which returns here
  afterwards. The action must be repeated by hand.
- **B. Invite, then sign in inside the modal (picked):** step 1 is the invitation; «ادامه» swaps
  in the existing `InlineSignIn` (phone, SMS code, name, guest-cart merge, `router.refresh()`).
  On success the modal closes and the pending action runs.
  - Costs about 30–40% more than A.
  - Reuses the tested inline flow.
  - Password sign-in is not inline, so a «ورود با رمز عبور» link falls back to `/auth` with the
    return URL, which is approach A.

## Design

### Pieces

- **`AccountGateProvider`** (client, mounted once in the storefront layout): owns one modal.
- **`useAccountGate()`**: returns `requireAccount({ reason, onSignedIn })`.
  - It opens the modal with a reason key.
  - `onSignedIn` runs after a successful inline sign-in.
  - The caller decides when to call it: on a `signed-out` result from the API, or up front when
    the page already knows the visitor is a guest.
- **Reason catalogue:** a typed union, matched exhaustively with ts-pattern. Each reason gives an
  icon, a title and one line of why:
  - `wishlist`: «علاقه‌مندی‌ها را نگه می‌داریم» — «تا فهرست علاقه‌مندی‌هایتان روی همهٔ دستگاه‌ها بماند و از تخفیف‌هایشان باخبر شوید.»
  - `checkout`: «برای ثبت سفارش وارد شوید» — «تا سفارش، نشانی و پیگیری ارسال در حساب شما ثبت شود.»
  - `review`: «نظرتان را با نام خودتان ثبت کنید» — «نظر فقط از خریداران واقعی پذیرفته می‌شود تا برای بقیه قابل اعتماد باشد.»

### Modal, step 1: invitation

```
┌──────────────────────────────┐
│ (icon disc, accent)       ✕  │
│ Title for this reason        │
│ One line: why it's needed    │
│ ⏱ کمتر از یک دقیقه، فقط با شماره موبایل │
│ [ ادامه با شماره موبایل ]    │  primary, full width
│ ورود با رمز عبور             │  text link → /auth?return=…
└──────────────────────────────┘
```

### Modal, step 2: sign-in

- Same modal, with a short title «ورود یا ثبت‌نام».
- `InlineSignIn` sits in the body.
- A back control returns to step 1.
- When sign-in succeeds, the modal closes, then `onSignedIn()` runs.

### Style

- HeroUI `Modal`, flat.
- Brand accent only for the icon disc and the primary button.
- Bottom sheet below `sm`, centred dialog above it, following the existing dialogs.
- Dismissing the modal (✕, Escape, outside press) cancels the action; nothing runs.

### Call sites

- **`shared/ui/_card-wishlist.comp.client.tsx`:**
  - `signed-out` → `requireAccount({ reason: "wishlist", onSignedIn: () => toggle() })`.
  - `shared/ui` must not import from modules, so the gate hook lives in `shared/lib` and the modal
    content is injected by the provider. Builder's call on the exact split, within `nexload-way`.
- **`modules/catalog/_product-actions.comp.client.tsx`:** same as the card heart; the success
  message shows after the retried toggle.
- **`modules/carts/drawer.comp.client.tsx` and `cart.page.client.tsx`:** a guest's checkout press →
  `requireAccount({ reason: "checkout", onSignedIn: () => router.push("/checkout") })`. The cart
  page's checkout link becomes a press handler for guests only.
- **`modules/reviews`:** a guest pressing «ثبت نظر» gets the gate first. After sign-in, the review
  form opens; nothing is submitted for them. The inline `/auth` link in the form is removed.

## Constraints

- RTL, Persian copy, white page, no dark styles.
- Flat forms rule (card, no lines).
- `proxy.ts` server redirects for protected routes stay as they are.
- `loginRedirect` stays for server code and the password fallback.

## Left to the builder

- Exact spacing, the icon choice per reason, and the open/close motion (use the existing dialog
  motion, reviewed with `review-animations`).
- Tests:
  - the reason catalogue is exhaustive;
  - `onSignedIn` runs only after success;
  - a dismissal runs nothing.
- Verify in the browser at 1440 and 375.

## Follow-up (2026-12-09): more call sites and client session state

### Gated call sites added

- The product page checkout links: «تکمیل خرید» and the mobile bar's «تسویه».
  - Both use `CheckoutLink` in `modules/carts`.
- The footer member links (`/profile/...`) use `AccountLink` in `site-chrome`.
  - The wish-list link uses the `wishlist` reason.
  - The other links use the new `account` reason.
- The header «ورود» button and the auth page stay as they are: they are the sign-in itself.

### Client state on sign-in

The storefront layout stays mounted through an inline sign-in. The wishlist also keeps module state
across client navigation. So `announceSignedIn()` fires the `nexload:signed-in` event, from both the
inline completion and the full-page completion. Listeners:

- **Header account:** reads `auth.me` again, so the name replaces «ورود».
- **Cart:**
  - The server merged the guest cart into the member cart, so the line ids changed.
  - The listener drops the server copy and loads the merged cart, with no reset and no empty flash.
- **Wishlist:** loads the member's list, so the hearts show items wished on other devices.
- **Server components:** `router.refresh()`.

The wishlist retry after the gate uses `wish()`, which adds only. The API only toggles, so retrying
with a toggle would remove a product the member had already wished.

### Client state on sign-out

Sign-out works as before, through `nexload:signed-out`:

- the wishlist becomes unknown;
- the cart resets and loads the guest cart;
- the header account clears;
- `router.refresh()` runs, so protected routes redirect.

Two stores stay on purpose, because they hold no account data:

- recent searches in `localStorage`;
- the custom-order draft in `localStorage`.
