import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";

import { UnsentError } from "@/shared/lib/unsent.errors";

import {
  addAdjustment,
  cancelCustomOrder,
  moveCustomOrder,
  replaceArtwork,
  saveTrackingCode,
} from "./_operations.adapter";

const { fetch: realFetch } = globalThis;
let sent: { body: unknown; path: string }[] = [];

const UNREADABLE = "gone.png";

/** Reads a file as the browser does. Bun has no `FileReader`. */
class BrowserFileReader {
  onerror: (() => void) | null = null;
  onload: (() => void) | null = null;
  result = "";

  readAsDataURL(file: File) {
    if (file.name === UNREADABLE) {
      this.onerror?.();

      return;
    }
    void file.arrayBuffer().then((bytes) => {
      this.result = `data:${file.type};base64,${Buffer.from(bytes).toString("base64")}`;
      this.onload?.();
    });
  }
}

/** The real client in front of a network that writes down each request and gives no answer. */
beforeEach(() => {
  sent = [];
  Object.assign(globalThis, {
    fetch: async (url: string | URL, init?: RequestInit) => {
      sent.push({ body: JSON.parse(String(init?.body)), path: new URL(url).pathname });
      throw new Error("offline");
    },
    FileReader: BrowserFileReader,
    window: { location: { origin: "https://panel.test" } },
  });
});

afterEach(() => {
  Object.assign(globalThis, { fetch: realFetch });
  Reflect.deleteProperty(globalThis, "FileReader");
  Reflect.deleteProperty(globalThis, "window");
});

const customOrderId = 7;
const cases = [
  {
    body: { customOrderId, status: "awaiting-balance" },
    call: () => moveCustomOrder({ customOrderId, status: "awaiting-balance" }),
    name: "a step without a code sends none",
    operation: "transition",
  },
  {
    body: { customOrderId, status: "shipped", trackingCode: "1234-AB" },
    call: () => moveCustomOrder({ customOrderId, status: "shipped", trackingCode: "1234-AB" }),
    name: "a shipping takes its code along",
    operation: "transition",
  },
  {
    body: { customOrderId, reason: "پارچه تمام شد." },
    call: () => cancelCustomOrder({ customOrderId, reason: "پارچه تمام شد." }),
    name: "a cancel gives its reason",
    operation: "cancel",
  },
  {
    body: { customOrderId, trackingCode: "1234-AC" },
    call: () => saveTrackingCode({ customOrderId, trackingCode: "1234-AC" }),
    name: "a code is saved without a step",
    operation: "setTrackingCode",
  },
  {
    body: { amount: -50_000, customOrderId, reason: "تخفیف" },
    call: () => addAdjustment({ amount: -50_000, customOrderId, reason: "تخفیف" }),
    name: "a lower amount keeps its minus",
    operation: "addAdjustment",
  },
  {
    body: {
      customOrderId,
      file: { contentBase64: "bG9nbw==", filename: "logo.png", placementCode: "front" },
      fileId: 3,
      reason: "کیفیت پایین",
    },
    call: () => replaceArtwork({
      customOrderId,
      file: new File(["logo"], "logo.png", { type: "image/png" }),
      fileId: 3,
      placementCode: "front",
      reason: "کیفیت پایین",
    }),
    name: "a new file goes as base64 without the head of its data URL",
    operation: "replaceFile",
  },
];

for (const { body, call, name, operation } of cases) {
  void test(name, async () => {
    await assert.rejects(call());
    assert.deepEqual(sent, [{ body, path: `/api/commerce/customOrders/${operation}` }]);
  });
}

void test("a file that the browser cannot read sends nothing and says so", async () => {
  const file = new File([], UNREADABLE);

  await assert.rejects(
    replaceArtwork({ customOrderId, file, fileId: 3, placementCode: "front", reason: "کیفیت پایین" }),
    new UnsentError("این فایل خوانده نشد. دوباره انتخابش کنید."),
  );
  assert.deepEqual(sent, []);
});
