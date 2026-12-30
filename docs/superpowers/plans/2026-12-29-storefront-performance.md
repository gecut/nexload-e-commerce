# Storefront performance big bang

One plan file; its sections are the phases. Results are written here as they are measured. Work branch:
`claude/happy-heisenberg-jr2v6w` (given by the session). Base commit: `c681c208`.

## Goal and why

This repository is a white-label shop template. Every shop starts as a copy of it, so each millisecond won here is won
in every future shop, and each mistake is copied too. The owner wants the fastest storefront that the Next.js Cache
Components architecture allows, built the way the framework intends, and accepts a big bang: nothing here is in
production, so a weak structure is replaced outright instead of kept beside the new one.

The work is finished when all of these are true:

1. A visitor who opens a page gets real content fast, also in the first minutes after a deploy.
2. A visitor who follows an internal link sees the header, the page frame and the known content at once, and only the
   truly dynamic parts stream in.
3. A change in the CMS reaches the storefront quickly and clears only what it affects.
4. Every claim above has a before and after measurement in the repository and a test that goes red when it regresses.
5. The documentation describes the finished system as a template and tells the next agent how to continue.

## Owner decisions (settled)

1. `next build` works with no CMS reachable. The important pages are built with real content right after the deploy, by
   a warm-up.
2. One web instance. Redis and `use cache: remote` are out of scope.
3. The CDN caches assets only, not HTML or RSC, because `revalidateTag` does not reach it
   (`docs/operations/MIZBANCLOUD-CACHE.md`).
4. The visual design stays as it is: white page background `#ffffff`, one light theme, flat forms in a card, a closed
   home page. A skeleton or a loading state is new design: build it from the existing system.
5. Service boundaries stay as in `docs/architecture/SERVICE-BOUNDARIES.md`.
6. Development dependencies for the test rig (`@playwright/test`, `@next/playwright` and the like) are approved. A new
   runtime dependency needs a measured gain, written into this plan.

## Rules of the run

- Finish one phase completely before the next, so that the branch is mergeable after every phase. When time runs short,
  leave out later improvements, never the checks. Phase 7 always runs for the state that was reached; unfinished phases
  become the first entries of `docs/ROADMAP.md`.
- Decide, record the decision and its reason, continue. Only "Hard stops" need the owner.
- `main` receives this work only when the owner merges the pull request (a push to `main` publishes images).
- Commit and push each finished task. Draft pull request after Phase 0; keep its description current. Use `gh api`.
- `AGENTS.md` applies in full; load the skills it names. The documentation bundled with the installed Next.js
  (`apps/web/node_modules/next/dist/docs/`) wins over a skill.
- Build one Next.js app at a time; run nothing else while measuring. Measurements run alone in the main session.
- One writer per set of files. Findings go to a second agent that tries to refute them before anyone acts on them.
- For each task: a red test first, the change, the related gates, a measurement of the routes it touches. A change that
  measures no better stays only when correctness or simplicity justifies it.
- After each phase: all gates, the full measurement, a review of the diff by fresh agents (correctness, private data in
  shared caches, repository rules).

## Hard stops

Stop the affected work for these, and only these:

- Phase 0 proves that a build without a CMS cannot be warmed into real content by any means the framework documents.
- A step needs a real secret, a deployed server or a remote database.
- A gain requires breaking one of the owner decisions.
- A step would delete a document or a data file that this work did not create and that Phase 7 does not name.

At a hard stop: commit and push, write the question with a recommendation here and in the pull request, and continue
with every phase that does not depend on the answer.

## Open questions

| # | Question | Recommendation | State |
| - | -------- | -------------- | ----- |
| 1 | Can the four `revalidate=false` pages (`/`, `/shop`, `/blogs`, `/privacy`) receive real content after a deploy? | Yes, see "Proof of the central assumption" | settled |
| 2 | LCP, INP, CLS and behaviour under load: no number exists. | See "Baseline" | settled |
| 3 | What compresses HTML, RSC and JavaScript at the real edge? `compress: false`, and nothing in the repository says. | Owner checks the edge: `curl -sI -H 'accept-encoding: br, gzip' https://<shop>/` | for the owner |

## What was known before the start (commit `c681c208`)

