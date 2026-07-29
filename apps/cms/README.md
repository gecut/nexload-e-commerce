# Nexload Commerce CMS

Payload runtime and sole PostgreSQL owner.

- Compiles canonical data fields from `@repo/schema`.
- Mounts typed commerce workflows from `@repo/contracts/cms`.
- Owns access control, transactions, snapshots, state transitions, and outbox records.
- Exposes public aggregate reads and restricted service-principal operations.

Run `pnpm --filter cms dev`, `generate:types`, `generate:importmap`, `test`, or `build`.
