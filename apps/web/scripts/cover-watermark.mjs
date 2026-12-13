// Covers the fixed-position generator watermark on a folder of frames with a white box,
// then re-encodes every frame with cwebp. The frames are written back in place; git keeps
// the originals. Run `pnpm --filter web assets:build` afterwards to refresh the manifest.
//
// Usage:
//   node scripts/cover-watermark.mjs [--dir <folder>] [--rect x,y,w,h] [--base 960]
//                                    [--quality 80] [--dry-run]
//
// --rect is measured on a frame --base pixels wide and scales with the real frame width.

import { execFile } from "node:child_process";
import { mkdtemp, readdir, rename, rm, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, promisify } from "node:util";

import sharp from "sharp";

const run = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const { values } = parseArgs({
  options: {
    base: { default: "960", type: "string" },
    dir: { default: "assets/source/kolahatbox/quality-frames", type: "string" },
    "dry-run": { default: false, type: "boolean" },
    quality: { default: "80", type: "string" },
    // "KlingAI 3.0" sits at 768,907 168x34 on the 960 frames; the box adds a margin.
    rect: { default: "756,898,192,52", type: "string" },
  },
});

const directory = path.resolve(root, values.dir);
const base = Number(values.base);
const quality = Number(values.quality);
const [rx, ry, rw, rh] = values.rect.split(",").map(Number);

if ([base, quality, rx, ry, rw, rh].some((n) => !Number.isFinite(n))) {
  throw new Error("Invalid --base, --quality or --rect value.");
}

const imagePattern = /\.(webp|png|jpe?g)$/i;
const names = (await readdir(directory)).filter((name) => imagePattern.test(name)).sort();

if (names.length === 0) throw new Error(`No images in ${directory}`);

const scratch = await mkdtemp(path.join(os.tmpdir(), "cover-watermark-"));
let before = 0;
let after = 0;

async function processFrame(name) {
  const input = path.join(directory, name);
  const { width, height } = await sharp(input).metadata();

  if (!width || !height) throw new Error(`Missing size: ${name}`);

  const scale = width / base;
  const left = Math.max(0, Math.round(rx * scale));
  const top = Math.max(0, Math.round(ry * scale));
  const boxWidth = Math.min(width - left, Math.round(rw * scale));
  const boxHeight = Math.min(height - top, Math.round(rh * scale));
  const box = await sharp({
    create: { background: "#ffffff", channels: 3, height: boxHeight, width: boxWidth },
  })
    .png()
    .toBuffer();

  // Lossless intermediate, so cwebp is the only lossy step.
  const stem = path.basename(name, path.extname(name));
  const png = path.join(scratch, `${stem}.png`);
  const webp = path.join(scratch, `${stem}.webp`);

  await sharp(input).flatten({ background: "#ffffff" })
    .composite([{ input: box, left, top }])
    .png()
    .toFile(png);
  await run("cwebp", ["-quiet", "-q", String(quality), "-m", "6", "-sharp_yuv", "-metadata", "none", png, "-o", webp]);

  // Read both sizes first: `total += await ...` loses updates across parallel workers.
  const [inputStat, outputStat] = await Promise.all([stat(input), stat(webp)]);

  before += inputStat.size;
  after += outputStat.size;

  if (!values["dry-run"]) {
    const output = path.join(directory, `${stem}.webp`);

    await rename(webp, output);
    if (output !== input) await rm(input);
  }
}

try {
  const queue = [...names];
  const workers = Array.from({ length: Math.min(os.availableParallelism(), queue.length) }, async () => {
    for (let name = queue.shift(); name; name = queue.shift()) await processFrame(name);
  });

  await Promise.all(workers);
} finally {
  await rm(scratch, { force: true, recursive: true });
}

const kib = (bytes) => `${(bytes / 1024).toFixed(0)} KiB`;

process.stdout.write(
  `${values["dry-run"] ? "[dry run] " : ""}${names.length} frames: ${kib(before)} -> ${kib(after)}\n`,
);