**Measured** in an isolated copy, built without a CMS: the build passes with 40 of 40 pages and warns that
`partialPrefetching` is not set. Shells of the dynamic routes are nearly empty: `/shop/[slug]` 3677 bytes,
`/shop/c/[slug]` 3677, `/blogs/[slug]` 3515, `/[slug]` 3434, with no header, `main` or footer; `/shop` has 19347 and `/`
15739, with all three. An experiment (empty string for the pathname in `OverlayProvider` and `partialPrefetching: true`)
raised the four to 15447, 14667, 14183 and 14350. `/`, `/shop`, `/blogs`, `/privacy` get `revalidate=false` in the
prerender manifest. With the CMS down an unknown product answers 200 with the not-found content. "Unexpected cache miss
after cache warming phase" stands 12 times in the build log (14 after the experiment); cause unknown.

**Read in the source:**

- `apps/web/src/shared/ui/overlay.provider.client.tsx` calls `usePathname()` around the whole storefront. More readers at
  layout level: `_header-bar`, `_header-category-menu`, `_mobile-navigation-drawer`, `_analytics-script` in
  `site-chrome`; `mobile-search-sheet` in `search`; `top-banner`, `contact-fab` in `contact-channels`;
  `shell.layout.client.tsx` in `account`; `_listing.provider.client.tsx` in `catalog`.
- `catalog/product.page.server.tsx` waits for related products, reviews and chrome together, and turns every error of
  `getProduct` into `null` and then `notFound()`. `product-route.page.server.tsx`, `articles/post.page.server.tsx` and
  `articles/detail-route.page.server.tsx` do the same.
- `shop.page.server.tsx` waits for `searchParams` in one large Suspense. Category routes wait for `params` outside
  Suspense.
- `HeaderCart` reads cookies and calls the cart API, only for a visitor with a session or guest cookie. The App Shell of
  an ordinary link includes cookie data, so prefetching can multiply these calls.
- Two caches: `use cache` entries live in memory, keyed by deployment id, empty after every deploy. The page cache is
  separate, on disk and in memory, and ships in the image as the build prerendered it without a CMS. The warm-up fills
  the first and replaces the second.
- Lifetimes decide what may enter a shell, silently: `stale` under 5 minutes keeps content out of the App Shell; `expire`
  under 5 minutes or `stale` under 30 seconds keeps it out of every prerender. `catalog` has `stale: 60`, `volatile` has
  `expire: 60`; the chrome falls back to `volatile` when the CMS fails.
- Without `partialPrefetching`, a route that waits for `params` inside Suspense never gets a stored page of its own URL.
- An error that leaves a `use cache` function loses class and code in production. `getLegalPage` in
  `content/cms-reads.service.server.ts` shows the working form: decide inside, return `null` for not found, rethrow the
  rest.
- `about.page.server.tsx` and `legal-route.page.server.tsx` call `connection()` so that the build needs no CMS.
- `apps/cms/src/modules/integration/cache-tags.util.ts` sends `catalog` and `products` for every product change;
  `apps/cms/src/modules/search/sync.job.ts` runs every 10 seconds and sends them too when it changed something.
- Tag delivery is not durable (`docs/operations/HEALTH-AND-INVALIDATION.md`): a lost message leaves an entry stale until
  its profile expires, so a longer lifetime makes a lost message worse.
- Production limits of web: 1 CPU, 512 MB memory, 384 MB heap. The host is shared.

## Phase 0: ground, baseline and proof

- [x] 0.1 Skills `next-partial-prefetching-adoption`, `next-cache-components-optimizer` present, committed alone.
- [x] 0.2 Machine: Node 24, pnpm of `package.json`, Bun 1.4.4, PostgreSQL started.
- [x] 0.3 Gates on the untouched checkout, failures recorded before the first change.
- [x] 0.4 Real stack in production mode (seed `demo`, standalone web, compressing proxy, production limits).
- [x] 0.5 Proof of the central assumption, for the four pages and for the generic shells, flag off and on.
- [x] 0.6 Rig and baseline: home, listing, category, product, article, cart; phone and desktop; cold and warm; median and
      spread; TTFB, LCP, CLS, INP proxy, transferred HTML/RSC/JS, shell bytes, CMS/API requests per navigation, memory
      and latency under load; a visitor without cookies and one with a guest cart. `instant()` tests in a separate test
      build switched by an environment variable that is off by default.

