import assert from "node:assert/strict";
import test from "node:test";

import * as z from "zod";

import { orderDetailSchema } from "../orders/index";
import { cmsOperations } from "./cms.contract";

const storedAddress = {
  addressLine: "خیابان آزادی",
  city: "تهران",
  fullAddress: "تهران، خیابان آزادی، پلاک ۱",
  phone: "+989121234567",
  plaque: "۱",
  postalCode: "1234567890",
  province: "تهران",
  receiverName: "علی رضایی",
  recipientFirstName: "علی",
  recipientLastName: "رضایی",
  recipientPhone: "+989121234567",
  unit: null,
};

const storedAddressRecord = {
  ...storedAddress,
  id: 7,
  isDefault: true,
  label: null,
};

test("the order detail address encodes a stored address unchanged", async () => {
  assert.deepEqual(await z.encodeAsync(orderDetailSchema.shape.address, storedAddress), storedAddress);
});

test("the CMS address outputs encode a stored address unchanged", async () => {
  const { createAddress, listAddresses, updateAddress, } = cmsOperations.customers;

  assert.deepEqual(await z.encodeAsync(createAddress.output, storedAddressRecord), storedAddressRecord);
  assert.deepEqual(await z.encodeAsync(updateAddress.output, storedAddressRecord), storedAddressRecord);
  assert.deepEqual(await z.encodeAsync(listAddresses.output, [storedAddressRecord]), [storedAddressRecord]);
});

test("the address output rejects a phone or postal code that is not canonical", () => {
  const schema = orderDetailSchema.shape.address;

  assert.equal(schema.safeParse({ ...storedAddress, phone: "09121234567", }).success, false);
  assert.equal(schema.safeParse({ ...storedAddress, recipientPhone: "09121234567", }).success, false);
  assert.equal(schema.safeParse({ ...storedAddress, postalCode: "۱۲۳۴۵۶۷۸۹۰", }).success, false);
});
