# Meilisearch Product Search Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Storefront text search (search page and header suggestions) is served by Meilisearch with typo tolerance, relevance ranking and facet counts. Postgres stays the source of truth and the fallback.

**Architecture:** Meilisearch is a derived, rebuildable index owned only by `apps/cms`. Catalog writes add an `outbox-events` row in the same transaction. A Payload job claims these rows and writes state-based documents (it re-reads the product from Postgres; it never applies deltas). `listStorefrontProducts` asks Meilisearch for ordered product ids and facets when a `query` is present. It builds the cards from Postgres with the existing mapper. If Meilisearch fails, it falls back to the current `searchKey` path. After each successful sync batch commits, the job revalidates the storefront `catalog` and `products` cache tags. This way a search page cached between the catalog write and the index update does not stay stale.

**Tech Stack:** Meilisearch `getmeili/meilisearch:v1.37` (Community Edition, MIT), npm `meilisearch` JS client, Payload jobs, Zod 4, ts-pattern, Bun test.

**Revised:** 2026-12-16, after the SDK SMS/payment restructure. The catalog, `outbox-events` and the projector claim code did not change, so the design stands.

**Spec:** Decisions made in the 2026-12-15/16 sessions, recorded by Task 1 in `docs/architecture/decisions/2026-12-meilisearch.md`. The ADR is the spec. Executors read it first.

## Global Constraints

- Only `apps/cms` talks to Meilisearch. `apps/api` and `apps/web` are unchanged except through contracts. No `apps/* → apps/*` imports.
- Meilisearch never gets a public port. It is only on the `nexload-internal` network. `MEILI_ENV=production` and `MEILI_MASTER_KEY` are required in production.
- The CMS uses a scoped API key (`MEILISEARCH_API_KEY`), never the master key.
- Pin the image tag exactly: `getmeili/meilisearch:v1.37`. Never use `latest`.
- Index uid: `products`. Temporary rebuild index uid: `products_rebuild`. Primary key: `id`.
- Only published products are in the index. Unpublished and deleted products are deleted from it.
- Normalize all indexed text and every query with `toSearchIndexText` from `@nexload-sdk/persian/text`. Do not hand-write Persian normalization (SDK ownership rule).
- Env goes through the existing `createEnv` in `apps/cms/src/shared/lib/env.constants.ts`. `@nexload-sdk/env` is forbidden.
- Logging follows the `logger` skill through the existing CMS helpers (`currentCmsLogger`, `logCmsJobItemError`). No `console.*`.
- Branch on outbox event `type` with `match(...).exhaustive()` (ts-pattern skill).
- Parse every Meilisearch response the code reads (hit ids, facet distribution) with Zod before use.
- Meilisearch is used only when `listStorefrontProducts.input.query` is non-empty after normalization. Listings without a query keep the current Postgres path.
- With a query, `sort: "newest"` means relevance first, newest as tie-breaker (ranking rules, Task 3). `price-asc` and `price-desc` sort by `minPrice`.
- Search timeout from the CMS to Meilisearch: `800` ms. After that the request falls back to Postgres.
- After a sync batch is marked delivered and its transaction has committed, call `revalidator.send({ tags: [CACHE_TAGS.catalog, CACHE_TAGS.products] })`. `revalidator` is the existing one from `@/modules/integration`, and `CACHE_TAGS` comes from `@repo/contracts/cache-tags`.
  - Never call it inside a hook or inside an open transaction (payload-revalidate skill).
  - A failed send is logged as `warn`. It does not fail the batch, because the index is already correct.
- No database migration: the outbox `type` column is text, and the index lives outside Postgres. The project is not in production, so any baseline changes regenerate migrations rather than adding soft ones.
- Never edit `apps/cms/src/generated/` by hand. Run `pnpm --filter cms generate:types` after a schema change.

## Review Focus

