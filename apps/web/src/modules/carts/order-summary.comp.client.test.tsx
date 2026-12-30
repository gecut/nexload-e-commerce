import assert from "node:assert/strict";
import test from "node:test";

import { runLook } from "@test/run-look";
import { useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { CartOrderSummary, type CartOrderSummaryProps } from "./order-summary.comp.client";

const checkout: CartOrderSummaryProps["checkout"] = { follow: () => true, href: "/checkout", needsSignIn: false, shippingNote: "هزینه ارسال جدا است." };
const amountsOf = (payable: number): CartOrderSummaryProps["amounts"] => ({ code: 0, normal: payable, payable, saved: 0, sale: 0, tier: 0 });
const noDiscount: CartOrderSummaryProps["discount"] = {
  action: "apply",
  applied: null,
  apply: async () => {},
  canApply: false,
  code: "",
  feedback: null,
  isPending: false,
  setCode: () => {},
};

test("the summary leaves stickiness to the cart column that holds it", () => {
  const html = renderToStaticMarkup(
    <CartOrderSummary
      amounts={amountsOf(100000)}
      checkout={checkout}
      discount={noDiscount}
      totalQuantity={1}
    />,
  );
  const rootClass = /^<section [^>]*class="([^"]*)"/.exec(html)?.[1] ?? "";

  assert.ok(rootClass);
  assert.doesNotMatch(rootClass, /\bsticky\b/);
});

test("the discount code field has a name besides its placeholder", () => {
  const html = renderToStaticMarkup(
    <CartOrderSummary
      amounts={amountsOf(100000)}
      checkout={checkout}
      discount={noDiscount}
      totalQuantity={1}
    />,
  );
  const input =
    /<input[^>]*name="discountCode"[^>]*>|<input[^>]*placeholder="مثلاً: OFF20"[^>]*>/.exec(
      html,
    )?.[0] ?? "";

  assert.match(input, /aria-label="کد تخفیف"/);
});

test("the discount row names the applied code, not the text being typed", () => {
  const html = renderToStaticMarkup(
    <CartOrderSummary
      amounts={{ ...amountsOf(1000000), code: 100000, payable: 900000, saved: 100000 }}
      checkout={checkout}
      discount={{ ...noDiscount, applied: { code: "OFF10", discountedSubtotal: 900000 }, canApply: true, code: "OFF2" }}
      totalQuantity={1}
    />,
  );

  assert.ok(html.includes(">OFF10<"));
  assert.ok(!html.includes(">OFF2<"));
});

test("a failed request after an applied code answers in the danger tone", () => {
  const html = renderToStaticMarkup(
    <CartOrderSummary
      amounts={amountsOf(1000000)}
      checkout={checkout}
      discount={{ ...noDiscount, canApply: true, code: "NOPE", feedback: { text: "مورد درخواستی پیدا نشد.", tone: "danger" } }}
      totalQuantity={1}
    />,
  );

  assert.match(html, /role="alert"[^>]*>[\s\S]*مورد درخواستی پیدا نشد\./);
  assert.ok(!html.includes("تخفیف اعمال‌شده"));
});

test("the savings show under their own reason, and the payable amount stays the subtotal", () => {
  const html = renderToStaticMarkup(
    <CartOrderSummary
      amounts={{ code: 0, normal: 654000, payable: 588600, saved: 65400, sale: 20000, tier: 45400 }}
      checkout={checkout}
      discount={noDiscount}
      notes={["ارسال به سراسر کشور"]}
      totalQuantity={6}
    />,
  );

  assert.match(html, /تخفیف حراج<\/dt>[^۰-۹]*۲۰٬۰۰۰/);
  assert.match(html, /تخفیف تعداد<\/dt>[^۰-۹]*۴۵٬۴۰۰/);
  assert.match(html, /۶۵۴٬۰۰۰/);
  assert.match(html, /سود شما از این خرید: ۶۵٬۴۰۰ تومان/);
  assert.match(html, /aria-label="شرایط خرید"[\s\S]*ارسال به سراسر کشور/);
  assert.doesNotMatch(html, /<details[^>]* open/);
});

test("an applied code keeps the code field open", () => {
  const html = renderToStaticMarkup(
    <CartOrderSummary
      amounts={{ ...amountsOf(1000000), code: 100000, payable: 900000, saved: 100000 }}
      checkout={checkout}
      discount={{ ...noDiscount, applied: { code: "OFF10", discountedSubtotal: 900000 } }}
      totalQuantity={1}
    />,
  );

  assert.match(html, /<details[^>]* open/);
});

test("a cart on sale never calls its saving a quantity discount", () => {
  const html = renderToStaticMarkup(
    <CartOrderSummary
      amounts={{ code: 0, normal: 100000, payable: 80000, saved: 20000, sale: 20000, tier: 0 }}
      checkout={checkout}
      discount={noDiscount}
      totalQuantity={1}
    />,
  );

  assert.match(html, /تخفیف حراج/);
  assert.doesNotMatch(html, /تخفیف تعداد/);
});

test("the discount button says what a press does, and can be pressed with an empty field to take a code off", () => {
  const buttonOf = (discount: Partial<CartOrderSummaryProps["discount"]>) =>
    /<button([^>]*)>([^<]*)<\/button>/.exec(renderToStaticMarkup(
      <CartOrderSummary amounts={amountsOf(1000000)} checkout={checkout} discount={{ ...noDiscount, ...discount }} totalQuantity={1} />,
    ))?.slice(1) ?? [];
  const [nothingToDo, apply] = buttonOf({});
  const [removable, remove] = buttonOf({ action: "remove", applied: { code: "OFF10", discountedSubtotal: 900000 }, canApply: true });

  assert.equal(apply, "اعمال");
  assert.match(nothingToDo ?? "", /\sdisabled=""/);
  assert.equal(remove, "حذف");
  assert.doesNotMatch(removable ?? "", /\sdisabled=""/);
  assert.equal(buttonOf({ action: "change", canApply: true, code: "OFF20" })[1], "تغییر");
});

test("a code that was taken off leaves the focus on its field, because the button has nothing to do any more", async () => {
  function Summary() {
    const [step, setStep] = useState<"applied" | "off" | "pending">("applied");

    return (
      <>
        <CartOrderSummary
          amounts={amountsOf(100000)}
          checkout={checkout}
          discount={{
            ...noDiscount,
            action: step === "off" ? "apply" : "remove",
            apply: async () => setStep("pending"),
            canApply: step !== "off",
            isPending: step === "pending",
          }}
          totalQuantity={1}
        />
        <button onClick={() => setStep("off")} type="button">پاسخ</button>
      </>
    );
  }
  const page = await runLook(<Summary />);

  await page.act(() => page.button("حذف").focus());
  await page.act(() => document.querySelector("form")?.requestSubmit());
  await page.press("پاسخ");

  assert.equal(document.activeElement?.closest("form")?.querySelector("input"), document.activeElement);
  await page.close();
});
