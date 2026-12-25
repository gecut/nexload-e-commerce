import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { PanelRefusal } from "@/shared/ui/staff-panel.hook";

import { formatToman } from "@/shared/lib/staff-format.util";

import { textOf } from "../../../test/dashboard-fixtures";
import { AccountCard } from "./_account-card.comp";
import { CustomOrderPanelView, type CustomOrderPanelViewProps } from "./_panel-view.comp";

const baseView: CustomOrderStaffView = {
  actions: ["in-production", "replace-file"],
  adjustments: [],
  adjustmentTotal: 0,
  balanceAmount: 2_500_000,
  balancePaid: 0,
  configurationSnapshot: {
    appliedTier: null,
    colors: [
      {
        code: "black",
        fullBolts: true,
        hex: "#000000",
        lineTotal: 5_000_000,
        quantity: 16,
        sizes: [{ quantity: 16, sizeId: 1, title: "L" }],
        title: "مشکی",
      },
    ],
    fabric: {
      boltLengthCm: 4_000,
      boltPrice: 1_000_000,
      capacity: 8,
      id: 1,
      title: "کتان",
    },
    fullBoltDiscountBasisPoints: 500,
    model: {
      consumptionCm: 500,
      id: 1,
      laborPrice: 50_000,
      title: "بیسبالی",
    },
    placements: [],
  },
  customer: {
    fullName: "علی رضایی",
    id: 1,
    phone: "09123456789",
  },
  depositPaid: 2_500_000,
  events: [],
  files: [],
  goodsTotal: 5_000_000,
  notes: null,
  order: {
    availableActions: [],
    createdAt: "2026-12-01T10:00:00.000Z",
    depositAmount: 2_500_000,
    depositDeadline: "2026-12-02T10:00:00.000Z",
    fabricTitle: "کتان",
    id: 1,
    modelTitle: "بیسبالی",
    number: "NXC-00000001",
    orderTotal: 5_000_000,
    status: "design-review",
    totalQuantity: 16,
    trackingCode: null,
    trackingUrl: null,
  },
  payments: [],
  receiver: {
    address: "تهران، تهران، خیابان آزادی، پلاک 1",
    mobile: "+989123456789",
    name: "علی رضایی",
    postalCode: "1234567890",
  },
  shippingAmount: 0,
  shippingMethod: {
    deliveryEstimate: "۳ روز کاری",
    paymentMode: "prepaid",
    provider: "post",
    title: "پست پیشتاز",
  },
  trackingRequired: false,
};

type StaffFile = CustomOrderStaffView["files"][number];
type Status = CustomOrderStaffView["order"]["status"];
type State = {
  blocked?: string;
  filePreviews?: CustomOrderPanelViewProps["filePreviews"];
  isAdmin?: boolean;
  refusal?: PanelRefusal;
};

const draw = (
  view: Partial<CustomOrderStaffView> = {},
  { blocked, filePreviews = {}, isAdmin = false, refusal }: State = {},
) => renderToStaticMarkup(
  <CustomOrderPanelView
    blocked={blocked ?? null}
    busy={false}
    dismiss={() => {}}
    filePreviews={filePreviews}
    isAdmin={isAdmin}
    onDownloadFile={() => {}}
    refusal={refusal ?? null}
    run={async () => true}
    view={{ ...baseView, ...view }}
  />,
);

/** The order in another status; the test says what the server offers there. */
const inStatus = (status: Status, order: Partial<CustomOrderStaffView["order"]> = {}) => ({
  ...baseView.order,
  status,
  ...order,
});

const uploader = { id: "1", name: "سارا احمدی", type: "customer" } as const;
const placement = { code: "front", methodId: 1, methodTitle: "گلدوزی", title: "جلو", unitPrice: 10_000 };
const file: StaffFile = {
  active: true,
  filename: "logo.png",
  id: 1,
  mimeType: "image/png",
  placementCode: "front",
  replacedAt: null,
  replacementReason: null,
  uploadedBy: uploader,
};
const withPlacement = { ...baseView.configurationSnapshot, placements: [placement] };