1. **Meilisearch down, slow, or holding an empty index:** search still answers from Postgres, with no 5xx. Tested in Task 7.
2. **A product unpublished or deleted:** it disappears from results, even before the sync job runs. The hydration step drops any id that is not published in Postgres. Tested in Tasks 6 and 7.
3. **Search page cached between a publish and the index update:** the first revalidation fires at commit, before Meilisearch has the product. The storefront must not keep a result without the new product. Tested in Task 6 (the sync revalidates after the batch commits).
4. **A category or tag slug containing `"` or `\`:** it cannot break or widen the Meilisearch filter. Tested in Task 7.
5. **Price range on multi-variant products:** a product with active variants at 100 and 500 must not match the range 200–300. Pinned by a real-Meilisearch test in Task 7. The test is skipped when `MEILISEARCH_TEST_URL` is unset.

---

### Task 1: ADR, Meilisearch service and env

**Files:**
- Create: `docs/architecture/decisions/2026-12-meilisearch.md`
- Create: `docs/operations/meilisearch.md`
- Modify: `docker-compose.prod.yml` (new `meilisearch` service, `meili_data` volume, CMS env)
- Modify: `.env.example`, `apps/cms/.env.example`
- Modify: `apps/cms/src/shared/lib/env.constants.ts`

**Interfaces:**
- Produces: `cmsEnv.meilisearchUrl: string` (default `""`) and `cmsEnv.meilisearchApiKey: string` (default `""`). An empty URL means search is disabled and every request uses Postgres.

- [ ] **Step 1: Write the ADR.** Format it like `docs/architecture/decisions/2026-12-jwt.md`. Content: the context (`ILIKE '%token%'` on `searchKey`, no ranking, no typos, no facets), the decision (Meilisearch over Manticore: less change and built-in typo/facets; costs more RAM and disk, mitigated by `--max-indexing-memory`), the ownership (CMS only), the sync (outbox), the fallback, and the alternatives that were rejected (`pg_trgm`, Manticore).
- [ ] **Step 2: Add the compose service.**
  - Image `getmeili/meilisearch:v1.37`, `restart: unless-stopped`, `expose: ["7700"]`, network `nexload-internal` only.
  - Volume `meili_data:/meili_data`.
  - Env: `MEILI_ENV: production`, `MEILI_MASTER_KEY: ${MEILI_MASTER_KEY:?MEILI_MASTER_KEY is required}`, `MEILI_NO_ANALYTICS: "true"`, `MEILI_MAX_INDEXING_MEMORY: 256Mb`.
  - Healthcheck: `curl -fsS http://127.0.0.1:7700/health`.
  - Resource limits: `memory: 768M`, `cpus: "1.00"`.
  - CMS env: `MEILISEARCH_URL: ${MEILISEARCH_URL:-http://meilisearch:7700}` and `MEILISEARCH_API_KEY: ${MEILISEARCH_API_KEY:-}`.
  - Do not add `depends_on` from CMS to Meilisearch: the CMS must boot without it.
- [ ] **Step 3: Add env vars.** Add `MEILISEARCH_URL` and `MEILISEARCH_API_KEY` to `createEnv` (`z.string().default("")`) and map them in `cmsEnv`. Add them to both `.env.example` files with a comment line each.
- [ ] **Step 4: Write the runbook** `docs/operations/meilisearch.md`:
  - The one-time scoped key creation, run with the master key from inside the network. Command: `POST /keys` with `actions: ["search","documents.*","indexes.*","settings.*","tasks.get"]`, `indexes: ["products","products_rebuild"]`, `expiresAt: null`.
  - How to force a rebuild (Task 6 event).
  - That the volume is disposable: delete it and the next job run rebuilds the index.
- [ ] **Step 5: Verify.** Run `docker compose -f docker-compose.prod.yml config >/dev/null`. Expected: exit 0, with every `${VAR:?…}` variable in the file set to a dummy value, `MEILI_MASTER_KEY` included. Then run `pnpm --filter cms check-types`. Expected: PASS.
- [ ] **Step 6: Commit** `chore(search): add Meilisearch service, env and ADR`.

### Task 2: Contracts for search events and facets

**Files:**
- Modify: `packages/contracts/src/modules/integration/outbox-event.schema.ts`
- Modify: `packages/contracts/src/modules/catalog/cms.contract.ts` (`listStorefrontProducts.output`)
- Modify: `packages/contracts/src/modules/catalog/api.contract.ts`, only if its `listing` output redeclares the shape instead of reusing the CMS one
- Test: `packages/contracts/src/modules/integration/outbox-event.schema.test.ts`, `packages/contracts/src/modules/catalog/cms.contract.test.ts` (create a file if it is missing)

