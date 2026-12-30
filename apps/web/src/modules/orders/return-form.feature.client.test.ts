import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { OrderReturn, ReturnOptions } from "./_api.types";

import { useOrderReturnForm } from "./return-form.feature.client";
import { useOrderReturns } from "./returns.feature.client";

const item = (id: number, returnableQuantity: number): ReturnOptions["items"][number] => ({
  id,
  refusal: null,
  returnableQuantity,
  title: `کالای ${id}`,
  variantTitle: "",
});
const options: ReturnOptions = {
  acceptedReasons: ["defect", "size"],
  conditionText: "",
  deadline: "2027-01-02T20:29:59.999Z",
  items: [item(4, 3), item(5, 1)],
  refusal: null,
};
const sent: OrderReturn = {
  closedAt: null,
  createdAt: "2026-12-27T08:00:00.000Z",
  decidedAt: null,
  description: "دوخت باز است",
  id: 9,
  item: { id: 4, title: "کلاه", variantTitle: "آبی" },
  outcome: null,
  photoIds: [],
  quantity: 2,
  reason: "defect",
  staffReply: null,
  status: "pending",
};
const lost = () => refusal(503, "SERVICE_UNAVAILABLE", "خطا");

/** The form as the page of an order opens it: over what the order gives it. */
async function run(answers: Record<string, unknown>, initialOptions = options) {
  const refreshed: string[] = [];
  const page = await runFeature(() => {
    const returns = useOrderReturns({
      initialOptions,
      order: { availableActions: ["request-return"], id: 7, returns: [] },
      refreshOrder: async () => void refreshed.push("refreshed"),
    });
    const form = useOrderReturnForm({ ...returns.formContext, options: returns.options ?? initialOptions });

    return { form, returns };
  }, { answers });
  const send = async () => {
    let result: string | undefined;

    await page.act(async ({ form }) => {
      result = await form.send();
    });

    return result;
  };
  const fill = async () => {
    await page.act(({ form }) => form.setItem("4"));
    await page.act(({ form }) => {
      form.setQuantity(2);
      form.setReason("defect");
      form.setDescription("دوخت باز است");
    });
  };

  return { fill, page, refreshed, send };
}

test("a request reaches the shop, and what can be asked for next is read again", async () => {
  const { fill, page, refreshed, send } = await run({
    "GET /orders/7/returns/options": { ...options, items: [item(5, 1)] },
    "POST /orders/7/returns": sent,
  });

  await fill();
  assert.equal(await send(), "sent");

  assert.deepEqual(page.calls.map(({ method, path }) => [method, path]), [
    ["POST", "/orders/7/returns"],
    ["GET", "/orders/7/returns/options"],
  ]);
  assert.deepEqual(page.calls[0]?.body, {
    photos: [],
    request: '{"description":"دوخت باز است","orderItemId":4,"quantity":2,"reason":"defect"}',
  });
  assert.deepEqual(refreshed, ["refreshed"]);
  assert.deepEqual(page.now.returns.options?.items.map(({ id }) => id), [5]);
  assert.equal(page.now.returns.notice, null);
  await page.close();
});

test("an empty form names every field and sends nothing; a changed field loses its error", async () => {
  const { page, send } = await run({});

  assert.equal(await send(), "open");
  assert.deepEqual(page.now.form.errors, {
    description: "بنویسید مشکل چیست.",
    itemId: "کالایی را که می‌خواهید بازگردانید انتخاب کنید.",
    reason: "دلیل را انتخاب کنید.",
  });
  assert.equal(page.calls.length, 0);

  await page.act(({ form }) => form.setReason("size"));
  assert.equal(page.now.form.errors.reason, undefined);
  assert.ok(page.now.form.errors.description);
  assert.ok(page.now.form.errors.itemId);
  await page.close();
});

test("the check gives the errors to the look at once, so that it can lead the focus", async () => {
  const { page } = await run({});
  let found: object = {};

  await page.act(({ form }) => {
    found = form.check();
  });
  assert.deepEqual(Object.keys(found).sort(), ["description", "itemId", "reason"]);
  assert.equal(page.now.form.isPending, false);
  await page.close();
});

test("a quantity never goes over what can go back, and starts again with another item", async () => {
  const { page } = await run({});

  await page.act(({ form }) => form.setItem("4"));
  await page.act(({ form }) => form.setQuantity(3));
  assert.equal(page.now.form.values.quantity, 3);
  await page.act(({ form }) => form.setQuantity(8));
  assert.equal(page.now.form.values.quantity, 3);
  await page.act(({ form }) => form.setQuantity(0));
  assert.equal(page.now.form.values.quantity, 1);
  await page.act(({ form }) => form.setItem("5"));
  assert.equal(page.now.form.item?.id, 5);
  assert.equal(page.now.form.values.quantity, 1);
  await page.close();
});

