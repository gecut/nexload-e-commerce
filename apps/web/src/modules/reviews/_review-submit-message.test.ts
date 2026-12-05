import assert from "node:assert/strict";
import test from "node:test";

import { reviewSubmitMessage } from "./_review-submit-message";

test("a submitted review found in the refreshed first page says it was published", () => {
  assert.deepEqual(reviewSubmitMessage(7, [{ id: 3 }, { id: 7 }]), {
    text: "دیدگاه شما منتشر شد.",
    tone: "success",
  });
});

test("a submitted review missing from the refreshed first page says it waits for moderation", () => {
  assert.deepEqual(reviewSubmitMessage(7, [{ id: 3 }]), {
    text: "دیدگاه ارزشمند شما با موفقیت ثبت شد و پس از بازبینی منتشر می‌شود.",
    tone: "success",
  });
});

test("a refresh that failed keeps the moderation copy", () => {
  assert.deepEqual(reviewSubmitMessage(7, null), {
    text: "دیدگاه ارزشمند شما با موفقیت ثبت شد و پس از بازبینی منتشر می‌شود.",
    tone: "success",
  });
});