Done when this file holds the gate results, the baseline table and a yes or no to the proof with evidence.

## Phase 1: audit every dimension

Five agents, two related dimensions each; one refuter per batch; ranking by effect on the visitor.

1. Shells and Suspense boundaries of every route. 2. Cache boundaries, keys, profiles, lifetimes. 3. Invalidation.
4. Prefetching. 5. Data access in CMS. 6. Client JavaScript. 7. Images, fonts, CSS. 8. Interaction and navigation.
9. Runtime. 10. Correctness that the cache touches.

Done when each dimension has findings with evidence or "nothing found, checked this way", and this plan orders the tasks
of Phases 2 to 6 by effect.

## Phase 2: shells

Enable `partialPrefetching` first. Then move every request-time read (pathname, params, search params, cookies) out of
the layouts into the smallest component that needs it. Every storefront route has header, frame and footer in its shell.

## Phase 3: pages

Main content does not wait for secondary content. "Not found" is a real 404 as far as streaming allows; "CMS
unavailable" is an error that no cache keeps. Tested on a production build. Pages and chrome prerendered without a CMS
keep a fallback.

## Phase 4: prefetching

Full prefetching only for links whose gain was measured, after the cost of the cart read is known.

## Phase 5: cache and invalidation

One documented profile per kind of data, chosen against the lifetime limits and against the price that an open tab may
show too long; narrow tags in the shared map of `packages/contracts`; CMS rules that send only what changed. Price and
stock stay correct at checkout whatever the page shows.

## Phase 6: deploy and runtime

The warm-up: starts by itself after a deploy, covers the important pages and the generic shells, limits its parallelism,
logs through `@repo/observability`, never keeps web from starting or turning healthy when the CMS is down, and tries
again. Plus the runtime, asset and JavaScript improvements that the audit ranked.

Done (Phases 2 to 6) when the command of Phase 0 produces the after table under the same conditions, no route is worse
outside the spread unless this plan explains the trade, all gates pass, and CI runs the new regression tests.

## Phase 7: documentation

`docs/architecture/STOREFRONT-PERFORMANCE.md` (new, single source of truth), `docs/ROADMAP.md` (new), `AGENTS.md`,
`apps/web/{AGENTS,README,CONTRIBUTING}.md`, `README.md`, `docs/architecture/PROJECT-KNOWLEDGE-BASE.md`,
`docs/operations/{HEALTH-AND-INVALIDATION,V2-RELEASE,MIZBANCLOUD-CACHE,NEW-SHOP}.md`, and every other living document
under `docs/architecture`, `docs/design`, `docs/operations` read against the code. Each entry document carries: this
repository is a template, not a shop; a shop is a copy with its own remote; what belongs in the template and what in the
copy. `docs/superpowers`, `docs/product`, `docs/migration` and `output` are history: unchanged apart from this plan, no
living document sends a reader there for current rules, recommended deletions go into the pull request.

Done when a fresh agent per question answers correctly from the documents alone: what this repository is; where to start
a new shop; how to add a cached product section with correct invalidation; how to add a route with an instant shell; how
to prove that a change did not slow the storefront; what to work on next. Every path and command in a living document
exists.

## Final report

In Persian, for the owner: before/after table of the main routes, what a visitor notices, what changed per phase, what
was tried and dropped, gates with results, open questions with recommendation, link of the pull request, and plainly what
was not measured or not reproduced.

---

# Results and decisions

## Phase 0 results

### Skills and machine (0.1, 0.2)

- Both skills installed with `skills add` and committed alone. The newer installer rewrote the whole `skills-lock.json` in
  its version 2 format; the committed lock keeps format 1 and gains only the two entries.
- 4 CPU, 16 GB, Node 24.24.0 (production image: 24.16.0), pnpm 10.26.0, Bun 1.4.4 (machine: 1.4.5, not used), PostgreSQL
  16.16 (CI: 17), Chrome for Testing 159. No Docker daemon.
