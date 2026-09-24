import assert from "node:assert/strict";
import test from "node:test";

import { Media, protectMediaBytes } from "./media.collection";

function update(data: Record<string, unknown>, file?: unknown, uploadEdits?: unknown) {
  return protectMediaBytes({
    args: { data, id: 1 },
    operation: "updateByID",
    req: {
      file,
      payload: { findByID: async () => ({ alt: "old", crop: null, filename: "original.webp", focalX: 50, sizes: {} }) },
      query: { uploadEdits },
    },
  } as never) as Promise<void>;
}

test("metadata edits and unchanged file fields remain available", async () => {
  await assert.doesNotReject(update({ alt: "کلاه جدید", caption: "توضیح", filename: "original.webp" }));
  await assert.doesNotReject(update({ alt: "کلاه جدید" }, undefined, { focalPoint: { x: 50, y: undefined } }));
});

test("file, image edits and generated metadata cannot change in place", async () => {
  await assert.rejects(update({ alt: "کلاه" }, { data: Buffer.from("replacement") }));
  await assert.rejects(update({ crop: { x: 1 } }));
  await assert.rejects(update({ focalX: 30 }));
  await assert.rejects(update({ sizes: { changed: true } }));
  await assert.rejects(update({}, undefined, { crop: { x: 1 } }));
  await assert.rejects(update({}, undefined, { focalPoint: { x: 30, y: undefined } }));
});

test("media records cannot be deleted, even with access override", async () => {
  assert.equal(Media.access?.delete?.({} as never), false);
  await assert.rejects(protectMediaBytes({ args: {}, operation: "deleteByID", req: {} } as never) as Promise<void>);
  assert.equal(Media.upload && typeof Media.upload === "object" && Media.upload.crop, false);
});
