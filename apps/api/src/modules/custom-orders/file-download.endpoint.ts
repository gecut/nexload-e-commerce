import { Buffer } from "node:buffer";

import {
  cms,
  createPrivateDownloadHandler,
  customerAssertionHeaders,
  type Session
} from "@/shared/lib";

/** The private artwork download path under the RPC prefix; the file id is the last segment. */
export const ARTWORK_DOWNLOAD_PATH = /^\/rpc\/custom-orders\/files\/([1-9]\d{0,14})$/u;

export type ArtworkDownloadDeps = {
  downloadFile(input: { customerId: Session["userId"]; fileId: number }, session: Session): Promise<{
    contentBase64: string
    filename: string
    mimeType: string
  }>
};

/** RFC 8187 `filename*` value: every byte outside the attribute characters is percent-encoded. */
function encodeFilename (filename: string): string {
  return encodeURIComponent(filename).replace(
    /['()*]/gu, (character) => `%${character.charCodeAt(0).toString(16)
      .toUpperCase()}`
  );
}

/** `GET /rpc/custom-orders/files/:fileId`: the customer's own artwork file, always as an attachment. */
export function createArtworkDownloadHandler (deps: ArtworkDownloadDeps): (request: Request, fileId: number) => Promise<Response> {
  return createPrivateDownloadHandler({
    notFoundMessage: "فایل پیدا نشد.",
    read: async (fileId, session) => {
      const file = await deps.downloadFile(
        { customerId: session.userId, fileId, }, session
      );

      return {
        bytes: Buffer.from(file.contentBase64, "base64"),
        contentDisposition: `attachment; filename*=UTF-8''${encodeFilename(file.filename)}`,
        contentType: file.mimeType,
      };
    },
  });
}

export const handleArtworkDownload = createArtworkDownloadHandler({
  downloadFile: (input, session) => cms.operations.customOrders.downloadFile(
    input, { headers: customerAssertionHeaders(session), }
  ),
});
