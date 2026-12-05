import assert from "node:assert/strict";
import test from "node:test";

import {
  addressEntity,
  addressSnapshotSchema,
  createAddressInput
} from "./address.entity";

const validSnapshot = {
  recipientFirstName: "علی",
  recipientLastName: "محمدی",
  recipientPhone: "+989123456789",
  province: "تهران",
  city: "تهران",
  postalCode: "1234567890",
  addressLine: "خیابان آزادی",
  plaque: "14",
  unit: null,
};

function rejectsSnapshot (patch: Record<string, unknown>): boolean {
  return !addressSnapshotSchema.safeParse({ ...validSnapshot, ...patch, }).success;
}

test("a valid address snapshot parses", () => {
  assert.equal(addressSnapshotSchema.safeParse(validSnapshot).success, true);
});

test("a 101-character recipient first name fails", () => {
  assert.equal(rejectsSnapshot({ recipientFirstName: "ا".repeat(101), }), true);
});

test("a 100-character recipient first name parses", () => {
  assert.equal(rejectsSnapshot({ recipientFirstName: "ا".repeat(100), }), false);
});

test("a 101-character recipient last name fails", () => {
  assert.equal(rejectsSnapshot({ recipientLastName: "ا".repeat(101), }), true);
});

test("an empty recipient first name fails after trimming", () => {
  assert.equal(rejectsSnapshot({ recipientFirstName: "   ", }), true);
});

test("a 101-character city fails", () => {
  assert.equal(rejectsSnapshot({ city: "ا".repeat(101), }), true);
});

test("an empty city fails after trimming", () => {
  assert.equal(rejectsSnapshot({ city: "  ", }), true);
});

test("a 4-character address line fails", () => {
  assert.equal(rejectsSnapshot({ addressLine: "abcd", }), true);
});

test("a 5-character address line parses", () => {
  assert.equal(rejectsSnapshot({ addressLine: "abcde", }), false);
});

test("a 501-character address line fails", () => {
  assert.equal(rejectsSnapshot({ addressLine: "ا".repeat(501), }), true);
});

test("a 21-character plaque fails", () => {
  assert.equal(rejectsSnapshot({ plaque: "1".repeat(21), }), true);
});

test("an empty plaque fails after trimming", () => {
  assert.equal(rejectsSnapshot({ plaque: " ", }), true);
});

test("a 101-character address label fails", () => {
  assert.equal(addressEntity.fields.label.schema.safeParse("ا".repeat(101)).success, false);
});

test("the create input rejects a 4-character address line", () => {
  const result = createAddressInput.safeParse({
    customer: 1,
    receiverName: "علی محمدی",
    phone: "+989123456789",
    province: "تهران",
    city: "تهران",
    postalCode: "1234567890",
    fullAddress: "خیابان آزادی",
    addressLine: "abcd",
  });

  assert.equal(result.success, false);
});
