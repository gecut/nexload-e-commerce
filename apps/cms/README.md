# Nexload Commerce CMS

Payload runtime and sole PostgreSQL owner.

- Compiles canonical data fields from `@repo/schema`.
- Mounts typed commerce workflows from `@repo/contracts/cms`.
- Owns access control, transactions, snapshots, state transitions, and outbox records.
- Exposes public aggregate reads and restricted service-principal operations.

Run `pnpm --filter cms dev`, `generate:types`, `generate:importmap`, `seed`, or `build`. Tests: `bun test` in `apps/cms`.

## SMS and payments

The CMS owns SMS and payment state through `smsPlugin` and `paymentPlugin`
(`@nexload-sdk/sms/payload`, `@nexload-sdk/payment/payload`). It makes no outbound SMS or payment call:
`apps/api` sends every SMS and talks to the gateway, authenticated with `SMS_SERVICE_TOKEN` and
`PAYMENT_SERVICE_TOKEN`. Provider credentials (the Kavenegar key, the Zibal merchant) are entered in the
admin panel as a provider in `sms-providers` and a method in `payment-methods`; the browser seals them with
`NEXLOAD_SEAL_PUBLIC_KEY`, and only `apps/api` holds the private key.

No SMS goes out until an admin activates a provider. The master switch and the event switches in the
`sms-settings` global start off; the login code and the notice of an account change have no switch. The CMS
queues event messages in `sms-messages`; the `smsHealth` job logs the queue backlog (`Commerce queue backlog
snapshot`) and queues the failing alert. Payment events settle into orders
(`apps/cms/src/modules/payments`). After a reset of the database, enter the provider key and the merchant again. The
full contracts, the retry rule, the template list and the operator steps are in
`docs/operations/SMS.md` and `docs/operations/PAYMENTS.md`.
