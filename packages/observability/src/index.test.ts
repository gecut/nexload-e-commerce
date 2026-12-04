import assert from "node:assert/strict";
import test from "node:test";

import logger from "@nexload-sdk/logger";

import { configureServiceLogger, createServiceLogger, safeLogFields } from "./index";
import { captureLogs } from "./testing";

function serviceKeyCount (line: string): number {
  return line.split('"service":').length - 1;
}

function onlyLine (lines: string[]): { component?: unknown; service?: unknown } & { raw: string } {
  assert.equal(lines.length, 1);

  const line = lines[0];

  assert.ok(line);

  return {
    ...(JSON.parse(line) as { component?: unknown; service?: unknown }),
    raw: line,
  };
}

test("configure, then create, then log: service is emitted once", () => {
  configureServiceLogger("web");
  const lines = captureLogs("web").lines;
  const serviceLogger = createServiceLogger("web", "cms-client");

  serviceLogger.info({ event: "cms.request.started" }, "CMS request started");

  const record = onlyLine(lines);

  assert.equal(serviceKeyCount(record.raw), 1);
  assert.equal(record.service, "web");
  assert.equal(record.component, "cms-client");
});

test("create, then configure, then log: service is emitted once", () => {
  captureLogs("unknown");
  const serviceLogger = createServiceLogger("api", "runtime");
  const childLogger = serviceLogger.child({ traceId: "trace-0001" });

  configureServiceLogger("api");
  const lines = captureLogs("api").lines;

  serviceLogger.info({ event: "api.lifecycle.started" }, "API started");
  childLogger.info({ event: "api.request.completed" }, "API request completed");

  assert.equal(lines.length, 2);

  for (const line of lines) {
    assert.equal(serviceKeyCount(line), 1);

    const parsed = JSON.parse(line) as { component?: unknown; service?: unknown };

    assert.equal(parsed.service, "api");
    assert.equal(parsed.component, "runtime");
  }
});

test("root configured without configureServiceLogger: real service is emitted once", () => {
  const lines = captureLogs("cms").lines;
  const serviceLogger = createServiceLogger("cms", "runtime");

  serviceLogger.info({ event: "cms.lifecycle.started" }, "CMS started");

  const record = onlyLine(lines);

  assert.equal(serviceKeyCount(record.raw), 1);
  assert.equal(record.service, "cms");
  assert.equal(record.component, "runtime");
});

test("a service that differs from the root one stays on the record", () => {
  configureServiceLogger("web");
  const lines = captureLogs("web").lines;
  const serviceLogger = createServiceLogger("api", "worker");

  serviceLogger.info({ event: "worker.job.started" }, "Worker job started");

  const record = onlyLine(lines);

  assert.equal(record.service, "api");
  assert.equal(record.component, "worker");
});

test("consecutive logs with an unchanged root build no new child", () => {
  configureServiceLogger("web");
  const lines = captureLogs("web").lines;
  const serviceLogger = createServiceLogger("web", "runtime");
  const originalChild = logger.child;
  let childCalls = 0;

  logger.child = (bindings) => {
    childCalls += 1;

    return originalChild(bindings);
  };

  try {
    serviceLogger.info({ event: "web.request.completed" }, "Web request completed");
    serviceLogger.info({ event: "web.request.completed" }, "Web request completed");
  } finally {
    logger.child = originalChild;
  }

  assert.equal(childCalls, 0);
  assert.equal(lines.length, 2);
});

test("safeLogFields keeps order event keys and drops PII keys", () => {
  const fields = safeLogFields({
    actorKind: "staff",
    email: "a@example.com",
    event: "order.lifecycle.transitioned",
    from: "pending",
    inactive: 1,
    orderId: 7,
    outOfStock: 0,
    phone: "09120000000",
    quantityReduced: 2,
    reason: "not-expirable",
    title: "Secret product",
    to: "cancelled",
    unpublished: 0,
  });

  assert.deepEqual(fields, {
    actorKind: "staff",
    event: "order.lifecycle.transitioned",
    from: "pending",
    inactive: 1,
    orderId: 7,
    outOfStock: 0,
    quantityReduced: 2,
    reason: "not-expirable",
    to: "cancelled",
    unpublished: 0,
  });
});

test("safeLogFields keeps a provider reference", () => {
  assert.deepEqual(
    safeLogFields({ event: "payment.reconciler.attempt_failed", providerReference: "4242" }),
    { event: "payment.reconciler.attempt_failed", providerReference: "4242" },
  );
});

test("safeLogFields keeps payment ids and job completion counts", () => {
  assert.deepEqual(
    safeLogFields({ attemptId: 3, completed: 2, event: "payment.verification.incident", paymentId: 9 }),
    { attemptId: 3, completed: 2, event: "payment.verification.incident", paymentId: 9 },
  );
});

test("safeLogFields keeps a refund id", () => {
  assert.deepEqual(
    safeLogFields({ event: "payment.refund.settled", orderId: 1, paymentId: 2, refundId: 3 }),
    { event: "payment.refund.settled", orderId: 1, paymentId: 2, refundId: 3 },
  );
});
