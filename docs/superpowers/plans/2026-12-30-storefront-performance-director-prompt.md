ultracode: carry out the storefront performance big bang described here, from baseline to rewritten documentation, and deliver it as one draft pull request.

## Goal and why

This repository is a white-label shop template. Every shop starts as a copy of it, so each millisecond won here is won in every future shop, and each mistake is copied too. The owner wants the fastest storefront that the Next.js Cache Components architecture allows, built the way the framework intends, and accepts a big bang to get it: nothing here is in production, so replace a weak structure outright instead of keeping the old one beside the new one.

The work is finished when all of these are true:

1. A visitor who opens a page gets real content fast, also in the first minutes after a deploy.
2. A visitor who follows an internal link sees the header, the page frame and the known content at once, and only the truly dynamic parts stream in.
3. A change in the CMS reaches the storefront quickly and clears only what it affects.
4. Every claim above has a before and after measurement in the repository and a test that goes red when it regresses.
5. The documentation describes the finished system as a template and tells the next agent how to continue.

## How to run this session

- This is one overnight run, and the owner reads the result in the morning. Quality comes first, before speed and before the number of finished phases. Carry on through all phases in this one turn: a progress report belongs in the plan and the pull request, and ending the turn early leaves the night unused.
- When a command or an agent runs in the background, do other useful work or wait for it with a command that returns when it ends. An idle machine pauses.
- Finish one phase completely before you start the next, so that the branch is mergeable after every phase. When time or usage runs short, leave out later improvements, never the checks. Phase 7 always runs for the state that was reached; phases that were not finished become the first entries of `docs/ROADMAP.md`.
- Nobody is watching. Decide, record the decision and its reason, and continue. The section "Hard stops" lists the only cases that need the owner.
- Run on a work branch, `perf/storefront-big-bang` unless the session already gave you one. A push to `main` publishes container images, so `main` receives this work only when the owner merges the pull request.
- Commit and push each finished task. A paused cloud machine can be reclaimed, and unpushed work is lost with it.
- Open the draft pull request after Phase 0 and keep its description current. `gh pr` is rejected by the GitHub proxy of a cloud session; use the built-in GitHub tools or `gh api`.
- Your first commit is the plan: one file, `docs/superpowers/plans/<date>-storefront-performance.md`, whose sections are the phases. Copy the goal, the owner decisions, the hard stops and the open questions of this prompt into it, so that it stands alone. Write results into it as you go. After a context summary, read it again before you continue.
- `AGENTS.md` applies in full. Load the skills it names for each task; `next-partial-prefetching-adoption`, `next-cache-components-optimizer`, `vercel-react-best-practices`, `core-web-vitals`, `payload-revalidate`, `nexload-way`, `tdd`, `logger` and `writing-for-agents` all have a place here.
- Where a skill and the documentation bundled with the installed Next.js (`apps/web/node_modules/next/dist/docs/`) disagree, the bundled documentation wins: the skills follow a newer branch of Next.js than the one installed.
- Commands: the Bash tool waits at most 10 minutes. Run builds and servers in the background, and run independent checks at the same time. Build only one Next.js app at a time, and run nothing else while you measure. Send long build and test output to a file and read the errors and the summary from it.

### Workflows

Use the Workflow tool for the audit of Phase 1, for the review after each build phase and for the reader test of Phase 7, and read each result before you shape the next one. If the tool is not available, do the same with parallel subagents.

- Fan out for reading, auditing and reviewing. Give each agent one dimension and ask for evidence as `path:line` or command output.
- Keep one writer per set of files. Two agents that edit at the same time need separate worktrees.
- Give findings to a second agent that tries to refute them before you act on them. Treat a warning from another agent as a claim to check, not as a rule.
- Every new agent reads the code from zero, and that is most of its cost. Use one where a fresh view or real breadth improves the result, and give it the findings and paths you already have. The build phases are one dependent chain: do them in the main session.
- Measurements run alone and in the main session, never inside a fan-out: parallel load falsifies them.

## Owner decisions (settled)

