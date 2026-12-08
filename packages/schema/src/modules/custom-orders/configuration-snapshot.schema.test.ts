import assert from "node:assert/strict";
import test from "node:test";

import { configurationSnapshotSchema } from "./configuration-snapshot.schema";

const VALID_SNAPSHOT = {
  appliedTier: { discountBasisPoints: 1_000, minimumQuantity: 100 },
  colors: [
    {
      code: "black",
      fullBolts: true,
      hex: "#111111",
      lineTotal: 76_608_000,
      quantity: 320,
      sizes: [
        { quantity: 200, sizeId: 1, title: "M" },
        { quantity: 120, sizeId: 2, title: "L" },
      ],
      title: "مشکی",
    },
  ],
  fabric: {
    boltLengthCm: 4_000,
    boltPrice: 8_000_000,
    capacity: 160,
    id: 10,
    title: "کتان ضخیم",
  },
  fullBoltDiscountBasisPoints: 500,
  model: {
    consumptionCm: 25,
    id: 5,
    laborPrice: 150_000,
    title: "کلاه بیسبالی",
  },
  placements: [
    {
      code: "front",
      methodId: 3,
      methodTitle: "گلدوزی",
      title: "جلو",
      unitPrice: 80_000,
    },
  ],
};

test("configurationSnapshotSchema accepts the Task 2 fixture shape", () => {
  const parsed = configurationSnapshotSchema.safeParse(VALID_SNAPSHOT);

  assert.equal(parsed.success, true);
});

test("configurationSnapshotSchema accepts empty placements for plain hats", () => {
  const parsed = configurationSnapshotSchema.safeParse({
    ...VALID_SNAPSHOT,
    placements: [],
  });

  assert.equal(parsed.success, true);
});

test("configurationSnapshotSchema rejects a size row with quantity 0", () => {
  const parsed = configurationSnapshotSchema.safeParse({
    ...VALID_SNAPSHOT,
    colors: [
      {
        ...VALID_SNAPSHOT.colors[0],
        sizes: [{ quantity: 0, sizeId: 1, title: "M" }],
      },
    ],
  });

  assert.equal(parsed.success, false);
});
