import type { SanitizedCollectionConfig, Where } from "payload";

import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import test from "node:test";

import { combineWhereConstraints, mergeListSearchAndWhere } from "payload/shared";

import { toPersianDigits } from "@nexload-sdk/persian/digits";

import { createFixtureCustomer, fixtureStaffUser } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const user = fixtureStaffUser("employee");
  const context = { skipRevalidate: true } as const;
  const configOf = (slug: "customers" | "inquiries"): SanitizedCollectionConfig => payload.collections[slug].config;
  const searched = (slug: "customers" | "inquiries", search: string, where?: Where) =>
    mergeListSearchAndWhere({ collectionConfig: configOf(slug), search, where });
  const mobileDigits = () => `91${String(randomInt(0, 100_000_000)).padStart(8, "0")}`;
  const createInquiry = (phone: string) =>
    payload.create({
      collection: "inquiries",
      context,
      data: { fullName: "فرستنده آزمایشی", kind: "contact", message: "متن آزمایشی پیام", phone, status: "new" },
      overrideAccess: true,
    });

  test("staff find a customer by the full name and by every form of the mobile number", async () => {
    const customer = await createFixtureCustomer(payload);
    const [firstName, lastName] = [`نام${randomUUID()}`, `خانواده${randomUUID()}`];
    const digits = customer.phone.slice("+98".length);
    const found = async (search: string) => {
      const { docs, totalDocs } = await payload.find({
        collection: "customers",
        overrideAccess: false,
        user,
        where: searched("customers", search),
      });
      const counted = await payload.count({
        collection: "customers",
        overrideAccess: false,
        user,
        where: searched("customers", search),
      });

      assert.equal(counted.totalDocs, totalDocs);

      return docs.map(({ id }) => id);
    };

    await payload.update({
      id: customer.id,
      collection: "customers",
      context,
      data: { firstName, lastName },
      overrideAccess: true,
    });

    assert.deepEqual(await found(`${firstName} ${lastName}`), [customer.id]);
    assert.deepEqual(await found(`${firstName} خانواده${randomUUID()}`), []);

    for (const phone of [
      `0${digits}`,
      toPersianDigits(`0${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`),
      `+98${digits}`,
      digits,
    ]) {
      assert.deepEqual(await found(phone), [customer.id], phone);
    }
  });

  test("a message keeps the number as it was typed and is found by its other form", async () => {
    const digits = mobileDigits();
    const inquiry = await createInquiry(`0${digits}`);
    const { docs } = await payload.find({
      collection: "inquiries",
      overrideAccess: false,
      user,
      where: searched("inquiries", `+98${digits}`),
    });

    assert.deepEqual(docs.map(({ id }) => id), [inquiry.id]);
  });

  test("bulk edit reaches the chosen row that the list found by another form of the number", async () => {
    const digits = mobileDigits();
    const inquiry = await createInquiry(`0${digits}`);
    const { docs } = await payload.update({
      collection: "inquiries",
      context,
      data: { status: "in-review" },
      overrideAccess: false,
      user,
      where: combineWhereConstraints([searched("inquiries", `+98${digits}`), { id: { in: [inquiry.id] } }]),
    });

    assert.deepEqual(docs.map(({ id, status }) => [id, status]), [[inquiry.id, "in-review"]]);
  });

  // The query names the one row of this test, so a broken hook deletes that row and no other.
  test("the text % deletes and edits nothing", async () => {
    const inquiry = await createInquiry(`0${mobileDigits()}`);
    const only: Where = { id: { in: [inquiry.id] } };
    const deleted = await payload.delete({
      collection: "inquiries",
      context,
      overrideAccess: false,
      user,
      where: searched("inquiries", "%", { and: [only] }),
    });
    const edited = await payload.update({
      collection: "inquiries",
      context,
      data: { status: "resolved" },
      overrideAccess: false,
      user,
      where: combineWhereConstraints([searched("inquiries", "%"), only]),
    });
    const kept = await payload.findByID({ id: inquiry.id, collection: "inquiries", overrideAccess: false, user });

    assert.deepEqual([deleted.docs, deleted.errors, edited.docs, kept.status], [[], [], [], "new"]);
  });
}