- Reproduced production limits of the web container: 1 CPU and 512 MB through cgroups, 384 MB heap. Not reproduced: the
  shared host, swap settings, the real edge, Meilisearch (search uses its Postgres path).

### Gates on the untouched checkout (0.3)

Green: boundaries, cycles, schema coverage, adoption, doctrine names, brand, env check, env audit, types (35 s), lint
(60 s), `build:ci` (109 s), tests of schema (251), contracts (79), observability (17), api (263), web (877).

`bun test` in `apps/cms`: 1575 pass, 3 skip, **1 fail before any change**: `home-page-tags.global.integration.test.ts`,
"only a publish tells the storefront to read the home page again" (`catalog` arrives where nothing is expected). Alone it
passes. Another test of the same process sends its tags through the mocked `fetch`, so this is a leak between test files,
not a product fault.

### Real stack (0.4)

`apps/web/scripts/rig`: `pnpm --filter web rig prepare | build <name> | up <name> | web <name> | down`. Own ports (43xx), so
a web build finds no CMS on the default address. HTTP/2 edge with Brotli 4 or gzip 5 before web and API, a media host, and
counting relays web to CMS, web to API and API to CMS.

### Proof of the central assumption (0.5): yes

Build without a CMS, then the seeded CMS. "Stored" is the page cache on disk after the deploy.

| Build | `/`, `/shop`, `/blogs`, `/privacy` | Product, category, article | Generic shells |
| --- | --- | --- | --- |
| As it was | Never replaced, not after visits, not after the tags | Never stored | Never replaced, empty |
| `partialPrefetching: true` alone | Never replaced | Never stored | Never replaced |
| Fallback profile + `generateStaticParams`, flag off | Real menu, footer and content | Never stored | Real footer |
| Fallback profile + `generateStaticParams`, flag on | Real menu, footer and content | Stored after the first visit | Real footer; the menu waits for `usePathname` (Phase 2) |

Why, from the code of Next.js 16.5 (`build/templates/app-page-runtime.js`, `server/use-cache/use-cache-wrapper.js`):

1. When the CMS fails, the chrome and the home page fall back to `volatile` (`expire: 60`). An `expire` under 300 leaves
   the entry out of the prerender. The page is then stored **without its tags and with `revalidate: false`**, so neither
   a tag nor time ever reaches it. A fallback profile with `expire: 300`, `stale: 300` and a short `revalidate` enters the
   prerender, hands the page its tags and its lifetime, and the first request after that time replaces it.
2. The same change removes all 12 "Unexpected cache miss after cache warming phase" errors: the short-lived entry was
   there in the first pass of the prerender and left out of the second.
3. A generic shell is upgraded to a page of its own URL only when the route exports `generateStaticParams`, which must
   return at least one value. Without a CMS that is a placeholder that ends in `notFound()` and reads nothing.
4. The first visitor of a page from the image still gets the fallback, because the resumed render reuses the data stored
   with the page. Only the warm-up, or an image older than `expire`, spares the first visitor.
5. After a tag, Next.js reads the stale cached functions again while it renders the page anew, so page and data agree.

Seen once in about 40 rounds and not reproduced: after the tags all pages were stored with the fallback chrome, which is
what a failed CMS call at that moment does. The cause of that call is not known. The danger is real in any case: **a
fallback must never replace good content** (task of Phase 5).

A missing product answers 200, on the first and on every later visit, and is never stored.

### Baseline (0.6)

`pnpm --filter web measure [pages|deploy|navigation|load|shells] [--runs=3] [--out=<name>]`; raw numbers in
`apps/web/scripts/rig/results/2026-12-29-before.json`. Median (lowest to highest) of three runs, a new browser each time.
Phone: 390 px, CPU four times slower, 150 ms and 1.6 Mbit/s. Desktop: 40 ms and 10 Mbit/s. `deploy` is the first visitor
five seconds after a new container turned healthy, on the phone. `Interaction` is the longest event of one press on the
menu button. The whole set takes about eleven minutes, a single part between half a minute and four.

Limits of the rig: throttling happens in the browser, and the edge of the rig does not follow HTTP/2 priorities, so style
sheets, fonts and scripts share the line equally. An edge that does shows earlier first paints, before and after alike.

**deploy**

