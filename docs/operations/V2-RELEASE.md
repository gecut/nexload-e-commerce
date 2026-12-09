# V2 release: fresh database

V2 starts from an empty database. The v1 data is not kept (owner decision, 2026-12-09), so the v1 migration chain was replaced by one baseline, `apps/cms/src/migrations/20261209_181453_baseline.ts`. That baseline runs only on an empty database: a database that ran v1 migrations has rows in `payload_migrations` the baseline does not know, and `migrate` would try to create tables that exist.

## Steps

Run them in this order. Steps 1 and 2 delete every v1 record and file, and they cannot be undone.

1. **Stop the CMS, API and web** so nothing writes during the reset.
2. **Empty the database and the media volume.**
   - Database: `pnpm --filter cms db:reset --yes` with the production `DATABASE_URL`, `NODE_ENV=production` and `CMS_RESET_ALLOW_PRODUCTION=true`. It drops and recreates the `public` schema.
   - Media: empty the directory mounted at `apps/cms/media`. A v1 file left there makes Payload rename the v2 upload of the same name (`-1`, `-2`, …).
3. **Migrate:** `pnpm migrate:cms`. One migration runs: `20261209_181453_baseline`.
4. **Start the CMS and create the first staff account** in the admin panel (`/admin`). This is the only manual account step.
5. **Seed the catalog and content** from a machine that has the repository:

   ```bash
   CMS_BASE_URL=https://<cms-host>/api CMS_ADMIN_PHONE=<staff phone> CMS_ADMIN_PASSWORD=<staff password> pnpm --filter cms seed:prod
   ```

   It creates media, the category tree, tags, products with variants (published), articles, the about page, the navigation and store-settings globals, shipping methods and discount codes. It is idempotent: a second run reuses every row and file. Each setting is required; the script stops when one is missing.
6. **Enter the owner's business data in the admin panel.** The seed does not write it:
   - the custom-order catalog: hat models, fabrics with colours, sizes, decoration methods, and the custom-order settings (quantity tiers, full-bolt discount, deposit);
   - SMS settings (Kavenegar key, templates), payment gateways, legal pages text, support phone and email, trust codes.
7. **Create the service account for `apps/api`** in the admin panel (scopes as in `CMS_SERVICE_AUTHORIZATION` of `apps/api/.env`), then start the API and the web.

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

Create migrations as usual (`pnpm --filter cms payload migrate:create <name>`). The baseline has two hand-written parts the Payload config cannot express: the partial unique indexes `order_purpose_idx` and `customOrder_purpose_idx`, and the sequences `commerce_order_number_seq` (starts at 1001) and `commerce_custom_order_number_seq`. A regenerated baseline must keep them.
