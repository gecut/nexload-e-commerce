# Service boundaries

The allowed runtime graph is:

```text
Web client -> API -> CMS -> PostgreSQL
Web server ----------> CMS
Web server -> API (personalized reads, the cookie is forwarded)
apps/* -> contracts
CMS/contracts -> schema
```

Only CMS initializes Payload, imports generated Payload documents, or accesses PostgreSQL. API owns public sessions and providers. Web owns rendering, URL state, interaction, and cache policy. Contracts contain validation and transport definitions only. Schema contains canonical entity field definitions only.

Public server reads may call CMS. Personalized reads and every browser command go through API. CMS recalculates authorization, prices, stock, discounts, and allowed state transitions.

## Current product boundaries

- `apps/web` is the Next.js Persian/RTL storefront. It owns route rendering, URL filter state, browser interaction, and presentation-only state.
- `apps/api` is the Bun/oRPC BFF. It owns browser commands, sessions, payment-provider calls, rate limiting, abuse protection, and the public API contract. It owns SMS provider traffic and payment provider traffic, but not their state.
- `apps/cms` is the Payload/PostgreSQL authority. It owns collections, transactions, authorization, pricing/stock/discount calculations, order transitions, payment records, jobs, and admin access. It owns SMS state (queue, log, providers, settings), the login code included (see [SMS.md](../operations/SMS.md)). It owns the Meilisearch product search index, a derived and rebuildable copy of Postgres; no other app talks to Meilisearch ([decision](./decisions/2026-12-meilisearch.md)).
- `packages/schema` is the canonical entity/field model. `packages/contracts` is the canonical transport and operation contract; neither package owns persistence.
- `packages/observability` owns shared logging/tracing primitives and does not own domain state.

Payment is split along the same line. `apps/api` owns the gateway calls (`request`, `verify`, `inquiry`), the provider return route and the payment worker, which runs every 60 seconds by default (the smallest adapter `reconcileAfterMs`, floored at 30 seconds) and finishes the attempts that are still `redirected` or `verifying`. `apps/cms` owns payment state (invoices, attempts, verifications) and the decision: it settles each captured payment into the order or custom order through the SDK events `onInvoicePaid`, `onInvoicePaidLate` and `onAttemptFailed`, books it in `payment-settlements`, and opens a refund for a payment the target cannot take. No public procedure takes a provider from client input. The flow is in [PAYMENTS.md](../operations/PAYMENTS.md).

The normal commerce command path is `Browser → API → CMS → PostgreSQL`. Public server-rendered catalog/content reads may use `Web → CMS`; personalized reads and all browser mutations use the API. For a personalized server-side read, the web server forwards the `nexload_sid` cookie to the API and never verifies it itself ([session cookies](./decisions/2026-12-session-cookies.md)). Web must not import Payload, generated CMS types, or PostgreSQL code.

An API call to the CMS ends after 5 seconds; `returns.create`, which carries photos, after 30 seconds (`apps/api/src/shared/lib/cms.adapter.ts`).

## SDK package boundaries

Each `@nexload-sdk/*` package is allowed only in the workspaces below. Adoption status per package is in [NEXLOAD-SDK-ADOPTION.md](./NEXLOAD-SDK-ADOPTION.md).

