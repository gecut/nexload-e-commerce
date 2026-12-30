# Payload schema exceptions

Canonical project data fields are defined in `packages/schema`.

CMS collection/global configs may add only framework or layout fields:

- Upload configuration and Payload-managed upload metadata.
- Auth configuration and Payload-managed password/session fields.
- Virtual `join` fields used for Admin navigation.
- `ui` and `virtual` fields, which show something in the panel and store nothing.
- Collection access, hooks, indexes, labels, Admin settings, and lifecycle configuration.

No exception may introduce a second canonical Zod field contract.
