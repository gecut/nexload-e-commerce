# Storefront performance

How the storefront gets fast and stays fast. This is the single source for rendering, caching, invalidation, prefetching and
measuring in `apps/web`; other documents point here. The Next.js facts hold for 16.5: read
`apps/web/node_modules/next/dist/docs/` before you rely on another version.

## The idea in five lines

1. Every page that is the same for everybody is **stored complete** on the web server. A visit costs a file read.
2. `next build` reaches no CMS. A **warm-up** in the running server fills the pages as soon as the CMS answers.
3. A save in the CMS sends **tags**. The storefront clears only what carries them and renews the changed pages itself.
4. What belongs to one visitor (cart, account) is loaded **by the browser**, and only when a cookie says that there is something.
5. A CMS that does not answer changes nothing: a stored page is replaced by a good page or not at all.

Limits that the owner settled: one web instance, no Redis and no `use cache: remote`; the CDN caches files only, never HTML or
RSC; the build works without a CMS.

## Routes

| Kind | Routes | How |
| --- | --- | --- |
| Stored | `/`, `/cooperation`, `/auth/*`, `/[slug]`, `/shop/[slug]`, `/shop/c/[slug]`, `/shop/page/[page]`, `/shop/c/[slug]/page/[page]`, `/blogs/[slug]`, `/blogs/page/[page]` | `export const ensureStatic = "navigation"` in the route file, plus `generateStaticParams` from `buildPlaceholder…Params` when the route has a parameter |
| Stored after the first visit | `/shop`, `/blogs`, `/about-us`, `/privacy`, `/returns`, `/terms` | `await skipInBuild()` before the first read of the CMS: there is no neutral form of this content |
| Frame stored, content per request | `/shop/results`, `/blogs/results`, `/contact`, `/cart`, `/checkout`, `/payment/result`, `/preview/home`, `/profile/*` with the receipt | The request-time read stands in a component under `<Suspense>`, or in the page below the boundary of its layout or `loading.tsx` |

`ensureStatic = "navigation"` makes a new address wait for its finished page. So a missing address is a real 404 and an outage a
real 500, and the page is stored from then on. The placeholder parameter (`__build__`) exists because Next.js stores pages of
their own address only for a route that names at least one; every reader answers `null` for it without a call.

The listings take **no query**. A filter, a search, a sort or a quantity leads to `/shop/results` (`catalogHref` in
`apps/web/src/modules/catalog/_state.util.ts` decides), and `next.config.ts` redirects the old addresses. The title, the filter
panel and the bar of a phone stand in `listing.layout.server.tsx` and read their state from the address. So the first filter, which
leaves the stored page, changes only the results: a half-typed price, an open fold and the focus stay.

## Rules for code on a stored page

- **Read nothing of the request**: no `cookies()`, `headers()`, `searchParams`, `connection()`. The build fails when you do.
- **Catch nothing around a read of the CMS.** A failed render keeps the last good page; a caught failure stores a page without
  that part over it. Turn only `NOT_FOUND` into `null`, inside the cached function (`getProduct` in
  `apps/web/src/modules/catalog/storefront.service.server.ts` is the pattern).
- **Read the CMS only through a cached function.** An uncached read breaks the prerender: the address answers 500.
- **An uncached read on any page starts with `await connection()`.** Next.js also renders ahead for links and ends such a read
  halfway; the log would fill with errors of a healthy CMS (`getListing`).
- **Log nothing outside a `"use cache"` function.** A log line reads the clock and a random id, and that breaks the prerender.
- **`usePathname()` and `useSearchParams()` suspend** in a shell whose address is not known yet. For chrome use
  `PathnameBoundary`; for a form that needs one parameter use `useAddressParam`.
- **`catch` around a call of the API needs `unstable_rethrow(error)` first.** Next.js ends calls of a prerender with an error of
  its own.

## State of the visitor

A stored page knows nobody, so the browser holds what belongs to the visitor. There is no state library: each kind has one owner.

| State | Owner | Read by |
| --- | --- | --- |
| Cart | `CartProvider` (`modules/carts`) | `useCart()` |
| Wishlist | the store behind `shared/lib/wishlist.hook.client.ts` | `useWishlist(productId)`, changed with `changeWishlist(productId, wished)` |
| Stock alerts | the store behind `modules/catalog/stock-alert.feature.client.ts` | the sold-out block |
| Who the page belongs to | the browser events, passed on by `shared/lib/session-change.hook.client.ts` | `useSessionChange(listener)` |
| Signed-in person | `fetchCurrentUser()`, not kept | header, stores |

