import { createHash } from "node:crypto";
import { readFile, readdir, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceRoot = path.join(root, "assets/source");
const outputRoot = path.join(root, "public/_assets");
const manifestPath = path.join(root, "src/shared/lib/assets-manifest.json");
const check = process.argv.includes("--check");

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  // Dot entries (.DS_Store, tool folders such as .enola) are never source assets.
  const visible = entries.filter((entry) => !entry.name.startsWith("."));
  const nested = await Promise.all(visible.map(async (entry) => {
    const absolute = path.join(directory, entry.name);
    return entry.isDirectory() ? files(absolute) : [absolute];
  }));
  return nested.flat().sort();
}

function widthsFor(relativePath) {
  if (relativePath.includes("quality-frames/")) return [];
  if (relativePath.endsWith("logo.png") || relativePath.endsWith("star.png")) return [48, 96, 192];
  if (relativePath.includes("brands/")) return [160, 320, 640];
  if (relativePath.includes("brand-story/")) return [320, 640, 960, 1280];
  return [320, 640, 960, 1280, 1920];
}

async function build() {
  const manifest = {};
  for (const absolute of await files(sourceRoot)) {
    const relative = path.relative(sourceRoot, absolute).split(path.sep).join("/");
    const logical = `/${relative}`;
    const source = await readFile(absolute);
    const extension = path.extname(relative).toLowerCase();
    const variants = [];
    const emit = async (bytes, width, format) => {
      const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
      const name = `${path.basename(relative, extension)}-${width}-${hash}.${format}`;
      const outputRelative = path.posix.join(path.posix.dirname(relative), name);
      const output = path.join(outputRoot, outputRelative);
      await mkdir(path.dirname(output), { recursive: true });
      await writeFile(output, bytes);
      variants.push({ width, url: `/_assets/${outputRelative}` });
    };

    if (extension === ".svg") {
      await emit(source, 0, "svg");
    } else {
      const metadata = await sharp(source, { animated: true }).metadata();
      if (!metadata.width) throw new Error(`Missing image width: ${relative}`);
      if (relative.includes("quality-frames/") || (metadata.pages ?? 1) > 1) {
        await emit(source, metadata.width, extension.slice(1));
      } else {
        const widths = [...new Set([...widthsFor(relative).filter((width) => width < metadata.width), metadata.width])];
        for (const width of widths) {
          const bytes = await sharp(source).resize({ width, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
          await emit(bytes, width, "webp");
        }
      }
    }
    manifest[logical] = variants;
  }
  const serialized = `${JSON.stringify(manifest, null, 2)}\n`;
  await writeFile(manifestPath, serialized);
}

async function checkAssets() {
  const manifestContent = await readFile(manifestPath, "utf8").catch(() => null);
  if (!manifestContent) throw new Error("Asset manifest is missing.");
  let manifest;
  try {
    manifest = JSON.parse(manifestContent);
  } catch {
    throw new Error("Asset manifest is not valid JSON.");
  }

  const sourceFiles = await files(sourceRoot);
  const sourceLogicals = new Set();

  for (const absolute of sourceFiles) {
    const relative = path.relative(sourceRoot, absolute).split(path.sep).join("/");
    const logical = `/${relative}`;
    sourceLogicals.add(logical);

    const variants = manifest[logical];
    if (!variants || !Array.isArray(variants) || variants.length === 0) {
      throw new Error(`Asset missing from manifest: ${logical}`);
    }

    const source = await readFile(absolute);
    const extension = path.extname(relative).toLowerCase();

    let expectedWidths;
    let metadata;
    if (extension === ".svg") {
      expectedWidths = [0];
    } else {
      metadata = await sharp(source, { animated: true }).metadata();
      if (!metadata.width) throw new Error(`Missing image width: ${relative}`);
      if (relative.includes("quality-frames/") || (metadata.pages ?? 1) > 1) {
        expectedWidths = [metadata.width];
      } else {
        expectedWidths = [...new Set([...widthsFor(relative).filter((width) => width < metadata.width), metadata.width])];
      }
    }

    const manifestWidths = variants.map((v) => v.width);
    if (
      manifestWidths.length !== expectedWidths.length ||
      !manifestWidths.every((width, index) => width === expectedWidths[index])
    ) {
      throw new Error(`Asset manifest widths mismatch for ${logical}. Run pnpm --filter web assets:build.`);
    }

    for (const variant of variants) {
      if (!variant.url || !variant.url.startsWith("/_assets/")) {
        throw new Error(`Invalid asset url for ${logical}: ${variant.url}`);
      }
      const outputRelative = variant.url.slice("/_assets/".length);
      const output = path.join(outputRoot, outputRelative);
      const actual = await readFile(output).catch(() => null);
      if (!actual || actual.length === 0) {
        throw new Error(`Asset missing: ${outputRelative}`);
      }
      if (extension === ".svg") {
        if (!actual.equals(source)) throw new Error(`Asset changed: ${outputRelative}`);
      } else if (relative.includes("quality-frames/") || (metadata.pages ?? 1) > 1) {
        if (!actual.equals(source)) throw new Error(`Asset changed: ${outputRelative}`);
      }
    }
  }

  for (const logical of Object.keys(manifest)) {
    if (!sourceLogicals.has(logical)) {
      throw new Error(`Asset manifest contains stale entry: ${logical}`);
    }
  }
}

if (check) {
  await checkAssets();
} else {
  await build();
}

