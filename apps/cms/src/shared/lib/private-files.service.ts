import type { PayloadRequest } from "payload";

import { readFile, rm } from "node:fs/promises";
import path from "node:path";

import { writeCmsError } from "./logging.service";

/** The upload collections whose files only an operation hands out. */
export type PrivateFileCollection = "custom-order-files" | "return-photos";

/** The files one create wrote to a private upload directory; deleted again when its transaction rolls back. */
export type StagedFiles = {
  collection: PrivateFileCollection
  directory: string
  names: string[]
};

/** An empty record of staged files for the private directory of the collection. */
export function stagedFiles(req: PayloadRequest, collection: PrivateFileCollection): StagedFiles {
  const { staticDir, } = req.payload.collections[collection].config.upload;

  if (!staticDir) throw new Error("PRIVATE_FILE_STORAGE_UNAVAILABLE");

  return { collection, directory: staticDir, names: [], };
}

/** Deletes every staged file after a rollback; a missing file is fine, a failed delete is logged once and kept. */
export async function cleanupStagedFiles(staged: StagedFiles): Promise<void> {
  if (staged.names.length === 0) return;
  const startedAt = Date.now();
  const results = await Promise.allSettled(
    staged.names.map((name) => rm(path.join(staged.directory, name), { force: true, })),
  );
  const failed = results.filter((result) => result.status === "rejected");

  if (failed.length === 0) return;
  writeCmsError(
    {
      durationMs: Math.max(0, Date.now() - startedAt),
      event: "upload.private-file.cleanup_failed",
      failed: failed.length,
      source: staged.collection,
    },
    failed[0]?.reason,
    "Private files of a rolled-back create were not all deleted",
  );
}

/** The bytes of a stored private file. The stored name is generated on write, so only its base name is used. */
export async function readPrivateFile(
  req: PayloadRequest,
  collection: PrivateFileCollection,
  file: { filename?: string | null },
): Promise<Uint8Array> {
  if (!file.filename) throw new Error("PRIVATE_FILE_MISSING");

  return readFile(path.join(stagedFiles(req, collection).directory, path.basename(file.filename)));
}
