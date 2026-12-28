import { Buffer } from "node:buffer";

import {
  cms,
  createPrivateDownloadHandler,
  customerAssertionHeaders,
  type Session
} from "@/shared/lib";

import { photoMimeType } from "./_photo-content.util";

/** The private photo path under the RPC prefix; the photo id is the last segment. */
export const RETURN_PHOTO_PATH = /^\/rpc\/returns\/photos\/([1-9]\d{0,14})$/u;

export type ReturnPhotoDeps = {
  downloadPhoto(input: { customerId: Session["userId"]; photoId: number }, session: Session): Promise<{
    contentBase64: string
    mimeType: string
  }>
};

/**
 * `GET /rpc/returns/photos/:photoId`: a photo of the customer's own return request, shown inline. The browser renders
 * it on the API's own origin, so the type comes from the content, and content that is not a photo is never sent.
 */
export function createReturnPhotoHandler (deps: ReturnPhotoDeps): (request: Request, photoId: number) => Promise<Response> {
  return createPrivateDownloadHandler({
    notFoundMessage: "عکس پیدا نشد.",
    read: async (photoId, session) => {
      const photo = await deps.downloadPhoto(
        { customerId: session.userId, photoId, }, session
      );
      const bytes = Buffer.from(photo.contentBase64, "base64");
      const contentType = photoMimeType(bytes);

      if (!contentType) throw new Error("The stored return photo is not an image.");

      return { bytes, contentDisposition: "inline", contentType, };
    },
  });
}

export const handleReturnPhoto = createReturnPhotoHandler({
  downloadPhoto: (input, session) => cms.operations.returns.downloadPhoto(
    input, { headers: customerAssertionHeaders(session), }
  ),
});