Rules:

1. **Ask only when a cookie says so.** `visitorHint(document.cookie)` answers "nobody" without a call. `cart.get` without a cookie
   makes the API create a guest.
2. **The answer of the shop replaces the copy.** Each change answers with the whole cart or list. An answer that was on its way
   before a newer change is thrown away and asked again (`revision` in the stores).
3. **Say what the visitor wants**, "add" or "remove", never "the other way round": the page may not know the list yet.
4. **The tabs of a browser share the session.** After a change call `tellOtherTabs("cart" | "wishlist")`. A message says only
   *that* something changed; the other tab asks the shop, at once or when somebody looks at it. A tab never passes on what it
   heard, or the tabs would answer each other without end. `announceSignedIn` and `announceSignedOut` tell the other tabs too.
5. **A tab that comes back reads again** when it missed something: the cart after a minute or after the back/forward cache
   (`onPageShown`). A read that fails there keeps what the page shows.
6. **A hidden page is still alive.** Next.js keeps the last pages mounted without their effects. A component that must follow a
   sign-in uses `useSessionChange`, which also tells what was missed, and not a window listener in an effect. A page that starts
   `useState` with data of the server stands in `<FreshVisit memberId={…}>`, so the next visit and the next member start anew.
7. **Refresh before the navigation.** The router keeps "go to the sign-in page" as the answer for `/profile`. After a change of
   the session call `router.refresh()` first and `router.push()` after it.

A quantity in the cart is absolute. Two devices that change the same line in the same moment end with the later number.
`e2e/tabs.e2e.ts` proves the rules with two tabs.

## Cached reads

One profile per kind of data, in `apps/web/next.config.ts`. Call `cacheLife` once per outcome: of several the shortest wins.

| Profile | For | New after | Kept at most |
| --- | --- | --- | --- |
| `catalog` | Everything with a price or a stock state | 5 minutes | 1 day |
| `content` | Texts, menus, settings | 1 hour | 1 day |
| `fallback` | What stands in for an answer that the CMS did not give | 15 seconds | 1 year |

- `stale` is 300 in all of them. Below that Next.js keeps the content out of the shell that a link loads. It is also how long an
  open tab may show a page that it loaded ahead; cart and checkout always calculate with the current price.
- `expire` under 300 keeps an entry out of every stored page. The page is then stored without its tags and never renewed.
- `fallback` never expires, because an image is always older than a short limit, and an expired page is rendered while the
  visitor waits: with the CMS down that is an error page.
- Outside `next build` the fallback is the **last good answer** of the process (`cms-reads.service.server.ts`), never a neutral
  text.
- **The arguments of a cached function are its key.** Only a closed set may get there. Free text, prices and piles of filters go
  through `readCatalog` without a cache (`isSharedView` in `apps/web/src/modules/catalog/_list-cache.util.ts`), and a page number
  only after the first page said that it exists.

Three places keep data: the entries of `"use cache"` (memory, empty after a start), the pages (memory of 50 MB and files under
`.next/server/route-cache`, there after a restart), and the cleared tags (memory only; the warm-up makes up for a restart).
`apps/web/cache-handler.mjs` protects both limits of the container from a scanner with thousands of unknown addresses: missing ones
stay out of the page cache, and small buffers share no blocks, which Next.js would not count.

## Tags

The map is `packages/contracts/src/modules/cache/tags.constants.ts`: one tag per reason why something on a page can change.
Senders are the rules in `apps/cms/src/modules/integration/cache-tags.util.ts`; how a message travels is in
[HEALTH-AND-INVALIDATION.md](../operations/HEALTH-AND-INVALIDATION.md).

**What a read carries**, besides `storefront`:

