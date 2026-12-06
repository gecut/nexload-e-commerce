# Nexload Commerce Web

Persian RTL Next.js storefront.

- Public catalog and content routes render on the server.
- Browser commands and personalized reads go through the API.
- Public CMS reads use typed CMS operations.
- Cache Components is the sole shared-cache model.
- Signed semantic invalidation maps CMS events to Web cache tags.

Shop UI keeps its server pages in `@/modules/catalog/server` and its client-only error
boundary in the public `@/modules/catalog/client` entrypoint. Client routes must
use the latter to avoid importing catalog readers into the browser graph.
Catalog controls submit GET forms; the URL remains the applied state. Blank
price fields are omitted by the form, while explicit zero values are retained.

Run `pnpm --filter web dev`, `check-types`, `lint`, or `build`.
