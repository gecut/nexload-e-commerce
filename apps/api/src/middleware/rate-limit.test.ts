import assert from "node:assert/strict";
import test from "node:test";

import {
  clientIdentity,
  consumeRateLimit,
  rateLimitBucketCount
} from "./rate-limit";

test(
  "expired buckets are removed when a later request arrives", () => {
    for (let index = 0; index < 500; index += 1) consumeRateLimit(
      `k${index}`, 1, 1_000, 0
    );
    consumeRateLimit(
      "late", 1, 1_000, 61_000
    );
    assert.equal(
      rateLimitBucketCount(), 1
    );
  }
);

test(
  "the limit holds inside a window and resets after it", () => {
    assert.equal(
      consumeRateLimit(
        "a", 2, 1_000, 0
      ), true
    );
    assert.equal(
      consumeRateLimit(
        "a", 2, 1_000, 10
      ), true
    );
    assert.equal(
      consumeRateLimit(
        "a", 2, 1_000, 20
      ), false
    );
    assert.equal(
      consumeRateLimit(
        "a", 2, 1_000, 1_001
      ), true
    );
  }
);

test(
  "a client header is ignored when no proxy header is trusted", () => {
    const headers = new Headers({ "cf-connecting-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2", });
    assert.equal(
      clientIdentity({ headers, remoteAddress: "10.0.0.5", trustedHeader: "", }), "10.0.0.5"
    );
  }
);

test(
  "only the trusted header is read, and the first forwarded entry is used", () => {
    const headers = new Headers({ "cf-connecting-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2, 3.3.3.3", });
    assert.equal(
      clientIdentity({ headers, remoteAddress: "10.0.0.5", trustedHeader: "x-forwarded-for", }), "2.2.2.2"
    );
    assert.equal(
      clientIdentity({ headers: new Headers(), remoteAddress: "10.0.0.5", trustedHeader: "cf-connecting-ip", }), "10.0.0.5"
    );
    assert.equal(
      clientIdentity({ headers: undefined, remoteAddress: undefined, trustedHeader: "", }), "unknown"
    );
  }
);
