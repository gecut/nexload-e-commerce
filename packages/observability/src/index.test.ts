import assert from "node:assert/strict";
import test from "node:test";

import logger, { configureLogger } from "@nexload-sdk/logger";

import { configureServiceLogger, createServiceLogger } from "./index";

function captureLogLines (service: string): string[] {
  const lines: string[] = [];

  configureLogger({
    service,
    level: "info",
    force: true,
    destination: {
      write: (line: string) => {
        lines.push(line);
      },
    },
  });

  return lines;
}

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
  const lines = captureLogLines("web");
  const serviceLogger = createServiceLogger("web", "cms-client");

  serviceLogger.info({ event: "cms.request.started" }, "CMS request started");

  const record = onlyLine(lines);

  assert.equal(serviceKeyCount(record.raw), 1);
  assert.equal(record.service, "web");
  assert.equal(record.component, "cms-client");
});

test("create, then configure, then log: service is emitted once", () => {
  captureLogLines("unknown");
  const serviceLogger = createServiceLogger("api", "runtime");
  const childLogger = serviceLogger.child({ traceId: "trace-0001" });

  configureServiceLogger("api");
  const lines = captureLogLines("api");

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
  const lines = captureLogLines("cms");
  const serviceLogger = createServiceLogger("cms", "runtime");

  serviceLogger.info({ event: "cms.lifecycle.started" }, "CMS started");

  const record = onlyLine(lines);

  assert.equal(serviceKeyCount(record.raw), 1);
  assert.equal(record.service, "cms");
  assert.equal(record.component, "runtime");
});

test("a service that differs from the root one stays on the record", () => {
  configureServiceLogger("web");
  const lines = captureLogLines("web");
  const serviceLogger = createServiceLogger("api", "worker");

  serviceLogger.info({ event: "worker.job.started" }, "Worker job started");

  const record = onlyLine(lines);

  assert.equal(record.service, "api");
  assert.equal(record.component, "worker");
});

test("consecutive logs with an unchanged root build no new child", () => {
  configureServiceLogger("web");
  const lines = captureLogLines("web");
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
