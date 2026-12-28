import type { PayloadRequest } from "payload";

import { randomUUID } from "node:crypto";

import { orderReturnBounds } from "@repo/schema/returns/labels";
import { FileUploadError, ValidationError } from "payload";
import sharp from "sharp";

import { readPrivateFile, type StagedFiles } from "@/shared/lib";

import type { ReturnPhoto } from "../../generated/payload-types";

import { PHOTO_PIXEL_LIMIT } from "./photo.collection";

/** What the customer sent is no photo: empty, too large, of another type, or broken. */
export class UnreadablePhotoError extends Error {
  constructor() {
    super("RETURN_PHOTO_UNREADABLE");
    this.name = "UnreadablePhotoError";
  }
}

/** The bytes of one sent photo. The API checks the size too, but this service does not rely on it. */
export function decodePhoto(contentBase64: string): Buffer {
  const data = Buffer.from(contentBase64, "base64");

  if (data.byteLength === 0 || data.byteLength > orderReturnBounds.photoBytes) throw new UnreadablePhotoError();

  return data;
}

async function isReadableImage(data: Buffer): Promise<boolean> {
  try {
    await sharp(data, { limitInputPixels: PHOTO_PIXEL_LIMIT, }).stats();

    return true;
  } catch {
    // The answer is the result: the caller turns it into the error of the request.
    return false;
  }
}

/**
 * Stores one photo of a request in the caller's transaction. The collection writes a new WebP image of it, turned as
 * the camera noted and without the notes. The stored name is generated and recorded before the write, so that a
 * rollback can delete the file.
 */
export async function stageReturnPhoto(
  req: PayloadRequest,
  staged: StagedFiles,
  { data, returnId }: { data: Buffer; returnId: number },
): Promise<void> {
  const name = `${randomUUID()}.webp`;

  staged.names.push(name);

  try {
    // Deliberate overrideAccess exception: nobody may write photos; the operation checked the customer and the order.
    await req.payload.create({
      collection: "return-photos",
      data: { orderReturn: returnId, },
      // Payload finds the real type in the bytes and refuses one that the collection does not take.
      file: { data, mimetype: "image/webp", name, size: data.byteLength, },
      overrideAccess: true,
      req,
    });
  } catch (error) {
    if (error instanceof ValidationError) throw new UnreadablePhotoError();
    // Payload reports a broken image and a directory it cannot write to with this one error.
    if (error instanceof FileUploadError && !await isReadableImage(data)) throw new UnreadablePhotoError();
    throw error;
  }
}

/** The stored photo as the operations hand it out. */
export async function photoContent(req: PayloadRequest, photo: ReturnPhoto): Promise<{ contentBase64: string; mimeType: string }> {
  const bytes = await readPrivateFile(req, "return-photos", photo);

  return { contentBase64: Buffer.from(bytes).toString("base64"), mimeType: photo.mimeType ?? "image/webp", };
}
