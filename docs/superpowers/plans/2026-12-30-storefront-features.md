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

ESLint enforces it (`apps/web/eslint.config.js`), and `apps/web/src/features.test.ts` asks a test of every feature.

## 3. Phases

### Phase 1: foundation

- [ ] Role `feature` and door `features.ts` in `scripts/check-doctrine-names.mjs`.
- [ ] The two import rules in `apps/web/eslint.config.js`.
- [ ] `Notice` type in `shared/lib`; `submitWithFocus` in `shared/ui`.
- [ ] `apps/web/test/run-feature.ts`: runs a hook with a fake API; `happy-dom` as a dev dependency (it was in the lockfile).
- [ ] The example that the others follow: `modules/orders/detail.feature.client.ts`, its test and its page.
- [ ] `docs/architecture/STOREFRONT-FEATURES.md`, the rule in `AGENTS.md`, a pointer in `NEW-SHOP.md`.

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

- [ ] Two independent reviews: did behaviour change; does the line hold for a shop with a new look.
- [ ] A trial: a second look of one page, written with only the doc and the features, then thrown away.
- [ ] All checks, `build:ci`, all browser tests, and the weight of the pages against the budgets.

## 4. Risks

| Risk | Answer |
| --- | --- |
| A move changes behaviour without notice | Code moves unchanged; a test for each feature; two reviews; the browser tests |
| Focus after a refused form is lost | The look moves the focus: `submitWithFocus` commits the errors first, as before |
| Pages get heavier | No new runtime dependency; the budgets of `e2e/weight.e2e.ts` |
| The line fades with time | ESLint fails the build |

## 5. Result

To be filled in at the end.