| Read | Tags |
| --- | --- |
| Product page | `product:<slug>`, `product-id:<id>`, `brands`, `categories`, `tags`, `sms-settings` |
| List of products | `products`, `brands`, `categories`, `tags`, `product-card:<id>` of each card (not in a list of 100, because Next.js takes 128 tags); `product-prices` when ordered by price or narrowed to sales; `product-stock` when narrowed to stock or sales; `product-sales` when ordered by best sellers |
| Filters of the shop | `products`, `product-prices`, `product-stock`, `brands`, `categories`, `tags` |
| Home page | `global:home-page`, `products`, `product-card:<id>`, `brands`, `categories`, `articles`, `article-categories`, `faqs` |
| Menu, footer, banner, notes of the product page | `categories`, `navigation`, `contact-channels`, `store-settings`, `global:legal-pages` |
| Article, list of articles | `article:<slug>` or `articles`, and `article-categories` |
| Content page, legal page | `page:<slug>`, `global:legal-pages` |
| Reviews | `reviews:<id>` |

A page carries the tags of all its reads. A listing reads its list and the filters, so a new price anywhere clears every listing once.

**What a change sends:**

| Change | Tags |
| --- | --- |
| Texts of a published product | `product-id`, `product-card`, `product:<slug>` |
| A product comes, goes, or changes its slug, brand or date | the same (old and new slug), `products`, `product-prices`, `product-stock` |
| Price, tiers or sale of a variant | `product-id`, `product-card`, `product-prices` |
| Stock of a variant, by an order or in the panel | `product-id`; when it crosses zero also `product-card`, `product-stock` |
| Variant switched on or off | `product-id`, `product-card`, `product-prices`, `product-stock`; created or deleted also `products` |
| Picture of a product | `product-id`, `product-card` |
| Category or tag of a product | `product-id`, `products` |
| A sale starts or ends (job, every minute) | `product-prices`, and `product-id`, `product-card` of each product; above 100 products `storefront` |
| Best sellers counted anew (job, hourly) | `product-sales` |
| Review that is or was public | `reviews:<id>`, `product-id`, `product-card` |
| Category, brand, tag, FAQ, menu, contact channels, store or SMS settings, article category | its own tag |
| Article, page | `article:<slug>` and `articles`, `page:<slug>` |
| Home page, legal pages | `global:<slug>` |

Not sent, on purpose: the alternative text of a picture and the name of a reviewer. They change with the lifetime.

After a message the storefront asks for the changed pages itself (`apps/web/src/modules/warm-up/changed-pages.service.server.ts`):
a cleared page is still sent once in its old version, and this visit takes that one. `changedAddresses` in `_addresses.util.ts` says
which pages a tag names: the product, the stored listings that show its card, the home page, an article, a page. The server knows
slugs and listings from what it has read (`known-addresses.service.server.ts`). At most 40 pages wait at a time. The rest, and the
views behind a filter, are renewed by their next visitor, who still gets the old version once. A
change that arrives while a page is being rendered counts for that page too (`apps/web/cache-handler.mjs`).

## Add a cached product section with its invalidation

Example: "often bought together" on the product page.

1. **Contract:** add the operation to `packages/contracts/src/modules/catalog/cms.contract.ts` and its handler to
   `apps/cms/src/modules/catalog/product.operations.ts`. Build cards with `loadProductCards`. A public read needs
   `publicOperationAccess` (`apps/cms/src/shared/lib/operation.access.ts`): the storefront sends no credentials.
2. **Reason:** write down every change that alters the section. For each one find the tag in the tables above. Only a reason that
   no tag covers gets a new entry in `tags.constants.ts` (and in its test), and in
   `changedAddresses` when a much visited page carries it.
3. **Sender**, only for a new tag: a rule in `cache-tags.util.ts` and the hook of the collection, with
   `revalidator.hooks(...)`. When the collection has a hook already, extend its rule. A write that goes past the hooks calls `revalidator.enqueue(req, { tags })` in its transaction (`stock.service.ts` is the pattern).
4. **Reader** in the web module: a function with `"use cache"`, then `cacheLife("catalog")` and the static `cacheTag(...)` **before**
   the read, and the tags of the ids in the answer after it. Arguments: ids and slugs of existing things only, so on a page of a category
   read the filters first and check the slug. Call `rememberProductAddress` for each product. `getCatalog` is the pattern.
5. **Page:** await it beside the other reads of the page (`Promise.all`), without a `catch`. The listings share one page,
   `listing.page.server.tsx`: say there on which of them the section stands.
