import { createHash } from "node:crypto";
import { readFile, readdir, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceRoot = path.join(root, "assets/source");
const outputRoot = path.join(root, "public/_assets");
const manifestPath = path.join(root, "src/shared/config/assets-manifest.json");
const check = process.argv.includes("--check");

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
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

async function main() {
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
      if (check) {
        const actual = await readFile(output).catch(() => null);
        if (!actual?.equals(bytes)) throw new Error(`Asset missing or changed: ${outputRelative}`);
      } else {
        await mkdir(path.dirname(output), { recursive: true });
        await writeFile(output, bytes);
      }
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
  if (check) {
    if ((await readFile(manifestPath, "utf8")) !== serialized) throw new Error("Asset manifest is stale.");
  } else {
    await writeFile(manifestPath, serialized);
  }
}

await main();
