import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CartProvider } from "@/modules/carts/features";
import { radioInputs } from "@/shared/lib";
import { OverlayProvider } from "@/shared/ui";

import type { CheckoutState } from "./_state.types";

import { CheckoutPanel } from "./panel.comp.client";

// Literal fixtures with only the fields the panel renders; the cast stands in for the full contract output.
function state(options: {
  methods: Array<{
    id: number;
    paymentMode: "pay-on-delivery" | "prepaid";
    price: number;
  }>;
  shippingAmount: number;
  shippingMethodId: string;
}): CheckoutState {
  const address = {
    city: "تهران",
    fullAddress: "خیابان یک",
    id: 11,
    label: "خانه",
    province: "تهران",
    receiverName: "علی",
  };

  return {
    addressId: "11",
    addresses: [address],
    cart: {
      items: [
        {
          id: 1,
          lineTotal: 1_000_000,
          product: { image: null, title: "کالا" },
          quantity: 1,
          variant: { title: "پیش‌فرض" },
        },
      ],
    },
    preview: {
      addresses: [address],
      availableShippingMethods: options.methods.map((method) => ({
        deliveryEstimate: "۲ روز",
        description: null,
        title: "پیک",
        ...method,
      })),
      discountAmount: 0,
      finalAmount: 1_000_000 + options.shippingAmount,
      shippingAmount: options.shippingAmount,
      subtotal: 1_000_000,
      taxAmount: 0,
      taxIncludedInPrices: false,
    },
    previewFailure: null,
    shippingMethodId: options.shippingMethodId,
    waitingOrderId: null,
  } as unknown as CheckoutState;
}

function render(initial: CheckoutState): string {
  return renderToStaticMarkup(
    <OverlayProvider>
      <CartProvider>
        <CheckoutPanel initial={initial} legalLinks={[]} />
      </CartProvider>
    </OverlayProvider>,
  );
}

function payButton(html: string): string {
  const button = [
    ...html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g),
  ].find((found) => (found[2] ?? "").includes("پرداخت"));

  assert.ok(button, "the pay button renders");

  return button[1] ?? "";
}

test("no shipping method for the address keeps the address picker and disables pay", () => {
  const html = render(state({ methods: [], shippingAmount: 0, shippingMethodId: "" }));

  assert.ok(radioInputs(html).some((input) => input.includes('value="11"')));
  assert.ok(html.includes("روش ارسال فعالی وجود ندارد"));
  assert.match(payButton(html), /disabled/);
});

test("a selected shipping method enables pay", () => {
  const html = render(
    state({
      methods: [{ id: 31, paymentMode: "prepaid", price: 80_000 }],
      shippingAmount: 80_000,
      shippingMethodId: "31",
    }),
  );

  assert.doesNotMatch(payButton(html), /disabled/);
});

test("a pay-on-delivery method shows the delivery payment note in the summary, not free", () => {
  const html = render(
    state({
      methods: [{ id: 32, paymentMode: "pay-on-delivery", price: 80_000 }],
      shippingAmount: 0,
      shippingMethodId: "32",
    }),
  );

  assert.ok(html.includes('<dd class="font-semibold">پرداخت هنگام تحویل</dd>'));
  assert.ok(!html.includes("رایگان"));
});

test("the main column can shrink below a long product title so both columns fill the row", () => {
  const html = render(state({ methods: [], shippingAmount: 0, shippingMethodId: "" }));
  const mainColumn = /^<div class="[^"]*"><div class="([^"]*)"/.exec(html)?.[1] ?? "";

  assert.match(mainColumn, /\bmin-w-0\b/);
  assert.match(mainColumn, /\bgrid-cols-1\b/);
});

test("the section header links to addresses and to the cart are a control tall", () => {
  const html = render(state({ methods: [], shippingAmount: 0, shippingMethodId: "" }));

  for (const href of ["/profile/addresses", "/cart"]) {
    const link = new RegExp(`<a class="([^"]*)" href="${href}"`).exec(html)?.[1] ?? "";

    assert.match(link, /\bmin-h-control-sm\b/, href);
  }
});

test("a conflicting first preview explains itself and links back to the cart", () => {
  const initial: CheckoutState = {
    ...state({ methods: [], shippingAmount: 0, shippingMethodId: "" }),
    addressId: "",
    addresses: [],
    preview: null,
    previewFailure: { kind: "conflict", message: "درخواست با وضعیت فعلی سازگار نیست." },
  };
  const html = render(initial);

  assert.ok(html.includes("پیش‌نمایش سفارش آماده نشد"));
  assert.ok(html.includes("درخواست با وضعیت فعلی سازگار نیست."));
  assert.match(html, /<a[^>]*href="\/cart"[^>]*>[\s\S]*بازگشت به سبد خرید/);
  assert.ok(!html.includes("نشانی تحویل ثبت نشده است"));
});

test("a cart that became an order leads to the order and not to an empty cart", () => {
  const paid = state({ methods: [], shippingAmount: 0, shippingMethodId: "" });
  const html = render({ ...paid, cart: { ...paid.cart, items: [] }, waitingOrderId: 42 });

  assert.match(html, /سفارش شما ثبت شده است/);
  assert.match(html, /href="\/profile\/orders\/42"/);
  assert.doesNotMatch(html, /سبد خرید شما خالی است/);
});
