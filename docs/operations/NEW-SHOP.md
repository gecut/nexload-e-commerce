# Start a new shop from this template

This repository is a template with a neutral sample shop in it. Copy it, then work through this page from top to bottom. The checks named here fail when two places do not agree, so nothing has to be compared by eye.

## 1. Copy the repository

1. Copy the repository into a new folder and give it its own Git remote. Do not push the copy to the remote of the template: a push to `main` publishes container images.

   The template holds what every shop needs. The copy holds one shop: its name, colours, logo, pictures, texts, addresses, secrets and features that only it has. A repair or a speed-up that helps every shop goes into the template first and then into the copies. Keep the Git history when you copy and name the template as a second remote, for example `template`: then `git fetch template` and a merge or a cherry-pick bring it over.
2. In `package.json` change `name`. The names of the workspaces (`web`, `api`, `cms`, `@repo/*`) and of the packages `@nexload-sdk/*` stay.
3. Say in `AGENTS.md`, `README.md`, `apps/web/AGENTS.md` and `docs/architecture/PROJECT-KNOWLEDGE-BASE.md` that this is the shop and no longer the template, or agents will keep its features out. Empty `docs/ROADMAP.md`; the history folders `docs/superpowers`, `docs/product`, `docs/migration` and `output` can go.

## 2. Name, words and colours

Everything stands in `packages/schema/src/modules/content/shop-identity.constants.ts`:

| Field | Where it appears |
| --- | --- |
| `name` | Header, footer, page titles, structured data, the panel, the first store settings |
| `tagline` | After the name in the title of the home page |
| `description` | Search engines, link previews, the first store settings |
| `orderNumberPrefix` | The first letters of every order number |
| `colors.brand` | Buttons, links, the home hero, the rail of the panel, the browser bar |
| `colors.event` | Sales, waiting work, the ground of the app icon |

CSS cannot import that file, so write the two colours once more in:

- `apps/web/src/styles/globals.css`: `--brand` and `--event`. `--event-soft-foreground` below it is the dark tone of the event colour for discount chips: give it the hue of the new colour
- `apps/cms/src/admin/theme/tokens.css`: `--accent` and `--event`
- `apps/cms/src/admin/brand/global-error.page.client.tsx`: the brand colour, twice

Then run `pnpm brand:build`, because the icons carry the colours too, and write the new values into the colour table of `docs/design/DESIGN-SYSTEM.md`. `pnpm brand:check` fails while the places differ, in notation too. White text stands on the brand colour, so choose one with a contrast of at least 4.5:1 to white. The panel writes dark numbers on the event colour, so choose a vivid one: too dark hides the numbers, too light hides the white mark of the app icon that stands on it.

The seed copies the name, the texts and the prefix into the store settings only once. In a database that has settings already, change them in the panel too.

## 3. Logo and app icons

Replace `brand/mark.svg`: one shape, a square `viewBox`, filled with `currentColor`. Then run:

```bash
pnpm brand:build
```

It writes the marks and icons of the storefront and of the panel. Commit the output. `pnpm brand:check` compares it with the source.

## 4. Pictures of the site

Replace the files in `apps/web/assets/source/shop` and keep their names:

| File | Place | Shape |
| --- | --- | --- |
| `hero-main.png`, `hero-side.png` | The two floating pictures of the home hero | Square, transparent ground |
| `about.png` | The section «درباره ما» of the home page | As the present file |
| `banner-default.jpg` | The banner of the home page until staff choose a photo | 16:9, at least 1920 × 1080 |

Then run:

```bash
pnpm --filter web assets:build
```

Commit the sources, `apps/web/public/_assets` and the manifest. More in [IMAGE-GUIDELINES.md](../architecture/IMAGE-GUIDELINES.md).

## 5. A look of its own

The features of the shops are the same; the look is not. In `apps/web` the two stand in different files, so a new design of any size rewrites only the files of the look and keeps every feature and its tests: [STOREFRONT-FEATURES.md](../architecture/STOREFRONT-FEATURES.md) says which files, and lists the features that a page must keep.

