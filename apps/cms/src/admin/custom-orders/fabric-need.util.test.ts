import assert from "node:assert/strict";
import test from "node:test";

import { colorSizeSheet, formatFabricNeed, formatMetres } from "./fabric-need.util";

test("formatFabricNeed formats 4500cm with 4000cm bolt as one bolt plus five meters", () => {
  assert.equal(
    formatFabricNeed({ boltLengthCm: 4_000, consumptionCm: 500, quantity: 9 }),
    "۱ طاقه + ۵ متر",
  );
});

test("formatFabricNeed formats 8000cm with 4000cm bolt as two full bolts", () => {
  assert.equal(
    formatFabricNeed({ boltLengthCm: 4_000, consumptionCm: 500, quantity: 16 }),
    "۲ طاقه کامل",
  );
});

test("formatFabricNeed formats less than one bolt without bolt count", () => {
  assert.equal(
    formatFabricNeed({ boltLengthCm: 4_000, consumptionCm: 100, quantity: 12 }),
    "۱۲ متر",
  );
});

test("formatMetres shows metres with up to two decimals, never centimetres", () => {
  assert.equal(formatMetres(4_500), "۴۵ متر");
  assert.equal(formatMetres(1_250), "۱۲٫۵ متر");
  assert.equal(formatMetres(1_235), "۱۲٫۳۵ متر");
  assert.equal(formatMetres(35), "۰٫۳۵ متر");
  assert.equal(formatMetres(150_000), "۱٬۵۰۰ متر");
});

test("formatFabricNeed shows a part-metre extra in metres", () => {
  assert.equal(
    formatFabricNeed({ boltLengthCm: 4_000, consumptionCm: 45, quantity: 100 }),
    "۱ طاقه + ۵ متر",
  );
  assert.equal(
    formatFabricNeed({ boltLengthCm: 4_000, consumptionCm: 33, quantity: 125 }),
    "۱ طاقه + ۱٫۲۵ متر",
  );
  assert.equal(
    formatFabricNeed({ boltLengthCm: 4_000, consumptionCm: 35, quantity: 1 }),
    "۰٫۳۵ متر",
  );
});

test("colorSizeSheet gives each colour its quantity, metres needed and bolts plus extra", () => {
  const sheet = colorSizeSheet({
    colors: [
      {
        code: "black",
        fullBolts: true,
        hex: "#000000",
        lineTotal: 1,
        quantity: 16,
        sizes: [{ quantity: 10, sizeId: 1, title: "M" }, { quantity: 6, sizeId: 2, title: "L" }],
        title: "مشکی",
      },
      {
        code: "white",
        fullBolts: false,
        hex: "#ffffff",
        lineTotal: 1,
        quantity: 13,
        sizes: [{ quantity: 13, sizeId: 2, title: "L" }],
        title: "سفید",
      },
    ],
    fabric: { boltLengthCm: 4_000, boltPrice: 1, capacity: 8, id: 1, title: "کتان" },
    model: { consumptionCm: 500, id: 1, laborPrice: 1, title: "بیسبالی" },
  });

  assert.deepEqual(sheet.columns, [{ idKey: "1", title: "M" }, { idKey: "2", title: "L" }]);
  assert.deepEqual(
    sheet.lines.map(({ bolts, metres, quantity, title }) => ({ bolts, metres, quantity, title })),
    [
      { bolts: "۲ طاقه کامل", metres: "۸۰ متر", quantity: 16, title: "مشکی" },
      // 13 * 500 = 6500cm -> 65m, 1 bolt + 25m
      { bolts: "۱ طاقه + ۲۵ متر", metres: "۶۵ متر", quantity: 13, title: "سفید" },
    ],
  );
  assert.equal(sheet.lines[0]?.quantitiesBySize.get("2"), 6);
});
