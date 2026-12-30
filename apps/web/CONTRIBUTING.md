# Contributing to `apps/web`

Set up the repository as in the [root README](../../README.md), then run `pnpm --filter web dev`. The import rules, names and module
doors are in [AGENTS.md](AGENTS.md); ESLint checks them.

## Add a feature

1. Create `src/modules/<feature>/` with flat files named `<what>.<role>.<ext>`: `card.comp.tsx`, `list.page.server.tsx`,
   `state.hook.client.ts`. A file that only this module uses starts with `_`.
2. Export what others use: `index.ts`, `server.ts` for server code, `client.ts` for code that must stay out of the server.
3. Add a route file in `src/app` that only exports the page and its metadata.
4. Decide how the route is stored: ["Add a route with an instant shell"](../../docs/architecture/STOREFRONT-PERFORMANCE.md#add-a-route-with-an-instant-shell).
5. Content of the CMS needs a cached reader and its tags:
   ["Add a cached product section"](../../docs/architecture/STOREFRONT-PERFORMANCE.md#add-a-cached-product-section-with-its-invalidation).

## Before a pull request

```bash
pnpm --filter web check-types
pnpm --filter web lint
cd apps/web && bun test
```

A change of a route, a cached read, the layout, a link or a client component of the first view also needs the
[regression tests and a measurement](../../docs/architecture/STOREFRONT-PERFORMANCE.md#prove-that-a-change-did-not-slow-the-storefront).
Write the numbers into the pull request.

Reviewers look first at behaviour, then at data of one visitor in a shared cache, server code in the browser, and import borders.
