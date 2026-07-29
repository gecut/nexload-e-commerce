# Health and invalidation

All services expose dependency-free liveness and strict readiness. Diagnostics require a bearer token and fail closed when the token is missing.

CMS invalidation events are semantic and contain no Next.js cache tags. Web validates the timestamp, nonce, HMAC signature, and complete event body before mutating cache. The initial one-replica model keeps replay state in process memory.
