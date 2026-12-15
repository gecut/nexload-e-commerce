import { test } from "node:test";

import { kavenegarAdapter, mockSmsAdapter } from "@nexload-sdk/sms/server/adapters";
import { runSmsAdapterContract } from "@nexload-sdk/sms/testing";

const URL_LOOKUP = "https://api.kavenegar.com/v1/k-0123456789/verify/lookup.json";
const lookup = (response: { status: number; body: unknown }) => [{ method: "POST", response, url: URL_LOOKUP, }];

runSmsAdapterContract(test, {
  adapter: kavenegarAdapter,
  credentials: { apiKey: "k-0123456789", },
  fixtures: [
    {
      // SDK gap G-S7: the adapter reads the id from entries[0] only, so an object answer is sent without a messageId.
      expect: { status: "sent", },
      http: lookup({ body: { entries: { messageid: 8792343, status: 5, }, return: { status: 200, }, }, status: 200, }),
      name: "entries object is sent (no id, gap G-S7)",
    },
    {
      expect: { messageId: "8792343", status: "sent", },
      http: lookup({ body: { entries: [{ messageid: 8792343, status: 5, }], return: { status: 200, }, }, status: 200, }),
      name: "entries array is sent",
    },
    {
      expect: { failureCode: "TEMPLATE_UNKNOWN", status: "failed", },
      http: lookup({ body: { return: { status: 424, }, }, status: 424, }),
      name: "424 fails for good as template unknown",
    },
    {
      expectError: { code: "PROVIDER_ACCOUNT", },
      http: lookup({ body: { return: { status: 418, }, }, status: 418, }),
      name: "418 is an account problem",
    },
    {
      ctx: { tokens: { token: "x".repeat(101), }, },
      expectError: { code: "INVALID_TOKENS", },
      http: [],
      name: "a 101 character token is refused before any call",
    },
  ],
  mapping: { pattern: "order-placed", },
});

runSmsAdapterContract(test, {
  adapter: mockSmsAdapter(),
  credentials: { apiKey: "k-0123456789", },
  fixtures: [{ expect: { status: "sent", }, name: "accepts a message", }],
  mapping: { template: "order-placed", },
});
