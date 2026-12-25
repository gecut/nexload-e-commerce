import assert from "node:assert/strict";
import test from "node:test";

import { APIError } from "payload";

import { customOrderCatalogTags } from "@/modules/integration";

import { DecorationMethods } from "./decoration-method.collection";
import { Fabrics } from "./fabric.collection";
import { HatModels } from "./hat-model.collection";
import { HatSizes } from "./hat-size.collection";
import { CustomOrderSettingsGlobal } from "./settings.global";

type HatModelBeforeValidate = NonNullable<NonNullable<typeof HatModels.hooks>["beforeValidate"]>[number];
type HatModelHookArgs = Parameters<HatModelBeforeValidate>[0];

type SettingsBeforeValidate = NonNullable<NonNullable<typeof CustomOrderSettingsGlobal.hooks>["beforeValidate"]>[number];
type SettingsHookArgs = Parameters<SettingsBeforeValidate>[0];

function runHatModelBeforeValidate(
  data: Record<string, unknown>,
  fabricsById: Record<string, { boltLengthCm: number }>,
  originalDoc?: Record<string, unknown>,
) {
  const hook = HatModels.hooks?.beforeValidate?.[0];

  assert.ok(hook, "HatModels beforeValidate hook must be registered");

  return hook({
    data,
    originalDoc,
    req: {
      payload: {
        findByID: async ({ id }: { id: string | number }) => {
          const fabric = fabricsById[String(id)];

          if (!fabric) throw new Error(`Fabric ${String(id)} not found`);

          return { id, ...fabric };
        },
      },
    },
  } as unknown as HatModelHookArgs);
}

function runSettingsBeforeValidate(
  data: Record<string, unknown>,
  originalDoc?: Record<string, unknown>,
) {
  const hook = CustomOrderSettingsGlobal.hooks?.beforeValidate?.[0];

  assert.ok(hook, "CustomOrderSettingsGlobal beforeValidate hook must be registered");

  return hook({
    data,
    originalDoc,
  } as unknown as SettingsHookArgs);
}

test("HatModel beforeValidate rejects a fabric with boltLengthCm 20 when consumptionCm is 25", async () => {
  await assert.rejects(
    async () => {
      await runHatModelBeforeValidate(
        { allowedFabrics: ["fab-1"], consumptionCm: 25 },
        { "fab-1": { boltLengthCm: 20 } },
      );
    },
    (error: unknown) =>
      error instanceof APIError
      && error.status === 400
      && error.message === "طاقه یکی از این پارچه‌ها برای یک کلاه هم کافی نیست. پارچه دیگری انتخاب کنید.",
  );
});

test("HatModel beforeValidate accepts a fabric with positive bolt capacity", async () => {
  const data = { allowedFabrics: ["fab-1"], consumptionCm: 25 };
  const result = await runHatModelBeforeValidate(data, { "fab-1": { boltLengthCm: 4000 } });

  assert.equal(result, data);
});

test("HatModel beforeValidate rejects duplicate placement codes", async () => {
  await assert.rejects(
    async () => {
      await runHatModelBeforeValidate(
        {
          allowedFabrics: ["fab-1"],
          consumptionCm: 25,
          placements: [
            { allowedMethods: ["m-1"], code: "front", title: "جلو" },
            { allowedMethods: ["m-1"], code: "front", title: "پشت" },
          ],
        },
        { "fab-1": { boltLengthCm: 4000 } },
      );
    },
    (error: unknown) => error instanceof APIError && error.status === 400,
  );
});

test("settings beforeValidate rejects non-increasing quantityTiers", () => {
  assert.throws(
    () =>
      runSettingsBeforeValidate({
        depositRateBasisPoints: 3000,
        fullBoltDiscountBasisPoints: 500,
        quantityTiers: [
          { discountBasisPoints: 500, minimumQuantity: 100 },
          { discountBasisPoints: 1000, minimumQuantity: 100 },
        ],
      }),
    (error: unknown) => error instanceof APIError && error.status === 400,
  );

  assert.throws(
    () =>
      runSettingsBeforeValidate({
        depositRateBasisPoints: 3000,
        fullBoltDiscountBasisPoints: 500,
        quantityTiers: [
          { discountBasisPoints: 500, minimumQuantity: 200 },
          { discountBasisPoints: 1000, minimumQuantity: 100 },
        ],
      }),
    (error: unknown) => error instanceof APIError && error.status === 400,
  );
});

test("settings beforeValidate accepts strictly increasing quantityTiers", () => {
  const data = {
    depositRateBasisPoints: 3000,
    fullBoltDiscountBasisPoints: 500,
    quantityTiers: [
      { discountBasisPoints: 500, minimumQuantity: 100 },
      { discountBasisPoints: 1000, minimumQuantity: 500 },
    ],
  };

  assert.equal(runSettingsBeforeValidate(data), data);
});

test("customOrderCatalogTags includes custom-order-catalog and revalidator hooks are wired on all catalog configs", () => {
  assert.ok(
    customOrderCatalogTags().includes("custom-order-catalog"),
    "Expected customOrderCatalogTags() to include \"custom-order-catalog\"",
  );

  for (const collection of [DecorationMethods, Fabrics, HatModels, HatSizes]) {
    assert.ok(
      collection.hooks?.afterChange && collection.hooks.afterChange.length > 0,
      `Expected ${collection.slug} to register afterChange revalidator hook`,
    );
    assert.ok(
      collection.hooks.afterDelete && collection.hooks.afterDelete.length > 0,
      `Expected ${collection.slug} to register afterDelete revalidator hook`,
    );
  }

  assert.ok(
    CustomOrderSettingsGlobal.hooks?.afterChange && CustomOrderSettingsGlobal.hooks.afterChange.length > 0,
    "Expected custom-order-settings global to register afterChange revalidator hook",
  );
});