**Interfaces:**
- Produces:
  - `searchOutboxEventSchema`: a discriminated union on `type`:
    - `{ type: "search.product.sync", payload: { productId: productEntity.idSchema } }`
    - `{ type: "search.catalog.rebuild", payload: {} }` (`z.object({}).strict()`)
  - `SearchOutboxEvent = z.infer<typeof searchOutboxEventSchema>`
  - `outboxEventSchema`: a discriminated union of every option of `notificationOutboxEventSchema` and `searchOutboxEventSchema`.
  - `storefrontFacetsSchema = z.object({ categories: z.record(z.string(), z.number().int().nonnegative()), tags: z.record(z.string(), z.number().int().nonnegative()) })`, and `StorefrontFacets = z.infer<typeof storefrontFacetsSchema>`.
  - `listStorefrontProducts.output.facets: storefrontFacetsSchema.nullable()`. `null` means facets are unavailable (no query, or the Postgres fallback).

- [ ] **Step 1: Write the failing tests.**
  - `searchOutboxEventSchema` accepts `{type:"search.product.sync",payload:{productId:5}}` and `{type:"search.catalog.rebuild",payload:{}}`.
  - It rejects `{type:"search.catalog.rebuild",payload:{x:1}}`.
  - `outboxEventSchema` accepts one notification event and one search event.
  - `notificationOutboxEventSchema` rejects a search event.
  - `listStorefrontProducts.output` parses `facets: null` and `facets: {categories:{caps:3},tags:{}}`.
- [ ] **Step 2: Run** `cd packages/contracts && bun test`. Expected: FAIL (the schemas do not exist).
- [ ] **Step 3: Implement** the schemas above. Export them through the existing `integration` and `cms` index files.
- [ ] **Step 4: Run** `cd packages/contracts && bun test && pnpm check-types`. Expected: the contracts pass. Type errors appear in `apps/cms` `listStorefrontProducts` (`facets` missing): set `facets: null` in every return of the current handler to fix them.
- [ ] **Step 5: Commit** `feat(contracts): search outbox events and storefront facets`.

### Task 3: Search module: document mapper, settings, index port

**Files:**
- Create: `apps/cms/src/modules/search/index.ts`
- Create: `apps/cms/src/modules/search/product-document.mapper.ts` + `.test.ts`
- Create: `apps/cms/src/modules/search/product-index.settings.ts`
- Create: `apps/cms/src/modules/search/product-index.port.ts`
- Create: `apps/cms/src/modules/search/meilisearch-product-index.adapter.ts`
- Modify: `apps/cms/package.json` (add `meilisearch` with `pnpm --filter cms add meilisearch`)

**Interfaces:**
- Produces:
  - `type ProductSearchDocument = { id: number; title: string; searchText: string; skus: string[]; categorySlugs: string[]; tagSlugs: string[]; prices: number[]; minPrice: number | null; createdAt: number }`. `createdAt` is epoch ms.
  - `toProductSearchDocument(input: { product: Product; variants: ProductVariant[]; categories: Array<{ slug: string; title: string; parentSlug: string | null }>; tags: Array<{ slug: string; title: string }> }): ProductSearchDocument`.
  - `PRODUCT_INDEX_UID = "products"`, `PRODUCT_REBUILD_INDEX_UID = "products_rebuild"`, `PRODUCT_INDEX_SETTINGS` (shape: Meilisearch `Settings`).
  - The `ProductIndexPort` interface:
    - `upsert(documents: ProductSearchDocument[]): Promise<void>`
    - `remove(ids: number[]): Promise<void>`
    - `replaceAll(documents: AsyncIterable<ProductSearchDocument[]>): Promise<void>`
    - `settingsDrifted(): Promise<boolean>`
    - `search(request: ProductSearchRequest, signal: AbortSignal): Promise<ProductSearchResult>`
  - `ProductSearchRequest = { text: string; filter: string[]; sort: string[]; page: number; pageSize: number }`
  - `ProductSearchResult = { ids: number[]; totalHits: number; facets: StorefrontFacets }`
  - `createMeilisearchProductIndex(url: string, apiKey: string): ProductIndexPort`
  - `productIndex(): ProductIndexPort | null`: a module singleton. It returns `null` when `cmsEnv.meilisearchUrl === ""`.

