import assert from "node:assert/strict";
import { test } from "node:test";

import { apiContract } from "@repo/contracts/api";

import { apiOwnedErrorCodes, cmsMappedErrorCodes } from "./_cms-error.constants";

test("every error code the API contract declares is either mapped from the CMS or owned by the API", () => {
  const declared = Object.keys(apiContract.orders.detail["~orpc"].errorMap).sort();

  assert.deepEqual([...cmsMappedErrorCodes, ...apiOwnedErrorCodes].sort(), declared);
});
