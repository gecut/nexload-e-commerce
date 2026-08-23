import assert from "node:assert/strict";
import test from "node:test";

import { NotificationDeliveries } from "./notification-delivery.collection";
import { Notifications } from "./notification.collection";

function accessArgs(user: unknown) {
  return { req: { user, }, } as never;
}

test("customers can read only their own notifications and cannot mutate storage", () => {
  const customer = {
    collection: "customers",
    id: 42,
    status: "active",
  };

  assert.deepEqual(Notifications.access?.read?.(accessArgs(customer)), {
    customer: { equals: 42, },
  });
  assert.equal(Notifications.access?.create?.(accessArgs(customer)), false);
  assert.equal(Notifications.access?.update?.(accessArgs(customer)), false);
  assert.equal(Notifications.access?.delete?.(accessArgs(customer)), false);
  assert.equal(NotificationDeliveries.access?.read?.(accessArgs(customer)), false);
});

test("notification delivery internals are restricted to services and administrators", () => {
  const service = {
    active: true,
    collection: "service-accounts",
    id: 7,
    scopes: ["commerce:write"],
  };

  assert.equal(NotificationDeliveries.access?.read?.(accessArgs(service)), true);
  assert.equal(NotificationDeliveries.access?.create?.(accessArgs(service)), true);
  assert.equal(NotificationDeliveries.access?.update?.(accessArgs(service)), true);
  assert.equal(NotificationDeliveries.access?.delete?.(accessArgs(service)), false);
});