- [ ] **Step 1: Write the failing mapper tests.**
  - `searchText` equals `toSearchIndexText(title, ...variantTitles, ...skus, ...categoryTitles, ...tagTitles)`.
  - A title `"كلاه نقاب‌دار ۲"` and a query string `"کلاه نقابدار 2"` normalize to tokens that share every word: assert that `toSearchIndexText(query)` is a substring of `searchText`. This pins the Persian normalization rule in Global Constraints.
  - `prices` holds only the prices of active variants. `minPrice` is their minimum, or `null` when no variant is active.
  - `categorySlugs` includes each category's `parentSlug`, de-duplicated. This matches today's rule that a parent category lists its children's products.
  - `createdAt` equals `Date.parse(product.createdAt)`.
- [ ] **Step 2: Run** `cd apps/cms && bun test src/modules/search/product-document.mapper.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement the mapper.** It is a pure function and does not access Payload.
- [ ] **Step 4: Run the same test.** Expected: PASS.
- [ ] **Step 5: Write `PRODUCT_INDEX_SETTINGS`.**
  - `searchableAttributes: ["title","searchText","skus"]`
  - `filterableAttributes: ["categorySlugs","tagSlugs","prices"]`
  - `sortableAttributes: ["createdAt","minPrice"]`
  - `rankingRules: ["words","typo","proximity","attribute","sort","exactness","createdAt:desc"]`
  - `localizedAttributes: [{ attributePatterns: ["title","searchText"], locales: ["pes"] }]`
  - `faceting: { maxValuesPerFacet: 100 }`
  - `pagination: { maxTotalHits: 1000 }`
- [ ] **Step 6: Implement the adapter** on `MeiliSearch` from `meilisearch`.
  - `upsert` calls `addDocuments(docs, { primaryKey: "id" })`, then waits for the task with a 10 s timeout. It throws if the task status is not `succeeded`. `remove` does the same with `deleteDocuments`.
  - `replaceAll`: delete `products_rebuild` (ignore not-found), create it with `primaryKey: "id"`, apply the settings and wait, add each batch and wait, call `swapIndexes([{ indexes: ["products","products_rebuild"] }])` and wait, then delete `products_rebuild`. If `products` does not exist, create it empty first: swap needs both indexes.
  - `settingsDrifted`: return `true` if the index is missing. Otherwise compare `getSettings()` with `PRODUCT_INDEX_SETTINGS`, only on the keys set above.
  - `search`: send `q`, `filter`, `sort`, `page`, `hitsPerPage`, `facets: ["categorySlugs","tagSlugs"]` and `attributesToRetrieve: ["id"]`. Parse the response with Zod into `ProductSearchResult`. Map `facetDistribution.categorySlugs` to `categories` and `tagSlugs` to `tags`.
- [ ] **Step 7: Run** `cd apps/cms && pnpm check-types && pnpm lint`. Expected: PASS.
- [ ] **Step 8: Commit** `feat(search): product search document, settings and Meilisearch adapter`.

### Task 4: Shared outbox claiming

The search job needs the same claim, deliver and fail cycle as `projector.job.ts`. Extract it once instead of copying it.

**Files:**
- Create: `apps/cms/src/modules/integration/outbox-claim.service.ts`
- Modify: `apps/cms/src/modules/integration/index.ts`
- Modify: `apps/cms/src/modules/notifications/projector.job.ts`
- Test: `apps/cms/src/modules/notifications/projector.job.integration.test.ts` (existing, must stay green)
- Test: `apps/cms/src/modules/integration/outbox-claim.service.integration.test.ts`

**Interfaces:**
- Produces:
  - `claimOutboxEvents(req: PayloadRequest, options: { workerId: string; types: readonly string[]; limit: number; maxAttempts: number; claimTimeoutMs: number }): Promise<number[]>`
  - `markOutboxDelivered(req: PayloadRequest, eventId: number, workerId: string): Promise<boolean>`
  - `markOutboxFailed(req: PayloadRequest, eventId: number, options: { attempts: number; maxAttempts: number; workerId: string; errorCode: string }): Promise<boolean>`
  - The SQL, the backoff (`min(3_600_000, 2 ** attempts * 1_000)` ms) and the transaction handling move unchanged from `projector.job.ts`.

- [ ] **Step 1: Write a failing integration test.** It creates one `order.placed` event and one `search.product.sync` event. `claimOutboxEvents` with `types: ["search.product.sync"]` returns only the search event's id. A second call returns `[]`.
- [ ] **Step 2: Run** `cd apps/cms && bun test src/modules/integration/outbox-claim.service.integration.test.ts`. Expected: FAIL.
- [ ] **Step 3: Move the three functions** into `outbox-claim.service.ts` with the options above. Make `projector.job.ts` call them with its current constants (`MAX_PROJECTION_ATTEMPTS`, `PROJECTION_CLAIM_TIMEOUT_MS`, `CLAIM_LIMIT`, `"NOTIFICATION_PROJECTION_FAILED"`).
- [ ] **Step 4: Run** `cd apps/cms && bun test src/modules/integration src/modules/notifications`. Expected: PASS, including the unchanged projector integration test.
- [ ] **Step 5: Commit** `refactor(integration): shared outbox claim service`.

### Task 5: Enqueue search sync from catalog writes

**Files:**
- Create: `apps/cms/src/modules/search/enqueue.service.ts`
- Create: `apps/cms/src/modules/search/sync-hooks.ts`
- Modify: `apps/cms/src/modules/catalog/product.collection.ts`, `product-variant.collection.ts`, `product-category.collection.ts`, `product-tag.collection.ts`, `category.collection.ts`, `tag.collection.ts` (add the hooks next to the existing `revalidator.hooks(...)` spread; keep the existing hooks)
- Test: `apps/cms/src/modules/search/sync-hooks.integration.test.ts`

**Interfaces:**
- Consumes: `searchOutboxEventSchema` (Task 2).
- Produces:
  - `enqueueProductSearchSync(req: PayloadRequest, productId: number): Promise<void>`
  - `enqueueCatalogSearchRebuild(req: PayloadRequest): Promise<void>`
  - Both create an `outbox-events` row with `req`, so the row joins the caller's transaction. Use `overrideAccess: true` with a comment: this is a system write, and staff who are not admins edit products.
  - The rows have `aggregate: "product"` or `"catalog"`, `status: "pending"` and `nextAttemptAt: now`.
  - Hook factories:
    - `productSearchHooks()`: `afterChange` and `afterDelete` on `products`, using `doc.id`.
    - `productRelationSearchHooks()`: on `product-variants`, `product-categories` and `product-tags`. It uses `relationId(doc.product)`, and also `previousDoc.product` when it changed.
    - `taxonomySearchHooks(fields: readonly string[])`: on `categories` with `["slug","title","parent"]` and on `tags` with `["slug","title"]`. It enqueues a rebuild only when one of those fields changed, or on delete.

- [ ] **Step 1: Write the failing integration tests.**
  1. Updating a variant's `price` creates exactly one `search.product.sync` row with `payload.productId` equal to the variant's product.
  2. A product update inside a transaction that is then killed leaves no search row (rollback safety).
  3. Renaming a tag's `title` creates one `search.catalog.rebuild` row. Changing only a field outside the list creates none.
  4. Deleting a product creates a `search.product.sync` row for its id.
- [ ] **Step 2: Run** `cd apps/cms && bun test src/modules/search/sync-hooks.integration.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the services and the hook factories. Wire them into the six collections.
- [ ] **Step 4: Run the same test.** Expected: PASS.
- [ ] **Step 5: Run** `cd apps/cms && bun test src/modules/catalog`. Expected: PASS: the existing catalog tests still pass with the extra outbox writes.
- [ ] **Step 6: Commit** `feat(search): enqueue index sync from catalog writes`.

