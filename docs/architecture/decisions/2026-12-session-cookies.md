# Domain session cookies with new names

## Status

Accepted, 2026-12-04.

## Context

The API set two host-only cookies, `nexload_session` (the signed session) and `nexload_guest_session` (the guest cart id). A host-only cookie set by `api.example.com` is never sent to `example.com`, so the storefront server cannot render personalized reads (M-2, W-D1). The sessions also had no version, so sign-out could not end a stolen token.

## Decision

- The API writes two cookies: `nexload_sid` (session, `Max-Age=604800`) and `nexload_gid` (guest cart id, `Max-Age=2592000`). Both are `HttpOnly; Path=/; SameSite=Lax`, `Secure` in production, and carry `Domain=<SESSION_COOKIE_DOMAIN>` when that value is not empty. Production uses the domain of the shop, for example `example.com`; an empty value (local development) keeps the cookies host-only.
- `SESSION_COOKIE_DOMAIN` must be empty or a bare host name (lower case, no scheme, port, path, leading dot, `;` or whitespace), because the value is written into `Set-Cookie` as is.
- The old names are read as a fallback and never written. When a middleware reads a legacy cookie, the API sets the new cookie and clears the legacy one. A login clears the legacy session cookie, a guest-cart merge clears both guest cookies, and sign-out clears both session cookies. A legacy clear has no `Domain`, because the legacy cookies were host-only.
- `apps/api/src/shared/lib/session-cookie.util.ts` owns the cookie names, attributes and max-ages; no other API module names a cookie.
- The storefront server forwards the cookie to `apps/api` for personalized reads. It never verifies the session itself: only the API holds the session secret.
- The session JWT carries a `sessionVersion` claim. A token without the claim (signed before this change) is read as version 1. The CMS rejects a version that differs from the customer's current version, so a sign-out, a disable or a password change ends every session.

## Consequences

- Every host under that domain receives the session cookie. A host there that runs untrusted code could read requests that carry it, so a shop must not run one there.
- `apps/api` and `apps/cms` deploy together for this phase.
- The legacy fallback can be removed once every legacy cookie has expired (30 days after deploy for the guest cookie).

## Revisit triggers

- A host under the cookie domain serves content that the project does not control.
- The storefront moves to a domain that is not a parent of the API host.
