import type { APIRequestContext, Page } from "@playwright/test";

import { readFileSync } from "node:fs";
import path from "node:path";

import { createRevalidator } from "@nexload-sdk/payload-revalidate";

import { controlOrigin, ports, rigRoot, rigSecrets } from "../scripts/rig/config.mjs";

export const phone = { deviceScaleFactor: 2, hasTouch: true, isMobile: true, viewport: { height: 844, width: 390 } };

/** Addresses of the sample shop (`apps/cms/scripts/seed`). */
export const sample = {
  article: "/blogs/care-for-ceramics",
  category: "/shop/c/clothing",
  product: "/shop/canvas-tote-bag",
};

type Answer = { cache: string | undefined; html: string; status: number };

/** Asks the storefront itself, past the edge, so the answer shows what Next.js stored. */
export async function askWeb(request: APIRequestContext, address: string): Promise<Answer> {
  const response = await request.get(`http://127.0.0.1:${ports.web}${address}`, { maxRedirects: 0 });

  return { cache: response.headers()["x-nextjs-cache"], html: await response.text(), status: response.status() };
}

export async function setCms(state: "down" | "up"): Promise<void> {
  await fetch(`${controlOrigin}/cms-${state}`, { method: "POST" });
}

/** Sends tags to the storefront as the CMS does. */
export function clearTags(tags: string[]): Promise<void> {
  return createRevalidator({ secret: rigSecrets().revalidation, url: `http://127.0.0.1:${ports.web}` }).send({ tags });
}

/** The error lines that the storefront has written since its start, its own and those of Next.js. */
export function webErrors(): string[] {
  return readFileSync(path.join(rigRoot, "logs/web.log"), "utf8").split("\n").filter((line) => line.includes('"level":"error"') || /^\s*(?:⨯|Error:)/u.test(line));
}

type Calls = Record<string, Record<string, number>>;

/** The calls of one relay since the last reset, without health checks. */
export async function callsOf(relay: "browserToApi" | "webToApi" | "webToCms"): Promise<string[]> {
  const counts = await (await fetch(controlOrigin)).json() as Calls;

  return Object.entries(counts[relay] ?? {}).flatMap(([call, count]) => (call.includes("/health/") ? [] : Array<string>(count).fill(call)));
}

export async function resetCalls(): Promise<void> {
  await fetch(controlOrigin, { method: "POST" });
}

/** The REST API of the CMS as the staff member who may do everything. */
export async function staffApi(request: APIRequestContext) {
  const origin = `http://127.0.0.1:${ports.cms}/api`;
  const login = await request.post(`${origin}/staff/login`, { data: { password: rigSecrets().seedPassword, username: "+989120000000" } });
  const { token } = await login.json() as { token?: string };

  if (!token) throw new Error(`The CMS refused the login: ${login.status()}`);
  const headers = { authorization: `JWT ${token}` };

  return {
    async change(collection: string, id: number | string, data: Record<string, unknown>) {
      const response = await request.patch(`${origin}/${collection}/${id}`, { data, headers });

      if (!response.ok()) throw new Error(`${collection}/${id}: ${response.status()} ${await response.text()}`);
    },
    async find<T>(collection: string, field: string, value: string): Promise<T> {
      const response = await request.get(`${origin}/${collection}?where[${field}][equals]=${encodeURIComponent(value)}&limit=1`, { headers });
      const { docs } = await response.json() as { docs: T[] };
      const [doc] = docs;

      if (!doc) throw new Error(`No ${collection} with ${field} ${value}`);

      return doc;
    },
  };
}

/** Collects the layout shifts and the bytes of every file kind from the first moment of the page. */
export async function watchLoad(page: Page) {
  const devtools = await page.context().newCDPSession(page);
  const kinds = new Map<string, string>();
  const bytes: Record<string, number> = {};

  await devtools.send("Network.enable");
  devtools.on("Network.responseReceived", ({ requestId, type }) => kinds.set(requestId, type));
  devtools.on("Network.loadingFinished", ({ encodedDataLength, requestId }) => {
    const kind = kinds.get(requestId) ?? "Other";

    bytes[kind] = (bytes[kind] ?? 0) + encodedDataLength;
  });
  await page.addInitScript(() => {
    const shifts = window as unknown as { __shift: number };

    shifts.__shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & { hadRecentInput: boolean; value: number })[]) {
        if (!entry.hadRecentInput) shifts.__shift += entry.value;
      }
    }).observe({ buffered: true, type: "layout-shift" });
  });

  return {
    kilobytes: (kind: "Script" | "Stylesheet") => (bytes[kind] ?? 0) / 1024,
    shift: () => page.evaluate(() => (window as unknown as { __shift: number }).__shift),
  };
}
