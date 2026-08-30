# Nexload Commerce CMS

Payload runtime and sole PostgreSQL owner.

- Compiles canonical data fields from `@repo/schema`.
- Mounts typed commerce workflows from `@repo/contracts/cms`.
- Owns access control, transactions, snapshots, state transitions, and outbox records.
- Exposes public aggregate reads and restricted service-principal operations.

Run `pnpm --filter cms dev`, `generate:types`, `generate:importmap`, `test`, or `build`.

## SMS delivery rollout

SMS delivery is disabled by default. Deploy the CMS first with:

```text
COMMERCE_SMS_ENABLED=false
COMMERCE_SMS_DELIVERY_URL=https://sms-provider.example/deliver
COMMERCE_SMS_DELIVERY_AUTHORIZATION=<secret-manager-reference>
```

Confirm that notification projection is healthy, then record the structured
`Commerce queue backlog snapshot` log with stage `sms-disabled`. The disabled
worker emits this baseline without calling the provider. It contains only
aggregate pending and failed counts for outbox events and notification
deliveries. It never contains phone numbers, authorization values, metadata, or
provider error text.

Enable the worker with `COMMERCE_SMS_ENABLED=true`. Each enabled worker run
records `before-sms-delivery` and `after-sms-delivery` backlog snapshots. Compare
pending and failed counts before and after activation and disable the worker if
failed counts grow unexpectedly. A live provider delivery is not verified until
the configured commercial endpoint and credentials are exercised in the target
environment.
