import assert from "node:assert/strict";
import test from "node:test";

import { type ArtworkExtension, validateArtworkFile } from "./_file-validation.util";

const MB = 1_024 * 1_024;
const allExtensions: ArtworkExtension[] = ["png", "jpeg", "pdf", "ai", "svg", "eps"];
const rules = { allowedExtensions: allExtensions, maxFileSizeMb: 20, };

const PNG = Uint8Array.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00]);
const JPEG = Uint8Array.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10]);
const EXE = Uint8Array.from([0x4D, 0x5A, 0x90, 0x00, 0x03, 0x00]);
const PDF = new TextEncoder().encode("%PDF-1.7\n%artwork\n");
const PS = new TextEncoder().encode("%!PS-Adobe-3.0 EPSF-3.0\n%%BoundingBox: 0 0 10 10\n");
const DOS_EPS = Uint8Array.from([0xC5, 0xD0, 0xD3, 0xC6, 0x1E, 0x00]);

function file (name: string, bytes: Uint8Array, size = bytes.byteLength) {
  return { bytes, name, size, };
}

function svg (body: string): Uint8Array {
  return new TextEncoder().encode(body);
}

const CLEAN_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Generator: Adobe Illustrator -->
<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 10 10">
  <defs><linearGradient id="g"><stop offset="0" stop-color="#000"/></linearGradient></defs>
  <rect width="10" height="10" fill="url(#g)"/>
  <use xlink:href="#g"/>
</svg>
`;

test("a PNG renamed from an EXE is refused by its signature", () => {
  assert.deepEqual(validateArtworkFile(file("logo.png", EXE), rules), { ok: false, reason: "signature", });
});

test("a 21 MB file is refused by size when the limit is 20 MB", () => {
  assert.deepEqual(validateArtworkFile(file("logo.png", PNG, 21 * MB), rules), { ok: false, reason: "size", });
});

test("an extension the settings do not allow is refused before its bytes are read", () => {
  assert.deepEqual(
    validateArtworkFile(file("logo.png", PNG), { allowedExtensions: ["pdf"], maxFileSizeMb: 20, }),
    { ok: false, reason: "extension", },
  );
  assert.deepEqual(validateArtworkFile(file("logo.exe", EXE), rules), { ok: false, reason: "extension", });
  assert.deepEqual(validateArtworkFile(file("logo", PNG), rules), { ok: false, reason: "extension", });
});

test("an empty file is refused by its signature", () => {
  assert.deepEqual(validateArtworkFile(file("logo.png", new Uint8Array()), rules), { ok: false, reason: "signature", });
});

test("an SVG with a script element is unsafe", () => {
  const bytes = svg("<svg xmlns=\"http://www.w3.org/2000/svg\"><script>alert(1)</script></svg>");

  assert.deepEqual(validateArtworkFile(file("logo.svg", bytes), rules), { ok: false, reason: "unsafe-svg", });
});

test("an SVG with an onload attribute is unsafe", () => {
  const bytes = svg("<svg xmlns=\"http://www.w3.org/2000/svg\" onload=\"alert(1)\"><rect width=\"1\" height=\"1\"/></svg>");

  assert.deepEqual(validateArtworkFile(file("logo.svg", bytes), rules), { ok: false, reason: "unsafe-svg", });
});

test("an SVG with a javascript: link, an external href or an entity declaration is unsafe", () => {
  for (const body of [
    "<svg xmlns=\"http://www.w3.org/2000/svg\"><a href=\"javascript:alert(1)\"><rect/></a></svg>",
    "<svg xmlns=\"http://www.w3.org/2000/svg\"><a href=\"java&#115;cript:alert(1)\"><rect/></a></svg>",
    "<svg xmlns=\"http://www.w3.org/2000/svg\"><image xlink:href=\"https://evil.test/x.png\"/></svg>",
    "<svg xmlns=\"http://www.w3.org/2000/svg\"><rect style=\"fill:url(https://evil.test/x)\"/></svg>",
    "<!DOCTYPE svg [<!ENTITY x \"y\">]><svg xmlns=\"http://www.w3.org/2000/svg\">&x;</svg>",
    "<svg xmlns=\"http://www.w3.org/2000/svg\"><foreignObject><div/></foreignObject></svg>"
  ]) {
    assert.deepEqual(validateArtworkFile(file("logo.svg", svg(body)), rules), { ok: false, reason: "unsafe-svg", }, body);
  }
});

test("a file named .svg whose root is not svg is refused by its signature", () => {
  assert.deepEqual(
    validateArtworkFile(file("logo.svg", svg("<html><body/></html>")), rules),
    { ok: false, reason: "signature", },
  );
  assert.deepEqual(validateArtworkFile(file("logo.svg", PNG), rules), { ok: false, reason: "signature", });
});

test("clean SVG, PDF, EPS and AI files pass with their MIME type", () => {
  assert.deepEqual(validateArtworkFile(file("logo.svg", svg(CLEAN_SVG)), rules), { mimeType: "image/svg+xml", ok: true, });
  assert.deepEqual(validateArtworkFile(file("logo.PDF", PDF), rules), { mimeType: "application/pdf", ok: true, });
  assert.deepEqual(validateArtworkFile(file("logo.eps", PS), rules), { mimeType: "application/postscript", ok: true, });
  assert.deepEqual(validateArtworkFile(file("logo.eps", DOS_EPS), rules), { mimeType: "application/postscript", ok: true, });
  assert.deepEqual(validateArtworkFile(file("logo.ai", PDF), rules), { mimeType: "application/postscript", ok: true, });
  assert.deepEqual(validateArtworkFile(file("logo.ai", PS), rules), { mimeType: "application/postscript", ok: true, });
});

test("PNG and JPEG pass, and .jpg reads as jpeg", () => {
  assert.deepEqual(validateArtworkFile(file("logo.png", PNG), rules), { mimeType: "image/png", ok: true, });
  assert.deepEqual(validateArtworkFile(file("logo.jpg", JPEG), rules), { mimeType: "image/jpeg", ok: true, });
  assert.deepEqual(validateArtworkFile(file("logo.jpeg", JPEG), rules), { mimeType: "image/jpeg", ok: true, });
});

test("a PDF renamed to .eps is refused by its signature", () => {
  assert.deepEqual(validateArtworkFile(file("logo.eps", PDF), rules), { ok: false, reason: "signature", });
});
