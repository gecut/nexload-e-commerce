import assert from "node:assert/strict";
import test from "node:test";

import { createLocalReq } from "payload";

import { fixtureOperationErrors, fixtureServiceUser, fixtureStaffUser } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const operation = undefined as never;

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const { smsHandlers } = await import("./admin.operations");
  const { cmsOperationAccess } = await import("@/shared/lib/operation.access");

  const adminReq = async () => {
    const req = await createLocalReq({ context: { skipRevalidate: true, }, }, payload);

    req.user = fixtureStaffUser("admin") as never;

    return req;
  };
  const call = { errors: fixtureOperationErrors, operation, };

  test("recordCredit then getCredit returns the value and the time, and keeps the other settings", async (t) => {
    const req = await adminReq();
    // sms-settings is shared by every test file: put the limit back so later tests see the value they expect.
    const { dailyLimitPerPhone: originalLimit, } = await payload.findGlobal({ slug: "sms-settings", depth: 0, overrideAccess: true, });

    t.after(async () => {
      await payload.updateGlobal({ slug: "sms-settings", data: { dailyLimitPerPhone: originalLimit, }, overrideAccess: true, });
    });
    await payload.updateGlobal({ slug: "sms-settings", data: { dailyLimitPerPhone: 7, }, overrideAccess: true, });
    const readAt = "2026-12-15T10:20:30.000Z";

    assert.deepEqual(await smsHandlers.recordCredit({ ...call, input: { credit: 51_200, readAt, }, req, }), { ok: true, });

    assert.deepEqual(await smsHandlers.getCredit({ ...call, input: {}, req, }), { credit: 51_200, readAt, });
    const settings = await payload.findGlobal({ slug: "sms-settings", depth: 0, overrideAccess: true, });

    assert.equal(settings.dailyLimitPerPhone, 7);

    await smsHandlers.recordCredit({ ...call, input: { credit: null, readAt, }, req, });
    assert.deepEqual(await smsHandlers.getCredit({ ...call, input: {}, req, }), { credit: null, readAt, });
  });

  test("sendTest queues one admin-sms-failing row; an invalid phone is not queued", async () => {
    const req = await adminReq();
    const before = await payload.count({ collection: "sms-messages", where: { template: { equals: "admin-sms-failing", }, }, });

    const queued = await smsHandlers.sendTest({ ...call, input: { phone: "09121234567", }, req, });

    assert.deepEqual(queued, { result: "queued", });
    const after = await payload.find({
      collection: "sms-messages",
      depth: 0,
      limit: 1,
      sort: "-createdAt",
      where: { template: { equals: "admin-sms-failing", }, },
    });

    assert.equal(after.totalDocs, before.totalDocs + 1);
    // buildSmsTokens renders Persian digits: the stored token for a zero count is the Persian zero.
    assert.deepEqual(after.docs[0]?.tokens, { token: "۰", });

    assert.deepEqual(
      await smsHandlers.sendTest({ ...call, input: { phone: "123", }, req, }),
      { result: "invalid-receptor", },
    );
    const unchanged = await payload.count({ collection: "sms-messages", where: { template: { equals: "admin-sms-failing", }, }, });

    assert.equal(unchanged.totalDocs, after.totalDocs);
  });

  test("access: admin reads and tests, the service records, an employee gets none of them", async () => {
    const as = async (user: unknown) => {
      const req = await createLocalReq({}, payload);

      req.user = user as never;

      return req;
    };
    const admin = await as(fixtureStaffUser("admin"));
    const employee = await as(fixtureStaffUser("employee"));
    const service = await as(fixtureServiceUser());
    const access = cmsOperationAccess.sms;

    assert.ok(access);
    const decide = async (rule: unknown, req: typeof admin) =>
      (rule as (args: { req: typeof admin }) => boolean | Promise<boolean>)({ req, });

    assert.equal(await decide(access.getCredit, admin), true);
    assert.equal(await decide(access.sendTest, admin), true);
    assert.equal(await decide(access.recordCredit, service), true);
    assert.equal(await decide(access.getCredit, employee), false);
    assert.equal(await decide(access.sendTest, employee), false);
    assert.equal(await decide(access.recordCredit, employee), false);
    assert.equal(await decide(access.getCredit, service), false);
  });
}
