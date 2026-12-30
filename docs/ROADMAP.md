# Roadmap

What to work on next in the template. The sections and the entries in them stand in the order of their use. **(owner)** marks what
needs the owner or something only they reach; everything else an agent can take. An entry leaves this file when it is done. An idea
that fits only one shop belongs in the copy of that shop.

## Storefront performance

What is built, and how to measure, is in [STOREFRONT-PERFORMANCE.md](architecture/STOREFRONT-PERFORMANCE.md).

1. **(owner) Check the real edge of a shop.** Compression and HTTP/2 priorities decide the first paint more than any code
   ([how](operations/MIZBANCLOUD-CACHE.md#what-the-edge-must-do-for-the-first-paint)). Only the owner reaches it. When the edge
   sends JavaScript without Brotli, decide between a setting of the CDN and files compressed at build time.
2. **Less JavaScript in the first load.** The budgets in `apps/web/e2e/weight.e2e.ts` say where it stands: about 390 KB on the
   listings until the load event, 305 KB on an article. React, the router and React Aria are most of it; `pnpm --filter web exec next
   experimental-analyze --output` writes who brings what. Start with the filter panel
   (`apps/web/src/modules/catalog/_panel.comp.client.tsx`), which a phone never shows.
3. **A card picture for phones.** A card is about 145 pixels wide on a phone and loads the 640-pixel file. A second size near 448
   pixels changes the upload sizes of the CMS, the media projection and `CdnImage` ([contract](architecture/IMAGE-GUIDELINES.md)).
   Measure with real photos: those of the seed are too small to show it.
4. **(owner) Entrance of the home hero.** Its animation delays the largest paint on a desktop by about 0.3 s. Owner decision, because it is
   design.
5. **React Compiler.** Not tried. It removes no bytes; test it on the press on the menu and on a filter, and keep it only for a
   measured gain.
6. **Durable cache messages.** Today a lost message costs up to 5 minutes for a price and an hour for a text. The outbox
   (`apps/cms/src/modules/integration`) could carry the tags. Worth it when a shop reports it.

## Platform

1. **SEO fields through the SDK** (`@nexload-sdk/seo/payload`) in place of the two entity fields
   ([adoption](architecture/NEXLOAD-SDK-ADOPTION.md)).
2. **(owner) Metrics export.** `@nexload-sdk/healthcheck-prometheus` or `-otel`. Open decision: who reads the metrics.
3. **Search phase 2:** categories and tags among the suggestions
   ([decision](architecture/decisions/2026-12-meilisearch.md)).

4. **Dependencies that `apps/web` does not import:** `@faceless-ui/modal`, `@internationalized/date`, `@payloadcms/sdk`,
   `@react-aria/ssr`, `@react-aria/utils`, `@rpldy/*`, `babel-plugin-react-compiler`, `canvas-confetti`, `embla-carousel`,
   `media-chrome`, `monaco-editor`, `@tanstack/react-query`, `@orpc/tanstack-query`, `vaul`. They reach no browser; they slow the
   install. Check each for a peer that needs it, then remove it.

## Staff panel

Seen while the panel was built. Check each in the code first.

- The largest number per cart line counts only when a guest cart is merged.
- Each later publication of an article replaces its date and its publisher.
- Only `reviews.moderate` should write the decision on a review; another client can write an old status back.
- An employee sees an empty mobile on the own account page and must type it.
- A copy of a published product is refused with a sentence about a new product. A copy of a category is active at once.
- «افزودن» of an article stores an empty draft at once.
- No page shows how often a discount code was used.
- The operation clients of the panel have no time limit, and the scope `health:diagnostics` of a service account has no effect.
- The image build does not run `generate:importmap` first.
- **(owner)** Nobody has looked at the panel in Safari, Firefox, with VoiceOver or on a real phone.

## Shop features for later

Owner decision of 2026-12-04, kept as later work: a minimum order and pack sizes, a request for a quote, a plain sales report.
