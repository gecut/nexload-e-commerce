import type { AddressInfo, Socket } from "node:net";

import assert from "node:assert/strict";
import { createServer } from "node:net";
import test from "node:test";

import { createMeilisearchProductIndex } from "./meilisearch-product-index.adapter";

test("a connection that never answers fails after the request timeout", async () => {
  const sockets = new Set<Socket>();
  // Accepts the connection and never writes a byte: a blackholed Meilisearch.
  const server = createServer((socket) => {
    sockets.add(socket);
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  const index = createMeilisearchProductIndex(`http://127.0.0.1:${port}`, "key", { requestTimeoutMs: 100, });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const hung = new Promise<"hung">((resolve) => {
    timer = setTimeout(() => resolve("hung"), 2_000);
  });

  try {
    const outcome = await Promise.race([index.settingsDrifted().then(() => "answered", () => "rejected"), hung]);

    assert.equal(outcome, "rejected");
  } finally {
    clearTimeout(timer);
    for (const socket of sockets) socket.destroy();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
