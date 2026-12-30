import assert from "node:assert/strict";
import test from "node:test";

import { type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import type { CheckoutPreview } from "./_state.types";

import { CheckoutPaymentSummary } from "./_payment-summary.comp.client";

type Props = ComponentProps<typeof CheckoutPaymentSummary>;

const discount: Props["discount"] = {
  action: "apply",
  canSubmit: true,
  error: undefined,
  input: "OFF10",
  notice: null,
  setInput: () => {},
  submit: async () => {},
};
// Only the fields that the summary shows; the cast stands in for the full contract output.
const preview = { discountAmount: 0, finalAmount: 1_080_000, shippingAmount: 80_000, subtotal: 1_000_000, taxAmount: 0, taxIncludedInPrices: false } as unknown as CheckoutPreview;

function buttonsOf(props: Partial<Props>) {
  const html = renderToStaticMarkup(
    <CheckoutPaymentSummary
      canChoose
      canPay
      discount={discount}
      isPending={false}
      isPreviewPending={false}
      legalLinks={[]}
      message={null}
      onPay={async () => {}}
      preview={preview}
      shippingPaymentMode="prepaid"
      unpaidOrderId={null}
      {...props}
    />,
  );
  const [discountButton, payButton] = [...html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)]
    .map(([, attributes = "", content = ""]) => ({ attributes, text: content.replaceAll(/<[^>]*>/g, "") }));

  assert.ok(discountButton && payButton);

  return { discountButton, field: /<input[^>]*>/.exec(html)?.[0] ?? "", payButton };
}
// `disabled=""` takes the focus away from a button; `aria-disabled` does not.
const isDisabled = (attributes: string) => /\sdisabled=""/.test(attributes);

test("the button to pay keeps the focus while the payment is on its way, and the code cannot be changed", () => {
  const { discountButton, field, payButton } = buttonsOf({ canChoose: false, discount: { ...discount, canSubmit: false }, isPending: true });

  assert.equal(payButton.text, "در حال انتقال به درگاه…");
  assert.equal(isDisabled(payButton.attributes), false);
  assert.match(payButton.attributes, /aria-disabled="true"/);
  assert.equal(isDisabled(discountButton.attributes), true);
  assert.equal(isDisabled(field), true);
});

test("the amounts of an old choice cannot be paid", () => {
  assert.equal(isDisabled(buttonsOf({ canPay: false }).payButton.attributes), true);
  assert.equal(isDisabled(buttonsOf({}).payButton.attributes), false);
});

test("the discount button says what a press does", () => {
  assert.equal(buttonsOf({}).discountButton.text, "اعمال");
  assert.equal(buttonsOf({ discount: { ...discount, action: "change" } }).discountButton.text, "تغییر");
  assert.equal(buttonsOf({ discount: { ...discount, action: "remove", input: "" } }).discountButton.text, "حذف");
});

test("a discount field with nothing to apply and nothing to take off has no button to press", () => {
  assert.equal(isDisabled(buttonsOf({ discount: { ...discount, canSubmit: false, input: "" } }).discountButton.attributes), true);
  assert.equal(isDisabled(buttonsOf({}).discountButton.attributes), false);
});
