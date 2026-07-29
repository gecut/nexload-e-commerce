# Nexload Commerce Web

Persian RTL Next.js storefront.

- Public catalog and content routes render on the server.
- Browser commands and personalized reads go through the API.
- Public CMS reads use typed CMS operations.
- Cache Components is the sole shared-cache model.
- Signed semantic invalidation maps CMS events to Web cache tags.

Run `pnpm --filter web dev`, `check-types`, `lint`, or `build`.
