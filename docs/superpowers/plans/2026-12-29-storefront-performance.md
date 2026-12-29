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
| 1 | Can the four `revalidate=false` pages (`/`, `/shop`, `/blogs`, `/privacy`) receive real content after a deploy? | Settled in Phase 0 | open |
| 2 | LCP, INP, CLS and behaviour under load: no number exists. | Settled in Phase 0 | open |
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

- [ ] 0.1 Skills `next-partial-prefetching-adoption`, `next-cache-components-optimizer` present, committed alone.
- [ ] 0.2 Machine: Node 24, pnpm of `package.json`, Bun 1.4.4, PostgreSQL started.
- [ ] 0.3 Gates on the untouched checkout, failures recorded before the first change.
- [ ] 0.4 Real stack in production mode (seed `demo`, standalone web, compressing proxy, production limits).
- [ ] 0.5 Proof of the central assumption, for the four pages and for the generic shells, flag off and on.
- [ ] 0.6 Rig and baseline: home, listing, category, product, article, cart; phone and desktop; cold and warm; median and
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

