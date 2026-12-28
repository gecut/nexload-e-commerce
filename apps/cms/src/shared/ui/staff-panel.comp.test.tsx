import type { StaffReceiver } from "@repo/contracts/cms";

import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { PanelBlock } from "./panel-block.hook";
import type { PanelRefusal, PanelState } from "./staff-panel.hook";

import { textOf } from "../../../test/dashboard-fixtures";
import { ConfirmBlock } from "./confirm-block.comp.client";
import { NextStepCard } from "./next-step-card.comp.client";
import { PanelBlockedProvider } from "./panel-blocked.provider";
import { PanelButton } from "./panel-button.comp";
import { PanelFrame } from "./panel-frame.comp.client";
import { PanelTextField } from "./panel-text-field.comp";
import { SummaryList } from "./summary-list.comp";
import { Timeline } from "./timeline.comp";
import { TrackingCodeField, TrackingCorrection } from "./tracking-code-field.comp.client";

const noop = () => {};

const receiver: StaffReceiver = {
  address: "تهران، ری، خیابان آزادی، پلاک 12",
  mobile: "+989121234567",
  name: "سارا احمدی",
  postalCode: "1234567890",
};

const card = {
  createdAt: "2026-12-23T11:00:00.000Z",
  notice: null,
  sentence: "مبلغ پرداخت شده است.",
  status: { label: "پرداخت‌شده", tone: "waiting" },
} as const;

const closedBlock: PanelBlock = { close: noop, isOpen: false, open: noop, opener: { current: null } };

const correction = {
  block: closedBlock,
  busy: false,
  canCorrect: true,
  code: "1234-AB",
  onSave: async () => true,
  refusal: null,
  trackingUrl: "https://example.com/?code=1234-AB",
};

const entry = { actor: "علی رضایی", actorType: "staff", at: "2026-12-23T11:00:00.000Z", title: "ارسال" } as const;

const frame = (state: PanelState<string>, refusal: PanelRefusal | null = null) => renderToStaticMarkup(
  <PanelFrame refusal={refusal} retry={noop} state={state}>{(view) => <p>{view}</p>}</PanelFrame>,
);

void test("the frame asks to wait, says that the read failed, or shows the view", () => {
  assert.equal(textOf(frame({ kind: "loading" })), "|کمی صبر کنید…|");
  assert.equal(textOf(frame({ kind: "failed" })), "|اطلاعات سفارش خوانده نشد.|تلاش دوباره|");
  assert.match(frame({ kind: "failed" }), /role="alert"[^>]*>اطلاعات سفارش خوانده نشد\.</u);
  assert.equal(textOf(frame({ kind: "ready", view: "نما" })), "|نما|");
});

void test("a failed read after a deed also says what became of the deed", () => {
  const html = frame({ kind: "failed" }, { place: "amount", text: "معلوم نیست." });

  assert.equal(textOf(html), "|معلوم نیست.|اطلاعات سفارش خوانده نشد.|تلاش دوباره|");
});

void test("the failed card can take the focus of a view that is gone", () => {
  assert.match(frame({ kind: "failed" }), /<div class="panel-card" tabindex="-1">/u);
});

void test("the frame carries the class of the panels in every state", () => {
  for (const state of [{ kind: "loading" }, { kind: "failed" }, { kind: "ready", view: "نما" }] as const) {
    assert.match(frame(state), /^<div class="[^"]*\bstaff-panel\b/u);
  }
});

void test("the card says the status, the date of the order and the next step", () => {
  const html = renderToStaticMarkup(<NextStepCard {...card} />);

  assert.equal(textOf(html), "|پرداخت‌شده|ثبت سفارش: |۲ دی ۱۴۰۵، ۱۴:۳۰|کار بعدی|مبلغ پرداخت شده است.|");
  assert.match(html, /status-label--waiting/u);
});

