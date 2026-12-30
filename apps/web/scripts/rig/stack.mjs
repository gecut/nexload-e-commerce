/**
 * The whole shop in production mode against a throw-away local database.
 *
 *   node scripts/rig/stack.mjs prepare        database, migration, demo seed, builds of CMS and API
 *   node scripts/rig/stack.mjs build [name]   a web build without a CMS, kept under .rig/builds/<name>
 *   node scripts/rig/stack.mjs up [name]      starts everything; the web starts from a fresh copy of the build
 *   node scripts/rig/stack.mjs web [name]     a deploy: restarts the web alone from a fresh copy
 *   node scripts/rig/stack.mjs down
 *
 * The build `testing` carries the Instant Navigation testing API; every other name is the build of the container image.
 */
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { cpSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

import { databaseUrl, ports, publicApiUrl, repoRoot, rigRoot, serviceEnvironments, webRoot } from "./config.mjs";

const cmsRoot = path.join(repoRoot, "apps/cms");
const apiRoot = path.join(repoRoot, "apps/api");
const pidFile = path.join(rigRoot, "pids.json");
const builds = path.join(rigRoot, "builds");
const running = path.join(rigRoot, "run");

const log = (message) => process.stderr.write(`rig: ${message}\n`);
const pids = () => (existsSync(pidFile) ? JSON.parse(readFileSync(pidFile, "utf8")) : {});

async function run(name, command, args, { cwd, env }) {
  const file = path.join(rigRoot, "logs", `${name}.log`);
  const output = openSync(file, "w");
  const startedAt = Date.now();
  const child = spawn(command, args, { cwd, env, stdio: ["ignore", output, output] });
  const [code] = await once(child, "exit");

  log(`${name} ${code === 0 ? "done" : "failed"} after ${Math.round((Date.now() - startedAt) / 1000)} s`);
  if (code === 0) return;
  process.stderr.write(`${readFileSync(file, "utf8").split("\n").slice(-25).map((line) => line.slice(0, 300)).join("\n")}\n`);
  throw new Error(`${name} failed; the whole output is in ${file}`);
}

/** Runs one SQL statement on the server of the rig, outside of its database. */
function administer(statement) {
  const url = new URL(databaseUrl());

  url.pathname = "/postgres";
  execFileSync("psql", [url.toString(), "-v", "ON_ERROR_STOP=1", "-qc", statement], { stdio: ["ignore", "ignore", "inherit"] });
}

function resetDatabase() {
  const name = new URL(databaseUrl()).pathname.slice(1);

  administer(`drop database if exists "${name}" with (force)`);
  administer(`create database "${name}"`);
}

/** The database, and the builds of CMS and API. The three share nothing, so they run at the same time. */
export async function prepare() {
  const { cms, seed } = serviceEnvironments();

  resetDatabase();
  await run("build-deps", "pnpm", ["build:deps"], { cwd: repoRoot, env: process.env });
  await Promise.all([
    run("cms-build", "pnpm", ["--filter", "cms", "build"], { cwd: repoRoot, env: { ...process.env, ...cms, CI: "1" } }),
    run("api-build", "pnpm", ["--filter", "api", "build"], { cwd: repoRoot, env: process.env }),
    // `demo` is the only level that writes the service account the API needs. It refuses NODE_ENV=production.
    run("cms-migrate", "pnpm", ["--filter", "cms", "migrate"], { cwd: repoRoot, env: cms })
      .then(() => run("cms-seed", "pnpm", ["--filter", "cms", "seed", "demo"], { cwd: repoRoot, env: seed })),
  ]);
}

/** A build like the one of the container image: its own revision, no CMS in reach. */
export async function build(name) {
  const env = {
    ...process.env,
    BUILD_REV: `rig-${name}-${Date.now().toString(36)}`,
    NEXT_PUBLIC_API_URL: publicApiUrl,
    NEXT_TELEMETRY_DISABLED: "1",
    NODE_ENV: "production",
    ...(name === "testing" ? { WEB_TESTING_API: "1" } : {}),
  };

  delete env.CMS_URL;
  delete env.SITE_URL;
  await run(`web-build-${name}`, "pnpm", ["--filter", "web", "build"], { cwd: repoRoot, env });
  const target = path.join(builds, name);

  rmSync(target, { force: true, recursive: true });
  mkdirSync(target, { recursive: true });
  cpSync(path.join(webRoot, ".next/standalone"), target, { recursive: true, verbatimSymlinks: true });
  cpSync(path.join(webRoot, ".next/static"), path.join(target, "apps/web/.next/static"), { recursive: true });
  cpSync(path.join(webRoot, "public"), path.join(target, "apps/web/public"), { recursive: true });
}

/** 1 CPU and 512 MB as in docker-compose.prod.yml: a cgroup where the machine lets us, one pinned core otherwise. */
function limits() {
  const [cpu, memory] = ["cpu", "memory"].map((controller) => `/sys/fs/cgroup/${controller}/storefront-rig`);

  try {
    mkdirSync(cpu, { recursive: true });
    mkdirSync(memory, { recursive: true });
    writeFileSync(`${cpu}/cpu.cfs_quota_us`, "100000");
    writeFileSync(`${memory}/memory.limit_in_bytes`, String(512 * 1024 * 1024));

    return { kind: "cgroup: 1 CPU, 512 MB", prefix: `echo $$ > ${cpu}/cgroup.procs; echo $$ > ${memory}/cgroup.procs; ` };
  } catch {
    try {
      execFileSync("taskset", ["-c", "0", "true"]);

      return { kind: "taskset: one core; memory not limited", prefix: "", wrap: "taskset -c 0 " };
    } catch {
      return { kind: "none", prefix: "" };
    }
  }
}

function start(name, command, { cwd, env }) {
  const output = openSync(path.join(rigRoot, "logs", `${name}.log`), "w");
  const child = spawn("sh", ["-c", command], { cwd, detached: true, env, stdio: ["ignore", output, output] });

  child.unref();
  writeFileSync(pidFile, JSON.stringify({ ...pids(), [name]: child.pid }));
}

function alive(pid) {
  try {
    process.kill(pid, 0);

    return true;
  } catch {
    return false;
  }
}

async function stop(name) {
  const { [name]: pid, ...rest } = pids();

  if (pid && alive(pid)) {
    try {
      process.kill(-pid, "SIGTERM");
    } catch { /* it ended in between */ }
    for (let turn = 0; turn < 50 && alive(pid); turn += 1) await sleep(100);
    if (alive(pid)) process.kill(-pid, "SIGKILL");
  }
  writeFileSync(pidFile, JSON.stringify(rest));
}

async function answers(url, seconds = 60) {
  const until = Date.now() + seconds * 1000;

  for (;;) {
    const ok = await fetch(url).then((response) => response.ok, () => false);

    if (ok) return;
    if (Date.now() > until) throw new Error(`No answer from ${url} after ${seconds} s; see ${path.join(rigRoot, "logs")}`);
    await sleep(50);
  }
}

/** A deploy: the web alone, from a fresh copy of the build, as a new container starts from its image. */
export async function deployWeb(name = "plain", { agedHours = 0, warmUp = true } = {}) {
  await stop("web");
  rmSync(running, { force: true, recursive: true });
  cpSync(path.join(builds, name), running, { recursive: true, verbatimSymlinks: true });
  // A real image is never seconds old, and Next.js takes the age of a page from its file.
  if (agedHours > 0) {
    const then = new Date(Date.now() - agedHours * 3_600_000);
    const server = path.join(running, "apps/web/.next/server");

    for (const file of readdirSync(server, { recursive: true })) utimesSync(path.join(server, file), then, then);
  }
  const { prefix, wrap = "" } = limits();
  const { web } = serviceEnvironments();

  start("web", `${prefix}exec ${wrap}node apps/web/server.js`, {
    cwd: running,
    env: { ...web, ...(name === "testing" ? { WEB_TESTING_API: "1" } : {}), WEB_WARM_UP: warmUp ? "on" : "off" },
  });
  await answers(`http://127.0.0.1:${ports.web}/api/health/livez`);
}

export async function startCms() {
  const { cms } = serviceEnvironments();

  start("cms", `exec ./node_modules/.bin/next start --port ${ports.cms} --hostname 127.0.0.1`, { cwd: cmsRoot, env: { ...cms, NODE_ENV: "production" } });
  await answers(`http://127.0.0.1:${ports.cms}/api/health/readyz`);
}

export const stopCms = () => stop("cms");

export async function up(name = "plain") {
  await down();
  const { api } = serviceEnvironments();

  start("edge", `exec node ${path.join(webRoot, "scripts/rig/edge.mjs")}`, { cwd: webRoot, env: process.env });
  await startCms();
  start("api", "exec bun dist/index.js", { cwd: apiRoot, env: api });
  await answers(`http://127.0.0.1:${ports.api}/health/readiness`);
  await deployWeb(name);
  log(`up, web limits: ${limits().kind}`);
}

export async function down() {
  for (const name of ["web", "api", "cms", "edge"]) await stop(name);
}

/** Waits until the storefront that runs now has filled its pages. */
export async function warmedUp(seconds = 90) {
  const until = Date.now() + seconds * 1000;
  const logFile = path.join(rigRoot, "logs/web.log");

  while (!readFileSync(logFile, "utf8").includes('"web.warm_up.completed"')) {
    if (Date.now() > until) throw new Error(`The storefront is not warm after ${seconds} s; see ${logFile}`);
    await sleep(100);
  }
}

export const webPid = () => pids().web;
export const limitKind = () => limits().kind;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, name = "plain"] = process.argv.slice(2);
  const commands = { build: () => build(name), down, prepare, up: () => up(name), web: () => deployWeb(name) };

  if (!commands[command]) throw new Error(`Usage: stack.mjs ${Object.keys(commands).join("|")} [build name]`);
  await commands[command]();
}
