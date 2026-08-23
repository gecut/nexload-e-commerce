import assert from "node:assert/strict";
import test from "node:test";

import { notificationProjectionSchema } from "../cms";
import { apiContract } from "./index";

test(
  "exposes protected notification routes without client-owned customer authority", () => {
    const routes = {
      list: apiContract.notifications.list["~orpc"].route,
      markAllRead: apiContract.notifications.markAllRead["~orpc"].route,
      markRead: apiContract.notifications.markRead["~orpc"].route,
      unreadCount: apiContract.notifications.unreadCount["~orpc"].route,
    };

    assert.deepEqual(
      routes, {
        list: { method: "GET", path: "/notifications", },
        markAllRead: { method: "POST", path: "/notifications/read-all", },
        markRead: { method: "POST", path: "/notifications/{notificationId}/read", },
        unreadCount: { method: "GET", path: "/notifications/unread-count", },
      }
    );

    const listInput = apiContract.notifications.list["~orpc"].inputSchema;
    assert.ok(listInput);
    assert.deepEqual(
      listInput.parse({ customerId: 99, page: "2", pageSize: "10", }), { page: 2, pageSize: 10, }
    );

    const markReadInput = apiContract.notifications.markRead["~orpc"].inputSchema;
    assert.ok(markReadInput);
    assert.deepEqual(
      markReadInput.parse({ customerId: 99, notificationId: 42, }), { notificationId: 42, }
    );
  }
);

test(
  "keeps internal notification delivery data out of the public projection", () => {
    const notification = notificationProjectionSchema.parse({
      actionUrl: "/orders/12",
      body: "سفارش شما ارسال شد.",
      createdAt: "2026-08-23T10:00:00.000Z",
      customer: 7,
      eventKey: "order.shipped:12",
      id: 19,
      metadata: { internal: true, },
      orderId: 12,
      providerError: "secret provider response",
      readAt: null,
      recipient: "+989121234567",
      title: "ارسال سفارش",
      type: "order-shipped",
    });

    assert.deepEqual(
      Object.keys(notification).sort(), [
        "actionUrl",
        "body",
        "createdAt",
        "id",
        "orderId",
        "readAt",
        "title",
        "type"
      ]
    );
    assert.equal(
      "recipient" in notification, false
    );
    assert.equal(
      "metadata" in notification, false
    );
    assert.equal(
      "providerError" in notification, false
    );
  }
);