const buttonsOf = (html: string) => [...html.matchAll(/<button[^>]*>(?<text>[^<]*)<\/button>/gu)].map(({ groups }) => groups?.text);
const countOf = (html: string, text: string) => html.split(text).length - 1;
/** The panel without the workshop card, which has texts of its own. */
const screenOf = (html: string) => html.slice(0, html.indexOf('class="custom-order-print-card"'));

const PRINT = "چاپ کارت کارگاه";

void test("an employee sees the next step of a design in review and what only an admin may do", () => {
  const html = draw();

  assert.ok(html.includes("فایل‌ها و جدول سایز را ببینید. اگر طرح درست است، تولید را شروع کنید."));
  assert.deepEqual(buttonsOf(html), ["شروع تولید", PRINT]);
  assert.match(html, /<button[^>]*panel-button--main[^>]*>شروع تولید</u);
  assert.ok(html.includes("لغو و تغییر مبلغ این سفارش فقط با مدیر است."));
  assert.equal(screenOf(html).includes("گیرنده"), false);
  assert.match(html, /status-label--waiting[^>]*>در حال بررسی طرح</u);
});

void test("an admin may also cancel the order and change its amount", () => {
  const html = draw({ actions: ["in-production", "cancel", "add-adjustment", "replace-file"] }, { isAdmin: true });

  assert.deepEqual(buttonsOf(html), ["شروع تولید", PRINT, "لغو سفارش", "تغییر مبلغ"]);
  assert.equal(html.includes("فقط با مدیر است"), false);
});

void test("the main button names the step of each status", () => {
  const steps = [
    ["deposit-paid", "design-review", "شروع بررسی طرح"],
    ["design-review", "in-production", "شروع تولید"],
    ["in-production", "awaiting-balance", "ثبت پایان تولید"],
    ["ready-to-ship", "shipped", "ثبت ارسال"],
    ["shipped", "delivered", "ثبت تحویل"],
  ] as const;

  for (const [status, action, label] of steps) {
    assert.deepEqual(buttonsOf(draw({ actions: [action], order: inStatus(status) })), [label, PRINT], status);
  }
});

void test("the server decides about the main button, not the status", () => {
  const html = draw({ actions: [], order: inStatus("ready-to-ship"), trackingRequired: true });

  assert.deepEqual(buttonsOf(html), [PRINT]);
  assert.equal(html.includes("<input"), false);
});

void test("the workshop card can be printed in every status, and never stands inside a closed part", () => {
  const statuses = [
    "awaiting-deposit",
    "deposit-paid",
    "design-review",
    "in-production",
    "awaiting-balance",
    "ready-to-ship",
    "shipped",
    "delivered",
    "cancelled",
    "expired",
  ] as const;

  for (const status of statuses) {
    const html = draw({ actions: [], order: inStatus(status) });
    const before = screenOf(html);

    assert.deepEqual(buttonsOf(html), [PRINT], status);
    assert.equal(countOf(before, "<details"), countOf(before, "</details>"), status);
  }
});

void test("the parcel needs the receiver and a code, which can be saved before the shipping", () => {
  const packed = {
    actions: ["shipped", "set-tracking-code"] as CustomOrderStaffView["actions"],
    order: inStatus("ready-to-ship", { trackingCode: "1234-AB", trackingUrl: "https://example.com/?code=1234-AB" }),
  };
  const required = draw({ ...packed, trackingRequired: true });
  const optional = draw({ ...packed, trackingRequired: false });

  for (const html of [required, optional]) {
    const text = textOf(screenOf(html));

    assert.ok(text.includes("|گیرنده|نام|علی رضایی|شماره موبایل|0912 345 6789|"), text);
    assert.match(html, /<input[^>]*value="1234-AB"/u);
    assert.deepEqual(buttonsOf(html), ["فقط ذخیره کد", "ثبت ارسال", PRINT]);
    assert.equal(html.includes("پیگیری مرسوله"), false);
  }
  assert.ok(textOf(required).includes("|کد رهگیری|"));
  assert.ok(textOf(optional).includes("|کد رهگیری (اختیاری)|"));
});

