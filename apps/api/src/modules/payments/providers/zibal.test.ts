import {
  afterEach,
  describe,
  expect,
  mock,
  test
} from "bun:test";

import {
  createZibalPayment,
  verifyZibalPayment
} from "./zibal";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe(
  "Zibal provider", () => {
    test(
      "creates a validated redirect URL", async () => {
        globalThis.fetch = mock(async () => Response.json({
          result: 100,
          trackId: 123456,
        })) as unknown as typeof fetch;

        const result = await createZibalPayment({ amount: 125_000, orderId: 7, });

        expect(result).toEqual({
          redirectUrl: "https://gateway.zibal.ir/start/123456",
          trackId: "123456",
        });
      }
    );

    test(
      "rejects malformed create responses", async () => {
        globalThis.fetch = mock(async () => Response.json({
          result: 100,
          trackId: "123456",
        })) as unknown as typeof fetch;

        await expect(createZibalPayment({ amount: 125_000, orderId: 7, }))
          .rejects.toThrow("trackId");
      }
    );

    test(
      "returns the provider amount for authoritative comparison", async () => {
        globalThis.fetch = mock(async () => Response.json({
          amount: 125_000,
          result: 100,
        })) as unknown as typeof fetch;

        const result = await verifyZibalPayment("123456");

        expect(result.amount).toBe(125_000);
        expect(result.succeeded).toBe(true);
      }
    );
  }
);
