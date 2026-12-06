import type { Field } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { defineEntity } from "@nexload-sdk/payload-schema";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { canonicalMoney } from "./canonical-money.util";
import { canonicalSlug } from "./canonical-slug.util";
import {
  canonicalJalaliDate,
  iranianMobileField,
  postalCodeField
} from "./semantic-fields.util";

type PayloadConfigSnapshot = {
  className: unknown
  index: unknown
  required: unknown
  type: unknown
  unique: unknown
};

function readPayloadSnapshot (compiled: Field): PayloadConfigSnapshot {
  const admin = "admin" in compiled ? compiled.admin : undefined;

  return {
    type: compiled.type,
    required: "required" in compiled ? compiled.required : undefined,
    unique: "unique" in compiled ? compiled.unique : undefined,
    index: "index" in compiled ? compiled.index : undefined,
    className: admin && "className" in admin ? admin.className : undefined,
  };
}

function assertPayloadSnapshot (
  compiled: Field,
  expected: PayloadConfigSnapshot
): void {
  assert.deepEqual(readPayloadSnapshot(compiled), expected);
}

test("iranianMobileField snapshots Payload config and normalizes mobile via Zod", () => {
  const phone = iranianMobileField({
    description: "شماره همراه مشتری؛ شناسه اصلی ورود و اطلاع‌رسانی.",
    index: true,
    required: true,
    unique: true,
    access: { update: () => false, },
  });
  const recipientPhone = iranianMobileField({ required: true, });

  const entity = defineEntity({
    name: "MobileSnapshot",
    fields: { phone, recipientPhone, },
  });
  const compiled = payloadFields(entity);

  assertPayloadSnapshot(compiled.field("phone"), {
    type: "text",
    required: true,
    unique: true,
    index: true,
    className: "ltr-field",
  });
  assertPayloadSnapshot(compiled.field("recipientPhone"), {
    type: "text",
    required: true,
    unique: undefined,
    index: undefined,
    className: "ltr-field",
  });

  assert.equal(phone.schema.parse("09121234567"), "+989121234567");
  assert.equal(recipientPhone.schema.parse("09121234567"), "+989121234567");
});

test("postalCodeField snapshots Payload config from address entity options", () => {
  const postalCode = postalCodeField({ required: true, });

  const entity = defineEntity({
    name: "PostalCodeSnapshot",
    fields: { postalCode, },
  });
  const compiled = payloadFields(entity);

  assertPayloadSnapshot(compiled.field("postalCode"), {
    type: "text",
    required: true,
    unique: undefined,
    index: undefined,
    className: "ltr-field",
  });
});

test("canonicalMoney snapshots Payload config and validates integer non-negative amounts", () => {
  const price = canonicalMoney("price");
  const compareAtPrice = canonicalMoney(
    "compareAtPrice", { nullable: true, }
  );

  const entity = defineEntity({
    name: "MoneySnapshot",
    fields: { price, compareAtPrice, },
  });
  const compiled = payloadFields(entity);

  assertPayloadSnapshot(compiled.field("price"), {
    type: "number",
    required: true,
    unique: undefined,
    index: undefined,
    className: undefined,
  });
  assertPayloadSnapshot(compiled.field("compareAtPrice"), {
    type: "number",
    required: false,
    unique: undefined,
    index: undefined,
    className: undefined,
  });

  assert.equal(price.schema.parse(1000), 1000);
  assert.equal(price.schema.safeParse(-1).success, false);
  assert.equal(price.schema.safeParse(1.5).success, false);
});

test("canonicalJalaliDate snapshots Payload config from customer entity options", () => {
  const passwordChangedAt = canonicalJalaliDate(
    "passwordChangedAt", {
      nullable: true,
      overrides: {
        label: "زمان تغییر رمز",
        admin: {
          description: "زمان آخرین تنظیم موفق رمز مشتری است.",
          hidden: true,
        },
        access: { read: () => false, },
      },
    }
  );
  const phoneVerifiedAt = canonicalJalaliDate(
    "phoneVerifiedAt", {
      nullable: true,
      overrides: {
        label: "زمان تأیید شماره همراه",
        admin: { date: { displayFormat: "yyyy/MM/dd HH:mm", }, },
      },
    }
  );

  const entity = defineEntity({
    name: "JalaliDateSnapshot",
    fields: { passwordChangedAt, phoneVerifiedAt, },
  });
  const compiled = payloadFields(entity);

  assertPayloadSnapshot(compiled.field("passwordChangedAt"), {
    type: "date",
    required: false,
    unique: undefined,
    index: undefined,
    className: undefined,
  });
  assertPayloadSnapshot(compiled.field("phoneVerifiedAt"), {
    type: "date",
    required: false,
    unique: undefined,
    index: undefined,
    className: undefined,
  });
});