test("the form tells what can go back, why the rest cannot, and which reasons and conditions the shop has", async () => {
  const { page } = await run({}, {
    ...options,
    conditionText: "کالا باید استفاده‌نشده باشد.",
    items: [item(4, 3), { ...item(5, 0), refusal: "already-requested" }, { ...item(6, 0), refusal: "excluded-category" }],
  });

  assert.deepEqual(page.now.form.items.map(({ id }) => id), [4]);
  assert.deepEqual(page.now.form.refusedItems.map(({ item: { id }, text }) => [id, text]), [
    [5, "برای همه تعداد آن درخواست داده‌اید."],
    [6, "طبق شرایط فروشگاه بازگردانده نمی‌شود."],
  ]);
  assert.deepEqual(page.now.form.reasons, [{ id: "defect", label: "عیب کالا" }, { id: "size", label: "نامناسب بودن اندازه" }]);
  assert.deepEqual(page.now.form.conditions, { deadline: "تا پایان ۱۲ دی ۱۴۰۵ می‌توانید درخواست بدهید.", text: "کالا باید استفاده‌نشده باشد." });
  await page.close();
});

test("without a deadline and without conditions the form promises none", async () => {
  const { page } = await run({}, { ...options, deadline: null });

  assert.deepEqual(page.now.form.conditions, { deadline: null, text: null });
  await page.close();
});

test("a reason that the shop does not take is not chosen", async () => {
  const { page } = await run({});

  await page.act(({ form }) => form.setReason("change-of-mind"));
  assert.equal(page.now.form.values.reason, null);
  await page.act(({ form }) => form.setReason("size"));
  assert.equal(page.now.form.values.reason, "size");
  await page.close();
});

test("a second press while the request is on its way sends nothing more", async () => {
  let answer: (value: unknown) => void = () => undefined;
  const { fill, page, send } = await run({
    "GET /orders/7/returns/options": options,
    "POST /orders/7/returns": () => new Promise((resolve) => { answer = resolve; }),
  });

  await fill();
  await page.act(({ form }) => form.send());
  assert.equal(page.now.form.isPending, true);
  assert.equal(await send(), "open");
  assert.equal(page.calls.length, 1);
  await page.act(() => answer(sent));
  await page.close();
});

test("a refusal that leaves something to ask for keeps the form with its reason", async () => {
  const { fill, page, send } = await run({
    "GET /orders/7/returns/options": { ...options, items: [item(5, 1), item(6, 1)] },
    "POST /orders/7/returns": refusal(409, "CONFLICT", "این کالا دیگر بازگردانده نمی‌شود."),
  });

  await fill();
  assert.equal(await send(), "open");
  assert.deepEqual(page.now.form.notice, { text: "این کالا دیگر بازگردانده نمی‌شود.", tone: "danger" });
  assert.equal(page.now.returns.notice, null);
  // The chosen item is gone from the new choices, so it has to be chosen again.
  assert.equal(page.now.form.item, undefined);
  assert.equal(page.now.form.values.description, "دوخت باز است");
  await page.close();
});

const conflict = refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سفارش هم‌خوان نیست.");
/** What the second press sends, after the first one was refused and the options were read again. */
const secondRequest = (calls: { body: unknown; method: string }[]) =>
  (calls.filter(({ method }) => method === "POST")[1]?.body as undefined | { request: string })?.request;

/** The shop refuses the first request and takes the next one. */
async function runOutdated(next: Partial<ReturnOptions>, initialOptions = options) {
  let isFirst = true;
  const opened = await run({
    "GET /orders/7/returns/options": { ...options, ...next },
    "POST /orders/7/returns": () => {
      const answer = isFirst ? conflict : sent;

      isFirst = false;

      return answer;
    },
  }, initialOptions);

  await opened.fill();
  assert.equal(await opened.send(), "open");
  assert.equal(opened.page.now.form.notice?.tone, "danger");

  return opened;
}

test("when the chosen item is gone and one is left, the customer chooses it before their words are sent for it", async () => {
  const { page, send } = await runOutdated({ items: [{ ...item(4, 0), refusal: "already-requested" }, item(5, 1)] });

  assert.equal(page.now.form.asksForItem, true);
  assert.equal(page.now.form.item, undefined);
  assert.equal(page.now.form.values.itemId, "");
  assert.equal(await send(), "open");
  assert.deepEqual(page.now.form.errors, { itemId: "کالایی را که می‌خواهید بازگردانید انتخاب کنید." });
  assert.equal(secondRequest(page.calls), undefined);

  await page.act(({ form }) => form.setItem("5"));
  // The question stays where it was pressed.
  assert.equal(page.now.form.asksForItem, true);
  assert.equal(await send(), "sent");
  assert.equal(secondRequest(page.calls), '{"description":"دوخت باز است","orderItemId":5,"quantity":1,"reason":"defect"}');
  await page.close();
});

