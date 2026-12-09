# Account Gate Modal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the jumps to `/auth` from account-only actions with a modal that invites, signs in
inline, then runs the action.

**Architecture:**
- **`shared/lib`:**
  - owns the gate contract: the reason union, the context and `useAccountGate()`;
  - `shared/ui` (the card heart) can use it;
  - with no provider mounted, the hook falls back to `loginRedirect`.
- **`modules/auth`:** owns the provider and the dialog, which reuses `InlineSignIn`.
- **`StorefrontProviders`:** mounts the provider once.

**Tech Stack:** Next.js 16, HeroUI v3 `Modal`, ts-pattern, Bun tests (`node:test` + `renderToStaticMarkup`).

**Spec:** `docs/superpowers/specs/2026-12-09-account-gate-modal-design.md`

## Global Constraints

- **Copy, verbatim from the spec:**
  - time line: «کمتر از یک دقیقه، فقط با شماره موبایل»;
  - primary button: «ادامه با شماره موبایل»;
  - fallback link: «ورود با رمز عبور»;
  - step-2 title: «ورود یا ثبت‌نام».
- **Reasons:** `"wishlist" | "checkout" | "review"`, matched with `.exhaustive()`.
- **Dismissal:** dismissing runs nothing; `onSignedIn` runs only after `InlineSignIn` reports success.
- **Style:**
  - flat;
  - accent used only on the icon disc and the primary button;
  - no `dark:` styles;
  - logical properties;
  - the design-token check stays at its 3 pre-existing violations.

## Review Focus

1. **Visitor opens the gate, then closes it:** reopening for another reason shows step 1 with the
   new copy, not a half-done sign-in. Pinned in Task 2: the dialog resets its step whenever it
   opens.
2. **Signed-in visitor gets a stale `signed-out` answer:** the gate opens and sign-in works. No loop.
3. **Password fallback link:** carries the current path and query as the return URL.
   Test in Task 1: `accountGateFallbackHref("/shop?tag=a")` equals `loginRedirect("/shop?tag=a")`.
4. **The cart drawer is closed before the gate opens:** two overlays are never stacked.
5. **The review gate opens the form after sign-in and submits nothing.**

---

### Task 1: Gate contract in `shared/lib`

**Files:**
- Create: `apps/web/src/shared/lib/account-gate.hook.client.ts`
- Create: `apps/web/src/shared/lib/account-gate.hook.client.test.ts`
- Modify: `apps/web/src/shared/lib/client.ts` (export)

**Interfaces:**
- **Produces:**
  - `type AccountGateReason = "checkout" | "review" | "wishlist"`;
  - `type AccountGateRequest = { reason: AccountGateReason; onSignedIn: () => void }`;
  - `AccountGateContext: React.Context<((request: AccountGateRequest) => void) | null>`;
  - `useAccountGate(): (request: AccountGateRequest) => void`, which falls back to
    `window.location.assign(loginRedirect(path + search))` without a provider;
  - `accountGateFallbackHref(returnTo: string): string`.

- [ ] **Step 1:** Write a test asserting that `accountGateFallbackHref("/shop?tag=a")` equals
  `loginRedirect("/shop?tag=a")`.
- [ ] **Step 2:** Implement.
- [ ] **Step 3:** Run `bun test src/shared/lib/account-gate`. Expected: PASS.

### Task 2: Reasons, dialog and provider in `modules/auth`

**Files:**
- Create: `apps/web/src/modules/auth/_account-gate-reasons.util.tsx`, with
  `accountGateCopy(reason): { title: string; body: string; icon: ReactNode }` using the spec's
  exact copy.
- Create: `apps/web/src/modules/auth/_account-gate-dialog.comp.client.tsx`:
  - props: `{ reason: AccountGateReason | null; isOpen: boolean; onOpenChange(open: boolean): void; onSignedIn(): void }`;
  - its local step is `"invite" | "sign-in"`, and it resets to `"invite"` whenever `isOpen`
    becomes true.
- Create: `apps/web/src/modules/auth/account-gate.provider.client.tsx`:
  - `AccountGateProvider({ children })` holds `{ request, isOpen }`;
  - on success it closes first, then calls `request.onSignedIn()`.
- Create: `apps/web/src/modules/auth/_account-gate-dialog.comp.client.test.tsx`.
- Modify: `apps/web/src/modules/auth/client.ts` (export the provider).
- Modify: `apps/web/src/modules/site-chrome/storefront.provider.client.tsx` (mount it inside
  `CartProvider`).

- [ ] **Step 1:** Write the tests:
  - `accountGateCopy` returns a non-empty title and body for each of the 3 reasons;
  - an `AccountGateInvite` render (the step-1 body, exported for test) contains
    «کمتر از یک دقیقه» and «ادامه با شماره موبایل».
- [ ] **Step 2:** Implement:
  - HeroUI `Modal` with `placement="auto"` and `size="sm"`, as in the address dialog;
  - step 2 shows `InlineSignIn` and a back button.
- [ ] **Step 3:** Run `bun test src/modules/auth src/modules/site-chrome`. Expected: PASS.

### Task 3: Call sites

**Files:**
- Modify: `shared/ui/_card-wishlist.comp.client.tsx`. On `signed-out`, call
  `gate({ reason: "wishlist", onSignedIn: () => void press() })`.
- Modify: `modules/catalog/_product-actions.comp.client.tsx`. Same change, with
  `onSignedIn: () => void toggleWishlist()`.
- Modify: `modules/carts/drawer.comp.client.tsx`. For a guest, close the drawer, then call
  `gate({ reason: "checkout", onSignedIn: () => router.push("/checkout") })`.
- Modify: `modules/carts/cart.page.client.tsx`:
  - a guest's checkout control calls the same gate;
  - a signed-in visitor keeps the link.
- Modify: `modules/reviews/product-reviews.comp.client.tsx`. `openForm` checks
  `fetchCurrentUser()`; on rejection it calls `gate({ reason: "review", onSignedIn: openForm })`.
- Modify: `modules/reviews/_form-dialog.comp.client.tsx`. Remove the `/auth` link sentence; keep
  «تنها خریداران کالا مجاز به ثبت نظر معتبر هستند.».

- [ ] **Step 1:** Make the edits.
- [ ] **Step 2:** Confirm `rg "loginRedirect" src/shared/ui src/modules/catalog src/modules/carts`
  returns nothing.

### Task 4: Verify

- [ ] **Step 1:** Run in `apps/web`:
  - `bun test`;
  - `pnpm exec tsc --noEmit`, which may show only the pre-existing errors;
  - eslint on the changed files;
  - `node scripts/check-design-tokens.mjs`.
- [ ] **Step 2:** In the browser, as a guest:
  1. Press a card heart. The modal opens at step 1.
  2. Press «ادامه». Step 2 shows.
  3. Screenshot both steps at 1440 and 375.
