/**
 * Measures the running rig: `node scripts/rig/measure.mjs [part ...] [--build=plain] [--out=name] [--runs=3]`
 *
 *   pages       a new browser on a warm server: TTFB, FCP, LCP, CLS, an interaction, transferred bytes (phone, desktop)
 *   priorities  the pages again on the phone, with a line that follows the priorities of HTTP/2 (`line.mjs`)
 *   deploy      the first visitor of each page, 5 s after a new container turned healthy (phone)
 *   navigation  a click on a link, for a visitor without cookies and one with a guest cart, and the calls behind it
 *   load        parallel requests against the web alone: latency, throughput, memory; `visits` counts what a page view asks for ahead too
 *   shells      what the build stored for each route
 *
 * Without a part it runs all of them. Results go to .rig/results/<out>.json, and as tables to the output.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { gzipSync } from "node:zlib";

import { chromium } from "@playwright/test";

import { controlOrigin, ports, publicApiUrl, publicOrigin, rigRoot } from "./config.mjs";
import { deployWeb, limitKind, webPid } from "./stack.mjs";

const flags = Object.fromEntries(process.argv.slice(2).filter((word) => word.startsWith("--")).map((word) => word.slice(2).split("=")));
const parts = process.argv.slice(2).filter((word) => !word.startsWith("--"));
const buildName = flags.build ?? "plain";
const runs = Number(flags.runs ?? 3);

export const pages = {
  home: "/",
  listing: "/shop",
  category: "/shop/c/clothing",
  product: "/shop/canvas-tote-bag",
  article: "/blogs/care-for-ceramics",
  cart: "/cart",
};

const kbit = 1024 / 8;
const profiles = {
  // The slow 4G of Lighthouse and a processor four times slower.
  phone: {
    context: { deviceScaleFactor: 2, hasTouch: true, isMobile: true, viewport: { height: 844, width: 390 } },
    cpu: 4,
    network: { downloadThroughput: 1638.4 * kbit, latency: 150, offline: false, uploadThroughput: 750 * kbit },
  },
  desktop: {
    context: { viewport: { height: 900, width: 1440 } },
    cpu: 1,
    network: { downloadThroughput: 10_240 * kbit, latency: 40, offline: false, uploadThroughput: 10_240 * kbit },
  },
};

const sorted = (values) => values.filter((value) => typeof value === "number" && !Number.isNaN(value)).sort((a, b) => a - b);

function percentile(values, share) {
  const list = sorted(values);

  return list.length === 0 ? null : list[Math.min(list.length - 1, Math.ceil(share * list.length) - 1)];
}

/** The median with the lowest and the highest run. */
function spread(values) {
  const list = sorted(values);

  if (list.length === 0) return null;
  const middle = list.length % 2 ? list[(list.length - 1) / 2] : (list[list.length / 2 - 1] + list[list.length / 2]) / 2;

  return { max: list.at(-1), median: middle, min: list[0] };
}

const summary = (rows) => Object.fromEntries(Object.keys(rows[0]).map((key) => [key, spread(rows.map((row) => row[key]))]));

const calls = async () => {
  const relays = await (await fetch(controlOrigin)).json();
  const sum = (name) => Object.entries(relays[name] ?? {}).filter(([key]) => !key.includes("/health/")).reduce((total, [, count]) => total + count, 0);

  return { api: sum("webToApi"), browserApi: sum("browserToApi"), cms: sum("webToCms") };
};
const resetCalls = () => fetch(controlOrigin, { method: "POST" });

/** Runs in the page before any script: collects what the browser reports about itself. */
function observe() {
  const seen = { cls: 0, interaction: 0, lcp: 0 };

  window.__rig = seen;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      seen.lcp = entry.startTime;
      seen.lcpElement = `${entry.element?.tagName ?? "?"} ${(entry.url || entry.element?.textContent || "").slice(-60)}`;
    }
  }).observe({ buffered: true, type: "largest-contentful-paint" });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) if (!entry.hadRecentInput) seen.cls += entry.value;
  }).observe({ buffered: true, type: "layout-shift" });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) if (entry.interactionId) seen.interaction = Math.max(seen.interaction, entry.duration);
  }).observe({ buffered: true, durationThreshold: 16, type: "event" });
}

const setLine = (query = "") => fetch(`${controlOrigin}/line${query}`, { method: "POST" });

