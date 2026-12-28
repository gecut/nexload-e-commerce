import assert from "node:assert/strict";
import test from "node:test";

import { photoMimeType } from "./_photo-content.util";

const text = (value: string) => new TextEncoder().encode(value);

test("the first bytes of a JPEG, a PNG and a WebP name their type", () => {
  assert.equal(photoMimeType(Uint8Array.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00])), "image/jpeg");
  assert.equal(photoMimeType(Uint8Array.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00])), "image/png");
  assert.equal(photoMimeType(text("RIFF\u0024\u0000\u0000\u0000WEBPVP8 ")), "image/webp");
});

test("every other content is refused, also one that only starts like a photo", () => {
  const contents: [string, Uint8Array][] = [
    ["empty", new Uint8Array()],
    ["program", Uint8Array.from([0x4D, 0x5A, 0x90, 0x00])],
    ["GIF", text("GIF89a")],
    ["PDF", text("%PDF-1.7")],
    ["SVG", text("<svg xmlns=\"http://www.w3.org/2000/svg\"/>")],
    ["HEIC", text("\u0000\u0000\u0000\u0018ftypheic")],
    ["WAV, a RIFF file too", text("RIFF\u0024\u0000\u0000\u0000WAVEfmt ")],
    ["cut JPEG", Uint8Array.from([0xFF, 0xD8])],
    ["cut PNG", Uint8Array.from([0x89, 0x50, 0x4E, 0x47])],
    ["cut WebP", text("RIFF\u0024\u0000\u0000\u0000WEB")]
  ];

  for (const [name, bytes] of contents) assert.equal(photoMimeType(bytes), null, name);
});
