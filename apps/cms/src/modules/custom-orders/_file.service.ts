import type { customOrderFileExtensions } from "@repo/schema/custom-orders/settings";
import type { PayloadRequest } from "payload";

import { randomUUID } from "node:crypto";
import { readFile, rm } from "node:fs/promises";
import path from "node:path";

import { match } from "ts-pattern";

import { writeCmsError } from "@/shared/lib";

import type { CustomOrderFile } from "../../generated/payload-types";

export type ArtworkExtension = (typeof customOrderFileExtensions)[number];

/** One artwork file the customer sent for one placement, as `apps/api` forwards it after its own checks. */
export type ArtworkUpload = {
  data: Uint8Array
  filename: string
  placementCode: string
};

export type ArtworkRules = {
  allowedFileExtensions: readonly ArtworkExtension[]
  maxFileSizeMb: number
};

/** The files one create wrote to the private upload directory; deleted again when its transaction rolls back. */
export type StagedFiles = {
  directory: string
  names: string[]
};

const BYTES_PER_MB = 1_024 * 1_024;

function mimeTypeOf(extension: ArtworkExtension): string {
  return match(extension)
    .with("ai", "eps", () => "application/postscript")
    .with("jpeg", () => "image/jpeg")
    .with("pdf", () => "application/pdf")
    .with("png", () => "image/png")
    .with("svg", () => "image/svg+xml")
    .exhaustive();
}

/**
 * The settings extension of an accepted file; `jpg` reads as `jpeg`. Null when the settings do not allow its
 * extension, or when it is empty or larger than the settings allow.
 */
export function artworkExtension(upload: ArtworkUpload, rules: ArtworkRules): ArtworkExtension | null {
  const raw = path.extname(upload.filename).slice(1)
    .toLowerCase();
  const extension = raw === "jpg" ? "jpeg" : raw;
  const allowed = rules.allowedFileExtensions.find((candidate) => candidate === extension);

  if (!allowed) return null;
  if (upload.data.byteLength === 0 || upload.data.byteLength > rules.maxFileSizeMb * BYTES_PER_MB) return null;

  return allowed;
}

/** An empty record of staged files for the private directory of `custom-order-files`. */
export function stagedFiles(req: PayloadRequest): StagedFiles {
  const { staticDir, } = req.payload.collections["custom-order-files"].config.upload;

  if (!staticDir) throw new Error("CUSTOM_ORDER_FILE_STORAGE_UNAVAILABLE");

  return { directory: staticDir, names: [], };
}

/**
 * Writes one artwork file through the Local API in the caller's transaction. The stored name is generated,
 * never the customer's, and is recorded before the write so a rollback can delete it.
 */
export function stageArtworkFile(
  req: PayloadRequest,
  staged: StagedFiles,
  input: {
    customOrderId: number
    extension: ArtworkExtension
    upload: ArtworkUpload
    uploadedBy: { id: string; name: string; type: "customer" | "staff" }
  },
): Promise<CustomOrderFile> {
  const name = `${randomUUID()}.${input.extension}`;

  staged.names.push(name);

  return req.payload.create({
    collection: "custom-order-files",
    data: {
      active: true,
      customOrder: input.customOrderId,
      placementCode: input.upload.placementCode,
      uploadedBy: { actorId: input.uploadedBy.id, name: input.uploadedBy.name, type: input.uploadedBy.type, },
    },
    file: {
      data: Buffer.from(input.upload.data),
      mimetype: mimeTypeOf(input.extension),
      name,
      size: input.upload.data.byteLength,
    },
    overrideAccess: false,
    req,
    user: req.user,
  });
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
      event: "custom-order.file.cleanup.failed",
      failed: failed.length,
      staged: staged.names.length,
    },
    failed[0]?.reason,
    "Custom-order artwork files of a rolled-back create were not all deleted",
  );
}

/** The stored bytes of one artwork file. The stored name is generated on write, so only its base name is used. */
export async function readArtworkFile(req: PayloadRequest, file: CustomOrderFile): Promise<Uint8Array> {
  if (!file.filename) throw new Error("CUSTOM_ORDER_FILE_MISSING");

  return readFile(path.join(stagedFiles(req).directory, path.basename(file.filename)));
}