### Task 6: Index sync job

**Files:**
- Create: `apps/cms/src/modules/search/sync-plan.util.ts` + `.test.ts`
- Create: `apps/cms/src/modules/search/product-document.loader.ts`
- Create: `apps/cms/src/modules/search/sync.job.ts`
- Test: `apps/cms/src/modules/search/sync.job.integration.test.ts` (uses an in-memory `ProductIndexPort` fake)
- Modify: `apps/cms/src/payload.config.ts` (task, plus queue `search` in `autoRun`)

**Interfaces:**
- Consumes: `claimOutboxEvents`, `markOutboxDelivered`, `markOutboxFailed` (Task 4); `ProductIndexPort`, `productIndex()`, `toProductSearchDocument` (Task 3); `searchOutboxEventSchema` (Task 2). Also the existing `revalidator` (`@/modules/integration`) and `CACHE_TAGS` (`@repo/contracts/cache-tags`).
- Produces:
  - `planSearchSync(events: SearchOutboxEvent[]): { rebuild: boolean; productIds: number[] }`. The ids are unique and sorted. `rebuild` is true if any event is `search.catalog.rebuild`. When it is true, `productIds` is `[]`.
  - `loadProductSearchDocuments(req, productIds: number[]): Promise<{ upserts: ProductSearchDocument[]; removals: number[] }>`. It reads with `overrideAccess: true` and `depth: 0`. Every product that is missing or not `status === "published"` goes to `removals`.
  - `allPublishedProductDocuments(req): AsyncIterable<ProductSearchDocument[]>` yields batches of 500.
  - `runSearchSync(req, index: ProductIndexPort, workerId: string, revalidate: Pick<Revalidator, "send">): Promise<{ synced: number; removed: number; rebuilt: boolean; failed: number }>`
  - `searchSyncJob: TaskConfig`: slug `syncSearchIndex`, schedule `[{ cron: "*/10 * * * * *", queue: "search" }]`, wrapped in `withCmsJob` like `notificationProjectorJob`. When `productIndex()` is `null`, it returns without claiming anything. The job passes the shared `revalidator`. `Revalidator` is the type `createRevalidator` returns.