| | TTFB ms | HTML done ms | FCP ms | LCP ms | CLS |
| --- | --- | --- | --- | --- | --- |
| home | 237 (217–245) | 2837 (2816–2915) | 3772 (3712–3808) | 5796 (5648–5824) | 0.382 |
| listing | 216 (214–286) | 2501 (2494–2601) | 3868 (3812–3968) | 6868 (6244–7192) | 0 |
| category | 247 (204–284) | 2523 (2483–2548) | 4228 (4016–4440) | 6308 (6308–6312) | 0 |
| product | 239 (225–251) | 2488 (2477–2508) | 4272 (4220–4308) | 5772 (5452–5884) | 0 |
| article | 244 (241–254) | 1999 (1957–2015) | 4120 (3964–4176) | 5464 (5360–5816) | 0 |
| cart | 220 (209–248) | 1269 (1161–1339) | 3520 (3492–3540) | 5036 (4624–5040) | 0.067 |

**load**

| | Pages/s | p50 ms | p95 ms | Memory MB | Peak MB | Failed |
| --- | --- | --- | --- | --- | --- | --- |
| idle | – | – | – | 170 | 179 | – |
| pages | 23 | 901 | 1109 | 234 | 235 | 0 |
| new filters | 16 | 1309 | 1606 | 276 | 276 | 0 |

**navigation**

| | Frame ms | Content ms | RSC before click KB | RSC after click KB | API calls per page | API calls per click | CMS calls per click |
| --- | --- | --- | --- | --- | --- | --- | --- |
| visitor: home to listing | 349 (212–581) | 1386 (1122–1499) | 11 (6.077–11) | 8.742 (8.741–14) | 0 | 0 | 0 |
| visitor: listing to product | 296 (289–300) | 1032 (981–1095) | 16 | 7.822 (7.796–7.846) | 0 | 0 | 0 |
| visitor: product to category | 348 (324–423) | 1047 (887–1129) | 13 | 5.789 (5.789–5.928) | 0 | 0 | 0 (0–1) |
| visitor: magazine to article | 152 (138–221) | 696 (654–721) | 8.442 (8.42–8.442) | 6.163 (6.063–6.381) | 0 | 0 | 0 (0–1) |
| guest cart: home to listing | 335 (321–401) | 1396 (1135–1473) | 6.1 (6.077–11) | 15 (8.856–15) | 1 | 0 | 0 (0–2) |
| guest cart: listing to product | 317 (295–390) | 1051 (1009–1130) | 16 | 8.137 (7.801–8.16) | 1 | 0 | 0 |
| guest cart: product to category | 371 (351–416) | 1005 (983–1057) | 13 | 5.785 (5.784–5.788) | 1 | 0 | 0 |
| guest cart: magazine to article | 203 (153–223) | 680 (668–721) | 8.42 (8.42–8.442) | 6.063 (6.062–6.179) | 1 | 0 | 0 (0–1) |

**pages**