| Package | Allowed in | Reason |
| --- | --- | --- |
| `payload-schema` (root) | `packages/schema` | Canonical entity definitions; the root entry is framework-independent. |
| `payload-schema/payload` | `apps/cms` | Compiles entities to Payload fields. |
| `payload-fields` | `packages/schema`, `apps/cms` | Payload field factories and Admin components. |
| `payload-editor`, `payload-hooks`, `payload-preset`, `healthcheck-payload` | `apps/cms` | They need the Payload runtime. |
| `payload-revalidate` (root) | `apps/cms` | Payload hooks that send invalidation requests. |
| `payload-revalidate/next` | `apps/web` | Next.js route handler that receives invalidation requests. |
| `seo`, `seo/next` | `apps/web` | Metadata, JSON-LD, sitemap and robots for the storefront. |
| `seo/payload` | `apps/cms` | SEO fields in Payload. |
| `payload-operations` (root, `/contract`) | `packages/contracts` | Operation contracts only. |
| `payload-operations/server` | `apps/cms` | Operation handlers and Payload endpoints. |
| `payload-operations/cms`, `/client`, `/plugins/timeout` | `apps/api`, `apps/web` (server only) | Service clients for CMS operations. |
| `payload-operations/client` | `apps/cms` (admin components only) | Admin panel calls to the app's own `/api/commerce` operations with the staff session cookie. The SMS settings components, the panels of orders, custom orders and return requests, and the review buttons use it, all through `apps/cms/src/shared/lib/panel-operations.adapter.ts`. The operations of the `auth` domain accept only the service account of `apps/api` (`operation.access.ts`); an admin session gets 403. |
| `payload-operations/errors` | `packages/contracts`, `apps/api`, `apps/web` (server only), `apps/cms` | Declared error types; `apps/api` and `apps/web` use only `isDefinedError` to tell declared CMS errors from unexpected ones; in `apps/cms` the panels of orders, custom orders and return requests use `isCMSOperationError` to choose their own Persian sentence for an error code, and the checkout and custom order modules use it to pass a declared error on; the operation log uses `isDefinedError`. |
| `persian` | `packages/schema`, `packages/contracts`, all apps | Pure helpers with no framework dependency. |
| `healthcheck` | all apps | Runtime-neutral health manager. |
| `healthcheck-next`, `healthcheck-node` | `apps/cms`, `apps/web` | Next.js route adapters on the Node.js runtime. |
| `healthcheck-bun` | `apps/api` | Bun runtime adapter. |
| `logger` | `packages/observability` | Apps log through `@repo/observability`. |
| `jwt` | `apps/api` | Session tokens are owned by the API. |
| `seal` (root) | `apps/cms`, `apps/api`, `packages/contracts` | Universal entry. |
| `seal/open` | `apps/api` | Decrypts provider secrets for outbound calls. |
| `seal/payload`, `seal/payload/client` | `apps/cms` | Payload fields and admin components that store sealed secrets. |
| `sms` (root) | `apps/cms`, `apps/api`, `packages/contracts` | Universal entry: templates and descriptors. |
| `sms/payload`, `sms/payload/client` | `apps/cms` | SMS queue, log, provider and settings collections. |
| `sms/server`, `sms/server/adapters` | `apps/api` | SMS provider traffic, the direct login-code send and the queue worker. |
| `payment` (root) | `apps/cms`, `apps/api`, `packages/contracts` | Universal entry: descriptors and shared types. |
| `payment/payload`, `payment/payload/client` | `apps/cms` | Payment state: invoices, attempts, providers and settings. |
| `payment/server`, `payment/server/adapters` | `apps/api` | Payment provider traffic and the payment worker. |
| `sms/testing`, `payment/testing` | `*.test.ts` files only | Test doubles. |

Any `payload-*` package in `apps/api` or `apps/web`, other than the `payload-operations` client entries, `isDefinedError` from `payload-operations/errors` in `apps/api` and server-only `apps/web` code, and `payload-revalidate/next`, is a boundary violation.

## Custom Order flow

Custom Order is implemented across `apps/web`, `apps/api`, `apps/cms`, `packages/contracts`, and `packages/schema` (`/custom-order/demo` is deleted):

