import assert from "node:assert/strict";
import test from "node:test";

import type { Address } from "../../generated/payload-types";

import { toAddress } from "./address.mapper";

const address: Address = {
  addressLine: "خیابان آزادی",
  city: "ری",
  createdAt: "2026-12-01T10:00:00.000Z",
  customer: 1,
  id: 1,
  plaque: "12",
  postalCode: "1234567890",
  province: "تهران",
  recipientFirstName: "سارا",
  recipientLastName: "احمدی",
  recipientPhone: "+989120000000",
  unit: "3",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

test("the full address is the street line: street, plaque and, when there is one, the unit", () => {
  assert.equal(toAddress(address).fullAddress, "خیابان آزادی، پلاک 12، واحد 3");
  assert.equal(toAddress({ ...address, unit: null }).fullAddress, "خیابان آزادی، پلاک 12");
});
