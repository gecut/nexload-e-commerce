import assert from "node:assert/strict";
import test from "node:test";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";
import { IRAN_PROVINCES } from "@nexload-sdk/persian/geo";

import { shippingMethodSnapshotFields } from "../orders/index";
import {
  shippingMethodEntity,
  shippingPaymentModes,
  shippingProviders
} from "./shipping-method.entity";

type CompiledField = {
  defaultValue?: unknown
  label?: unknown
  name?: string
  options?: { label: unknown, value: string }[]
  required?: boolean
};

function compiled (name: string): CompiledField {
  const found = payloadFields(shippingMethodEntity).all()
    .find((candidate) => "name" in candidate && candidate.name === name);

  assert.ok(found, `missing field ${name}`);

  return found as CompiledField;
}

test("shipping providers and payment modes are the fixed tuples", () => {
  assert.deepEqual(shippingProviders, ["post", "tipax", "courier", "freight", "pickup", "other"]);
  assert.deepEqual(shippingPaymentModes, ["prepaid", "pay-on-delivery"]);
});

test("provider is required, defaults to other and rejects unknown values", () => {
  const schema = shippingMethodEntity.fields.provider.schema;

  for (const provider of shippingProviders) {
    assert.equal(schema.safeParse(provider).success, true);
  }
  assert.equal(schema.safeParse("dhl").success, false);
  assert.equal(schema.safeParse(null).success, false);
  assert.equal(compiled("provider").defaultValue, "other");
  assert.equal(compiled("provider").required, true);
  assert.equal(compiled("provider").label, "شرکت ارسال");
});

test("payment mode defaults to prepaid", () => {
  const schema = shippingMethodEntity.fields.paymentMode.schema;

  assert.equal(schema.safeParse("pay-on-delivery").success, true);
  assert.equal(schema.safeParse("cash").success, false);
  assert.equal(compiled("paymentMode").defaultValue, "prepaid");
});

test("description is nullable text up to 300 characters", () => {
  const schema = shippingMethodEntity.fields.description.schema;

  assert.equal(schema.safeParse(null).success, true);
  assert.equal(schema.safeParse("a".repeat(300)).success, true);
  assert.equal(schema.safeParse("a".repeat(301)).success, false);
});

test("tracking url template needs https and exactly one {code}", () => {
  const schema = shippingMethodEntity.fields.trackingUrlTemplate.schema;

  assert.equal(schema.safeParse("https://tracking.post.ir/?id={code}").success, true);
  assert.equal(schema.safeParse(null).success, true);
  assert.deepEqual(schema.safeParse("  ").data, null);
  assert.equal(schema.safeParse("http://tracking.post.ir/?id={code}").success, false);
  assert.equal(schema.safeParse("https://tracking.post.ir/").success, false);
  assert.equal(schema.safeParse("https://t.ir/{code}/{code}").success, false);
  assert.equal(schema.safeParse(`https://t.ir/{code}${"a".repeat(500)}`).success, false);
});

test("provinces is a list of IRAN_PROVINCES codes with Persian labels", () => {
  const schema = shippingMethodEntity.fields.provinces.schema;

  assert.equal(schema.safeParse([]).success, true);
  assert.equal(schema.safeParse(["tehran", "east-azerbaijan"]).success, true);
  assert.equal(schema.safeParse(["nowhere"]).success, false);

  const options = compiled("provinces").options ?? [];

  assert.equal(options.length, IRAN_PROVINCES.length);
  assert.deepEqual(options.find((option) => option.value === "tehran")?.label, "تهران");
});

test("order amount bounds and item count are nullable", () => {
  const fields = shippingMethodEntity.fields;

  assert.equal(fields.minimumOrderAmount.schema.safeParse(null).success, true);
  assert.equal(fields.maximumOrderAmount.schema.safeParse(1_000_000).success, true);
  assert.equal(fields.maximumOrderAmount.schema.safeParse(-1).success, false);
  assert.equal(fields.minimumItemCount.schema.safeParse(null).success, true);
  assert.equal(fields.minimumItemCount.schema.safeParse(1).success, true);
  assert.equal(fields.minimumItemCount.schema.safeParse(0).success, false);
  assert.equal(fields.minimumItemCount.schema.safeParse(1.5).success, false);
});

test("the maximum order amount must exceed the minimum when both are set", () => {
  const { validate } = compiled("maximumOrderAmount") as { validate: (value: unknown, args: object) => unknown };
  const check = (maximum: number | null, minimum: number | null) => validate(maximum, {
    req: { t: (key: string) => key, },
    siblingData: { minimumOrderAmount: minimum, },
  });
  const message = "«حداکثر مبلغ سفارش» باید از «حداقل مبلغ سفارش» بیشتر باشد.";

  assert.equal(check(1_000_000, 500_000), true);
  assert.equal(check(500_000, 500_000), message);
  assert.equal(check(400_000, 500_000), message);
  assert.equal(check(400_000, null), true);
  assert.equal(check(null, 500_000), true);
});

test("the order snapshot keeps provider, payment mode and tracking template, nullable", () => {
  assert.equal(shippingMethodSnapshotFields.provider.schema.safeParse(null).success, true);
  assert.equal(shippingMethodSnapshotFields.provider.schema.safeParse("tipax").success, true);
  assert.equal(shippingMethodSnapshotFields.paymentMode.schema.safeParse(null).success, true);
  assert.equal(shippingMethodSnapshotFields.trackingUrlTemplate.schema.safeParse(null).success, true);
  assert.equal(shippingMethodSnapshotFields.trackingUrlTemplate.schema.safeParse("http://x/{code}").success, false);
});

test("shipping availability defaults to storefront and is indexed", () => {
  const schema = shippingMethodEntity.fields.availableIn.schema;

  for (const value of ["storefront", "custom-order", "both"]) assert.equal(schema.safeParse(value).success, true);
  assert.equal(schema.safeParse("other").success, false);
  assert.equal(compiled("availableIn").defaultValue, "storefront");
  assert.equal((compiled("availableIn") as CompiledField & { index?: boolean }).index, true);
});
