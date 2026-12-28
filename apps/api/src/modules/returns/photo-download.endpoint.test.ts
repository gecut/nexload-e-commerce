import assert from "node:assert/strict";
import test from "node:test";

import { cmsError, cookieFor } from "../../../test/rpc-harness";
import { createReturnPhotoHandler, RETURN_PHOTO_PATH, type ReturnPhotoDeps } from "./photo-download.endpoint";

const WEBP = Buffer.from("RIFF\u0024\u0000\u0000\u0000WEBPVP8 ", "latin1");
const photo = { contentBase64: WEBP.toString("base64"), mimeType: "image/webp", };

function setup (downloadPhoto: ReturnPhotoDeps["downloadPhoto"]) {
  const calls: unknown[] = [];
  const handle = createReturnPhotoHandler({
    downloadPhoto: async (input, session) => {
      calls.push({ input, userId: session.userId, });

      return downloadPhoto(input, session);
    },
  });

  return { calls, handle, };
}

function download (cookie: string | null = cookieFor(7)): Request {
  return new Request("https://api.test/rpc/returns/photos/21", { headers: cookie ? { cookie, } : {}, });
}

test("the photo of the customer is shown inline, is not stored and must not be sniffed", async () => {
  const { calls, handle, } = setup(async () => photo);
  const response = await handle(download(), 21);

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/webp");
  assert.equal(response.headers.get("content-disposition"), "inline");
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), WEBP);
  assert.deepEqual(calls, [{ input: { customerId: 7, photoId: 21, }, userId: 7, }]);
});

test("a photo without a valid session answers 401 and calls no CMS operation", async () => {
  const { calls, handle, } = setup(async () => photo);

  assert.equal((await handle(download(null), 21)).status, 401);
  assert.equal((await handle(download("nexload_sid=forged"), 21)).status, 401);
  assert.deepEqual(calls, []);
});

test("a missing photo and the photo of another customer give the same 404", async () => {
  const answers = [];

  for (const error of [cmsError("NOT_FOUND", 404), cmsError("FORBIDDEN", 403)]) {
    const { handle, } = setup(async () => { throw error; });
    const response = await handle(download(), 21);

    answers.push({ body: await response.text(), headers: Object.fromEntries(response.headers), status: response.status, });
  }

  assert.equal(answers[0]?.status, 404);
  assert.deepEqual(answers[0], answers[1]);
});

test("a revoked session answers 401", async () => {
  const { handle, } = setup(async () => { throw cmsError("UNAUTHORIZED", 401); });

  assert.equal((await handle(download(), 21)).status, 401);
});

test("content that is not a photo is never sent, whatever type the CMS names", async () => {
  const page = Buffer.from("<html><script>alert(1)</script></html>").toString("base64");
  const { handle, } = setup(async () => ({ contentBase64: page, mimeType: "image/webp", }));

  await assert.rejects(handle(download(), 21), /return photo/u);
});

test("the type of the answer comes from the content, not from the name the CMS gives it", async () => {
  const { handle, } = setup(async () => ({ ...photo, mimeType: "text/html", }));

  assert.equal((await handle(download(), 21)).headers.get("content-type"), "image/webp");
});

test("an unexpected CMS failure propagates to the request wrapper", async () => {
  const { handle, } = setup(async () => { throw new Error("CMS unavailable"); });

  await assert.rejects(handle(download(), 21), /CMS unavailable/u);
});

test("the photo path takes a positive integer id only", () => {
  assert.equal(RETURN_PHOTO_PATH.exec("/rpc/returns/photos/21")?.[1], "21");
  for (const path of ["/rpc/returns/photos/0", "/rpc/returns/photos/abc", "/rpc/returns/photos/21/extra", "/rpc/returns/photos/"]) {
    assert.equal(RETURN_PHOTO_PATH.exec(path), null, path);
  }
});
