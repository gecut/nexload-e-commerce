# Storefront: features apart from the look

> **For agentic workers:** one plan file, phases as sections. The rules that stay after this work are in
> [STOREFRONT-FEATURES.md](../../architecture/STOREFRONT-FEATURES.md); this file says how the storefront got there.

**Goal:** an agent gives a shop a new look, from nothing if it must, without opening a file that decides behaviour.

**Why:** this repository is the template of every shop. The features of the shops are nearly the same; the look is made for
each one. A feature is built once, with its tests, and kept.

**Decision of the owner (2026-12-30):** option A, inside the present structure, with a file ending of its own for a feature.
Option B, a separate package, was not chosen: it adds a boundary and a build for one consumer.

**Not in this work:** the look itself, the texts, the API, the CMS, new features. A visitor must not notice this change.

---

## 1. State before the work

| Measure (`apps/web/src`, without tests) | Before |
| --- | --- |
| Files with JSX that call the API or catch its errors | 25 files, 3,482 lines |
| Files with JSX, classes and state or effects together | 46 files, 6,641 lines |
| Tests that run a press, a failed call or a second try of a page | 0; the tests of components read static markup |
| Rule that keeps look and behaviour apart | none |

Good examples stood already: `useCheckoutPanelState` with `CheckoutPanel`, `usePhoneChange` with `PhoneChangeForm`.

## 2. The line

The role in the file name says on which side a file stands:

| Side | Roles | A new look may |
| --- | --- | --- |
| Functionality | `.feature`, `.service`, `.adapter`, `.schema`, `.util`, `.constants`, `.types`, `.provider`, all of `shared/lib` | import it |
| Look | `.page`, `.layout`, `.skeleton`, `.comp`, `.hook`, `shared/ui`, CSS | rewrite or delete it |
| Wiring | `*.page.server`, `*.layout.server`: read, then render one page | keep it |

- `.feature.client.ts` is the door from the look to the functionality: one hook for one thing a visitor does.
- It is `.ts`, so it cannot hold JSX. It imports nothing of the look, no icon, no component library, not even a type.
- `.hook` is behaviour of the look only: focus, a shortcut, an open panel.
- `modules/<name>/features.ts` is the door of a module for the features of other modules.

ESLint enforces it (`apps/web/eslint.config.js`), and `apps/web/test/features.test.ts` asks a test of every feature.

## 3. Phases

### Phase 1: foundation

- [x] Role `feature` and door `features.ts` in `scripts/check-doctrine-names.mjs`.
- [x] The two import rules in `apps/web/eslint.config.js`.
- [x] `Notice` type in `shared/lib`; `submitWithFocus` in `shared/ui`.
- [x] `apps/web/test/run-feature.tsx`: runs a hook with a fake API; `happy-dom` as a dev dependency (it was in the lockfile).
- [x] The example that the others follow: `modules/orders/detail.feature.client.ts`, its test and its page.
- [x] `docs/architecture/STOREFRONT-FEATURES.md`, the rule in `AGENTS.md`, a pointer in `NEW-SHOP.md`.

### Phase 2: the modules

One owner per row; the rows share no file.

| Row | Modules | Features to take out |
| --- | --- | --- |
| 1 | account | overview and sign-out, name, addresses, address form, notifications, wishlist, security, phone, password |
| 2 | auth | code sign-in, password sign-in, password reset, name of a new customer, end of a sign-in, account gate |
| 3 | orders | list, refund destination, returns, return form, photos |
| 4 | carts, checkout | cart page, discount, way to the checkout, drawer, row errors, checkout panel, payment, purchase report |
| 5 | catalog, reviews, inquiries | listing, filter draft, purchase panel, heart, stock alert, reviews, review form, contact form, supplier form |
| 6 | search, site-chrome, contact-channels, landing, articles, content, `shared/ui` | search, account in the header, analytics, dismissals |

For each feature: move the code as it is, write its test against the hook, then cut the page down to the look. Behaviour,
texts, classes and markup stay as they are.

### Phase 3: review and proof

