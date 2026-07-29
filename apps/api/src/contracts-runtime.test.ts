import { describe, expect, test } from "bun:test";

describe(
  "API contract runtime boundary", () => {
    test(
      "loads contracts in Bun without initializing CMS editor dependencies", async () => {
        const contracts = await import("@repo/contracts/api");

        expect(contracts.apiContract).toBeDefined();
      }
    );
  }
);
