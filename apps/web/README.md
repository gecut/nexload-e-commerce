# Nexload Commerce Web

The Persian RTL storefront (Next.js, Cache Components) of the template. A shop is a copy of this repository
([NEW-SHOP.md](../../docs/operations/NEW-SHOP.md)); this app holds only what every shop needs.

- **Public pages are stored complete on the server**: `/`, products, categories, the listings without a filter, the magazine and the
  pages of the CMS. A warm-up fills them after a start, and tags of the CMS clear them.
- **Filtered views** live at `/shop/results` and `/blogs/results` and are rendered for each request. The URL is the only store of a
  filter; the search is a GET form and works without JavaScript.
- **What belongs to one visitor** comes from `apps/api`: the cart and the account in the browser, the checkout and the profile
  through the server with the forwarded cookie.
- **Public content** comes from `apps/cms` through typed operations (`src/shared/lib/cms.adapter.server.ts`), only inside cached
  functions on a stored page.

Rules, tag tables, recipes and measuring: [STOREFRONT-PERFORMANCE.md](../../docs/architecture/STOREFRONT-PERFORMANCE.md).
Working here: [AGENTS.md](AGENTS.md) for agents, [CONTRIBUTING.md](CONTRIBUTING.md) for people.

```bash
pnpm --filter web dev
pnpm --filter web check-types
pnpm --filter web lint
pnpm --filter web build
```

| Folder | Holds |
| --- | --- |
| `src/app` | Routes: exports of module pages, metadata, `ensureStatic`, `generateStaticParams` |
| `src/modules` | One folder per feature, with `index.ts`, `server.ts` and `client.ts` as its doors |
| `src/shared` | UI primitives and infrastructure that several modules use |
| `e2e` | Regression tests against the whole running shop |
| `scripts/rig` | Starts that shop on this machine and measures it |
| `cache-handler.mjs` | The page cache of Next.js without missing addresses |
