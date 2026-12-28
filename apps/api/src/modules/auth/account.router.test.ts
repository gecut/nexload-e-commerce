import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { captureLogs, type LogCapture } from "@repo/observability/testing";
import { mock } from "bun:test";

import { SmsError } from "@nexload-sdk/sms";

import { cmsError, cookieFor, errorBody, mockCms, send, writtenSession } from "../../../test/rpc-harness";
import { verifySession } from "../../shared/lib/session.util";

const cms = mockCms(
  "auth.cancelChallenge",
  "auth.changePassword",
  "auth.confirmPhoneChange",
  "auth.requestIdentityCode",
  "auth.requestPhoneChange",
);

const sent: unknown[] = [];
let sendNow: () => Promise<unknown> = async () => ({});

/** The SMS server is the API's outbound boundary for a code. */
mock.module(
  "../sms", () => ({
    smsServer: {
      sendNow: async (input: unknown) => {
        sent.push(input);

        return sendNow();
      },
    },
  })
);

const CODE = "482913";
const CURRENT_PHONE = "+989120000000";
const NEW_PHONE = "+989351112233";
const PASSWORD = "old-password";
const EXPIRES_AT = "2026-12-27T10:05:00.000Z";
const byPassword = { kind: "password", password: PASSWORD, };

function challenge (phone: string, send: { code: string } | null = { code: CODE, }) {
  return async () => ({ challengeToken: "challenge-1", expiresAt: EXPIRES_AT, phone, send, });
}

let logs: LogCapture;

beforeEach(() => {
  cms.reset();
  sent.length = 0;
  sendNow = async () => ({});
  logs = captureLogs("api");
  cms.stub("auth.cancelChallenge", async () => ({ cancelled: true, }));
  cms.stub("auth.changePassword", async () => ({ sessionVersion: 4, }));
  cms.stub("auth.confirmPhoneChange", async () => ({ phone: NEW_PHONE, sessionVersion: 4, }));
  cms.stub("auth.requestIdentityCode", challenge(CURRENT_PHONE));
  cms.stub("auth.requestPhoneChange", challenge(NEW_PHONE));
});

type Step = { body: object; name: string; operation: string; path: string };

const identityCode: Step = {
  body: {}, name: "identity code", operation: "auth.requestIdentityCode", path: "/auth/identity/code",
};
const passwordChange: Step = {
  body: { newPassword: "a-new-password", proof: byPassword, },
  name: "password change",
  operation: "auth.changePassword",
  path: "/auth/password/change",
};
const phoneRequest: Step = {
  body: { phone: "09351112233", proof: byPassword, },
  name: "phone change request",
  operation: "auth.requestPhoneChange",
  path: "/auth/phone/change/request",
};
const phoneConfirm: Step = {
  body: { code: CODE, phone: "09351112233", },
  name: "phone change",
  operation: "auth.confirmPhoneChange",
  path: "/auth/phone/change",
};
const steps = [identityCode, passwordChange, phoneRequest, phoneConfirm];

function run (step: Step, userId: number, clientAddress?: string): Promise<Response> {
  return send("POST", step.path, { clientAddress, cookie: cookieFor(userId), json: step.body, });
}

/** The status of `count` calls of one step; `who` gives the customer and the address of each call. */
async function statuses (
  step: Step, count: number, who: (index: number) => [userId: number, clientAddress: string]
): Promise<number[]> {
  const answers: number[] = [];

  for (let index = 0; index < count; index += 1) answers.push((await run(step, ...who(index))).status);

  return answers;
}

for (const step of steps) {
  test(`${step.name}: a guest is refused before the CMS`, async () => {
    const response = await send("POST", step.path, { json: step.body, });

    assert.equal(response.status, 401);
    assert.deepEqual(cms.calls, []);
  });

  test(`${step.name}: the CMS gets the customer of the session with the input`, async () => {
    const response = await run(step, 1_301);

    assert.equal(response.status, 200);
    assert.deepEqual(cms.calls, [{ input: { customerId: 1_301, ...step.body, }, operation: step.operation, }]);
  });
}

for (const [step, receptor, userId] of [[identityCode, CURRENT_PHONE, 1_310], [phoneRequest, NEW_PHONE, 1_311]] as const) {
  test(`${step.name}: the code goes to the number the CMS names and never into the answer or a log`, async () => {
    const response = await run(step, userId);

    assert.deepEqual(sent, [{ template: "otp", to: receptor, tokens: { token: CODE, }, }]);
    assert.deepEqual(await response.json(), { expiresAt: EXPIRES_AT, });
    assert.equal(writtenSession(response), null);
    assert.equal(JSON.stringify(logs.records()).includes(CODE), false);
  });

  test(`${step.name}: a code that cannot be sent cancels its challenge and answers SMS_DELIVERY_FAILED`, async () => {
    sendNow = async () => { throw new SmsError("PROVIDER_ERROR", { template: "otp", }); };
    const response = await run(step, userId);
    const body = await response.text();

    assert.equal(response.status, 503);
    assert.equal((JSON.parse(body) as { code: string }).code, "SMS_DELIVERY_FAILED");
    assert.deepEqual(cms.calls.at(-1), { input: { challengeToken: "challenge-1", }, operation: "auth.cancelChallenge", });
    assert.equal(`${body}${JSON.stringify(logs.records())}`.includes(CODE), false);
  });
}