## 6. Texts in code

The home page is closed: staff change the order, the variant and the visibility of its sections and the photo of the banner, and nothing else. Its words are code:

- `apps/web/src/modules/landing`: hero (`_hero-content.comp.tsx`), about, banner, products, articles, questions
- `apps/web/src/modules/content/about.page.server.tsx`: the page about the shop
- `apps/web/src/modules/auth`: the panel beside the sign-in form
- `apps/web/src/modules/inquiries`: the contact page and the page for suppliers
- `apps/web/src/modules/site-chrome/footer.comp.server.tsx`: the links of the footer

Legal texts, questions, contact channels, menu and articles are content of the panel.

## 7. Addresses and secrets

Copy the `.env.example` of the root and fill it in; those of the apps are for work on a machine. `docker-compose.prod.yml` is written for Dokploy (type Compose): it says at its top which service gets which domain and port. It stops with the name of the variable when a required one is missing, except for `CMS_SERVICE_AUTHORIZATION`, which you can fill only after step 7 of the release. These belong to the shop and have no default:

- `SITE_URL`, `CDN_URL`, `API_ALLOWED_ORIGINS`, `SESSION_COOKIE_DOMAIN`, `PAYMENT_CALLBACK_URL`, `PAYMENT_RESULT_URL`
- `IMAGE_PREFIX`: the container images of this shop, `ghcr.io/<owner>/<repository>`. The images of the template would show the template.
- every value marked `[SECRET]`, new for this shop and at least 32 characters long (`openssl rand -hex 32`). A forgotten placeholder passes every check.
- `API_TRUSTED_PROXY_HEADER`: the header in which your edge sends the address of the visitor. A wrong one makes the rate limits count all visitors as one.
- The volumes and the network `nexload-internal` in `docker-compose.prod.yml` have fixed names. Rename them when two shops run on one server, or they share pictures, search and network.

In GitHub run the workflow "Mirror Base Images" once by hand: the images are built from its copies. Set the secret `DOKPLOY_DEPLOY_WEBHOOK_URL` when a push to `main` should deploy. Then set two repository variables. `NEXT_PUBLIC_API_URL` (for example `https://api.example.com/rpc`) is built into the web image, and the workflow that publishes the images stops without it. Only a repository that is marked as "Template repository" in its GitHub settings may leave it out: there the web image is built but not published, and nothing is deployed. Leave that mark off in a shop. `SITE_URL` (the public address of the shop) stands in the pages of the image until the running storefront has filled them; without it they name `http://localhost:3000` for those first seconds. Statistics are optional: [ANALYTICS.md](./ANALYTICS.md).

## 8. Data

Follow [V2-RELEASE.md](./V2-RELEASE.md) with an empty database. The levels of the seed:

- `essential`: settings, menu, shipping methods and the home page. For every real shop.
- `catalog`: 27 sample products, their categories, tags and brands, and 6 articles. Only to look at a full shop; leave it out when the shop enters its own products.
- `demo`: `catalog` with customers and orders. Only for development; it refuses to run in production.

The phone number and the e-mail address that `essential` writes are placeholders. Change them in the panel before the shop opens, with the shipping prices, the legal texts, the return rules, the SMS provider and the payment method.

## 9. Check

```bash
pnpm brand:check
pnpm --filter web assets:check
pnpm check-types
pnpm check-design-tokens
pnpm build:ci
```

Run the tests of `apps/web`, and the regression tests of the storefront ([how](../architecture/STOREFRONT-PERFORMANCE.md#prove-that-a-change-did-not-slow-the-storefront)). After the first deploy check the edge: compression and priorities ([MIZBANCLOUD-CACHE.md](./MIZBANCLOUD-CACHE.md#what-the-edge-must-do-for-the-first-paint)). Then search the repository for «فروشگاه نمونه» and `example.com`: what is left stands in tests, examples, placeholders of forms and documentation, and in the seed (`apps/cms/scripts/seed/site-globals.ts`), whose address and phone number you change in the panel.