1. `next build` works with no CMS reachable. The important pages are built with real content right after the deploy, by a warm-up.
2. One web instance. Redis and `use cache: remote` are out of scope.
3. The CDN caches assets only, not HTML or RSC, because `revalidateTag` does not reach it. See `docs/operations/MIZBANCLOUD-CACHE.md`.
4. The visual design stays as it is: white page background `#ffffff`, one light theme, flat forms in a card, a closed home page. A skeleton or a loading state is new design: build it from the existing system.
5. Service boundaries stay as in `docs/architecture/SERVICE-BOUNDARIES.md`.
6. Development dependencies needed for the test rig (`@playwright/test`, `@next/playwright` and the like) are approved. A new runtime dependency needs a measured gain, written into the plan.

## What is known, and how well

Read on commit `c681c208`. Line numbers move; confirm each one before you use it.

**Measured** in an isolated copy, built without a CMS, on a developer laptop:

- The build passes, 40 of 40 pages, and warns that `partialPrefetching` is not set.
- The prerendered shells of the dynamic routes are nearly empty: `/shop/[slug]` 3677 bytes, `/shop/c/[slug]` 3677, `/blogs/[slug]` 3515, `/[slug]` 3434, with no header, `main` or footer in them. `/shop` has 19347 bytes and `/` has 15739, with all three.
- An experiment that replaced the pathname in `OverlayProvider` by an empty string and set `partialPrefetching: true` raised the four shells to 15447, 14667, 14183 and 14350 bytes, with header, `main` and footer. Both changes were made together, so the share of each is unknown. The empty string is an experiment, not the fix: the provider needs the real pathname.
- `/`, `/shop`, `/blogs` and `/privacy` get `revalidate=false` in the prerender manifest when the build has no CMS.
- With the CMS down, an unknown product answers HTTP 200 with the not-found content.
- "Unexpected cache miss after cache warming phase" appears in the build log 12 times before and 14 times after the experiment. The cause is unknown.

**Read in the source:**

- `apps/web/src/shared/ui/overlay.provider.client.tsx:43` calls `usePathname()` around the whole storefront. More readers at layout level: `_header-bar`, `_header-category-menu`, `_mobile-navigation-drawer` and `_analytics-script` in `site-chrome`, `mobile-search-sheet` in `search`, `top-banner` and `contact-fab` in `contact-channels`, `shell.layout.client.tsx` in `account`, `_listing.provider.client.tsx` in `catalog`.
- `apps/web/src/modules/catalog/product.page.server.tsx` waits for the related products, the reviews and the chrome together before it renders anything. It also turns every error of `getProduct` into `null` and then calls `notFound()`, so an unreachable CMS looks like a missing product. `product-route.page.server.tsx`, `articles/post.page.server.tsx` and `articles/detail-route.page.server.tsx` do the same.
- `shop.page.server.tsx` waits for `searchParams` in one large Suspense. The category routes wait for `params` outside Suspense.
- `HeaderCart` in `site-chrome/header.comp.server.tsx` reads cookies and calls the cart API, but only for a visitor with a session or guest cookie. The App Shell of an ordinary link includes cookie data, so prefetching can multiply these calls.
- There are two caches. `use cache` entries live in memory, are keyed by the deployment id and start empty after every deploy. The page cache is separate, on disk and in memory, and ships in the image with the pages and shells that the build prerendered without a CMS. The warm-up has to fill the first and replace the second.
- Lifetimes decide what may enter a shell, and nothing warns when content is left out. According to the bundled `cacheLife.md`, a `stale` under 5 minutes keeps content out of the App Shell, and an `expire` under 5 minutes or a `stale` under 30 seconds keeps it out of every prerender. The profile `catalog` has `stale: 60`; `volatile` has `expire: 60`. When the CMS fails, the chrome falls back to `volatile`.
- Without `partialPrefetching`, a route that waits for `params` inside Suspense never gets a stored page of its own URL (bundled guide `incremental-static-regeneration-cache-components.md`).
- An error that leaves a `use cache` function loses its class and code in production. A check in the caller passes in development and in unit tests and fails in production. `getLegalPage` in `apps/web/src/modules/content/cms-reads.service.server.ts` shows the working form: decide inside the cached function, return `null` for not found, rethrow the rest.
- `next.config.ts` sets `compress: false`, and nothing in the repository says what compresses HTML, RSC and JavaScript in production.
- `about.page.server.tsx` and `legal-route.page.server.tsx` call `connection()` so that the build needs no CMS.
- In `apps/cms/src/modules/integration/cache-tags.util.ts` every product change sends the broad tags `catalog` and `products`. `apps/cms/src/modules/search/sync.job.ts` runs every 10 seconds and sends them too when it changed something.
- Delivery of the tags is not durable (`docs/operations/HEALTH-AND-INVALIDATION.md`). A lost message leaves an entry stale until its profile expires, so a longer lifetime makes a lost message worse.
- Production limits of the web container: 1 CPU, 512 MB memory, 384 MB heap (`docker-compose.prod.yml`). The host is shared.

