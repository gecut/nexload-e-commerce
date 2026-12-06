import assert from "node:assert/strict";
import test from "node:test";

import {
  SIGNATURE_HEADER,
  signRevalidateRequest,
  TIMESTAMP_HEADER,
} from "@nexload-sdk/payload-revalidate";

type ModuleMocker = { module: (specifier: string, factory: () => Record<string, unknown>) => void };

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = await import(bunTestSpecifier) as { mock: ModuleMocker };

const secret = "s".repeat(32);

mock.module("server-only", () => ({}));
const realEnv = await import("@/shared/lib/env.constants.server");

// The server door also loads the CMS client, which reads `webEnv.cmsUrl`: keep the real values and override the secret.
mock.module("@/shared/lib/env.constants.server", () => ({
  ...realEnv,
  webEnv: { ...realEnv.webEnv, revalidationSecret: secret },
}));

type RouteHandler = (request: Request) => Promise<Response>;

const { contentRevalidateHandler } = await import("./revalidate.endpoint.server") as {
  contentRevalidateHandler: RouteHandler;
};
// The route mounts the same handler as GET and POST.
const route: { GET?: RouteHandler; POST?: RouteHandler } = {
  GET: contentRevalidateHandler,
  POST: contentRevalidateHandler,
};

const url = "http://localhost:3000/api/revalidate";
const body = JSON.stringify({ tags: ["catalog"] });

test("POST answers 401 for a request signed 120 seconds ago", async () => {
  assert.ok(route.POST);
  const signed = signRevalidateRequest({
    body,
    secret,
    timestamp: Math.floor(Date.now() / 1000) - 120,
  });

  const response = await route.POST(new Request(url, {
    body,
    headers: {
      "content-type": "application/json",
      [SIGNATURE_HEADER]: signed.signature,
      [TIMESTAMP_HEADER]: signed.timestamp,
    },
    method: "POST",
  }));

  assert.equal(response.status, 401);
});

test("POST answers 401 for a request without a signature", async () => {
  assert.ok(route.POST);

  const response = await route.POST(new Request(url, {
    body,
    headers: { "content-type": "application/json" },
    method: "POST",
  }));

  assert.equal(response.status, 401);
});

test("GET answers 405", async () => {
  assert.ok(route.GET);

  const response = await route.GET(new Request(url, { method: "GET" }));

  assert.equal(response.status, 405);
});