async function visitor(browser, profile, cookies = [], { isLineAtEdge = false } = {}) {
  const { context: options, cpu, network } = profiles[profile];
  const context = await browser.newContext({ ...options, ignoreHTTPSErrors: true, locale: "fa-IR" });

  if (cookies.length > 0) await context.addCookies(cookies);
  await context.addInitScript(observe);
  const page = await context.newPage();

  page.setDefaultTimeout(20_000);
  const devtools = await context.newCDPSession(page);
  const bytes = { css: 0, font: 0, html: 0, image: 0, other: 0, rsc: 0, script: 0 };
  const kinds = new Map();

  await devtools.send("Network.enable");
  if (!isLineAtEdge) await devtools.send("Network.emulateNetworkConditions", network);
  await devtools.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  devtools.on("Network.responseReceived", ({ requestId, response, type }) => {
    const rsc = response.mimeType === "text/x-component";

    kinds.set(requestId, rsc ? "rsc" : { Document: "html", Font: "font", Image: "image", Script: "script", Stylesheet: "css" }[type] ?? "other");
  });
  devtools.on("Network.loadingFinished", ({ encodedDataLength, requestId }) => {
    bytes[kinds.get(requestId) ?? "other"] += encodedDataLength;
  });

  return { bytes, close: () => context.close(), context, page };
}

/** Opens a page as a direct visit and waits until the network is quiet. */
async function openPage(browser, profile, url, options) {
  const { bytes, close, page } = await visitor(browser, profile, [], options);

  await page.goto(`${publicOrigin}${url}`, { waitUntil: "load" });
  await page.waitForLoadState("networkidle");
  const timing = await page.evaluate(() => {
    const [entry] = performance.getEntriesByType("navigation");

    return {
      ...window.__rig,
      fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? null,
      htmlEnd: entry.responseEnd,
      ttfb: entry.responseStart,
    };
  });
  const quiet = { ...bytes };

  // A real interaction after the load: the menu on a phone, the category menu on a desktop.
  const trigger = profile === "phone" ? page.locator("[data-site-header] button").first() : page.locator("[data-site-header] button:visible").first();

  await trigger.click({ timeout: 5_000 }).catch(() => {});
  await page.waitForTimeout(400);
  const interaction = await page.evaluate(() => window.__rig.interaction);

  await close();

  return {
    lcpElement: timing.lcpElement,
    values: {
      cls: Math.round(timing.cls * 1000) / 1000,
      cssKb: quiet.css / 1024,
      fcp: timing.fcp,
      fontKb: quiet.font / 1024,
      htmlEnd: timing.htmlEnd,
      htmlKb: quiet.html / 1024,
      imageKb: quiet.image / 1024,
      interaction,
      // Zero means that the browser reported no candidate in this run.
      lcp: timing.lcp || null,
      rscKb: quiet.rsc / 1024,
      scriptKb: quiet.script / 1024,
      ttfb: timing.ttfb,
    },
  };
}

async function measurePages(browser) {
  const result = {};

  // Twice each, so the server is warm and a page that is stored after its first visit is stored.
  for (const url of [...Object.values(pages), ...Object.values(pages)]) await fetchPlain(url);
  await sleep(500);
  for (const profile of Object.keys(profiles)) {
    for (const [name, url] of Object.entries(pages)) {
      const visits = [];

      for (let run = 0; run < runs; run += 1) visits.push(await openPage(browser, profile, url));
      result[`${profile} ${name}`] = { ...summary(visits.map(({ values }) => values)), lcpElement: visits[0].lcpElement };
    }
  }

  return result;
}

async function measurePriorities(browser) {
  const { downloadThroughput, latency } = profiles.phone.network;
  const result = {};

  for (const url of [...Object.values(pages), ...Object.values(pages)]) await fetchPlain(url);
  await setLine(`?kbit=${downloadThroughput / kbit}&latency=${latency}`);
  try {
    for (const [name, url] of Object.entries(pages)) {
      const rows = [];

      for (let run = 0; run < runs; run += 1) {
        const { cls, fcp, lcp, ttfb } = (await openPage(browser, "phone", url, { isLineAtEdge: true })).values;

        rows.push({ cls, fcp, lcp, ttfb });
      }
      result[name] = summary(rows);
    }
  } finally {
    await setLine();
  }

  return result;
}

async function measureDeploy(browser) {
  const result = {};

  for (const [name, url] of Object.entries(pages)) {
    const rows = [];

    for (let run = 0; run < runs; run += 1) {
      await deployWeb(buildName);
      await sleep(5_000);
      rows.push((await openPage(browser, "phone", url)).values);
    }
    result[name] = summary(rows);
  }

  return result;
}

function fetchPlain(url, headers = {}) {
  return new Promise((resolve, reject) => {
    const startedAt = performance.now();

    http.get({ headers: { host: `localhost:${ports.publicWeb}`, "x-forwarded-proto": "https", ...headers }, host: "127.0.0.1", path: url, port: ports.web }, (response) => {
      const chunks = [];

      response.on("data", (chunk) => chunks.push(chunk));
      response.on("end", () => resolve({ body: Buffer.concat(chunks), ms: performance.now() - startedAt, status: response.statusCode }));
    }).on("error", reject);
  });
}

