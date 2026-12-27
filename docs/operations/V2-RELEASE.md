# V2 release: fresh database

V2 starts from an empty database. The v1 data is not kept (owner decision, 2026-12-09), and the migrations were rebuilt from scratch when SMS and payments moved onto the `@nexload-sdk/seal`, `sms` and `payment` packages (2026-12-15). Any deployed database must be dropped and recreated; no data is carried over. The migration chain is one baseline, `apps/cms/src/migrations/20261216_194156_baseline.ts`. That baseline runs only on an empty database: a database that ran v1 migrations has rows in `payload_migrations` the baseline does not know, and `migrate` would try to create tables that exist.

## Steps

Run them in this order. Steps 1 and 2 delete every v1 record and file, and they cannot be undone.

1. **Stop the CMS, API and web** so nothing writes during the reset.
2. **Empty the database and the media volume.**
   - Database: `pnpm --filter cms db:reset --yes` with the production `DATABASE_URL`, `NODE_ENV=production` and `CMS_RESET_ALLOW_PRODUCTION=true`. It drops and recreates the `public` schema.
   - Media: empty the directory mounted at `apps/cms/media`. A v1 file left there makes Payload rename the v2 upload of the same name (`-1`, `-2`, …).
3. **Migrate:** `pnpm migrate:cms`. One migration runs: `20261216_194156_baseline`.
4. **Start the CMS and create the first staff account** in the admin panel (`/admin`), and set its role to «مدیر»: the form starts with «پشتیبان», who cannot change settings or create accounts. Do it at once, because an empty database lets anybody who opens the address create this account.
5. **Seed the catalog and content** from a machine that has the repository:

   ```bash
   CMS_BASE_URL=https://<cms-host>/api CMS_ADMIN_PHONE=<staff phone> CMS_ADMIN_PASSWORD=<staff password> pnpm --filter cms seed:prod
   ```

   It creates media, the category tree, tags, products with variants (published), articles, the about page, the navigation and store-settings globals, shipping methods and discount codes. It is idempotent: a second run reuses every row and file. Each setting is required; the script stops when one is missing.
6. **Enter the owner's business data in the admin panel.** The seed does not write it:
   - the custom-order catalog: hat models, fabrics with colours, sizes, decoration methods, and the custom-order settings (quantity tiers, full-bolt discount, deposit);
   - the seal key pair, the SMS provider and the payment method (operator steps in `SMS.md` section 12 and `PAYMENTS.md` section 5), the SMS settings global (master switch, event switches, admin phones, daily limit), legal pages text, support phone and email, trust codes.
7. **Create the service account for `apps/api`** in the admin panel (scopes as in `CMS_SERVICE_AUTHORIZATION` of `apps/api/.env`), then start the API and the web.

## When a step does not go as written

Seen during the first full reset of a server (2026-12-26).

- **The seed over HTTP is not possible**, because the connection of the operator is too slow for the media or nobody can give a staff password. Run the same seed on the server through Payload's Local API, in a one-off container of the CMS image. Use `depth: 0` and `overrideAccess: true`, and pass `context: { "product-media-primary-sync": true }` when you create `product-media`: its hook clears the older primary picture with `overrideAccess: false`, and a script has no signed-in user, so the call ends with `Forbidden`. The repository holds no such script yet; `apps/cms/scripts/seed-production.ts` works over HTTP only.
- **A service answers with the page of another project.** The public services join a network that several projects of the server share, and short names such as `cms`, `api` and `web` exist there more than once. Set `INTERNAL_CMS_URL`, `INTERNAL_API_URL` and `WEB_URL` to names that are unique on that network, such as the full container names.
- **A deployment waits or seems to hang.** The deployment tool runs one deployment after the other for all projects, and a new image layer can take minutes to download. Look at the queue and the log before you start it again.
- **`403` from the service account endpoint** (`/api/service-accounts/me`) does not prove that the key is wrong: it came with a key that worked, and only admins may read that collection. Test with a request that the API really makes.

Afterwards check from outside: the public pages answer 200, every picture address on them answers 200, a search finds a product, the log of the CMS and the API holds no error, and no job has failed. The seed leaves the legal pages empty, so `/terms`, `/privacy` and `/returns` show "not found" until step 6 is done, and `/custom-order` stays closed until its catalog exists.

## Test environment

On a test environment set `CMS_TEST_OTP_ENABLED=true` on the CMS: no login-code SMS is sent and every code is `111111` (details in `SMS.md`). Leave it unset or `false` on the public production site.

## Local development

```bash
pnpm --filter cms db:reset --yes
pnpm migrate:cms
pnpm --filter cms seed
```

The development seed (`seed`) also creates sample staff, customers, orders, payments, reviews and a sample custom-order catalog. Never run it against production: it refuses when `NODE_ENV=production` unless `CMS_SEED_ALLOW_PRODUCTION=true`.

## Changing the schema after the baseline

Create migrations as usual (`pnpm --filter cms payload migrate:create <name>`). The baseline has two hand-written parts the Payload config cannot express: the partial unique indexes `order_purpose_idx` and `customOrder_purpose_idx`, and the sequences `commerce_order_number_seq` (starts at 1001) and `commerce_custom_order_number_seq`. A regenerated baseline must keep them; `apps/cms/test/migration-baseline.test.ts` fails when one is missing.
