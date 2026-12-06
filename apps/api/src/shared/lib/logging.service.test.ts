import assert from "node:assert/strict";
import test from "node:test";

import { currentTraceId, withApiJobLogging, withApiRequestLogging } from "./logging.service";

test(
  "outbound API responses forbid caching while preserving CORS and cookies", async () => {
    const response = await withApiRequestLogging(
      new Request("https://api.kolahatbox.ir/rpc/cart"), async () => {
        const headers = new Headers({ "Access-Control-Allow-Origin": "https://kolahatbox.ir", });
        headers.append(
          "Set-Cookie", "one=1; HttpOnly"
        );
        headers.append(
          "Set-Cookie", "two=2; HttpOnly"
        );

        return new Response(
          "ok", { headers, }
        );
      }, { logSuccess: false, }
    );
    assert.equal(
      response.headers.get("Cache-Control"), "private, no-store"
    );
    assert.equal(
      response.headers.get("Access-Control-Allow-Origin"), "https://kolahatbox.ir"
    );
    assert.equal(
      response.headers.getSetCookie().length, 2
    );
  }
);

test(
  "unhandled API errors also forbid caching", async () => {
    const response = await withApiRequestLogging(
      new Request("https://api.kolahatbox.ir/rpc/cart"), async () => { throw new Error("test failure"); }
    );
    assert.equal(
      response.status, 500
    );
    assert.equal(
      response.headers.get("Cache-Control"), "private, no-store"
    );
  }
);

test(
  "a background job runs with its own trace id", async () => {
    const traceId = await withApiJobLogging(
      "test-job", async () => currentTraceId()
    );

    assert.equal(
      typeof traceId, "string"
    );
    assert.equal(
      currentTraceId(), undefined
    );
  }
);
