import { describe, expect, test } from "bun:test";

import { consumeRateLimit, requestIdentity } from "./rate-limit";

describe(
  "rate limiter", () => {
    test(
      "rejects requests after the window limit", () => {
        expect(consumeRateLimit(
          "test-key", 2, 1_000, 100
        )).toBe(true);
        expect(consumeRateLimit(
          "test-key", 2, 1_000, 101
        )).toBe(true);
        expect(consumeRateLimit(
          "test-key", 2, 1_000, 102
        )).toBe(false);
        expect(consumeRateLimit(
          "test-key", 2, 1_000, 1_101
        )).toBe(true);
      }
    );

    test(
      "prefers ingress-owned client address headers", () => {
        expect(requestIdentity(new Headers({
          "cf-connecting-ip": "203.0.113.10",
          "x-forwarded-for": "198.51.100.1",
        }))).toBe("203.0.113.10");
      }
    );
  }
);