test("when one of three items is gone, the customer chooses between the two that are left", async () => {
  const { page, send } = await runOutdated({ items: [item(5, 1), item(6, 2)] }, { ...options, items: [item(4, 3), item(5, 1), item(6, 2)] });

  assert.equal(page.now.form.asksForItem, true);
  assert.equal(page.now.form.values.itemId, "");
  await page.act(({ form }) => form.setItem("6"));
  assert.equal(await send(), "sent");
  assert.equal(secondRequest(page.calls), '{"description":"دوخت باز است","orderItemId":6,"quantity":1,"reason":"defect"}');
  await page.close();
});

test("another item is asked for also when the form opened with a single one", async () => {
  const { page } = await runOutdated({ items: [item(5, 1)] }, { ...options, items: [item(4, 3)] });

  assert.equal(page.now.form.asksForItem, true);
  assert.equal(page.now.form.item, undefined);
  await page.close();
});

test("the only item of an opened form is chosen already and is not asked for", async () => {
  const { page } = await run({}, { ...options, items: [item(4, 3), { ...item(5, 0), refusal: "excluded-category" }] });

  assert.equal(page.now.form.asksForItem, false);
  assert.equal(page.now.form.item?.id, 4);
  await page.close();
  const choice = await run({});

  assert.equal(choice.page.now.form.asksForItem, true);
  await choice.page.close();
});

test("a reason that the shop takes no longer is asked for again, also when one is left", async () => {
  const { page, send } = await runOutdated({ acceptedReasons: ["size"] });

  assert.equal(page.now.form.values.reason, null);
  assert.equal(await send(), "open");
  assert.deepEqual(page.now.form.errors, { reason: "دلیل را انتخاب کنید." });
  assert.equal(secondRequest(page.calls), undefined);

  await page.act(({ form }) => form.setReason("size"));
  assert.equal(await send(), "sent");
  assert.equal(secondRequest(page.calls), '{"description":"دوخت باز است","orderItemId":4,"quantity":2,"reason":"size"}');
  await page.close();
});

test("a quantity over the new limit comes down to it, and the customer still sees it when one piece is left", async () => {
  const { page, send } = await runOutdated({ items: [item(4, 1), item(5, 1)] });

  assert.equal(page.now.form.values.quantity, 1);
  assert.equal(page.now.form.asksForQuantity, true);
  assert.equal(await send(), "sent");
  assert.equal(secondRequest(page.calls), '{"description":"دوخت باز است","orderItemId":4,"quantity":1,"reason":"defect"}');
  await page.close();
});

test("the count stays while the customer types in it, also when only one piece can go back now", async () => {
  const { page } = await runOutdated({ items: [item(4, 1), item(5, 1)] });

  await page.act(({ form }) => form.setQuantity(2));
  assert.equal(page.now.form.values.quantity, 1);
  assert.equal(page.now.form.asksForQuantity, true);
  // An item that never had more than one piece needs no count.
  await page.act(({ form }) => form.setItem("5"));
  assert.equal(page.now.form.asksForQuantity, false);
  await page.close();
});

test("the quantity is asked for only where the customer can send more than one piece", async () => {
  const { page } = await run({});

  assert.equal(page.now.form.asksForQuantity, false);
  await page.act(({ form }) => form.setItem("4"));
  assert.equal(page.now.form.asksForQuantity, true);
  await page.act(({ form }) => form.setItem("5"));
  assert.equal(page.now.form.asksForQuantity, false);
  await page.close();
});

test("a refusal that leaves nothing to ask for closes the form, and the order keeps the reason", async () => {
  const { fill, page, refreshed, send } = await run({
    "GET /orders/7/returns/options": { ...options, refusal: "window-ended" },
    "POST /orders/7/returns": refusal(409, "CONFLICT", "مهلت تمام شده است."),
  });

  await fill();
  assert.equal(await send(), "closed");
  assert.deepEqual(page.now.returns.notice, { text: "مهلت تمام شده است.", tone: "danger" });
  assert.deepEqual(refreshed, ["refreshed"]);
  await page.close();
});

test("a refusal of the request itself reads nothing again", async () => {
  const { fill, page, send } = await run({ "POST /orders/7/returns": refusal(400, "BAD_REQUEST", "عکس خوانده نشد.") });

  await fill();
  assert.equal(await send(), "open");
  assert.deepEqual(page.now.form.notice, { text: "عکس خوانده نشد.", tone: "danger" });
  assert.equal(page.calls.length, 1);
  await page.close();
});

