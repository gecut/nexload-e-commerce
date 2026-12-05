# Nexload Commerce CMS

Payload runtime and sole PostgreSQL owner.

- Compiles canonical data fields from `@repo/schema`.
- Mounts typed commerce workflows from `@repo/contracts/cms`.
- Owns access control, transactions, snapshots, state transitions, and outbox records.
- Exposes public aggregate reads and restricted service-principal operations.

Run `pnpm --filter cms dev`, `generate:types`, `generate:importmap`, `test`, or `build`.

## SMS delivery

The CMS sends every SMS through Kavenegar, the login code included. There is no delivery URL and no
on/off environment variable: the master switch, the per-event switches, the template names and the
provider key live in the `sms-settings` global (admin panel). The environment holds only
`SMS_SETTINGS_ENCRYPTION_KEY` (required, encrypts the stored provider key), `COMMERCE_SMS_API_KEY`
(optional fallback key) and `COMMERCE_SMS_BASE_URL` (test seam).

SMS is off until an admin enables it in the global. Roll out in this order: create the templates at
the provider, enter the key and template names, enable one event, and compare the structured
`Commerce queue backlog snapshot` logs (`before-sms-delivery` and `after-sms-delivery`) before and
after. They contain only aggregate pending and failed counts, never phone numbers, keys or provider
text. Switch the master switch off if failed counts grow unexpectedly. The full contract, the retry
rule and the template list are in `docs/operations/SMS.md`.