- [ ] **Step 1: Write the failing unit tests for `planSearchSync`.**
  - Three sync events for products 5, 5 and 2 give `{rebuild:false, productIds:[2,5]}`.
  - Any rebuild event gives `{rebuild:true, productIds:[]}`.
  - An empty list gives `{rebuild:false, productIds:[]}`.
- [ ] **Step 2: Run** `cd apps/cms && bun test src/modules/search/sync-plan.util.test.ts`. Expected: FAIL. Implement it with ts-pattern `.exhaustive()` on `type`, then re-run. Expected: PASS.
- [ ] **Step 3: Write the failing integration tests for `runSearchSync`** with the fake port:
  1. Publish product A, run: the fake holds A, with `minPrice` from its active variant. The test revalidator (`createTestRevalidator()` from `@nexload-sdk/payload-revalidate/testing`, then `await revalidator.flush()`) records exactly one call, with tags `catalog` and `products`.
  2. Unpublish A, run: A is removed from the fake.
  3. When `settingsDrifted()` returns true, the run calls `replaceAll` with every published product, even with no events.
  4. When the fake's `upsert` throws, every claimed event ends `status: "failed"` with `lastError: "SEARCH_SYNC_FAILED"`, and the next run retries after `nextAttemptAt`. The test revalidator records no call.
  5. A rebuild event calls `replaceAll` once, and its events are marked delivered.
- [ ] **Step 4: Run** `cd apps/cms && bun test src/modules/search/sync.job.integration.test.ts`. Expected: FAIL.
- [ ] **Step 5: Implement `runSearchSync`** in this order:
  1. `settingsDrifted()`: if true, run a full `replaceAll` first.
  2. Claim the search event types (`limit: 200`, `maxAttempts: 10`, `claimTimeoutMs: 600_000`).
  3. Load and parse the events, then run `planSearchSync`.
  4. Either a rebuild, or one `upsert` and one `remove`.
  5. Mark every claimed event delivered inside `initTransaction`/`commitTransaction`.
  6. After the commit, when anything was upserted, removed or rebuilt, `await revalidate.send({ tags: [CACHE_TAGS.catalog, CACHE_TAGS.products] })` in a `try`. On failure, log `warn` event `search.sync.revalidate_failed`.

  On any error in steps 1–5, mark all of them failed with `errorCode: "SEARCH_SYNC_FAILED"` and log each one with `logCmsJobItemError("syncSearchIndex", id, error, "CMS search sync item failed")`.

  Batching is all-or-nothing: the document writes are idempotent, so retrying the whole batch is safe.
