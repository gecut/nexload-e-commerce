import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import assert from "node:assert/strict";
import test from "node:test";

import { previewFileIds } from "./_file-preview.util";

type StaffFile = CustomOrderStaffView["files"][number];

function file(id: number, mimeType: string, active = true): StaffFile {
  return {
    active,
    filename: `art-${id}`,
    id,
    mimeType,
    placementCode: `p-${id}`,
    replacedAt: null,
    replacementReason: null,
    uploadedBy: { id: "1", name: "مشتری", type: "customer" },
  };
}

test("previewFileIds selects active PNG and JPEG files only", () => {
  const ids = previewFileIds([
    file(1, "image/png"),
    file(2, "image/jpeg"),
    file(3, "application/pdf"),
    file(4, "application/postscript"),
    file(5, "image/svg+xml"),
    file(6, "image/png", false),
  ]);

  assert.deepEqual(ids, ["1", "2"]);
});