test("in test OTP mode there is no code to send and the step still answers", async () => {
  cms.stub("auth.requestIdentityCode", challenge(CURRENT_PHONE, null));
  const response = await run(identityCode, 1_312);

  assert.deepEqual(await response.json(), { expiresAt: EXPIRES_AT, });
  assert.deepEqual(sent, []);
});

test("a changed password renews this session with the new version and keeps the rest of it", async () => {
  const response = await run(passwordChange, 1_320);

  assert.deepEqual(await response.json(), { success: true, });
  assert.deepEqual(verifySession(writtenSession(response) ?? ""), {
    displayName: "Sara Ahmadi", phone: CURRENT_PHONE, profileComplete: true, sessionVersion: 4, userId: 1_320,
  });
});

test("a changed phone renews this session with the new version and the stored number", async () => {
  const response = await run(phoneConfirm, 1_321);

  assert.deepEqual(await response.json(), { phone: NEW_PHONE, });
  assert.deepEqual(verifySession(writtenSession(response) ?? ""), {
    displayName: "Sara Ahmadi", phone: NEW_PHONE, profileComplete: true, sessionVersion: 4, userId: 1_321,
  });
});

const refusals = [
  { code: "WRONG_PROOF", status: 400, step: passwordChange, },
  { code: "WRONG_PROOF", status: 400, step: phoneRequest, },
  { code: "PHONE_IN_USE", status: 409, step: phoneRequest, },
  { code: "WRONG_CODE", status: 400, step: phoneConfirm, },
  { code: "PHONE_IN_USE", status: 409, step: phoneConfirm, }
];

for (const [index, { code, status, step, }] of refusals.entries()) {
  test(`${step.name}: ${code} reaches the client, sends no code and leaves the session alone`, async () => {
    cms.stub(step.operation, async () => { throw cmsError(code, status); });
    const response = await run(step, 1_330 + index);

    assert.equal(response.status, status);
    assert.equal((await errorBody(response)).code, code);
    assert.equal(writtenSession(response), null);
    assert.deepEqual(sent, []);
  });
}

test("a session the CMS no longer accepts is ended", async () => {
  cms.stub("auth.changePassword", async () => { throw cmsError("UNAUTHORIZED", 401); });
  const response = await run(passwordChange, 1_340);

  assert.equal(response.status, 401);
  assert.equal(writtenSession(response), "");
});

test("too many tries tell the customer to wait, whether the API or the CMS counts them", async () => {
  cms.stub("auth.changePassword", async () => { throw cmsError("RATE_LIMITED", 429); });
  const fromCms = await errorBody(await run(passwordChange, 1_341));

  cms.stub("auth.changePassword", async () => { throw cmsError("WRONG_PROOF", 400); });
  await statuses(passwordChange, 9, () => [1_341, "10.13.141.1"]);
  const fromApi = await errorBody(await run(passwordChange, 1_341));

  assert.equal(fromApi.code, "RATE_LIMITED");
  assert.deepEqual(fromApi, fromCms);
});

test("one customer has 10 proofs per 15 minutes in all, for the password and the phone together, from any address", async () => {
  cms.stub("auth.changePassword", async () => { throw cmsError("WRONG_PROOF", 400); });
  cms.stub("auth.requestPhoneChange", async () => { throw cmsError("WRONG_PROOF", 400); });
  const phone = await statuses(phoneRequest, 4, (index) => [1_350, `10.13.50.${index}`]);
  const password = await statuses(passwordChange, 7, (index) => [1_350, `10.13.51.${index}`]);

  assert.deepEqual(phone, [400, 400, 400, 400]);
  assert.deepEqual(password, [400, 400, 400, 400, 400, 400, 429]);
  assert.equal(cms.calls.length, 10);
});

test("proofs from one address stop at 30 per 15 minutes across customers", async () => {
  cms.stub("auth.changePassword", async () => { throw cmsError("WRONG_PROOF", 400); });
  const answers = await statuses(passwordChange, 31, (index) => [13_600 + index, "10.13.60.1"]);

  assert.deepEqual(answers.slice(29), [400, 429]);
});

for (const [step, userId] of [[identityCode, 1_370], [phoneRequest, 1_371]] as const) {
  test(`${step.name}: one customer gets 5 codes per 10 minutes, from any address`, async () => {
    const answers = await statuses(step, 6, (index) => [userId, `10.13.${userId - 1_300}.${index}`]);

    assert.deepEqual(answers, [200, 200, 200, 200, 200, 429]);
    assert.equal(sent.length, 5);
  });
}

test("codes from one address stop at 20 per 10 minutes across customers and steps", async () => {
  await statuses(identityCode, 10, (index) => [13_800 + index, "10.13.80.1"]);
  const answers = await statuses(phoneRequest, 11, (index) => [13_820 + index, "10.13.80.1"]);

  assert.deepEqual(answers.slice(9), [200, 429]);
});

test("one customer has 10 tries per 15 minutes for the code of the new number, from any address", async () => {
  cms.stub("auth.confirmPhoneChange", async () => { throw cmsError("WRONG_CODE", 400); });
  const answers = await statuses(phoneConfirm, 11, (index) => [1_390, `10.13.90.${index}`]);

  assert.deepEqual(answers.slice(9), [400, 429]);
});

test("tries for a code from one address stop at 20 per 15 minutes across customers", async () => {
  cms.stub("auth.confirmPhoneChange", async () => { throw cmsError("WRONG_CODE", 400); });
  const answers = await statuses(phoneConfirm, 21, (index) => [13_910 + index, "10.13.91.1"]);

  assert.deepEqual(answers.slice(19), [400, 429]);
});
