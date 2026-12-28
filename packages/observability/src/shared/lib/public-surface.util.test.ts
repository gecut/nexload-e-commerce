import assert from "node:assert/strict";
import test from "node:test";

import * as root from "../../index";
import * as testing from "../../modules/testing/index";

test("root and testing entries expose exactly the captured runtime keys", () => {
  assert.deepEqual(
    Object.keys(root).sort(), [
      "TRACE_HEADER",
      "attachTraceHeader",
      "configureServiceLogger",
      "createCMSLoggingPlugin",
      "createServiceLogger",
      "resolveTraceId",
      "safeLogFields",
      "safePath",
      "safeUrlOrigin",
      "serializeLogError",
      "traceHeaders",
      "writeDebug",
      "writeError",
      "writeSuccess",
      "writeTrace",
      "writeWarn"
    ]
  );
  assert.deepEqual(
    Object.keys(testing).sort(), ["captureLogs"]
  );
});