| | TTFB ms | FCP ms | LCP ms | CLS | Interaction ms | HTML KB | RSC KB | JS KB | CSS KB | Font KB | Image KB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| phone home | 155 (154–156) | 3484 (3484–3524) | 5548 (5528–5624) | 0 | 640 (640–1032) | 32 | 11 | 465 | 61 | 79 | 95 |
| phone listing | 155 (154–158) | 3608 (3596–3620) | 6808 (3596–7092) | 0 | 680 (656–776) | 30 | 16 (6.621–16) | 478 | 61 | 79 | 126 |
| phone category | 155 (154–157) | 4052 (4012–4080) | 6008 (5832–7464) | 0 | 616 (400–696) | 27 | 18 | 478 | 61 | 79 | 69 (69–78) |
| phone product | 155 (154–156) | 3942 (3864–4020) | 4020 (4020–5816) | 0 | 824 (424–872) | 27 | 0 (0–13) | 471 | 61 | 79 | 21 (8.305–30) |
| phone article | 156 (155–162) | 3824 (3764–3832) | 5208 (5084–5348) | 0 | 480 (408–1112) | 22 | 8.737 (8.715–8.737) | 444 | 61 | 79 | 47 (47–57) |
| phone cart | 157 (156–160) | 3368 (3336–3388) | 4704 (4680–4868) | 0.067 | 448 (320–488) | 16 | 16 | 450 | 61 | 79 | 10 |
| desktop home | 44 | 680 (632–756) | 1340 (1100–1428) | 0.019 (0.009–0.019) | 168 (136–184) | 32 | 24 (23–24) | 512 | 61 | 79 | 110 (100–110) |
| desktop listing | 45 (44–45) | 656 (648–680) | 1576 (1544–1676) | 0 | 120 (104–120) | 30 | 28 | 525 | 61 | 79 | 248 |
| desktop category | 45 (44–46) | 984 (980–1004) | 1592 (1572–1604) | 0 | 80 (72–104) | 27 | 24 | 525 (524–525) | 61 | 79 | 90 |
| desktop product | 46 (45–48) | 760 (672–968) | 1020 (988–1200) | 0 | 72 (64–88) | 27 | 20 | 518 | 61 | 79 | 42 |
| desktop article | 46 (44–46) | 932 (632–932) | 1312 (1120–1332) | 0 | 56 | 22 | 21 (21–22) | 491 | 61 | 79 | 59 |
| desktop cart | 47 (44–49) | 608 (600–628) | 1028 (1020–1064) | 0.004 | 56 (48–64) | 16 | 34 (33–35) | 498 | 61 | 79 | 23 |

**shells**

| | Bytes | Frame | gzip |
| --- | --- | --- | --- |
| /[slug] | 3794 | – | 1062 |
| /about-us | 22561 | header main footer | 5781 |
| /auth | 36032 | header main | 7523 |
| /auth/complete-profile | 36638 | header main | 7635 |
| /auth/login-otp | 14791 | – | 3453 |
| /auth/login-password | 14840 | – | 3465 |
| /auth/reset-password | 36942 | header main | 7727 |
| /auth/verify | 14785 | – | 3450 |
| /blogs | 14325 | header main footer | 3827 |
| /blogs/[slug] | 3887 | – | 1073 |
| /cart | 15951 | header main footer | 4170 |
| /checkout | 15955 | header main footer | 4178 |
| /contact | 16034 | header main footer | 4232 |
| /cooperation | 25798 | header main footer | 5957 |
| / | 16173 | header main footer | 4195 |
| /payment/result | 15976 | header main footer | 4188 |
| /preview/home | 16521 | header main footer | 4296 |
| /privacy | 14746 | header main footer | 3932 |
| /profile | 15923 | header main footer | 4160 |
| /profile/addresses | 15923 | header main footer | 4160 |
| /profile/notifications | 15923 | header main footer | 4160 |
| /profile/orders | 15923 | header main footer | 4160 |
| /profile/orders/[id] | 4943 | – | 1433 |
| /profile/orders/[id]/receipt | 4366 | main | 1359 |
| /profile/wish-list | 15923 | header main footer | 4160 |
| /returns | 14746 | header main footer | 3932 |
| /shop | 19779 | header main footer | 4768 |
| /shop/[slug] | 4073 | – | 1096 |
| /shop/c/[slug] | 4073 | – | 1096 |
| /shop/c/[slug]/page/[page] | 4073 | – | 1096 |
| /terms | 14746 | header main footer | 3932 |

What the numbers say:

1. **The phone waits for files, not for the server.** The HTML is complete after 0.3 s; the first paint comes after 3.4 to
   4.1 s and the largest paint after 4.0 to 6.8 s. 444 to 478 KB of compressed JavaScript, 61 KB of CSS and 79 KB of fonts
   share the line.
2. One press on the menu costs 450 to 820 ms on the phone.
3. After a deploy the HTML needs 1.3 to 2.8 s instead of 0.3 s, and the home page jumps (CLS 0.38).
4. One CPU serves 23 pages per second, because every page of every visitor is rendered in part on each request.
5. A click shows the next frame after 150 to 370 ms and its content after 0.7 to 1.4 s.


## Phase 1 results

Five auditors with two dimensions each, five refuters, 10 agents. 63 findings; the refuters confirmed or corrected them by
running the builds of the rig again. What they changed in the picture:

