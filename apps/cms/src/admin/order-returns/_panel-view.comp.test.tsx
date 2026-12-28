import type { StaffReturnView } from "@repo/contracts/cms";

import assert from "node:assert/strict";
import test from "node:test";

import type { ReturnPhotoUrls } from "./_photos.hook";

import { renderCard, textOf } from "../../../test/dashboard-fixtures";
import { ReturnPanelView } from "./_panel-view.comp";

const base: StaffReturnView = {
  actions: ["close"],
  closedByName: null,
  customer: { mobile: "+989121234567", name: "نرگس کریمی" },
  decidedByName: "سارا محمدی",
  line: { lineTotal: 750_000, quantity: 3, sku: "HAT-01", unitPrice: 250_000 },
  order: { id: 7, number: "NX-00001001", status: "delivered" },
  refund: null,
  refundableAmount: 750_000,
  request: {
    closedAt: null,
    createdAt: "2026-12-20T08:00:00.000Z",
    decidedAt: "2026-12-21T08:00:00.000Z",
    description: "سایز آن کوچک است.",
    id: 5,
    item: { id: 9, title: "کلاه کپ", variantTitle: "مشکی" },
    outcome: null,
    photoIds: [],
    quantity: 1,
    reason: "size",
    staffReply: "کالا را پست کنید.",
    status: "approved",
  },
};

type State = { blocked?: string; photoUrls?: ReturnPhotoUrls; refusal?: { place: string; text: string } };

const draw = (
  view: Partial<Omit<StaffReturnView, "request">> & { request?: Partial<StaffReturnView["request"]> } = {},
  { blocked, photoUrls = {}, refusal }: State = {},
) => renderCard(
  <ReturnPanelView
    blocked={blocked ?? null}
    busy={false}
    dismiss={() => {}}
    photoUrls={photoUrls}
    refusal={refusal ?? null}
    run={async () => true}
    view={{ ...base, ...view, request: { ...base.request, ...view.request } }}
  />,
);

const buttonsOf = (html: string) => [...html.matchAll(/<button[^>]*>([^<]*)<\/button>/gu)].map(([, label]) => label);

void test("the panel shows the request, how much of the line goes back, and the answer of the shop", () => {
  const text = textOf(draw());

  for (const part of [
    "NX-00001001", "نرگس کریمی", "کلاه کپ، مشکی", "HAT-01", "۱ از ۳", "سایز آن کوچک است.", "کالا را پست کنید.", "سارا محمدی",
    "ثبت درخواست: ",
  ]) {
    assert.ok(text.includes(part), part);
  }
  assert.equal(text.includes("ثبت سفارش"), false);
});

void test("what has not happened yet is a dash", () => {
  const text = textOf(draw());

  assert.match(text, /نتیجه\|+—/u);
  assert.match(text, /پایان کار\|+—/u);
});

void test("each status offers its own buttons, and support gets none", () => {
  assert.deepEqual(buttonsOf(draw({ actions: ["approve", "reject"], request: { status: "pending" } })), ["تأیید درخواست", "رد درخواست"]);
  assert.deepEqual(buttonsOf(draw()), ["پول را واریز کرده‌ام", "بستن درخواست"]);
  assert.deepEqual(buttonsOf(draw({ actions: [], request: { status: "closed" } })), []);
  const support = draw({ actions: [], refundableAmount: null });

  assert.deepEqual(buttonsOf(support), []);
  assert.equal(support.includes("textarea"), false);
});

void test("the end of a request says that no money and no stock moves by itself", () => {
  assert.match(textOf(draw()), /هیچ پولی جابه‌جا نمی‌شود و موجودی کالا هم عوض نمی‌شود/u);
});

void test("an order without money to give back offers no boxes for it", () => {
  assert.deepEqual(buttonsOf(draw({ refundableAmount: 0 })), ["بستن درخواست"]);
});

void test("the recorded money stands in the answer of the shop", () => {
  const text = textOf(draw({
    actions: [],
    refund: {
      amount: 250_000,
      cause: "return",
      hasDestination: false,
      id: 3,
      status: "paid",
      transferReference: "8842",
      transferredAt: "2026-12-25T08:30:00.000Z",
    },
    request: { status: "closed" },
  }));

  assert.match(text, /۲۵۰٬۰۰۰ تومان/u);
  assert.ok(text.includes("8842"));
});

void test("a photo that loads, one that is there and one that failed each say so", () => {
  const html = draw({ request: { photoIds: [1, 2, 3] } }, { photoUrls: { 2: "blob:photo", 3: null } });

  assert.equal([...html.matchAll(/<img /gu)].length, 1);
  assert.match(html, /<a href="blob:photo"[^>]*><img alt="عکس ۲ از مشتری" src="blob:photo"/u);
  assert.ok(textOf(html).includes("کمی صبر کنید…"));
  assert.ok(textOf(html).includes("این عکس خوانده نشد."));
  assert.ok(textOf(draw()).includes("مشتری عکسی نفرستاده است."));
});

void test("a refusal whose block is closed stands in the first card, once", () => {
  for (const place of ["approve", "main", "reject"]) {
    assert.equal(draw({}, { refusal: { place, text: "ثبت نشد." } }).split("ثبت نشد.").length, 2, place);
  }
});

void test("unsaved changes of the form stop the deeds and say why", () => {
  const html = draw({}, { blocked: "اول ذخیره کنید." });

  assert.ok(textOf(html).includes("اول ذخیره کنید."));
  assert.match(html, /<button[^>]*aria-disabled="true"[^>]*>بستن درخواست</u);
});