test("after a lost answer the next press looks at the order first and does not send the request twice", async () => {
  let returns: OrderReturn[] = [];
  const { fill, page, send } = await run({
    "GET /orders/7": () => ({ returns }),
    "GET /orders/7/returns/options": options,
    "POST /orders/7/returns": lost,
  });

  await fill();
  assert.equal(await send(), "open");
  assert.equal(page.now.form.notice?.tone, "danger");
  returns = [sent];
  assert.equal(await send(), "sent");

  assert.deepEqual(page.calls.map(({ method, path }) => [method, path]), [
    ["POST", "/orders/7/returns"],
    ["GET", "/orders/7"],
    ["GET", "/orders/7"],
    ["GET", "/orders/7/returns/options"],
  ]);
  await page.close();
});

test("a slow send tells the visitor to wait", async () => {
  const setTimer = globalThis.setTimeout;
  let answer: (value: unknown) => void = () => undefined;
  const { fill, page } = await run({
    "GET /orders/7/returns/options": options,
    "POST /orders/7/returns": () => new Promise((resolve) => { answer = resolve; }),
  });

  await fill();
  // The six seconds of the feature pass at once.
  globalThis.setTimeout = ((run: () => void, delay?: number) => setTimer(run, delay === 6_000 ? 0 : delay)) as typeof setTimeout;
  try {
    await page.act(({ form }) => form.send());
    await page.act(() => undefined);
  } finally {
    globalThis.setTimeout = setTimer;
  }
  assert.deepEqual(page.now.form.notice, {
    text: "هنوز در حال ارسال است. با اینترنت کند کمی طول می‌کشد؛ این صفحه را نبندید.",
    tone: "info",
  });
  await page.act(() => answer(sent));
  await page.close();
});

const picture = (name: string) => new File(["picture"], name, { type: "image/png" });

/** Gives the browser of the test what it needs to draw a photo, and the way to take it away again. */
function letPhotosOpen(waitFor: Promise<unknown> = Promise.resolve()) {
  const { HTMLCanvasElement } = window as unknown as { HTMLCanvasElement: { prototype: object } };

  Object.assign(HTMLCanvasElement.prototype, {
    getContext: () => ({ drawImage: () => undefined, fillRect: () => undefined }),
    toBlob: (done: (blob: Blob) => void) => done(new Blob(["small picture"], { type: "image/jpeg" })),
  });
  Object.assign(globalThis, {
    createImageBitmap: async () => {
      await waitFor;

      return { close: () => undefined, height: 10, width: 10 };
    },
  });

  return () => void Reflect.deleteProperty(globalThis, "createImageBitmap");
}

test("a chosen photo is made ready before the request can go, and goes with it", async () => {
  const { fill, page, send } = await run({
    "GET /orders/7/returns/options": options,
    "POST /orders/7/returns": sent,
  });
  let open: (value?: unknown) => void = () => undefined;
  const closePhotos = letPhotosOpen(new Promise((resolve) => { open = resolve; }));

  await fill();
  await page.act(({ form }) => form.photos.add([picture("a.png")]));
  assert.equal(page.now.form.isPreparing, true);
  assert.equal(await send(), "open");
  assert.equal(page.calls.length, 0);

  await page.act(() => open());
  assert.equal(page.now.form.isPreparing, false);
  assert.match(page.now.form.photos.photos[0]?.ready?.previewUrl ?? "", /^blob:/);
  assert.equal(await send(), "sent");
  assert.ok(String(page.calls[0]?.body).includes("small picture"));
  closePhotos();
  await page.close();
});

test("a file that is no photo is left out with its reason, and a removed photo is not sent", async () => {
  const { fill, page, send } = await run({
    "GET /orders/7/returns/options": options,
    "POST /orders/7/returns": sent,
  });

  await fill();
  await page.act(({ form }) => form.photos.add([picture("a.txt")]));
  assert.deepEqual(page.now.form.photos.photos, []);
  assert.deepEqual(page.now.form.photos.notice, { text: "این فایل باز نشد. یک عکس JPEG، PNG یا WebP انتخاب کنید.", tone: "danger" });

  const closePhotos = letPhotosOpen();

  assert.equal(page.now.form.photos.canAdd, true);
  await page.act(({ form }) => form.photos.add([1, 2, 3, 4].map((number) => picture(`${number}.png`))));
  assert.equal(page.now.form.photos.photos.length, 3);
  assert.equal(page.now.form.photos.canAdd, false);
  assert.deepEqual(page.now.form.photos.notice, { text: "حداکثر ۳ عکس می‌توانید بفرستید. بقیه اضافه نشدند.", tone: "danger" });
  for (let left = 3; left > 0; left -= 1) await page.act(({ form }) => form.photos.remove(form.photos.photos[0]?.id ?? 0));
  assert.deepEqual(page.now.form.photos, { ...page.now.form.photos, notice: null, photos: [] });
  assert.equal(await send(), "sent");
  assert.ok(!String(page.calls[0]?.body).includes("small picture"));
  closePhotos();
  await page.close();
});
