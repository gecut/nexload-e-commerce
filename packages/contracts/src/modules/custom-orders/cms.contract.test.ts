import assert from "node:assert/strict";
import test from "node:test";

import { z } from "zod";

import { cmsOperations } from "../cms/cms.contract";
import { customOrdersCmsContract } from "./cms.contract";

const PDF_BASE64 = Buffer.from("%PDF-1.4\n%fixture artwork\n").toString("base64");

const createInput = {
  addressId: 1,
  colors: [{ code: "black", sizes: [{ quantity: 12, sizeId: 1, }], }],
  customerId: 9,
  expectedDepositAmount: 1_500_000,
  expectedOrderTotal: 5_000_000,
  fabricId: 2,
  files: [{ contentBase64: PDF_BASE64, filename: "logo.pdf", placementCode: "front", }],
  idempotencyKey: "11111111-1111-4111-8111-111111111111",
  modelId: 3,
  placements: [{ code: "front", methodId: 4, }],
  shippingMethodId: 5,
};

test("the CMS contract registers the custom-order operations", () => {
  assert.equal(cmsOperations.customOrders, customOrdersCmsContract);
});

test("the CMS create input carries the artwork files and round-trips their bytes", () => {
  const parsed = customOrdersCmsContract.create.input.parse(createInput);

  assert.deepEqual(parsed.files, createInput.files);
  assert.equal(
    Buffer.from(parsed.files[0]?.contentBase64 ?? "", "base64").toString(),
    "%PDF-1.4\n%fixture artwork\n",
  );
});

test("the CMS create input accepts no files for plain hats and refuses content that is not base64", () => {
  assert.equal(customOrdersCmsContract.create.input.safeParse({ ...createInput, files: [], placements: [], }).success, true);
  assert.equal(
    customOrdersCmsContract.create.input.safeParse({
      ...createInput,
      files: [{ contentBase64: "not base64!", filename: "logo.pdf", placementCode: "front", }],
    }).success,
    false,
  );
});

test("replaceFile takes one artwork file of the same shape", () => {
  const input = {
    customOrderId: 7,
    file: { contentBase64: PDF_BASE64, filename: "logo-v2.pdf", placementCode: "front", },
    fileId: 11,
    reason: "فایل قبلی قابل چاپ نبود",
  };

  assert.deepEqual(customOrdersCmsContract.replaceFile.input.parse(input), input);
});

test("downloadFile answers the bytes base64-encoded", async () => {
  const output = { contentBase64: PDF_BASE64, filename: "a.pdf", mimeType: "application/pdf", };

  assert.deepEqual(await z.encodeAsync(customOrdersCmsContract.downloadFile.output, output), output);
});
