import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { apiEnv } from "../../lib/env";
import { deliverOtp } from "./otp-delivery";

test(
  "skips OTP delivery without logging code or phone when SMS is disabled", async () => {
    const capture = captureLogs("api");

    const previousOtpDeliveryUrl = apiEnv.otpDeliveryUrl;
    apiEnv.otpDeliveryUrl = "";

    try {
      await deliverOtp(
        "+989121234567", "123456"
      );
    } finally {
      apiEnv.otpDeliveryUrl = previousOtpDeliveryUrl;
    }

    const skippedRecords = capture.records().filter(
      (record) => record.event === "api.otp.delivery.skipped" && record.reason === "sms-disabled"
    );

    assert.equal(
      skippedRecords.length, 1
    );

    const joined = capture.lines.join("\n");

    assert.equal(
      joined.includes("123456"), false
    );
    assert.equal(
      joined.includes("9121234567"), false
    );
  }
);