void test("the card has the buttons in their order and the quiet line last", () => {
  const html = renderToStaticMarkup(
    <NextStepCard
      {...card}
      followUp="به مدیر بگویید."
      mainButton={<PanelButton kind="main" onClick={noop}>ثبت ارسال</PanelButton>}
      quietButtons={<PanelButton kind="quiet" onClick={noop}>لغو سفارش</PanelButton>}
    >
      <p>کادر</p>
    </NextStepCard>,
  );

  assert.match(textOf(html), /\|مبلغ پرداخت شده است\.\|کادر\|ثبت ارسال\|لغو سفارش\|به مدیر بگویید\.\|$/u);
});

void test("the receiver has four rows, and only a card with a receiver shows them", () => {
  const html = renderToStaticMarkup(<NextStepCard {...card} receiver={receiver} />);

  for (const label of ["گیرنده", "نام", "شماره موبایل", "نشانی", "کد پستی"]) assert.ok(textOf(html).includes(`|${label}|`), label);
  assert.ok(html.includes('<bdi dir="ltr">0912 123 4567</bdi>'));
  assert.ok(html.includes('<bdi dir="ltr">1234567890</bdi>'));
  assert.ok(html.includes(receiver.name) && html.includes(receiver.address));
  assert.equal(renderToStaticMarkup(<NextStepCard {...card} />).includes("گیرنده"), false);
});

void test("a notice of the card is an alert, and a card without one has no alert", () => {
  const html = renderToStaticMarkup(<NextStepCard {...card} notice="انجام نشد." />);

  assert.match(html, /<p[^>]*role="alert"[^>]*>انجام نشد\.<\/p>/u);
  assert.equal(renderToStaticMarkup(<NextStepCard {...card} />).includes('role="alert"'), false);
});

void test("no button of a panel sends the form of the page", () => {
  for (const kind of ["danger", "main", "quiet"] as const) {
    const html = renderToStaticMarkup(<PanelButton disabled kind={kind} onClick={noop}>ثبت</PanelButton>);

    assert.match(html, /^<button[^>]*type="button"[^>]*>ثبت<\/button>$/u);
  }
});

void test("a button that has to wait keeps the focus, so it is marked and not switched off", () => {
  const html = renderToStaticMarkup(<PanelButton disabled kind="main" onClick={noop}>ثبت</PanelButton>);

  assert.match(html, /aria-disabled="true"/u);
  assert.doesNotMatch(html, / disabled=/u);
  assert.doesNotMatch(renderToStaticMarkup(<PanelButton kind="main" onClick={noop}>ثبت</PanelButton>), /disabled/u);
});

void test("the title of the card can take the focus when the button of a closed block is gone", () => {
  assert.match(renderToStaticMarkup(<NextStepCard {...card} />), /<h2[^>]*tabindex="-1"[^>]*>کار بعدی</u);
});

void test("the confirmation shows the consequence, the reason, the red button and the way back", () => {
  const html = renderToStaticMarkup(
    <ConfirmBlock
      busy={false}
      confirmLabel="بله، سفارش لغو شود"
      consequence="سفارش بسته می‌شود."
      onCancel={noop}
      onConfirm={noop}
      reasonLabel="دلیل لغو"
      refusal="لغو نشد."
    />,
  );

  assert.equal(textOf(html), "|سفارش بسته می‌شود.|دلیل لغو|لغو نشد.|بله، سفارش لغو شود|انصراف|");
  assert.match(html, /<p[^>]*role="alert"[^>]*>لغو نشد\.<\/p>/u);
  assert.match(html, /<textarea[^>]*maxLength="500"/u);
});

void test("a confirmation can take a longer text and be no ending step", () => {
  const html = renderToStaticMarkup(
    <ConfirmBlock
      busy={false}
      confirmKind="main"
      confirmLabel="بله، تأیید شود"
      consequence="مشتری پاسخ را می‌بیند."
      onCancel={noop}
      onConfirm={noop}
      reasonField={{ maxLength: 1_000, missing: "پاسخ را بنویسید." }}
      reasonLabel="پاسخ"
      refusal={null}
    />,
  );

  assert.match(html, /<textarea[^>]*maxLength="1000"/u);
  assert.match(html, /panel-button--main[^>]*>بله، تأیید شود</u);
});

