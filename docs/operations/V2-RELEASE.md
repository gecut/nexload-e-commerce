# First release on an empty database

For a new shop, and for a server that starts again from nothing. A new shop has nothing to stop or to delete: it creates an empty database and skips steps 1 and 2.

V2 starts from an empty database. The v1 data is not kept (owner decision, 2026-12-09), and the migrations were rebuilt from scratch when SMS and payments moved onto the `@nexload-sdk/seal`, `sms` and `payment` packages (2026-12-15), again for the shop features (2026-12-27: brands, sales, returns, stock alerts), again when the repository became a neutral template (2026-12-28), and again for the SDK release of 2026-12-31. Any deployed database must be dropped and recreated; no data is carried over. The migration chain is one baseline, `apps/cms/src/migrations/20261231_135942_baseline.ts`. That baseline runs only on an empty database: a database that ran v1 migrations has rows in `payload_migrations` the baseline does not know, and `migrate` would try to create tables that exist.

## Steps

`SITE_URL` must be the public address of the shop, an `https` origin without a path (`http` only on localhost): with `NODE_ENV=production` the CMS, its migration and its seed do not start without it. `docker-compose.prod.yml` hands it to all of them.

Run them in this order. Steps 1 and 2 delete every earlier record and file, and they cannot be undone. The owner does step 2 on the server; no deployment and no script does it alone.

1. **Stop the CMS, API and web** so nothing writes during the reset.
2. **Drop and recreate the database, and empty the upload volumes.**
   - Database: drop the server database and create it again, empty, with the same name and owner. From a machine that has the repository and reaches the database, `pnpm --filter cms db:reset --yes` does the same for the `public` schema; it needs the production `DATABASE_URL`, `NODE_ENV=production` and `CMS_RESET_ALLOW_PRODUCTION=true`.
   - Uploads: empty the volumes `cms_media` (`apps/cms/media`) and `cms_private` (`apps/cms/private`, the photos of returns). An old picture left there makes Payload rename the new upload of the same name (`-1`, `-2`, …).
   - Volume owner: the CMS runs as the user `nextjs` (uid 1001) and writes into both volumes. An empty volume takes this owner from the image; a volume that an older image made as `root` needs `chown -R 1001:1001` once.
3. **Migrate:** `pnpm migrate:cms`, or let the service `cms-migration` of `docker-compose.prod.yml` do it. One migration runs: `20261231_135942_baseline`.
4. **Seed** with the CMS image, before the web starts. The web fills its pages at its start and would fill them with an empty shop:

   ```bash
   docker compose -f docker-compose.prod.yml run --rm cms pnpm --filter cms seed essential
   docker compose -f docker-compose.prod.yml run --rm cms pnpm --filter cms seed catalog
   ```

   | Level | What it writes | A second run |
   | --- | --- | --- |
   | `essential` | store settings, commerce policy, contact channels, menu, home page, titles of the legal pages, shipping methods | creates only what is missing and overwrites nothing |
   | `catalog` | `essential`, and brands, categories, tags, products with variants, articles, the page about the shop, the questions | brings the texts, prices, links and pictures of these rows back to the source; stock, status, the switch of a variant and what the staff added stay |

   Both need no staff account. `catalog` is sample content: leave it out when the shop enters its own products.
5. **Start the CMS and create the first staff account** in the admin panel (`/admin`), and set its role to «مدیر»: the form starts with «پشتیبان», who cannot change settings or create accounts. Do it at once, because an empty database lets anybody who opens the address create this account.
6. **Enter the owner's business data in the admin panel.** The seed does not write it:
   - discount codes;
   - the seal key pair, the SMS provider and the payment method (operator steps in `SMS.md` section 12 and `PAYMENTS.md` section 4), the SMS settings global (master switch, event switches, admin phones, daily limit), legal pages text, support phone and email, trust codes;
   - the return rules in the commerce policy (open by default, 7 days), and the order and the banner of the home page, when the defaults do not fit.
