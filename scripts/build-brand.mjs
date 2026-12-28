import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { shopIdentity } from "../packages/schema/src/modules/content/shop-identity.constants.ts";

// Draws every logo file and app icon of the shop from brand/mark.svg and the colours of shopIdentity.
// The mark is one square drawing that paints with `currentColor`. `--check` only compares,
// and the colours are compared in both modes: CSS and the page for a broken panel cannot import shopIdentity.
const root = fileURLToPath(new URL("../", import.meta.url));
const sharp = createRequire(join(root, "apps/web/package.json"))("sharp");
const check = process.argv.includes("--check");
const { brand, event } = shopIdentity.colors;

const source = await readFile(join(root, "brand/mark.svg"), "utf8");
const parts = /^\s*<svg[^>]*\sviewBox="0 0 (?<size>[\d.]+) \k<size>"[^>]*>(?<drawing>.*)<\/svg>\s*$/su.exec(source);

if (!parts?.groups || !source.includes("currentColor")) {
  throw new Error('brand/mark.svg needs viewBox="0 0 N N" and a drawing that paints with currentColor.');
}
const { drawing, size: markSize } = parts.groups;

const svg = (width, height, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${body}</svg>\n`;
const paint = (color) => drawing.trim().replaceAll("currentColor", color);

/** The mark in a colour, alone. */
const mark = (color) => svg(markSize, markSize, paint(color));

/** The white mark in the middle of a filled ground; `share` is the part of the height that the mark takes. */
function tile({ height = 512, radius = 0, share, width = 512 }) {
  const side = height * share;
  const place = `translate(${(width - side) / 2} ${(height - side) / 2}) scale(${side / Number(markSize)})`;
  const ground = `<rect width="${width}" height="${height}" rx="${radius}" fill="${width === height ? event : brand}"/>`;

  return svg(width, height, `${ground}<g transform="${place}">${paint("#ffffff")}</g>`);
}

const png = (markup, width) => sharp(Buffer.from(markup), { density: 300 }).resize({ width }).png({ compressionLevel: 9 }).toBuffer();

/** An .ico that holds PNG pictures, as every browser of today reads it. */
async function ico(markup, sizes) {
  const pictures = await Promise.all(sizes.map((width) => png(markup, width)));
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  pictures.forEach((picture, index) => {
    const entry = 6 + 16 * index;
    header.writeUInt8(sizes[index], entry);
    header.writeUInt8(sizes[index], entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(picture.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += picture.length;
  });

  return Buffer.concat([header, ...pictures]);
}

const rounded = tile({ radius: 112, share: 0.62 });
const full = tile({ share: 0.62 });
// A launcher may cut a maskable icon down to a circle of 80%.
const maskable = tile({ share: 0.5 });

const icons = {
  "apple-touch-icon.png": await png(full, 180),
  "favicon.ico": await ico(rounded, [16, 32, 48]),
  "icon-192-maskable.png": await png(maskable, 192),
  "icon-192.png": await png(rounded, 192),
  "icon-512-maskable.png": await png(maskable, 512),
  "icon-512.png": await png(rounded, 512),
};

const files = {
  "apps/cms/public": { ...icons, "brand-mark.svg": mark(event) },
  "apps/web/public": { ...icons, "icon.svg": rounded },
  "apps/web/public/brand": {
    "mark-black.svg": mark("#000000"),
    "mark-color.svg": mark(event),
    "mark-white.svg": mark("#ffffff"),
    "tile.png": await png(rounded, 1024),
    "tile.svg": rounded,
  },
};

const stale = [];

for (const [directory, entries] of Object.entries(files)) {
  await mkdir(join(root, directory), { recursive: true });
  for (const [name, content] of Object.entries(entries)) {
    const path = join(root, directory, name);
    // Two machines may pack the same picture differently, so only the vectors are compared.
    if (!check) await writeFile(path, content);
    else if (typeof content === "string" && await readFile(path, "utf8").catch(() => "") !== content) stale.push(`${directory}/${name}`);
  }
}

const paints = {
  "apps/cms/src/admin/brand/global-error.page.client.tsx": [`background: ${brand};`, `solid ${brand};`],
  "apps/cms/src/admin/theme/tokens.css": [`--accent: ${brand};`, `--event: ${event};`],
  "apps/web/src/styles/globals.css": [`--brand: ${brand};`, `--event: ${event};`],
};

for (const [path, declarations] of Object.entries(paints)) {
  const text = await readFile(join(root, path), "utf8");

  for (const declaration of declarations) {
    if (text.includes(declaration)) continue;
    process.stderr.write(`${path} has no "${declaration}", the colour of shopIdentity.\n`);
    process.exitCode = 1;
  }
}

if (stale.length > 0) {
  process.stderr.write(`Older than brand/mark.svg or shopIdentity: ${stale.join(", ")}. Run pnpm brand:build.\n`);
  process.exitCode = 1;
}
