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
- `apps/api` is the Bun/oRPC BFF. It owns browser commands, sessions, payment-provider calls, rate limiting, abuse protection, and the public API contract. It sends no SMS.
- `apps/cms` is the Payload/PostgreSQL authority. It owns collections, transactions, authorization, pricing/stock/discount calculations, order transitions, payment records, jobs, and admin access. It owns every SMS, the login code included (see [SMS.md](../operations/SMS.md)).
- `packages/schema` is the canonical entity/field model. `packages/contracts` is the canonical transport and operation contract; neither package owns persistence.
- `packages/observability` owns shared logging/tracing primitives and does not own domain state.

Payment verification is split along the same line. `apps/api` owns the gateway calls (`request`, `verify`) and the verification reconciler: every 60 seconds it completes the `verifying` attempts whose lease ended. `apps/cms` owns the decision: `prepareVerification` (through `decidePrepare`) takes the 2-minute lease, `recordVerification` records the capture through `applyOrderTransition`, and `recordGatewayFailure` records a gateway refusal. The public `payments.verify` procedure no longer exists (M-1). The sequence is in [PAYMENTS.md](../operations/PAYMENTS.md).

The normal commerce command path is `Browser → API → CMS → PostgreSQL`. Public server-rendered catalog/content reads may use `Web → CMS`; personalized reads and all browser mutations use the API. For a personalized server-side read, the web server forwards the `nexload_sid` cookie to the API and never verifies it itself ([session cookies](./decisions/2026-12-session-cookies.md)). Web must not import Payload, generated CMS types, or PostgreSQL code.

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
| `payload-operations/client` | `apps/cms` (admin components only) | Admin panel calls to the app's own `/api/commerce` operations with the staff session cookie. The SMS settings components and the order actions panel use it. |
| `payload-operations/errors` | `packages/contracts`, `apps/api`, `apps/web` (server only), `apps/cms` (admin components only) | Declared error types; `apps/api` and `apps/web` use only `isDefinedError` to tell declared CMS errors from unexpected ones; the order actions panel uses `isCMSOperationError` to show the declared message of a refusal. |
| `persian` | `packages/schema`, `packages/contracts`, all apps | Pure helpers with no framework dependency. |
| `healthcheck` | all apps | Runtime-neutral health manager. |
| `healthcheck-next`, `healthcheck-node` | `apps/cms`, `apps/web` | Next.js route adapters on the Node.js runtime. |
| `healthcheck-bun` | `apps/api` | Bun runtime adapter. |
| `logger` | `packages/observability` | Apps log through `@repo/observability`. |
| `jwt` | `apps/api` | Session tokens are owned by the API. |

Any `payload-*` package in `apps/api` or `apps/web`, other than the `payload-operations` client entries, `isDefinedError` from `payload-operations/errors` in `apps/api` and server-only `apps/web` code, and `payload-revalidate/next`, is a boundary violation.

## Custom Order status boundary

Custom Order is a confirmed product domain, but its production implementation is not present yet.

- **Implemented:** `/custom-order/demo` and `apps/web/src/modules/custom-orders/` provide a client-only prototype with local React state, illustrative model/material/color/placement fixtures, local logo preview, quantity/contact validation, and a non-persistent demo submission. The route is `noindex`.
- **Planned:** a real custom-order domain with production persistence and the confirmed business requirement of deposit followed by final payment.
- **Approved design (not implemented):** [2026-12-06-custom-order-business-design.md](../superpowers/specs/2026-12-06-custom-order-business-design.md) defines the business model, pricing formula, deposit/balance payment, lifecycle and ownership. It supersedes the 2026-09-22 product spec. Do not infer custom-order rules from the ordinary order/payment model.

The prototype is not a production order, quotation, payment, deposit, or manufacturing specification.
