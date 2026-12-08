import assert from "node:assert/strict";
import test from "node:test";

import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";

import { SESSION_COOKIE } from "../../shared/lib/session-cookie.util";
import { signSession } from "../../shared/lib/session.util";
import { ARTWORK_DOWNLOAD_PATH, type ArtworkDownloadDeps, createArtworkDownloadHandler } from "./file-download.endpoint";

const PDF = "%PDF-1.4\n%artwork\n";
const cookie = `${SESSION_COOKIE}=${signSession({
  displayName: null,
  phone: "+989120000000",
  profileComplete: true,
  sessionVersion: 3,
  userId: 7,
})}`;

function setup (downloadFile: ArtworkDownloadDeps["downloadFile"]) {
  const calls: unknown[] = [];
  const handle = createArtworkDownloadHandler({
    downloadFile: async (input, session) => {
      calls.push({ input, userId: session.userId, });

      return downloadFile(input, session);
    },
  });

  return { calls, handle, };
}

function download (withSession = true): Request {
  return new Request(
    "https://api.test/rpc/custom-orders/files/11", { headers: withSession ? { cookie, } : {}, }
  );
}

function cmsError (code: string, status: number) {
  return new CMSOperationError({ code, defined: true, message: code, status, });
}

test("a download answers the bytes as a private attachment that the browser must not sniff", async () => {
  const { calls, handle, } = setup(async () => ({
    contentBase64: Buffer.from(PDF).toString("base64"),
    filename: "لوگو نهایی (1).pdf",
    mimeType: "application/pdf",
  }));
  const response = await handle(download(), 11);

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "application/pdf");
  assert.equal(
    response.headers.get("content-disposition"),
    "attachment; filename*=UTF-8''%D9%84%D9%88%DA%AF%D9%88%20%D9%86%D9%87%D8%A7%DB%8C%DB%8C%20%281%29.pdf",
  );
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(await response.text(), PDF);
  assert.deepEqual(calls, [{ input: { customerId: 7, fileId: 11, }, userId: 7, }]);
});

test("a download without a session answers 401 and calls no CMS operation", async () => {
  const { calls, handle, } = setup(async () => { throw new Error("not expected"); });
  const response = await handle(download(false), 11);

  assert.equal(response.status, 401);
  assert.deepEqual(calls, []);
});

test("a file the CMS does not find or does not let the customer read answers 404", async () => {
  for (const error of [cmsError("NOT_FOUND", 404), cmsError("FORBIDDEN", 403)]) {
    const { handle, } = setup(async () => { throw error; });
    const response = await handle(download(), 11);

    assert.equal(response.status, 404);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  }
});

test("a revoked session answers 401", async () => {
  const { handle, } = setup(async () => { throw cmsError("UNAUTHORIZED", 401); });

  assert.equal((await handle(download(), 11)).status, 401);
});

test("an unexpected CMS failure propagates to the request wrapper", async () => {
  const { handle, } = setup(async () => { throw new Error("CMS unavailable"); });

  await assert.rejects(handle(download(), 11), /CMS unavailable/u);
});

test("the download path takes a positive integer file id only", () => {
  assert.equal(ARTWORK_DOWNLOAD_PATH.exec("/rpc/custom-orders/files/11")?.[1], "11");
  assert.equal(ARTWORK_DOWNLOAD_PATH.exec("/rpc/custom-orders/files/0"), null);
  assert.equal(ARTWORK_DOWNLOAD_PATH.exec("/rpc/custom-orders/files/abc"), null);
  assert.equal(ARTWORK_DOWNLOAD_PATH.exec("/rpc/custom-orders/files/11/extra"), null);
});