void test("unsaved changes of the form stop a deed and its boxes, but not the way back", () => {
  const html = renderToStaticMarkup(
    <PanelBlockedProvider blocked="اول ذخیره کنید.">
      <ConfirmBlock
        busy={false}
        confirmLabel="بله، سفارش لغو شود"
        consequence="سفارش بسته می‌شود."
        onCancel={noop}
        onConfirm={noop}
        reasonLabel="دلیل لغو"
        refusal={null}
      />
      <TrackingCorrection {...correction} block={{ ...closedBlock, isOpen: true }} />
    </PanelBlockedProvider>,
  );
  const waits = [...html.matchAll(/<button(?<mark>[^>]*)>(?<text>[^<]*)</gu)]
    .map(({ groups }) => [groups?.text, groups?.mark?.includes('aria-disabled="true"')]);

  assert.deepEqual(waits, [
    ["بله، سفارش لغو شود", true],
    ["انصراف", false],
    ["ذخیره کد", true],
    ["انصراف", false],
  ]);
  assert.match(html, /<textarea[^>]*readOnly=""/u);
  assert.match(html, /<input[^>]*readOnly=""/u);
});

void test("a running deed also stops the way back", () => {
  const html = renderToStaticMarkup(<TrackingCorrection {...correction} block={{ ...closedBlock, isOpen: true }} busy />);

  assert.match(html, /<button[^>]*aria-disabled="true"[^>]*>انصراف</u);
});

void test("the code field says when no code is needed, and offers to save only the code when it may", () => {
  const field = { busy: false, error: null, id: "code", onChange: noop, value: "1234" };
  const required = renderToStaticMarkup(<TrackingCodeField {...field} required />);

  assert.equal(textOf(required), "|کد رهگیری|");
  assert.match(required, /<input[^>]*dir="ltr"[^>]*id="code"/u);
  assert.equal(
    textOf(renderToStaticMarkup(<TrackingCodeField {...field} onSaveOnly={noop} required={false} />)),
    "|کد رهگیری (اختیاری)|فقط ذخیره کد|",
  );
});

void test("a wrong code marks the field and says why", () => {
  const html = renderToStaticMarkup(
    <TrackingCodeField busy={false} error="کد رهگیری را بنویسید." id="code" onChange={noop} required value="" />,
  );

  assert.match(html, /<p[^>]*id="code-error"[^>]*role="alert"[^>]*>کد رهگیری را بنویسید\.<\/p>/u);
  assert.match(html, /<input[^>]*aria-describedby="code-error"[^>]*aria-invalid="true"/u);
});

void test("the help text belongs to the code field, together with its error", () => {
  const html = renderToStaticMarkup(
    <TrackingCodeField busy={false} error="کد غلط" help="راهنما" id="code" onChange={noop} required value="" />,
  );

  assert.match(html, /<input[^>]*aria-describedby="code-error code-help"/u);
  assert.match(html, /<p[^>]*id="code-help"[^>]*>راهنما<\/p>/u);
});

void test("after the shipping there is a link and a closed correction", () => {
  const html = renderToStaticMarkup(<TrackingCorrection {...correction} />);

  assert.equal(textOf(html), "|پیگیری مرسوله|اصلاح کد رهگیری|");
  assert.match(html, /<a [^>]*href="https:\/\/example\.com\/\?code=1234-AB"[^>]*rel="noreferrer"/u);
});

void test("a parcel that left without a code can still get one", () => {
  const html = renderToStaticMarkup(<TrackingCorrection {...correction} code={null} trackingUrl={null} />);

  assert.equal(textOf(html), "|ثبت کد رهگیری|");
});

void test("without a right to correct only the link stands there, and without a link nothing", () => {
  assert.equal(textOf(renderToStaticMarkup(<TrackingCorrection {...correction} canCorrect={false} />)), "|پیگیری مرسوله|");
  assert.equal(renderToStaticMarkup(<TrackingCorrection {...correction} canCorrect={false} trackingUrl={null} />), "");
});