**Unknown, and yours to settle:**

- Whether the four `revalidate=false` pages can receive real content after a deploy at all. This is the assumption the whole design stands on.
- LCP, INP, CLS and behaviour under load. No number exists yet.

## Hard stops

Stop the affected work for these, and only these:

- Phase 0 proves that a build without a CMS cannot be warmed into real content by any means the framework documents.
- A step needs a real secret, a deployed server or a remote database.
- A gain requires breaking one of the owner decisions.
- A step would delete a document or a data file that you did not create and that Phase 7 does not name.

At a hard stop: commit and push, write the question with your recommendation into the plan and the pull request, and continue with every phase that does not depend on the answer.

## Phase 0: ground, baseline and proof

1. **Skills.** Check that `next-partial-prefetching-adoption` and `next-cache-components-optimizer` stand in `.claude/skills`. If one is missing, install both and commit them alone:

   ```bash
   npx -y skills add vercel/next.js --skill next-partial-prefetching-adoption next-cache-components-optimizer --agent claude-code universal --copy -y
   ```

   If they were not present when the session started, read their `SKILL.md` files directly. If the installation fails twice, record it, work from the bundled guides `adopting-partial-prefetching.md`, `optimizing-the-static-shell.md`, `instant-navigation.md` and `optimizing-prefetching.md`, and leave the skills out of the registries in Phase 7. Both assume a browser tool; use Playwright with the installed Chrome (`CHROME_PATH`) and download no browser.

2. **Machine.** Use Node 24 (`/opt/node24/bin` on a cloud machine) and pnpm from `package.json`, and Bun 1.4.4 as in the `test` job of `.github/workflows/build-lint.yml` (its build job still pins an older Bun, on which tests fail). The `test` job also holds the placeholder environment and the way to create a throw-away key pair. PostgreSQL is installed but stopped (`service postgresql start`).
3. **Gates on the untouched checkout.** Run everything in `AGENTS.md` section 7 plus `bun test` in every workspace that has tests, with a test database. Record what fails before your first change, so that a difference of the machine is not blamed on your work.
4. **Real stack.** Build and start CMS, API and web in production mode against a throw-away local database.
   - Seed level `demo`: only this level writes the service account that the API needs for the cart, reviews and legal texts. It refuses `NODE_ENV=production`, so leave that unset for the seed command alone. Set `CMS_SEED_ADMIN_PASSWORD` and `CMS_SEED_SERVICE_API_KEY` to generated values and give the API the same key in `CMS_SERVICE_AUTHORIZATION`.
   - Run web as `apps/web/Dockerfile` does: a build with its own `BUILD_REV`, then the standalone `server.js` with `.next/static` and `public` beside it. `next start` does not fit `output: "standalone"`.
   - Put a compressing proxy in front of web for browser measurements, and record raw and compressed bytes. Name the unverified compression of the real edge as an open question for the owner.
   - Run the web process with the production limits, in Docker or with `systemd-run`, `taskset` or a heap cap when Docker is not usable. Write down which limits you could reproduce.
