# Nexload Commerce API

Public Bun/oRPC BFF for browser commands and personalized reads.

- Validates the shared `@repo/contracts` API contract.
- Authenticates sessions with `@nexload-sdk/jwt`.
- Calls CMS workflows through `@nexload-sdk/payload-operations`.
- Owns SMS delivery, Zibal orchestration, CORS, rate limits, and public cookies.
- Never initializes Payload or imports CMS-generated document types.

Run `pnpm --filter api dev`, `check-types`, `lint`, or `build`. Tests: `bun test` in `apps/api`.
