# Service boundaries

The allowed runtime graph is:

```text
Web client -> API -> CMS -> PostgreSQL
Web server ----------> CMS
apps/* -> contracts
CMS/contracts -> schema
```

Only CMS initializes Payload, imports generated Payload documents, or accesses PostgreSQL. API owns public sessions and providers. Web owns rendering, URL state, interaction, and cache policy. Contracts contain validation and transport definitions only. Schema contains canonical entity field definitions only.

Public server reads may call CMS. Personalized reads and every browser command go through API. CMS recalculates authorization, prices, stock, discounts, and allowed state transitions.

## Current product boundaries

- `apps/web` is the Next.js Persian/RTL storefront. It owns route rendering, URL filter state, browser interaction, and presentation-only state.
- `apps/api` is the Bun/oRPC BFF. It owns browser commands, sessions, OTP delivery integration, payment-provider calls, rate limiting, and the public API contract.
- `apps/cms` is the Payload/PostgreSQL authority. It owns collections, transactions, authorization, pricing/stock/discount calculations, order transitions, payment records, jobs, and admin access.
- `packages/schema` is the canonical entity/field model. `packages/contracts` is the canonical transport and operation contract; neither package owns persistence.
- `packages/observability` owns shared logging/tracing primitives and does not own domain state.

The normal commerce command path is `Browser → API → CMS → PostgreSQL`. Public server-rendered catalog/content reads may use `Web → CMS`; personalized reads and all browser mutations use the API. Web must not import Payload, generated CMS types, or PostgreSQL code.

## Custom Order status boundary

Custom Order is a confirmed product domain, but its production implementation is not present yet.

- **Implemented:** `/custom-order/demo` and `apps/web/src/modules/custom-order/` provide a client-only prototype with local React state, illustrative model/material/color/placement fixtures, local logo preview, quantity/contact validation, and a non-persistent demo submission. The route is `noindex`.
- **Planned:** a real custom-order domain with production persistence and the confirmed business requirement of deposit followed by final payment.
- **TBD:** custom-order entities, quotation and revision model, state machine, payment API, deposit formula/timing, staff permissions, file storage/retention, notifications, and the point at which a custom request becomes an `Order`. Do not infer these from the ordinary order/payment model.

The prototype is not a production order, quotation, payment, deposit, or manufacturing specification.
