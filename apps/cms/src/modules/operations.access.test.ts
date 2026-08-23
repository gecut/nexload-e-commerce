import assert from "node:assert/strict";
import test from "node:test";

import {
  commerceOperationAccess,
  cmsOperationAccess,
  paymentVerificationOperationAccess,
  serviceOperationAccess,
} from "./operations.access";

function accessFor(user: unknown) {
  return { req: { user, }, } as never;
}

test("commerce operations accept active admins and commerce-scoped services", () => {
  assert.equal(commerceOperationAccess(accessFor({
    collection: "staff",
    id: 1,
    role: "admin",
    status: "active",
  })), true);
  assert.equal(commerceOperationAccess(accessFor({
    active: true,
    collection: "service-accounts",
    id: 2,
    scopes: ["commerce:write"],
  })), true);
});

test("commerce operations reject legacy roles and unrelated service scopes", () => {
  assert.equal(serviceOperationAccess(accessFor({ id: 1, roles: ["admin"], })), false);
  assert.equal(commerceOperationAccess(accessFor({
    active: true,
    collection: "service-accounts",
    id: 2,
    scopes: ["catalog:read"],
  })), false);
});

test("payment verification requires its dedicated service scope", () => {
  assert.equal(paymentVerificationOperationAccess(accessFor({
    active: true,
    collection: "service-accounts",
    id: 2,
    scopes: ["payments:verify"],
  })), true);
  assert.equal(paymentVerificationOperationAccess(accessFor({
    active: true,
    collection: "service-accounts",
    id: 2,
    scopes: ["commerce:write"],
  })), false);
});

test("only explicitly public operations bypass authentication", () => {
  assert.equal(cmsOperationAccess.catalog?.getProductPage?.(accessFor(null)), true);
  assert.equal(cmsOperationAccess.content?.getArticle?.(accessFor(null)), true);
  assert.equal(cmsOperationAccess.content?.getPage?.(accessFor(null)), true);
  assert.equal(cmsOperationAccess.content?.listArticles?.(accessFor(null)), true);
  assert.equal(cmsOperationAccess.reviews?.listForProduct?.(accessFor(null)), true);
  assert.equal(
    cmsOperationAccess.payments?.recordVerification?.(accessFor(null)),
    false,
  );
});

test("review submission uses commerce scope while moderation remains staff-owned", () => {
  assert.equal(cmsOperationAccess.reviews?.submit?.(accessFor({
    active: true,
    collection: "service-accounts",
    id: 2,
    scopes: ["commerce:write"],
  })), true);
  assert.equal(cmsOperationAccess.reviews?.moderate?.(accessFor({
    collection: "staff",
    id: 3,
    role: "employee",
    status: "active",
  })), true);
  assert.equal(cmsOperationAccess.reviews?.moderate?.(accessFor({
    active: true,
    collection: "service-accounts",
    id: 2,
    scopes: ["commerce:write"],
  })), false);
});