5. **Proof of the central assumption.** Build web with no CMS reachable, start it against the seeded CMS, and find out how `/`, `/shop`, `/blogs`, `/privacy`, one category, one product and one article come to hold real content without a rebuild. Try the documented ways: a tag or path revalidation followed by a request, a different place for the cache boundary, a different `cacheLife` for the empty answer. Test each with `partialPrefetching` off and on; a "no" with the flag off proves nothing. Check the HTML that a second, cold visitor receives.
   Prove the same for the generic shells of the dynamic routes, which serve every URL that nobody has opened yet: after the warm-up, open and link to a product that was never requested, and check that its first bytes hold the real menu and footer, not the fallback.
6. **Rig and baseline.** Build a repeatable measurement that one command starts and that finishes in a few minutes: at least home, listing, category, product, article and cart, on a throttled phone profile and on desktop, cold and warm, several runs with median and spread. Record TTFB, LCP, CLS, an INP proxy from real interactions, transferred HTML, RSC and JavaScript, shell bytes, requests to the CMS and API per navigation, and memory and latency under parallel load. Measure navigation for two visitors, one without cookies and one with a guest cart that holds an item. Commit the baseline table.
   Use `instant()` from `@next/playwright` as a pass or fail test of what a navigation shows at once, not as a timer. It needs a separate test build with `experimental.exposeTestingApiInProductionBuild`, switched by an environment variable that is off by default and absent from the Dockerfile. Take all timings from the normal build.

**Done when** the plan holds the gate results, the baseline table and a yes or no to the proof with its evidence. Phases 1 to 6 start after that.

## Phase 1: audit every dimension

The section "What is known" is your starting point: extend it, do not discover it again. Run five agents with two related dimensions each, have one agent per batch refute the findings, then rank what survives by measured or estimated effect on the visitor:

1. Shells and Suspense boundaries of every route, including account, auth, cart, checkout and search.
2. Cache boundaries, keys, profiles and lifetimes: what is cached twice, too broadly, or not at all.
3. Invalidation: each CMS change, the tags it sends, the entries it clears, and what happens when the message is lost.
4. Prefetching: each internal link, its cost, and the load it puts on CMS and API.
5. Data access: waterfalls, over-fetching and missing indexes behind the storefront reads in CMS.
6. Client JavaScript: client boundaries, bundle per route, hydration, HeroUI imports, third-party scripts, and whether React Compiler helps (`babel-plugin-react-compiler` is installed and not enabled).
7. Images, fonts and CSS: LCP image priority and sizes, formats, font loading, layout shift.
8. Interaction and navigation: INP, pending states, View Transitions where they serve the navigation.
9. Runtime: memory under the 384 MB heap, cache size, start time, compression, headers and CDN rules for assets.
10. Correctness that the cache touches: error against not found, status codes, metadata and sitemap, private data in a shared cache.

**Done when** each dimension has a list of findings with evidence or a stated "nothing found, checked this way", and the plan orders the tasks of Phases 2 to 6 by effect. A finding with no visible effect is recorded and left.

## Phases 2 to 6: build

The order below follows dependencies. Change it when the audit gives a reason, and write the reason down.

- **Phase 2, shells.** Enable `partialPrefetching` first, because the shells and the stored pages depend on it. Then move every request-time read (pathname, params, search params, cookies) out of the layouts and into the smallest component that needs it. Every storefront route has header, frame and footer in its shell.
- **Phase 3, pages.** Split each page so that the main content does not wait for secondary content such as reviews and related products. Separate "not found" from "CMS unavailable": the first is a real 404 as far as streaming allows, the second is an error that no cache keeps. Test this on a production build. Pages and chrome that are prerendered without a CMS keep a fallback, because an error there breaks the build.
- **Phase 4, prefetching.** Tune the links. Give full prefetching only to links whose gain you measured, after you know what the cart read costs.
- **Phase 5, cache and invalidation.** One documented profile per kind of data, chosen against the lifetime limits above and against the price that an open tab may show too long, narrow tags in the shared map of `packages/contracts`, and CMS rules that send only what changed. Price and stock stay correct at checkout whatever the page shows.
- **Phase 6, deploy and runtime.** The warm-up: it starts by itself after a deploy, covers the important pages and the generic shells, limits its own parallelism, logs through `@repo/observability`, and never keeps the web from starting or turning healthy when the CMS is down; it then tries again. Add the runtime, asset and JavaScript improvements that the audit ranked.

