import assert from "node:assert/strict";
import test from "node:test";

import type { Order } from "../../generated/payload-types";

import { staffReceiver } from "./receiver.mapper";

const snapshot: Order["shippingAddressSnapshot"] = {
  addressLine: "خیابان آزادی",
  city: "ری",
  plaque: "12",
  postalCode: "1234567890",
  province: "تهران",
  recipientFirstName: "سارا",
  recipientLastName: "احمدی",
  recipientPhone: "+989120000000",
  unit: "3",
};

test("the receiver has the whole address in one line, from the province to the unit", () => {
  assert.deepEqual(staffReceiver(snapshot), {
    address: "تهران، ری، خیابان آزادی، پلاک 12، واحد 3",
    mobile: "+989120000000",
    name: "سارا احمدی",
    postalCode: "1234567890",
  });
});

test("a name without a last name ends without a space, and a blank name is empty", () => {
  assert.equal(staffReceiver({ ...snapshot, recipientLastName: "", }).name, "سارا");
  assert.equal(staffReceiver({ ...snapshot, recipientFirstName: " ", recipientLastName: " ", }).name, "");
});

test("an address without a unit ends with the plaque", () => {
  assert.equal(staffReceiver({ ...snapshot, unit: null, }).address, "تهران، ری، خیابان آزادی، پلاک 12");
});