test("canonicalSlug snapshots Payload config for slug and slugLock from product entity options", () => {
  const { slug, slugLock, } = canonicalSlug({
    source: "title",
    overrides: { slug: { index: true, required: true, unique: true, }, },
  });

  const entity = defineEntity({
    name: "SlugSnapshot",
    fields: { slug, slugLock, },
  });
  const compiled = payloadFields(entity);

  assertPayloadSnapshot(compiled.field("slug"), {
    type: "text",
    required: true,
    unique: true,
    index: true,
    className: undefined,
  });
  assertPayloadSnapshot(compiled.field("slugLock"), {
    type: "checkbox",
    required: undefined,
    unique: undefined,
    index: undefined,
    className: undefined,
  });
});

type PresenceCase = [
  required: boolean | undefined,
  nullable: boolean | undefined,
  overridesRequired: boolean | undefined,
  expectedRequired: boolean
];

// Expected values were computed by running the HEAD (c0fe721) implementation.
// Payload `required` is the top-level `required`, else `!nullable`; `overrides.required` never wins.
const presenceCases: PresenceCase[] = [
  [true, true, true, true],
  [true, true, false, true],
  [true, true, undefined, true],
  [true, false, true, true],
  [true, false, false, true],
  [true, false, undefined, true],
  [true, undefined, true, true],
  [true, undefined, false, true],
  [true, undefined, undefined, true],
  [false, true, true, false],
  [false, true, false, false],
  [false, true, undefined, false],
  [false, false, true, false],
  [false, false, false, false],
  [false, false, undefined, false],
  [false, undefined, true, false],
  [false, undefined, false, false],
  [false, undefined, undefined, false],
  [undefined, true, true, false],
  [undefined, true, false, false],
  [undefined, true, undefined, false],
  [undefined, false, true, true],
  [undefined, false, false, true],
  [undefined, false, undefined, true],
  [undefined, undefined, true, true],
  [undefined, undefined, false, true],
  [undefined, undefined, undefined, true],
];

function presenceOptions ([
  required,
  nullable,
  overridesRequired
]: PresenceCase) {
  return {
    ...(required === undefined ? {} : { required, }),
    ...(nullable === undefined ? {} : { nullable, }),
    ...(overridesRequired === undefined
      ? {}
      : { overrides: { required: overridesRequired, }, }),
  };
}

test("canonicalMoney and canonicalJalaliDate keep Payload required for every required x nullable x overrides.required case", () => {
  for (const presenceCase of presenceCases) {
    const options = presenceOptions(presenceCase);
    const entity = defineEntity({
      name: "PresenceSnapshot",
      fields: {
        amount: canonicalMoney("amount", options),
        happenedAt: canonicalJalaliDate("happenedAt", options),
      },
    });
    const compiled = payloadFields(entity);
    const expected = presenceCase[3];
    const message = JSON.stringify(presenceCase);

    assert.equal(
      readPayloadSnapshot(compiled.field("amount")).required,
      expected,
      message
    );
    assert.equal(
      readPayloadSnapshot(compiled.field("happenedAt")).required,
      expected,
      message
    );
  }
});

test("canonicalJalaliDate schema accepts UTC ISO date-times and rejects other strings", () => {
  const { schema, } = canonicalJalaliDate("happenedAt");

  assert.equal(schema.safeParse("2026-12-03T10:00:00Z").success, true);
  assert.equal(schema.safeParse("2026-12-03T10:00:00.000Z").success, true);
  assert.equal(schema.safeParse("2026-12-03").success, false);
  assert.equal(schema.safeParse("").success, false);
  assert.equal(schema.safeParse("1405/09/12").success, false);
});

test("canonicalJalaliDate schema rejects an offset date-time (the schemaFields adapter would accept it)", () => {
  const { schema, } = canonicalJalaliDate("happenedAt");

  assert.equal(schema.safeParse("2026-12-03T10:00:00+03:30").success, false);
});