6. **Tests:** the rule in `cache-tags.util.test.ts`, the tags of the reader in its unit test (pattern:
   `cms-reads.service.server.test.ts`), and a case in `apps/web/e2e/zz-freshness.e2e.ts`: change it through the panel API,
   expect it on the page, and expect `HIT` on a page that must not notice.
7. Add both tags to the tables above.

## Add a route with an instant shell

1. Decide the kind in "Routes". Prefer stored.
2. **Stored:** the route file exports the page, `ensureStatic = "navigation"` and, with a parameter, `generateStaticParams` from
   `apps/web/src/shared/lib/build-placeholder.constants.ts`. Decode with `safeDecodeSlug`; when `isPossibleSlug` says no, answer
   `null` without a read. A missing thing ends in `notFound()`. A filtered list answers "empty" and not "missing", so check a
   category or a brand against `getCatalogFacets`, which knows brands with a published product. Put the content under one
   `<Suspense>` with a skeleton of its shape: that is what a click shows first.
3. **Per request:** the known parts stand in the page, and one component under `<Suspense>` awaits the request. Its fallback has the
   shape of the content; `page-loading-min-height` keeps the footer below the screen. The pages under `/profile` get the boundary
   from `profile/loading.tsx`; each calls `requireSession` with its own address, because the frame of the account checks nothing.
   A new one also needs its entry in the menu (`apps/web/src/modules/account/shell.layout.client.tsx`).