void test("a closed correction does not repeat an old refusal", () => {
  assert.doesNotMatch(renderToStaticMarkup(<TrackingCorrection {...correction} refusal="انجام نشد." />), /انجام نشد/u);
});

void test("an open correction shows its field, and its refusal once", () => {
  const html = renderToStaticMarkup(
    <TrackingCorrection {...correction} block={{ ...closedBlock, isOpen: true }} refusal="انجام نشد." />,
  );

  assert.match(html, /<input[^>]*value="1234-AB"/u);
  assert.equal(html.split("انجام نشد.").length, 2);
  assert.equal(textOf(html).includes("اصلاح کد رهگیری"), false);
});

void test("an open code field is a group with the name of its button", () => {
  const open = { ...correction, block: { ...closedBlock, isOpen: true } };

  assert.match(renderToStaticMarkup(<TrackingCorrection {...open} />), /<div aria-label="اصلاح کد رهگیری"[^>]*role="group"/u);
  assert.match(renderToStaticMarkup(<TrackingCorrection {...open} code={null} />), /<div aria-label="ثبت کد رهگیری"[^>]*role="group"/u);
});

void test("the summary pairs each label with its value", () => {
  const html = renderToStaticMarkup(<SummaryList rows={[{ label: "مبلغ", value: "۱۰ تومان" }]} />);

  assert.match(html, /<dt[^>]*>مبلغ<\/dt><dd[^>]*>۱۰ تومان<\/dd>/u);
});

void test("the history is closed and says who did what and when", () => {
  const html = renderToStaticMarkup(
    <Timeline entries={[{ ...entry, code: "1234-AB", note: "با پیک" }, { ...entry, actor: "سارا", actorType: "customer" }]} />,
  );

  assert.match(html, /^<details(?![^>]*\bopen\b)[^>]*><summary[^>]*><h2>تاریخچه سفارش<\/h2><\/summary>/u);
  assert.ok(html.includes('<bdi dir="ltr">1234-AB</bdi>'));
  assert.ok(html.includes("با پیک"));
  assert.ok(html.includes("همکار: علی رضایی"));
  assert.ok(html.includes("مشتری: سارا"));
  assert.match(html, /<time dateTime="2026-12-23T11:00:00\.000Z">۲ دی ۱۴۰۵، ۱۴:۳۰<\/time>/u);
});

void test("what the shop did by itself has one name, not the stored one", () => {
  for (const [actorType, actor] of [["service", "zibal"], ["system", "سامانه"]] as const) {
    const text = textOf(renderToStaticMarkup(<Timeline entries={[{ ...entry, actor, actorType }]} />));

    assert.ok(text.includes("|سامانه|"), text);
    assert.equal(text.includes("zibal"), false);
  }
});

void test("a history without entries says so", () => {
  assert.equal(
    textOf(renderToStaticMarkup(<Timeline entries={[]} />)),
    "|تاریخچه سفارش|هنوز کاری برای این سفارش ثبت نشده است.|",
  );
});

void test("a field that reads a number says below the box what it has read", () => {
  const field = { busy: false, error: null, help: "راهنما", id: "amount", label: "مبلغ", onChange: () => {}, value: "50000-" };
  const html = renderToStaticMarkup(<PanelTextField {...field} reading="-۵۰٬۰۰۰ تومان" />);

  assert.equal(textOf(html), "|مبلغ|-۵۰٬۰۰۰ تومان|راهنما|");
  assert.match(html, /<p[^>]*role="status"[^>]*>-۵۰٬۰۰۰ تومان</u);
  assert.match(renderToStaticMarkup(<PanelTextField {...field} reading="" />), /role="status"/u, "it is there before it speaks");
  assert.doesNotMatch(renderToStaticMarkup(<PanelTextField {...field} />), /role="status"/u);
});