void test("a shipped order has the link of the carrier and the correction of its code", () => {
  const order = inStatus("shipped", { trackingCode: "1234-AB", trackingUrl: "https://example.com/?code=1234-AB" });
  const html = draw({ actions: ["delivered", "set-tracking-code"], order });

  assert.deepEqual(buttonsOf(html), ["ثبت تحویل", PRINT, "اصلاح کد رهگیری"]);
  assert.match(html, /<a [^>]*rel="noreferrer"[^>]*>پیگیری مرسوله</u);
  assert.equal(html.includes("<input"), false);

  // A courier leaves without a code, and may give one later.
  const courier = draw({ actions: ["delivered", "set-tracking-code"], order: inStatus("shipped") });

  assert.deepEqual(buttonsOf(courier), ["ثبت تحویل", PRINT, "ثبت کد رهگیری"]);
  assert.deepEqual(buttonsOf(draw({ actions: ["delivered"], order: inStatus("shipped") })), ["ثبت تحویل", PRINT]);
});

void test("the hat and its design stand open only while a file may still be replaced", () => {
  const open = draw();
  const closed = draw({ actions: ["delivered"], order: inStatus("shipped") });

  assert.match(open, /<details[^>]* open=""[^>]*><summary[^>]*><h2>کلاه و طرح</u);
  assert.match(closed, /<details[^>]*><summary[^>]*><h2>کلاه و طرح</u);
  assert.doesNotMatch(closed, /<details[^>]* open=""/u);
  assert.ok(open.includes("تعداد هر رنگ و سایز، و پارچه لازم"));
  assert.ok(open.includes("۸۰ متر") && open.includes("۲ طاقه کامل"));
  assert.ok(open.includes("بدون چاپ و گلدوزی"));
  assert.equal(screenOf(open).includes("یادداشت مشتری"), false);
  assert.ok(screenOf(draw({ notes: "نخ طلایی" })).includes("یادداشت مشتری"));
});

void test("a file has its sender, a download and, while it may change, a place for the new one", () => {
  const old: StaffFile = { ...file, active: false, filename: "old.png", id: 2, replacedAt: "2026-12-02T10:00:00.000Z", replacementReason: "کیفیت پایین" };
  const view = { configurationSnapshot: withPlacement, files: [file, old, { ...old, id: 3, replacementReason: null }] };
  const html = draw(view);
  const text = textOf(screenOf(html));

  assert.ok(text.includes("|فایل فعلی|logo.png|فرستنده|سارا احمدی|"), text);
  assert.ok(text.includes("|تعویض فایل طرح|") && text.includes("|دلیل تعویض|"));
  assert.ok(text.includes("|فایل‌های قبلی|کیفیت پایین|") && text.includes("|تعویض‌شده|"), text);
  assert.deepEqual(buttonsOf(html), ["شروع تولید", PRINT, "دانلود فایل فعلی", "تعویض فایل", "دانلود", "دانلود"]);

  const later = draw({ ...view, actions: ["awaiting-balance"], order: inStatus("in-production") });

  assert.equal(later.includes('type="file"'), false);
  assert.ok(draw({ configurationSnapshot: withPlacement }).includes("هنوز فایلی فرستاده نشده است."));
});

/** The account with the form of a change open. */
const drawOpenChange = () => renderToStaticMarkup(
  <AccountCard
    block={{ close: () => {}, isOpen: true, open: () => {}, opener: { current: null } }}
    busy={false}
    canChange
    onSave={async () => true}
    refusal={null}
    view={baseView}
  />,
);

/** The names of the groups on the page, each from its label or from the text of the element that names it. */
const groupsOf = (html: string) => [...html.matchAll(/<div (?=[^>]*role="group")(?<attributes>[^>]*)>/gu)].map(({ groups }) => {
  const { id, label } = /aria-labelledby="(?<id>[^"]+)"|aria-label="(?<label>[^"]+)"/u.exec(groups?.attributes ?? "")?.groups ?? {};
  const named = label ?? html.split(`id="${id}"`)[1]?.replace(/^[^>]*>/u, "").split(/<\/(?:h4|p|div)>/u)[0];

  return named?.replaceAll(/<[^>]*>/gu, "");
});

void test("with two places on the hat, each file and its buttons belong to a named place", () => {
  const back = { ...placement, code: "back", title: "پشت" };
  const html = draw({
    configurationSnapshot: { ...withPlacement, placements: [placement, back] },
    files: [file, { ...file, id: 2, placementCode: "back" }],
  });
  const price = `گلدوزی (${formatToman(10_000)} برای هر عدد)`;

  assert.deepEqual(groupsOf(html), [`جلو — ${price}`, `پشت — ${price}`]);
});