4. **In both:** the header, the frame and the footer come from the layout.
5. A **stored** route goes into `storedPages` in `apps/web/next.config.ts` (`private, no-cache`) and into the sitemap
   (`apps/web/src/modules/site-chrome/sitemap.service.server.ts`), from which the warm-up takes it. A frame, or a page that the sitemap
   leaves out, goes into `apps/web/src/modules/warm-up/_addresses.util.ts`. A static first part of an address is reserved in the CMS
   ([SERVICE-BOUNDARIES.md](SERVICE-BOUNDARIES.md#reserved-addresses)).
6. Tests: the lists in `stored-pages.e2e.ts`, a journey in `navigation.e2e.ts`, a budget in `weight.e2e.ts` (all in `apps/web/e2e`), the
   header lists in `response-headers.constants.test.ts`. The suite has no signed-in customer: test an account page by its unit tests.
7. `pnpm --filter web build` shows the route as `○` or `◐`. A `ƒ` page has no shell.

## Links

- A plain `<Link>` loads the frame of its target ahead, one for all pages of a route. That is right for almost every link.
- `IntentLink` loads one step more when a pointer, a finger or the focus reaches it. `idle="frame"` for a card that leads to a
  stored page; `idle="nothing"` for links on every page that few visitors follow, such as the footer.
- Give no link to a full product grid `prefetch={true}`: on a phone the press then waits for the grid instead of showing the frame.
- A prefetch never renews an old page. Only a visit does, which is why the warm-up visits.

## Deploy and start

`apps/web/src/instrumentation.ts` starts the warm-up (`apps/web/src/modules/warm-up/warm-up.job.server.ts`) beside the server. It
waits until `/sitemap.xml` answers, which needs the CMS; clears `storefront` once; then visits the pages of the sitemap, two at a
time: all categories, the newest 150 products and 30 articles, and the frames. It never delays the start or the health check. Look
for `web.warm_up.completed` in the log; `web.warm_up.delayed` means that the CMS does not answer. `WEB_WARM_UP=off` stops it, for a
test that looks at the image itself.

Files under `/_next/static` keep their address across deploys, because the build id is `generateBuildId` and not `deploymentId`: a
returning visitor loads only what changed.

## What the browser loads

- Parts that are closed when a page opens come after the load or with the first press: `LatePart` for a drawer, a dialog or a
  lightbox, `useLazyPart` for a part whose plain stand-in is in the HTML (the search field, a menu button). `next/dynamic` replaces
  the whole page by its loading state or, when the line drops, by the error page.
- `apps/web/src/styles/heroui.css` holds the styles of the HeroUI components in use. After the first use of another component run
  `pnpm --filter web styles:build`; `pnpm lint` fails without it.
- Validation that every page loads uses `zod/mini`. Icons that the server can draw are passed as elements.
- A picture is visible in the HTML before any script runs (`CdnImage`), and only the first row of a phone is loaded ahead.

## Prove that a change did not slow the storefront

The rig starts the whole shop in production mode on this machine: a local PostgreSQL that it drops and seeds with the sample shop,
CMS, API, the web with 1 CPU and 512 MB as in the container, and an HTTPS edge with Brotli. It needs Linux, Node 24, Bun, `psql`,
`openssl`, a PostgreSQL server (`RIG_DATABASE_URL`, by default `postgres://postgres:postgres@127.0.0.1:5432/storefront_rig`) and the free
ports 4300 to 4399. Where the machine allows no limits, `rig up` says so.

`rig build` builds the working tree and keeps the result under its name. So first the state **before** the change; when the change is
there already, set it aside (`git stash`, or a second worktree of the base commit):

```bash
pnpm --filter web exec playwright install --with-deps chromium
pnpm --filter web rig prepare
pnpm --filter web rig build before
pnpm --filter web rig up before
pnpm --filter web measure --build=before --out=before
```

`prepare` takes one to two minutes, a build half a minute, all parts of `measure` about 15 minutes. Then with the change:

```bash
pnpm --filter web rig build after
pnpm --filter web measure --build=after --out=after
node apps/web/scripts/rig/report.mjs apps/web/.rig/results/before.json apps/web/.rig/results/after.json
```

When the CMS, the API or a package changed, run `rig down`, `rig prepare` and `rig up` in between.

**Slower** means: the median of `after` lies outside the spread of `before` in brackets, and does so again in a second run. Run nothing
else on the machine, and compare only numbers of the same day and machine, never your own with the committed ones. While you work,
measure one part alone: `pnpm --filter web measure pages --build=after --out=try --runs=5`.

| Part | Shows |
| --- | --- |
| `pages` | First visit of six pages on a phone and a desktop, all files sharing the line equally ("fair line") |
| `priorities` | The same on the phone, styles before scripts |
| `navigation` | From the click to the frame and to the content |
| `deploy` | The first visitor after a new container |
| `load` | Pages per second and memory |
| `shells` | What the build stored |

`JS KB` counts until the network is quiet, closed drawers included; the budget of the tests counts until the load event. The pages and
links stand at the top of `measure.mjs`; a new route is measured only after you add it there.

**Regression tests** run against the build `testing`, in CI as the job "Storefront regression":

```bash
pnpm --filter web rig build testing
pnpm --filter web rig up testing
pnpm --filter web e2e
pnpm --filter web rig down
```

They need `rig prepare` once. They cover stored pages, real 404s, clicks without waiting, budgets for scripts and styles
(`apps/web/e2e/weight.e2e.ts`), layout shift, freshness after a change in the CMS, an outage and an old image. They measure **no
time**: that stays with you. A budget goes up only with a reason in the same commit. A failed run in CI keeps its logs as the artifact
`storefront-regression`.

## Results

Measured on 2026-12-30 with the rig (phone: 390 px, a processor four times slower, 150 ms and 1.6 Mbit/s; median of three runs).
"Fair line" lets all files share the line equally; "priorities" sends styles before scripts, as an edge with HTTP/2 priorities does.
All parts and the spread: `node apps/web/scripts/rig/report.mjs` with the files in `apps/web/scripts/rig/results`.

| Phone | Largest paint, fair line | Largest paint, priorities | HTML done after a deploy | Press on the menu |
| --- | --- | --- | --- | --- |
| Home | 5.5 → **3.3 s** | 1.2 → **1.1 s** | 2.8 → **0.3 s** | 640 → **208 ms** |
| Listing | 6.8 → **3.0 s** | 5.5 → **0.9 s** | 2.5 → **0.3 s** | 680 → **184 ms** |
| Category | 6.0 → **2.9 s** | 5.1 → **0.9 s** | 2.5 → **0.3 s** | 616 → **176 ms** |
| Product | 4.0 → **2.9 s** | 4.5 → **0.9 s** | 2.5 → **0.3 s** | 824 → **176 ms** |
| Article | 5.2 → **2.4 s** | 4.5 → **0.8 s** | 2.0 → **0.3 s** | 480 → **168 ms** |
| Cart | 4.7 → **2.7 s** | 4.1 → **0.7 s** | 1.3 → **0.2 s** | 448 → **160 ms** |

One CPU serves 197 pages per second instead of 34. The rig has no real edge, no real phone and small sample pictures.