- [ ] **Step 6: Run the same test.** Expected: PASS.
- [ ] **Step 7: Register the job.** Add `searchSyncJob` to `jobs.tasks` and `{ queue: "search" }` to `autoRun`. Confirm the six-field cron is accepted: run `pnpm --filter cms dev`. The log must show `syncSearchIndex` runs about every 10 s. If Payload rejects seconds, use `"* * * * *"` and record that in the ADR.
- [ ] **Step 8: Commit** `feat(search): outbox-driven Meilisearch sync job`.

### Task 7: Search read path with fallback

**Files:**
- Create: `apps/cms/src/modules/search/search-request.util.ts` + `.test.ts`
- Create: `apps/cms/src/modules/catalog/_product-cards.loader.ts` (extracted from the tail of `_storefront-products.operations.ts`)
- Modify: `apps/cms/src/modules/catalog/_storefront-products.operations.ts`
- Test: `apps/cms/src/modules/catalog/storefront-products.search.integration.test.ts` (fake port)
- Test: `apps/cms/src/modules/search/meilisearch-product-index.adapter.integration.test.ts`, gated with `describe.skipIf(!process.env.MEILISEARCH_TEST_URL)`

**Interfaces:**
- Consumes: `ProductIndexPort`, `productIndex()`, `ProductSearchRequest` (Task 3); `storefrontFacetsSchema` (Task 2).
- Produces:
  - `toProductSearchRequest(input: ListStorefrontProductsInput): ProductSearchRequest | null`. `ListStorefrontProductsInput` is the parsed input type the existing `CatalogHandlers["listStorefrontProducts"]` handler receives. It returns `null` when `toSearchIndexText(input.query ?? "")` is empty. Otherwise:
    - `text` is that normalized query, limited to the first 8 tokens.
    - `filter` has `categorySlugs = "<slug>"` for the category, one `tagSlugs = "<slug>"` per tag (AND), and `prices <min> TO <max>` (or `prices >= x` / `prices <= y`).
    - `sort`: `newest` gives `[]` (the ranking rules handle it), `price-asc` gives `["minPrice:asc"]`, `price-desc` gives `["minPrice:desc"]`.
  - `quoteFilterValue(value: string): string` wraps the value in `"` and escapes `\` and `"` with a backslash.
  - `loadProductCards(req, productIds: number[]): Promise<Array<ReturnType<typeof toProductCard>>>`: the existing variant, media and `toProductCard` code. It keeps the input order. It drops ids that are not published (`overrideAccess: false`, `status: published`).
  - `listStorefrontProductsHandler`: when `toProductSearchRequest` is not `null` and `productIndex()` is not `null`, it searches with `AbortSignal.timeout(800)`, then loads the cards. It returns `totalItems: result.totalHits`, `totalPages: ceil(totalHits / pageSize)` and `facets: result.facets`. On any thrown error, it logs `warn` with event `catalog.search.fallback` (fields: `reason` = the error name, `durationMs`) and runs the current Postgres path, which returns `facets: null`.

- [ ] **Step 1: Write the failing `search-request` unit tests.**
  - The query `"  "` gives `null`.
  - A query of `"كلاه"` gives the same `text` as `"کلاه"`.
  - Ten words give eight tokens.
  - Tags `["a","b"]` give two separate filter entries.
  - Category `ca"p\s` is quoted as `categorySlugs = "ca\"p\\s"`. This pins Review Focus 4.
  - Only `minimumPrice: 100` gives `prices >= 100`. Both bounds give `prices 100 TO 300`.
  - `price-desc` gives `["minPrice:desc"]`.
- [ ] **Step 2: Run** `cd apps/cms && bun test src/modules/search/search-request.util.test.ts`. Expected: FAIL. Implement it, then re-run. Expected: PASS.
- [ ] **Step 3: Write the failing handler integration tests** with the fake port:
  1. The fake returns ids `[3,1,2]`: the cards come back in order 3, 1, 2.
  2. The fake returns an id whose product is now `draft`: it is absent from `items` (Review Focus 2).
  3. The fake throws or never resolves: the response equals the Postgres-path response with `facets: null`, and a `catalog.search.fallback` warn is logged (Review Focus 1).
  4. A query-less input never calls the fake.