void test("the open change of the amount is a named group", () => {
  assert.deepEqual(groupsOf(drawOpenChange()), ["تغییر مبلغ"]);
});

void test("the choice of a file speaks Persian in every browser", () => {
  const html = draw({ configurationSnapshot: withPlacement, files: [file] });
  const input = /<input[^>]*type="file"[^>]*>/u.exec(html)?.[0] ?? "";
  const idOf = (attribute: string) => new RegExp(` ${attribute}="([^"]+)"`, "u").exec(input)?.[1] ?? "";

  assert.ok(textOf(html).includes("|تعویض فایل طرح|انتخاب فایل|فایلی انتخاب نشده است|"), textOf(html));
  assert.ok(html.includes(`for="${idOf("id")}">تعویض فایل طرح</label>`));
  assert.match(html, new RegExp(`id="${idOf("aria-describedby")}"[^>]*>فایلی انتخاب نشده است<`, "u"));
  // The browser would show its own English words as a tooltip.
  assert.equal(idOf("title"), "فایلی انتخاب نشده است");
});

void test("the account has the whole amount, what is paid and what is left", () => {
  const html = draw({ balanceAmount: 2_500_000, balancePaid: 1_000_000, depositPaid: 2_500_000 });
  const [total, paid, left] = [formatToman(5_000_000), formatToman(3_500_000), formatToman(1_500_000)];

  assert.ok(textOf(html).includes(`|حساب سفارش|مبلغ کل|${total}|پرداخت‌شده|${paid}|باقی‌مانده|${left}|`), textOf(html));
  assert.ok(html.includes("مبلغ این سفارش تغییر نکرده است."));
  assert.equal(html.includes("پرداختی ثبت نشده است."), false);
});

void test("a closed order leaves nothing that the customer still has to pay", () => {
  for (const status of ["cancelled", "expired"] as const) {
    const text = textOf(draw({ actions: [], order: inStatus(status) }));

    assert.ok(text.includes(`|پرداخت‌شده|${formatToman(2_500_000)}|تغییرهای مبلغ|`), text);
  }
  for (const status of ["awaiting-deposit", "awaiting-balance", "delivered"] as const) {
    assert.ok(textOf(draw({ actions: [], order: inStatus(status) })).includes("|باقی‌مانده|"), status);
  }
});

void test("a changed amount says how much, why and who; less has a minus", () => {
  const change = { actorName: "مدیر", createdAt: "2026-12-03T10:00:00.000Z" };
  const html = draw({
    adjustments: [
      { ...change, amount: -500_000, id: 1, reason: "تخفیف" },
      { ...change, amount: 350_000, id: 2, reason: "گلدوزی پشت" },
    ],
    balanceAmount: -200_000,
  });
  const text = textOf(html);

  assert.ok(text.includes(`|تغییرهای مبلغ|-${formatToman(500_000)}|تخفیف|مدیر|`), text);
  assert.ok(text.includes(`|${formatToman(350_000)}|گلدوزی پشت|`));
  assert.ok(text.includes(`|باقی‌مانده|-${formatToman(200_000)}|`));
  assert.equal(html.includes("مبلغ این سفارش تغییر نکرده است."), false);
});

void test("the form of a change says that the customer reads the reason", () => {
  assert.ok(textOf(drawOpenChange()).includes("|دلیل تغییر مبلغ (مشتری این متن را می‌بیند)|"), textOf(drawOpenChange()));
});

void test("unsaved changes of the form stop every button, and the cards say why", () => {
  const blocked = "اول تغییرهای فرم را ذخیره کنید.";
  const html = draw(
    { actions: ["in-production", "cancel", "add-adjustment", "replace-file"], configurationSnapshot: withPlacement, files: [file] },
    { blocked, isAdmin: true },
  );
  const text = textOf(html);

  assert.equal(countOf(html, 'role="alert"'), 1);
  assert.equal(countOf(html, blocked), 3, "the first card, the design and the account");
  assert.ok(text.includes(`|کلاه و طرح|${blocked}|`) && text.includes(`|حساب سفارش|${blocked}|`), text);
  assert.equal(buttonsOf(html).length, 6);
  assert.equal(countOf(html, 'aria-disabled="true"'), 7, "the six buttons and the choice of a file");
  assert.equal(countOf(draw({ actions: ["delivered"], order: inStatus("shipped") }, { blocked }), blocked), 1, "nothing waits below");
});