- **Catalog read:** `apps/web` reads the active custom-order catalog through `apps/api` (`customOrders.getCatalog`, public procedure) → `apps/cms` (`customOrderHandlers.getCatalog` / `readCustomOrderCatalog`), returning active hat models, fabrics and available colors, sizes, decoration placements and methods, `custom-order-settings`, store tax policy, and shipping methods.
- **Multipart create with artwork:** `Browser → API → CMS → PostgreSQL`. Authenticated customers submit the configuration and artwork files to `apps/api` (`customOrders.create`, rate-limited per customer and IP). `apps/api` checks 1:1 placement-to-file matching and validates each file against CMS settings (extension, size, file signature, and safe SVG markup), then forwards base64-encoded files to `apps/cms` (`customOrderHandlers.create` / `createCustomOrder`). Inside one transaction, `apps/cms` re-resolves the catalog, recomputes the authoritative quote (`quoteCustomOrder`), rejects stale client totals (`CONFLICT` with the updated quote), computes shipping, writes the `custom-orders` row (`awaiting-deposit` with `depositDeadline`), stages `custom-order-files` in private storage (deleting staged files on rollback), and records the `placed` event.
- **Customer reads & private file download:** `customOrders.listMine` and `customOrders.getMine` go through `apps/api` → `apps/cms`, which enforces customer ownership. `custom-order-files` has no public Payload read access. Customers download their own artwork via `GET /rpc/custom-orders/files/:fileId` on `apps/api` (`handleArtworkDownload`), which verifies the session cookie, calls `cms.operations.customOrders.downloadFile`, and streams the attachment with `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff` (another customer's file returns 404).
- **Staff panel operations:** Staff operate on custom orders in Payload Admin through CMS operations (`getStaffView`, `transition`, `cancel`, `addAdjustment`, `setTrackingCode`, `replaceFile`, and staff `downloadFile`). `decideCustomOrderTransition` enforces role rules: `employee` and `admin` may advance production/shipping statuses, set tracking codes, and replace active artwork files; only `admin` may add price adjustments or cancel an order. System transitions (`awaiting-deposit → deposit-paid`, `awaiting-deposit → expired`, `awaiting-balance → ready-to-ship`) are performed only by CMS payment verification and the deposit expiry job.

## Staff operations on normal orders

Staff operate on normal orders in the panel at the top of the order page, through CMS operations (`orders.getStaffView`, `orders.getStaffReceipt`, `orders.transition`, `orders.cancelByStaff`, `orders.setTrackingCode`, `payments.settleRefund`, `payments.rejectRefund`). `decideTransition` in `apps/cms/src/modules/orders/lifecycle.service.ts` enforces the role rules:

- `employee` and `admin` move a paid order to `processing`, `shipped` and `delivered`, and may cancel an unpaid order. Only `admin` may cancel a `paid` or `processing` order.
- The tracking code goes with the move to `shipped`. The move is refused without a code, except for the shipping providers `pickup` and `courier` or when the shipping method names no provider.
- `employee` and `admin` may correct the code of a `shipped` order. The panel offers the correction when the order has a code. `orders.setTrackingCode` writes a second `shipped` event with `correction: true`. A delivered order takes no correction. The operation also accepts a code for a `processing` order; the panel does not offer that.
- Only `admin` sees the refunds of an order and settles or rejects them (see [PAYMENTS.md](../operations/PAYMENTS.md)).
- `orders.getStaffReceipt` gives `employee` and `admin` the same receipt that the customer prints, with the amount and date of the refunds that were paid. The panel prints the invoice and the packing slip from it.

## Returns

- **Request:** `Browser → API → CMS`. `returns.options` says which lines of an order can still go back and why the others cannot. `returns.create` is a multipart request with at most 3 photos of 5 MB. The API limits the rate per client and customer and checks the signature of each file (JPEG, PNG, WebP). The CMS checks the rules again on the locked order: the policy in `commerce-policy.returns`, the deadline, the open requests and the quantity.
- **Photos** are private. The CMS stores them as new WebP files without metadata in `return-photos`, a collection that nobody reads directly. The customer opens a photo at `GET /rpc/returns/photos/:photoId` on `apps/api`, which needs the session cookie and answers 404 for the photo of somebody else. Staff get it through `returns.downloadStaffPhoto`.
- **Decision:** `employee` and `admin` read a request (`returns.getStaffView`). Only `admin` approves, rejects and closes it (`returns.approve`, `returns.reject`, `returns.close`). No decision changes stock. Closing can record a transfer that the admin already made; it is the only money step (see [PAYMENTS.md](../operations/PAYMENTS.md)).

## Stock alerts

A signed-in customer asks for a message about a sold-out variant through the API (`stockAlerts.create`, `list`, `remove`). The CMS keeps one row for each customer and variant, and a CMS job queues the messages (see [SMS.md](../operations/SMS.md), section 10). `apps/api` sends them like every other queued message.

## Changing the phone or the password

The CMS decides everything: the proof (the current password, or a code to the current number), the code to a new number, the limits and the change. The API sends the codes and never gives one to the browser. A change raises the session version, so every session of the customer ends; the API then writes a new cookie for the browser that made the change. The limits and the notice are in [SMS.md](../operations/SMS.md), section 8.

## Home page preview

The panel shows the draft of the home page in a frame of the storefront. The CMS makes the address (`SITE_URL` + `/preview/home`) with a signed token that lives for at most an hour; its key is derived from `PAYLOAD_SECRET`. `apps/web` cannot read the token: it hands it to `content.getLanding`, and the CMS checks it before it gives out the draft. The page is not cached and not indexed.

## Statistics

The browser of the visitor talks to Umami directly. No app sends or stores statistics; see [ANALYTICS.md](../operations/ANALYTICS.md).