- [ ] **Step 4: Run** `cd apps/cms && bun test src/modules/catalog/storefront-products.search.integration.test.ts`. Expected: FAIL.
- [ ] **Step 5: Implement.** Extract `loadProductCards` first; the existing catalog tests must stay green. Then add the Meilisearch branch.
- [ ] **Step 6: Run** `cd apps/cms && bun test src/modules/catalog src/modules/search`. Expected: PASS.
- [ ] **Step 7: Write the gated real-Meilisearch test.** It indexes product P1 with `prices:[100,500]` and P2 with `prices:[250]`. Searching with `prices 200 TO 300` returns only P2 (Review Focus 5). A query with a one-letter typo of P2's title still returns P2. The prefix of the first word of P2's title (e.g. `کلا` for `کلاه`) also returns P2: the header suggestions rely on this.
- [ ] **Step 8: Run it against a local instance.**
  1. `docker run --rm -d -p 7700:7700 -e MEILI_MASTER_KEY=test getmeili/meilisearch:v1.37`
  2. `cd apps/cms && MEILISEARCH_TEST_URL=http://localhost:7700 MEILISEARCH_TEST_KEY=test bun test src/modules/search/meilisearch-product-index.adapter.integration.test.ts`

  Expected: PASS. If P1 matches, Meilisearch evaluates the range per field rather than per element. In that case, add a `priceBuckets` design in the ADR and stop for review before going further.
- [ ] **Step 9: Commit** `feat(search): serve storefront text search from Meilisearch with Postgres fallback`.

### Task 8: Health check and final verification

**Files:**
- Modify: `apps/cms/src/modules/health/manager.service.ts`
- Modify: `docs/architecture/SERVICE-BOUNDARIES.md` (one line: CMS owns the Meilisearch index)

**Interfaces:**
- Consumes: `cmsEnv.meilisearchUrl` (Task 1).

- [ ] **Step 1: Add the health check.** When `cmsEnv.meilisearchUrl !== ""`, add `{ ...httpCheck("meilisearch", new URL("/health", cmsEnv.meilisearchUrl), { scopes: ["readiness","diagnostics"], timeoutMs: 1_000 }), critical: false }`. It is not critical because search degrades to Postgres.
- [ ] **Step 2: Run the full gate** from the repo root:
  - `pnpm check-types`
  - `pnpm lint`
  - `pnpm check-workspace-boundaries`
  - `pnpm check-cycles`
  - `pnpm check-payload-schema-coverage`
  - `pnpm check-nexload-adoption`
  - `cd packages/contracts && bun test`
  - `cd apps/cms && bun test`

  Expected: everything passes.
- [ ] **Step 3: Run an end-to-end check.**
  1. Start Meilisearch locally (Task 7 Step 8 command) and set `MEILISEARCH_URL` and `MEILISEARCH_API_KEY` in `apps/cms/.env`.
  2. Run `pnpm --filter cms dev` and seed.
  3. Wait for one `syncSearchIndex` run.
  4. In the storefront, type a misspelled product name in the header search: the right product appears.
  5. Stop the Meilisearch container: the same search still returns `searchKey` results, and the CMS log shows `catalog.search.fallback`.
- [ ] **Step 4: Commit** `feat(search): Meilisearch health check and boundary docs`.

---

**Out of scope (separate plans):**
- **Autocomplete phase 2:** category and tag suggestions in the header panel, built from the `facets` this plan returns (e.g. «در دسته‌ی کلاه کپ (۱۲)»), and facet counts in the `/shop` filter UI. No new index. This is design work: use the `impeccable` and `nexload-design` skills.
- **Autocomplete phase 3:** query completion from popular searches. It needs stored queries, a separate suggestions index, a minimum frequency, zero-result filtering and a privacy review. Wait until there is enough traffic.
- Moving query-less category listings to Meilisearch.
- Admin-editable synonyms.
- Indexing the rich-text description.