- [x] Two independent reviews: did behaviour change; does the line hold for a shop with a new look.
- [x] A trial: a second look of one page, written with only the doc and the features, then thrown away.
- [x] All checks, `build:ci`, all browser tests, and the weight of the pages against the budgets.

## 4. Risks

| Risk | Answer |
| --- | --- |
| A move changes behaviour without notice | Code moves unchanged; a test for each feature; two reviews; the browser tests |
| Focus after a refused form is lost | The look moves the focus: `submitWithFocus` commits the errors first, as before |
| Pages get heavier | No new runtime dependency; the budgets of `e2e/weight.e2e.ts` |
| The line fades with time | ESLint fails the build |

## 5. Result

| Measure (`apps/web/src`, without tests) | Before | After |
| --- | --- | --- |
| Files with JSX that call the API or catch its errors | 25 files, 3,482 lines | 0 of the look in the browser; two that connect stay: the server page of the cart and `overlay.provider` |
| Files with JSX, classes and state or effects together | 46 files, 6,641 lines | 24 files, 2,976 lines: open panels, focus, scrolling, motion |
| Tests that run a press, a failed call or a second try of a page | 0 | every public feature has a file of them |
| Rule that keeps look and behaviour apart | none | ESLint, `features.test.ts`, `check-doctrine-names` |

**Proof that nothing else changed.** The shop before and after the move was walked through in a real browser, as a guest and as a member, on a desktop and on a phone. In 191 states the HTML, the focus, the values of the fields, the calls and the picture were compared. No difference came from the move. Three independent reviews of behaviour found none either.

**The trial.** An agent wrote a new cart page and a new buying part of the product page with only the document and the features. It changed no functionality, and the tests of the features stayed green. It lost what only the old look knew, and that now comes from the features:

- the way from a product to the checkout, the money rows of the cart, the next quantity price, the price and stock of each model;
- the explanations of the stock request and other promises of the shop;
- the cleaning of codes and phone numbers from a Persian keyboard, and the checks of the contact, supplier, review and name forms.

**Checks on the final code.** All repository checks, `build:ci`, 3,474 tests (1,257 of them in `apps/web`) and the 47 browser tests with the weight budgets passed, here and in CI.

**What a visitor can notice.** The code of a password reset may be typed with a Persian keyboard; before, it was refused. The contact and supplier forms show an error at each wrong field and move the focus to the first one; before, some wrong fields ended in a message without a field. A password that no account can have is refused at its field without a call.

**Found on the way, left as it was during the move, and repaired after it** (each with a test of its feature):

- Checkout: from the press to pay, the address, the way of sending and the discount code stay as they are until the shop refuses the order, so no second order can be asked for. After the way back from the gateway the same order can be paid.
- Password reset: another code can be asked for and the number can be corrected.
- Sign-in: the wait before another code is 60 seconds, as in the CMS, and counts by the clock. The way to sign in stays during a request.
- Return of goods: after a conflict the form asks again for an item or a reason that is gone.
- Discount code: an emptied field takes the code off, in the cart and in the checkout, by one rule (`discount-step.util.ts`). The last request wins.
- Purchase panel: a message and a wait belong to their model.
- Header: the last sign-in or sign-out wins over a late answer, and a read that starts after it never joins an older one.

**A second round of repairs**, also with a test each where the behaviour stands in a feature:

- Payment: the order page and the checkout can pay again after the way back from the gateway, and an empty cart leads to the waiting order. The CMS refuses another choice for a cart that already became an order.
- Sign-in: too many wrong codes have their own message; an answer that comes after the visitor left the page moves nobody; no way back is offered once the visitor is a member.
- Errors: only a refused session counts as a guest. Addresses, wishlist, cart, reviews and lists keep what they show when a request fails, and say so.
- Listing: a press that changes nothing keeps the page of the results.
- Focus: a pressed button keeps it during a request, and a form gives it back after one.
- Skeletons of product, article, magazine, listing, cart and account are as high as what replaces them.
- Order: a refused cancellation is told inside the open question.

After this round 3,620 tests (1,402 of them in `apps/web`) and 53 browser tests stand.