For each task: a red test first, then the change, then the related gates, then a measurement of the routes it touches. Keep a change that measures no better only when correctness or simplicity justifies it; otherwise revert it. After each task run the tests and measurements of what it touched; after each phase run all gates and the full measurement. After each phase, review the diff with fresh agents for correctness, caching of private data and repository rules, and fix what holds up.

**Done when** the same command as in Phase 0 produces the after table under the same conditions, no route is worse outside the spread of the runs unless the plan explains the trade, all gates pass, and CI runs the new regression tests in reasonable time.

## Phase 7: rewrite the documentation

Load `writing-for-agents` and follow it. The reader is an agent that starts cold in a copy of this repository or in the template itself. Write what the reader cannot find by looking: conventions, reasons, pitfalls. Leave out nothing that a wrong guess would make expensive.

**The message each entry document must carry:** this repository is a template, not a shop; a shop is a copy with its own remote; what belongs in the template and what belongs in the copy.

| Document                                                                                             | Target                                                                                                                                                                                                                                                                                                                                            |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture/STOREFRONT-PERFORMANCE.md` (new)                                                  | The single source of truth for rendering, caching, prefetching, invalidation and warm-up: the model, the rules with their reasons, the table of cache profiles and tags, how to add a route, a cached read, an entity or a link, how to measure, the budgets that the tests enforce, and the ways that were tried and rejected with their numbers |
| `docs/ROADMAP.md` (new)                                                                              | How to continue: the state reached, the next steps in order of value, each with its goal, its starting files and its completion criterion, and the conditions under which a settled decision should be opened again, such as a second web instance                                                                                                |
| `AGENTS.md`                                                                                          | Template status at the top; the new skills in the routing table; a pointer to the performance document that names when to open it; every line still true and still needed                                                                                                                                                                         |
| `apps/web/AGENTS.md`, `apps/web/README.md`, `apps/web/CONTRIBUTING.md`                               | Agree with the finished code and point to the source of truth instead of repeating it; the skill registry lists the new skills                                                                                                                                                                                                                    |
| `README.md`, `docs/architecture/PROJECT-KNOWLEDGE-BASE.md`                                           | Template status, a current map of the system and the documents                                                                                                                                                                                                                                                                                    |
| `docs/operations/HEALTH-AND-INVALIDATION.md`, `V2-RELEASE.md`, `MIZBANCLOUD-CACHE.md`, `NEW-SHOP.md` | The new invalidation, the warm-up in the release steps, the first start of a new shop with an empty cache                                                                                                                                                                                                                                         |
| Every other living document under `docs/architecture`, `docs/design`, `docs/operations`              | Read against the code; correct what is untrue, merge what is said twice, keep each fact in one place                                                                                                                                                                                                                                              |

`docs/superpowers`, `docs/product`, `docs/migration` and `output` are history. Leave them unchanged apart from your own plan, make sure no living document sends a reader there for current rules, and list in the pull request which files you recommend deleting.

**Done when** a fresh agent that receives only the repository answers these correctly from the documents: what this repository is, where to start a new shop, how to add a cached product section with correct invalidation, how to add a route with an instant shell, how to prove that a change did not slow the storefront, and what to work on next. Run that test with a new agent for each question, compare the answers with the code, and repair the document behind every wrong answer. Every path and command named in a living document exists.

## Final report

Write it in Persian, for the owner, and lead with the result: the before and after table for the main routes, what a visitor notices, what changed in each phase in a line or two, what was tried and dropped, which gates ran with which result, open questions with your recommendation, and the link of the pull request. Say plainly what was not measured or not reproduced.