7. **Create the service account for `apps/api`** in the admin panel (scopes `catalog:read`, `content:read`, `commerce:write`, `payments:verify`), switch its API key on, write `service-accounts API-Key <key>` into `CMS_SERVICE_AUTHORIZATION`. For search create the scoped key ([meilisearch.md](./meilisearch.md)). Then start the API and the web. The web is ready at once and fills its pages in the background; `web.warm_up.completed` in its log says when it is done.

When the web ran before the seed, restart it: the seed clears no page. Every later deploy needs no step for the pages: the new container fills them by itself ([STOREFRONT-PERFORMANCE.md](../architecture/STOREFRONT-PERFORMANCE.md#deploy-and-start)). The server needs Docker Engine 25 or newer for the quick health check of a starting container.

## When a step does not go as written

Seen during the first full reset of a server (2026-12-26).

- **A service answers with the page of another project.** The public services join a network that several projects of the server share, and short names such as `cms`, `api` and `web` exist there more than once. Set `INTERNAL_CMS_URL`, `INTERNAL_API_URL` and `WEB_URL` to names that are unique on that network, such as the full container names. `WEB_URL` is only where the CMS sends its cache tags; `SITE_URL` stays the public address, because the preview links of the panel open it in the browser of the staff.
- **A deployment waits or seems to hang.** The deployment tool runs one deployment after the other for all projects, and a new image layer can take minutes to download. Look at the queue and the log before you start it again.
- **`403` from the service account endpoint** (`/api/service-accounts/me`) does not prove that the key is wrong: it came with a key that worked, and only admins may read that collection. Test with a request that the API really makes.

Afterwards check from outside: the public pages answer 200, every picture address on them answers 200, a search finds a product, the log of the CMS and the API holds no error, and no job has failed. The seed leaves the legal pages empty, so `/terms`, `/privacy` and `/returns` show "not found" until step 6 is done.

## Test environment

On a test environment set `CMS_TEST_OTP_ENABLED=true` on the CMS: no login-code SMS is sent and every code is `111111` (details in `SMS.md`). Leave it unset or `false` on the public production site.

## Local development

```bash
pnpm --filter cms db:reset --yes
pnpm migrate:cms
pnpm --filter cms seed
```

`seed` without a level means `seed demo`: `catalog`, and a living shop with staff, customers, orders in every status, payments, refunds, returns, reviews, discount codes and people who wait for sold-out models. It never runs with `NODE_ENV=production`; no setting changes that. Before it writes anything it also looks at the database and stops when that is not a demo shop: when there is an SMS provider or a payment method, or when there are staff but not the demo admin. The levels `essential` and `catalog` have no such check, because they are for a real shop.

- **Logins.** The admin signs in with `09120000000` and the support with `09120000001`; the customers are in `apps/cms/scripts/seed/demo/people.ts`. All of them have the password in `CMS_SEED_ADMIN_PASSWORD`, and the seed stops when it is not set.
- **Dates** count from the run. The seed plays every order through the operations of the shop with a moved clock, so its rows are the rows of a real order.
- **A second run** adds nothing. It extends a sale that ended, brings the prices and the stock of the sample products back (the stock without what the orders hold), and works the whole shop out again. When something does not agree, it ends with an error and the list.
- **Nothing is sent.** There is no SMS provider and no payment method, and every row of the outbox is stored as delivered, the events of the search index included. Build the index as a whole (`meilisearch.md`) when you want search.

## Changing the schema after the baseline

Create migrations as usual (`pnpm --filter cms payload migrate:create <name>`). The baseline has two hand-written parts the Payload config cannot express: the partial unique index `order_purpose_idx`, and the sequence `commerce_order_number_seq` (starts at 1001). A regenerated baseline must keep them; `apps/cms/test/migration-baseline.test.ts` fails when one is missing.