/** The cookies of a guest whose cart holds one item, made by the real add button. */
async function guestWithCart(browser) {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, locale: "fa-IR", viewport: { height: 900, width: 1440 } });
  const page = await context.newPage();

  page.setDefaultTimeout(8_000);
  await page.goto(`${publicOrigin}/shop/flower-vase`, { waitUntil: "networkidle" });
  await Promise.all([
    page.waitForResponse((response) => response.url().startsWith(publicApiUrl) && /cart/u.test(response.url()) && response.ok()),
    page.getByRole("button", { name: /افزودن به سبد/u }).first().click(),
  ]);
  await page.waitForTimeout(500);
  const cookies = await context.cookies();

  await context.close();
  if (!cookies.some(({ name }) => name === "nexload_gid")) throw new Error("The guest got no cart cookie");

  return cookies;
}

const journeys = {
  "home to listing": { from: "/", link: 'a[href="/shop"]', ready: "main article, main li a[href^='/shop/']", to: "/shop" },
  "listing to product": { from: "/shop", link: "main a[href='/shop/flower-vase']", ready: "main h1", to: "/shop/flower-vase" },
  "product to category": { from: "/shop/canvas-tote-bag", link: "main nav a[href^='/shop/c/'], main a[href^='/shop/c/']", ready: "main h1", to: "/shop/c/" },
  "magazine to article": { from: "/blogs", link: "main a[href='/blogs/desk-setup-for-focus']", ready: "main h1", to: "/blogs/desk-setup-for-focus" },
};

/** From the click to the frame of the next page, and to its heading or its products. */
async function navigate(browser, journey, cookies) {
  const { bytes, close, page } = await visitor(browser, "phone", cookies);

  await resetCalls();
  await page.goto(`${publicOrigin}${journey.from}`, { waitUntil: "networkidle" });
  const link = page.locator(journey.link).filter({ visible: true }).first();

  await link.scrollIntoViewIfNeeded();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);
  const before = await calls();
  const rscBefore = bytes.rsc;

  await page.evaluate(({ ready, to }) => {
    const times = {};

    window.__journey = new Promise((resolve) => {
      document.addEventListener("click", () => {
        const clicked = performance.now();
        const look = () => {
          // The router changes the address when it commits the next page, with its content or its loading state.
          const arrived = location.pathname.startsWith(to);

          if (arrived) times.frame ??= performance.now() - clicked;
          // `checkVisibility`: the page before stays in the document, hidden.
          if (arrived && [...document.querySelectorAll(ready)].some((element) => element.checkVisibility() && !element.closest("[aria-busy='true']"))) {
            requestAnimationFrame(() => resolve({ ...times, content: performance.now() - clicked }));
          } else {
            requestAnimationFrame(look);
          }
        };

        look();
      }, { capture: true, once: true });
    });
  }, { ready: journey.ready, to: journey.to });
  await link.click();
  const times = await Promise.race([page.evaluate(() => window.__journey), sleep(15_000).then(() => ({ content: null, frame: null }))]);

  await page.waitForLoadState("networkidle");
  const after = await calls();

  await close();

  return {
    apiPerClick: after.api - before.api,
    apiPerPage: before.api,
    cmsPerClick: after.cms - before.cms,
    content: times.content,
    frame: times.frame,
    rscClickKb: (bytes.rsc - rscBefore) / 1024,
    rscPrefetchKb: rscBefore / 1024,
  };
}

async function measureNavigation(browser) {
  const guest = await guestWithCart(browser);
  const result = {};

  for (const [who, cookies] of [["visitor", []], ["guest cart", guest]]) {
    for (const [name, journey] of Object.entries(journeys)) {
      const rows = [];

      for (let run = 0; run < runs; run += 1) rows.push(await navigate(browser, journey, cookies));
      result[`${who}: ${name}`] = summary(rows);
    }
  }

  return result;
}

/** The memory of the web process and its children, from the kernel. */
function webMemory() {
  const pid = webPid();
  const status = readFileSync(`/proc/${pid}/status`, "utf8");
  const read = (field) => Math.round(Number(new RegExp(`${field}:\\s+(\\d+)`, "u").exec(status)?.[1] ?? 0) / 1024);

  return { peakMb: read("VmHWM"), rssMb: read("VmRSS") };
}