- **Most of the phone's wait is the line.** The paint waits for the style sheet, the picture for scripts and hydration.
  Shell work gives 0.3 to 0.4 s earlier content, not 1 s, and it does not move LCP. It gives capacity (20 pages per second
  to several hundred), a fast first minute after a deploy, and clicks without grey boxes.
- **A fallback can replace good content**, by a tag or by time alone, and a caught error is no protection. Today a log line
  inside the prerender breaks the render by accident and so protects the page.
- **Nothing kept a stored page out of the browser and the CDN**: `s-maxage` with `stale-while-revalidate` shows old prices
  that no tag can clear, against owner decision 3.
- The plan was wrong about the cart: prefetching does not multiply the calls of the cart. The cost sits on the CPU of web.

Tasks in the order of their effect, with the finding behind each:

| Phase | Task | Finding |
| --- | --- | --- |
| 2 | Pathname readers in a leaf of their own; the frame in every shell | D1-5 |
| 2 | Cart and session out of the layout, with a readable companion cookie | D1-2, D5-1 |
| 3 | Pages without a request read stored complete, real 404, no caught failure in them | D1-1, D1-7, D10-2 |
| 3 | Listings without a query as addresses of their own, filters at `/results` | D1-3 |
| 3 | A missing address is never stored | D9-2 |
| 4 | One more step on touch, nothing for the links of the footer, no full prefetch of a grid | D4-3 to D4-7 |
| 5 | Tag map with one tag per reason, senders and readers | D3-1 to D3-3 |
| 5 | Only shared views are cached | D2-3 |
| 5 | `private, no-cache` for the stored pages | refuter of 9 and 10 |
| 5 | The storefront renews changed pages itself | D3-5 |
| 6 | Warm-up | goal 1 |
| 6 | JavaScript, style sheet, picture visible in the HTML | D6-1 to D6-7, D7-1, D7-2 |
| 6 | Smooth scroll, focus, Back, drawer properties | D8-1 to D8-5 |
| 6 | Address of the shop at run time, files keep their address across deploys, compression | D9-1, D9-4, D10-1 |

Not done, and why:

| Idea | Why not |
| --- | --- |
| Rewrites from `/shop?x` to a second route | The client cache of Next.js predicts the tree of `/shop?x` from `/shop`; two wrong guesses are a full page load |
| `isrFlushToDisk: false` against junk pages | 400 junk addresses pushed all real pages out, memory rose to 500 MB, the image's fallback came back |
| Storing nothing of React's outlined boundaries (`progressiveChunkSize`) | Patched in an experiment: 250 ms on the product page, nothing on home and article. No option in Next.js |
| `experimental.inlineCss` | First paint earlier, but 0.7 MB more per stored page against a page cache of 50 MB |
| Outbox for lost messages | A lost message is bounded by `revalidate`: 5 minutes for prices, 1 hour for texts, and checkout never uses the page's price |
| Tag for the alternative text of a picture | Every entry would carry it; one corrected text would clear the shop. Bounded by the lifetime |
| View Transitions | Owner decision 4, and no gain in speed |
| Full prefetch of the shop | Measured worse: the press waits 1.2 s for the grid instead of showing the frame after 0.25 s |

## Phases 2 to 6: decisions

- **`ensureStatic = "navigation"`** on every stored route with a parameter. A new address waits for the finished page, so its
  status is right; the warm-up makes the wait rare.
- **`/shop` and `/blogs`** are left out of the image (`skipInBuild`): there is no neutral form of a listing. The first visitor
  of an image without a warm-up gets the frame and the real products after it.
- **Fallback profile without an end** (`expire` one year): an image is always older than a short `expire`, and an expired page
  is rendered while the visitor waits. With the CMS down that was a 500 on nearly every page.
- **`catalog` keeps a page for a day** and renews it after five minutes. The price of a page that nobody opened for hours can
  be old once when its message was lost; the other choice was an error page in every longer outage of the CMS.
- **The first filter changes the route.** The first version carried focus, folds and scroll across; the review showed that a
  half-typed price still got lost. So the panel, the bar of the phone and the title moved into the layout of the listing.
- **Foreign parameters** such as `utm` are not carried from page to page any more. The visit is counted where it starts.
- **Reviews are part of the product page.** When only they fail, a page that is not stored yet answers 500; a stored one stays.
