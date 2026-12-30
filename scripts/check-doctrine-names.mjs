import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const doctrineCli = ".claude/skills/nexload-way/scripts/doctrine.mjs";
const allWorkspaces = [
  "apps/api",
  "apps/cms",
  "apps/web",
  "packages/contracts",
  "packages/observability",
  "packages/schema",
];
// Files per doctrine call; keeps each argv far below the OS limit.
const chunkSize = 200;
const doorFilePattern =
  /(?:^|\/)src\/(?:modules\/[^/]+\/(?:server|client|features)|shared\/(?:ui|lib)\/(?:server|client))\.ts$/u;
// The role `feature` of the storefront (docs/architecture/STOREFRONT-FEATURES.md): a hook or a read without any look.
const featureFilePattern =
  /(?:^|\/)apps\/web\/src\/modules\/[^/]+\/_?[a-z0-9]+(?:-[a-z0-9]+)*\.feature\.client(?:\.test)?\.ts$/u;

// Integrate tasks append a workspace here once its file names are clean.
export const enforcedWorkspaces = [
  "packages/schema",
  "packages/contracts",
  "packages/observability",
  "apps/api",
  "apps/cms",
  "apps/web",
];

// Door files (decision D2): `server.ts` and `client.ts` directly under a
// module, `shared/ui` or `shared/lib` folder are public entrypoints, and so
// is `features.ts` of a module.
export function isDoorFile(path) {
  return doorFilePattern.test(path);
}

export function isFeatureFile(path) {
  return featureFilePattern.test(path);
}

export function listSourceFiles(workspace) {
  const result = spawnSync("git", ["ls-files", "--", `${workspace}/src`], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(`git ls-files failed for ${workspace}: ${result.stderr}`);
  }
  return result.stdout
    .split("\n")
    .filter((file) => /\.tsx?$/u.test(file))
    .filter(
      (file) => !file.includes("/generated/") && !file.includes("/migrations/"),
    );
}

// Keeps the finding lines of one doctrine call, door files excluded. A line it
// cannot attribute to a checked file, or exit 1 without any attributable
// line, throws: a finding must never vanish silently.
export function parseDoctrineOutput(chunk, stdout, status) {
  const lines = [];
  let attributed = 0;
  for (const line of stdout.split("\n")) {
    if (line === "") continue;
    const file = chunk.find((candidate) => line.startsWith(`${candidate}: `));
    if (file === undefined) {
      throw new Error(`doctrine names printed an unattributable line: ${line}`);
    }
    attributed += 1;
    if (!isDoorFile(file) && !isFeatureFile(file)) lines.push(line);
  }
  if (status === 1 && attributed === 0) {
    throw new Error("doctrine names exited 1 without a finding line");
  }
  return lines;
}

// Returns the doctrine finding lines for `files`, door files excluded.
function findViolations(files) {
  const lines = [];
  for (let start = 0; start < files.length; start += chunkSize) {
    const chunk = files.slice(start, start + chunkSize);
    const result = spawnSync("node", [doctrineCli, "names", ...chunk], {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
    // Exit 0 is clean and 1 means findings; anything else is a tool failure.
    if (result.error || (result.status !== 0 && result.status !== 1)) {
      throw new Error(
        `doctrine names failed: ${result.error?.message ?? result.stderr}`,
      );
    }
    lines.push(...parseDoctrineOutput(chunk, result.stdout, result.status));
  }
  return lines;
}

export function checkWorkspace(workspace) {
  const files = listSourceFiles(workspace);
  const violations = findViolations(files);
  const badFiles = new Set(
    violations.map((line) => line.slice(0, line.indexOf(": "))),
  );
  return {
    workspace,
    files: files.length,
    badFiles: badFiles.size,
    violations,
  };
}

function main() {
  const report = process.argv.includes("--report");
  const workspaces = report ? allWorkspaces : enforcedWorkspaces;
  let failed = false;
  for (const workspace of workspaces) {
    const result = checkWorkspace(workspace);
    console.log(
      `${result.workspace} files=${result.files} bad_files=${result.badFiles}`,
    );
    if (report) continue;
    for (const line of result.violations) console.error(line);
    if (result.badFiles > 0) failed = true;
  }
  if (!report && workspaces.length === 0) {
    console.log("No workspace enforces doctrine file names yet.");
  }
  process.exitCode = failed ? 1 : 0;
}

// Compare real paths so a run through a symlink still executes main().
function isMainModule() {
  const entry = process.argv[1];
  if (!entry) return false;
  return realpathSync(entry) === realpathSync(fileURLToPath(import.meta.url));
}

if (isMainModule()) {
  main();
}