/** What one view of each page asks of the web, with everything that its links load ahead while the visitor scrolls. */
async function pageViews(browser) {
  const views = [];

  for (const url of Object.values(pages)) {
    const context = await browser.newContext({ ...profiles.phone.context, ignoreHTTPSErrors: true });
    const page = await context.newPage();

    page.on("request", (request) => {
      const { origin, pathname, search } = new URL(request.url());

      if (origin !== publicOrigin || pathname.startsWith("/_") || /\.\w+$/u.test(pathname)) return;
      const headers = Object.fromEntries(Object.entries(request.headers()).filter(([name]) => name === "rsc" || name.startsWith("next-")));

      views.push({ headers, url: `${pathname}${search}` });
    });
    await page.goto(`${publicOrigin}${url}`, { waitUntil: "networkidle" });
    for (let step = 0; step < 12; step += 1) {
      await page.mouse.wheel(0, 700);
      await page.waitForTimeout(120);
    }
    await page.waitForLoadState("networkidle");
    await context.close();
  }

  return views;
}

async function measureLoad(browser) {
  const urls = Object.values(pages);
  // Before the listings had `/shop/results`, the shop took the filters itself; that one now redirects.
  const filterPath = (await fetchPlain("/shop/results")).body.includes("data-mobile-filter-bar") ? "/shop/results" : "/shop";
  // Listing addresses that nobody opened before: each one fills a cache entry of its own.
  const filters = Array.from({ length: 200 }, (_, index) => `${filterPath}?min=${index * 1000}&sort=price-asc`);
  const views = await pageViews(browser);
  const result = { idle: webMemory() };

  for (const [name, list, seconds] of [["pages", urls, 12], ["new filters", filters, 12], ["visits", views, 12]]) {
    const times = [];
    let failed = 0;
    let turn = 0;
    const until = performance.now() + seconds * 1000;

    await Promise.all(Array.from({ length: 20 }, async () => {
      while (performance.now() < until) {
        const wanted = list[turn++ % list.length];
        const answer = await (typeof wanted === "string" ? fetchPlain(wanted) : fetchPlain(wanted.url, wanted.headers)).catch(() => null);

        if (answer?.status === 200) times.push(answer.ms);
        else failed += 1;
      }
    }));
    result[name] = {
      failed,
      p50: percentile(times, 0.5),
      p95: percentile(times, 0.95),
      // A visit is one page with all that it loads ahead.
      perSecond: times.length / seconds / (name === "visits" ? views.length / urls.length : 1),
      ...webMemory(),
    };
  }

  return result;
}

function measureShells() {
  const app = path.join(rigRoot, "builds", buildName, "apps/web/.next/server/app");
  const files = readdirSync(app, { recursive: true }).filter((file) => file.endsWith(".html") && !file.startsWith("_") && !file.includes("__")).sort();

  return Object.fromEntries(files.map((file) => {
    const html = readFileSync(path.join(app, file), "utf8");

    return [`/${file.replace(/(?:index)?\.html$/u, "")}`, {
      bytes: Buffer.byteLength(html),
      frame: ["<header", "<main", "<footer"].filter((tag) => html.includes(tag)).join(" ").replaceAll("<", ""),
      gzip: gzipSync(html).length,
    }];
  }));
}

const show = (value) => (value === null || value === undefined ? "–" : typeof value === "object"
  ? `${round(value.median)} (${round(value.min)}–${round(value.max)})`
  : typeof value === "number" ? round(value) : String(value));
const round = (value) => (Math.abs(value) >= 10 || Number.isInteger(value) ? Math.round(value) : Math.round(value * 1000) / 1000);

function table(title, rows) {
  const columns = [...new Set(Object.values(rows).flatMap((row) => Object.keys(row)))];

  process.stdout.write(`\n### ${title}\n\n| | ${columns.join(" | ")} |\n| --- |${" --- |".repeat(columns.length)}\n`);
  for (const [name, row] of Object.entries(rows)) process.stdout.write(`| ${name} | ${columns.map((column) => show(row[column])).join(" | ")} |\n`);
}

const wanted = parts.length > 0 ? parts : ["shells", "pages", "priorities", "navigation", "load", "deploy"];
const out = path.join(rigRoot, "results", `${flags.out ?? buildName}.json`);
const results = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : {};

mkdirSync(path.dirname(out), { recursive: true });
if (wanted.includes("shells")) table("Shells of the build", results.shells = measureShells());
if (wanted.some((part) => part !== "shells")) {
  await deployWeb(buildName);
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });

  for (const [part, measure] of [["pages", measurePages], ["priorities", measurePriorities], ["navigation", measureNavigation], ["load", measureLoad], ["deploy", measureDeploy]]) {
    if (!wanted.includes(part)) continue;
    const startedAt = Date.now();

    table(part, results[part] = await measure(browser));
    process.stderr.write(`rig: ${part} took ${Math.round((Date.now() - startedAt) / 1000)} s\n`);
  }
  await browser.close();
}
results.machine = { limits: limitKind(), node: process.version };
writeFileSync(out, `${JSON.stringify(results, null, 2)}\n`);
