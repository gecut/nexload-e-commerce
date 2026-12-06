import assert from "node:assert/strict";
import test from "node:test";

import {
  clientIdentity,
  consumeRateLimit,
  rateLimitBucketCount
} from "./rate-limit.service";

test(
  "expired buckets are removed when a later request arrives", () => {
    // The bucket map is module state; starting two days ahead also expires buckets that other test files left.
    const start = Date.now() + 2 * 24 * 60 * 60_000;

    for (let index = 0; index < 500; index += 1) consumeRateLimit(
      `k${index}`, 1, 1_000, start
    );
    consumeRateLimit(
      "late", 1, 1_000, start + 61_000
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
  "only the trusted header is read", () => {
    const headers = new Headers({ "cf-connecting-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2, 3.3.3.3", });
    assert.equal(
      clientIdentity({ headers: new Headers(), remoteAddress: "10.0.0.5", trustedHeader: "cf-connecting-ip", }), "10.0.0.5"
    );
    assert.equal(
      clientIdentity({ headers, remoteAddress: "10.0.0.5", trustedHeader: "cf-connecting-ip", }), "1.1.1.1"
    );
    assert.equal(
      clientIdentity({ headers: undefined, remoteAddress: undefined, trustedHeader: "", }), "unknown"
    );
  }
);

test(
  "x-forwarded-for uses the last entry the proxy appended", () => {
    const headers = new Headers({ "x-forwarded-for": "2.2.2.2, 3.3.3.3", });
    assert.equal(
      clientIdentity({ headers, remoteAddress: "10.0.0.5", trustedHeader: "x-forwarded-for", }), "3.3.3.3"
    );
  }
);

test(
  "x-forwarded-for skips a trailing empty entry", () => {
    const headers = new Headers({ "x-forwarded-for": "2.2.2.2, 3.3.3.3, ", });
    assert.equal(
      clientIdentity({ headers, remoteAddress: "10.0.0.5", trustedHeader: "x-forwarded-for", }), "3.3.3.3"
    );
  }
);

test(
  "x-real-ip is read as a single value", () => {
    const headers = new Headers({ "x-real-ip": "4.4.4.4", });
    assert.equal(
      clientIdentity({ headers, remoteAddress: "10.0.0.5", trustedHeader: "x-real-ip", }), "4.4.4.4"
    );
  }
);

test(
  "a blank trusted header falls back to the remote address", () => {
    const headers = new Headers({ "cf-connecting-ip": "  ", });
    assert.equal(
      clientIdentity({ headers, remoteAddress: "10.0.0.5", trustedHeader: "cf-connecting-ip", }), "10.0.0.5"
    );
  }
);
