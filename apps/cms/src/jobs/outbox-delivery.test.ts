import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";

import { createInvalidationHeaders } from "./outbox-delivery.task";
import { cmsEnv } from "../lib/env";

test("outbox signature binds timestamp, nonce, and exact body", () => {
  const body = '{"entity":"product","action":"updated"}';
  const headers = createInvalidationHeaders(body, "123", "nonce");
  const expected = createHmac("sha256", cmsEnv.webRevalidationSecret)
    .update(`123.nonce.${body}`)
    .digest("base64url");

  assert.equal(headers["x-invalidation-signature"], expected);
  assert.equal(headers["x-invalidation-timestamp"], "123");
  assert.equal(headers["x-invalidation-nonce"], "nonce");
});