void test("a refusal stands once: beside the file, or in the first card when its place is closed or gone", () => {
  const view = { configurationSnapshot: withPlacement, files: [file] };
  const refusedAt = (place: string, more: Partial<CustomOrderStaffView> = {}) => (
    draw({ ...view, ...more }, { refusal: { place, text: "انجام نشد." } })
  );

  for (const place of ["main", "cancel", "tracking", "amount", "file-front", "download-1"]) {
    assert.equal(countOf(refusedAt(place), "انجام نشد."), 1, place);
  }
  const isInDesign = (html: string) => html.indexOf("انجام نشد.") > html.indexOf("<details");

  assert.equal(isInDesign(refusedAt("file-front")), true);
  assert.equal(isInDesign(refusedAt("download-1")), true);
  assert.equal(isInDesign(refusedAt("amount")), false);
  for (const place of ["file-front", "download-1"]) {
    const html = refusedAt(place, { actions: [] });

    assert.equal(isInDesign(html), false, "the design is closed");
    assert.equal(countOf(html, "انجام نشد."), 1, place);
  }
});

void test("the history names a saved and a corrected code, each with the code", () => {
  const event = {
    actor: "staff",
    actorName: "مدیر",
    fromStatus: null,
    note: null,
    toStatus: null,
  } as const;
  const html = draw({
    events: [
      { ...event, createdAt: "2026-12-03T11:00:00.000Z", metadata: { correction: false, trackingCode: "TRK-1001" }, type: "ready-to-ship" },
      { ...event, createdAt: "2026-12-04T12:00:00.000Z", metadata: { correction: true, trackingCode: "TRK-1002" }, type: "shipped" },
      { ...event, createdAt: "2026-12-05T12:00:00.000Z", metadata: {}, note: "دیر شد", type: "cancelled" },
    ],
  });

  assert.match(html, /<strong>ثبت کد رهگیری<\/strong><bdi dir="ltr">TRK-1001<\/bdi>/u);
  assert.match(html, /<strong>اصلاح کد رهگیری<\/strong><bdi dir="ltr">TRK-1002<\/bdi>/u);
  assert.ok(textOf(html).includes("|لغو سفارش|دیر شد|همکار: مدیر|"), textOf(html));
});

void test("print card shows a thumbnail, a filename badge or «بدون فایل», never «فایل ثبت‌شده»", () => {
  const withFiles: CustomOrderStaffView = {
    ...baseView,
    configurationSnapshot: {
      ...baseView.configurationSnapshot,
      placements: [
        { ...placement, code: "front", title: "جلو" },
        { ...placement, code: "side", title: "کنار" },
        { ...placement, code: "back", title: "پشت" },
      ],
    },
    files: [
      { active: true, filename: "logo.png", id: 1, mimeType: "image/png", placementCode: "front", replacedAt: null, replacementReason: null, uploadedBy: uploader },
      { active: true, filename: "badge.pdf", id: 2, mimeType: "application/pdf", placementCode: "side", replacedAt: null, replacementReason: null, uploadedBy: uploader },
      { active: false, filename: "old.png", id: 3, mimeType: "image/png", placementCode: "back", replacedAt: "2026-12-02T10:00:00.000Z", replacementReason: "کیفیت پایین", uploadedBy: uploader },
    ],
  };
  const html = draw(withFiles, {
    filePreviews: { 1: { contentBase64: "iVBORw0KGgo=", filename: "logo.png", mimeType: "image/png" } },
  });

  assert.equal(html.includes("data:image/png;base64,iVBORw0KGgo="), true);
  assert.equal(html.includes("PDF — <bdi dir=\"ltr\">badge.pdf</bdi>"), true);
  assert.equal(html.includes("بدون فایل"), true);
  assert.equal(html.includes("فایل ثبت‌شده"), false);
  assert.equal(/position:\s*fixed/.test(html), false);
});
