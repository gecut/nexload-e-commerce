# Meilisearch

Meilisearch holds the derived product search index. Postgres is the source of truth. The design is in `docs/architecture/decisions/2026-12-meilisearch.md`.

## 1. Configuration

| Variable              | Where                 | Meaning                                                                   |
| --------------------- | --------------------- | ------------------------------------------------------------------------- |
| `MEILI_MASTER_KEY`    | `meilisearch` service | Required. At least 16 bytes. Only for key setup. The CMS never gets it.   |
| `MEILISEARCH_URL`     | `cms` service         | Default `http://meilisearch:7700`. Empty disables search (Postgres only). |
| `MEILISEARCH_API_KEY` | `cms` service         | The scoped key from section 2.                                            |

The service has no public port. It is reachable only on the `nexload-internal` network.

## 2. Create the scoped key (one time)

Run this from inside the network (for example in a container on `nexload-internal`), with the master key. Use the key from the response (`key` field) as `MEILISEARCH_API_KEY`.

```bash
curl -fsS -X POST http://meilisearch:7700/keys \
  -H "Authorization: Bearer $MEILI_MASTER_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "cms",
    "description": "Nexload CMS product search",
    "actions": ["search", "documents.*", "indexes.*", "settings.*", "tasks.get"],
    "indexes": ["products", "products_rebuild"],
    "expiresAt": null
  }'
```

Then set `MEILISEARCH_API_KEY` for the `cms` service and redeploy it. Do not put the master key in the CMS environment.

## 3. Force a rebuild

The sync job (`syncSearchIndex`, queue `search`, every 10 seconds) rebuilds the index when it claims a `search.catalog.rebuild` outbox row. Editing the slug, title or parent of a category, or the slug or title of a tag or a brand, adds that row; so does deleting one of them. To force a rebuild without a catalog edit, add the row by hand with `psql` against the CMS database (`DATABASE_URL` of the `cms` service):

```sql
INSERT INTO outbox_events (type, aggregate, aggregate_id, payload, status, next_attempt_at)
VALUES ('search.catalog.rebuild', 'catalog', 'catalog', '{}'::jsonb, 'pending', now());
```

The next job run builds `products_rebuild` from Postgres and swaps it with `products`. The old `products` index keeps serving searches until the swap. Only an empty or new volume, which has no `products` index yet, makes searches fall back to Postgres until the first build completes.

## 4. The volume is disposable

`meili_data` (`nexload_meili_data`) holds no data that Postgres lacks. To reset:

1. Stop the `meilisearch` service.
2. Delete the `nexload_meili_data` volume.
3. Start the service.

The CMS falls back to Postgres while there is no index. The next job run rebuilds it.
