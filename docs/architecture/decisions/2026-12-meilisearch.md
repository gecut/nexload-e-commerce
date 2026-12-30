# Serve storefront product search with Meilisearch

## Status

Accepted, 2026-12-16.

## Context

The Postgres search of `listStorefrontProducts` runs `ILIKE '%token%'` on the product `searchKey` column. It has no relevance ranking, no typo tolerance and no facet counts. The search page and the header suggestions need all three.

## Decision

Serve text search from Meilisearch (`getmeili/meilisearch:v1.37`, Community Edition, MIT). Postgres stays the source of truth and the fallback.

- **Ownership.** Only `apps/cms` talks to Meilisearch. `apps/api` and `apps/web` change only through contracts. The service has no public port and sits on `nexload-internal`. The CMS uses a scoped API key (`MEILISEARCH_API_KEY`), never the master key.
- **Index.** Uid `products`, temporary rebuild uid `products_rebuild`, primary key `id`. Only published products are indexed. Unpublished and deleted products are removed. All indexed text and every query go through `toSearchIndexText` from `@nexload-sdk/persian/text`.
- **Sync.** A catalog write adds an `outbox-events` row in the same transaction. A Payload job claims the rows and writes state-based documents: it re-reads the product from Postgres and never applies deltas. The target lag is about 10 seconds. The job sends no cache tag: the storefront caches no text search, and only text searches read the index.
- **Schedule and serialization.** The job `syncSearchIndex` runs on queue `search` with the six-field cron `*/10 * * * * *`; Payload 3.94 parses schedules with croner 10, which accepts a seconds field. Payload evaluates schedules only on autoRun ticks, so the `search` autoRun entry uses the same cron (the default tick is one minute). Runs never overlap: each run takes a Postgres advisory lock (`pg_try_advisory_lock`) and a run that finds it held returns without claiming. This keeps an upsert from landing in `products` while a rebuild fills `products_rebuild`, where the swap would lose it. If the settings still differ right after a drift rebuild, the job logs `search.sync.settings_drift_persistent` once and stops drift rebuilds until the process restarts; `search.catalog.rebuild` events still rebuild.
- **Read path.** Meilisearch is used only when the query is non-empty after normalization. It returns ordered product ids and facets. The cards are built from Postgres with the existing mapper, and any id that is not published in Postgres is dropped. Listings without a query keep the Postgres path.
- **Fallback.** The CMS waits at most 800 ms for Meilisearch. On an error, a timeout, a missing index, or with search disabled (no URL or API key), the request uses the current `searchKey` path. An index that exists but is empty answers with 0 hits; it does not fall back. No request fails because of Meilisearch.
- **Disposable index.** The volume holds no truth. Delete it and the next job run rebuilds the index.

## Reason

Meilisearch needs the least change: it brings typo tolerance, ranking and facets out of the box, with little tuning for Persian text once the input is normalized. Its cost is more RAM and disk than the alternatives. `MEILI_MAX_INDEXING_MEMORY` and the limits of the container in `docker-compose.prod.yml` bound that cost.

Rejected alternatives:

- **`pg_trgm`.** It adds fuzzy matching inside Postgres but gives no relevance ranking and no facet counts. Facets would still need extra queries on every search.
- **Manticore.** It needs less memory, but it is a SQL-style server with its own schema and client, so it needs more change than Meilisearch, which has typo tolerance and facets built in.

## Consequences

- A `meilisearch` service and a `meili_data` volume in `docker-compose.prod.yml`. `MEILI_MASTER_KEY` is required there. The CMS has no `depends_on` on it and boots without it.
- The CMS env vars `MEILISEARCH_URL` and `MEILISEARCH_API_KEY`, both default `""`. An empty URL disables search.
- In Postgres only the job slug `syncSearchIndex` belongs to the search: the outbox `type` column is text and the index lives outside Postgres.
- Runbook: `docs/operations/meilisearch.md`.

## Out of scope

- Suggestions of categories, tags and popular queries. The header suggests products only.

## Revisit triggers

- Index RAM or disk grows past the container limits.
- The sync lag stays above the 10 second target.
- Meilisearch relevance for Persian queries proves insufficient after normalization.

## Search settings notes

- **Typo tolerance:** `minWordSizeForTypos` is `oneTypo: 4`, `twoTypos: 8` (Meilisearch default is 5 and 9). Persian product words are often 4 letters (for example `کلاه`), and the default gives them no typo tolerance. `settingsDrifted()` compares these two values, so a changed value triggers a rebuild.
- **Price sort on the Meilisearch path:** it uses the overall `minPrice` and is subordinate to relevance, because `sort` comes after `words`, `typo`, `proximity` and `attribute` in `rankingRules`. The Postgres path sorts all matches by price.
- **Fallback reasons:** `catalog.search.fallback` logs `reason` as `index_unavailable` (the index call failed, timed out or did not parse) or `hydrate_failed` (the Postgres rehydration after it failed).
