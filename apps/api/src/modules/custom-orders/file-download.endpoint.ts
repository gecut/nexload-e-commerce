import { Buffer } from "node:buffer";

import { match } from "ts-pattern";

import {
  cms,
  customerAssertionHeaders,
  readSessionToken,
  type Session,
  verifySession
} from "@/shared/lib";
import { isDefinedError } from "@nexload-sdk/payload-operations/errors";

/** The private artwork download path under the RPC prefix; the file id is the last segment. */
export const ARTWORK_DOWNLOAD_PATH = /^\/rpc\/custom-orders\/files\/([1-9]\d{0,14})$/u;

export type ArtworkDownloadDeps = {
  downloadFile(input: { customerId: Session["userId"]; fileId: number }, session: Session): Promise<{
    contentBase64: string
    filename: string
    mimeType: string
  }>
};

const SIGN_IN_MESSAGE = "ابتدا وارد حساب کاربری شوید.";

function plainResponse (
  status: 401 | 404, body: string
): Response {
  return new Response(
    body, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": "text/plain; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
      },
      status,
    }
  );
}

/** RFC 8187 `filename*` value: every byte outside the attribute characters is percent-encoded. */
function encodeFilename (filename: string): string {
  return encodeURIComponent(filename).replace(
    /['()*]/gu, (character) => `%${character.charCodeAt(0).toString(16)
      .toUpperCase()}`
  );
}

/**
 * `GET /rpc/custom-orders/files/:fileId`: the customer's own artwork file, always as an attachment. The CMS checks
 * that the file belongs to the session's customer; a file of another customer answers 404 like a missing one.
 */
export function createArtworkDownloadHandler (deps: ArtworkDownloadDeps): (request: Request, fileId: number) => Promise<Response> {
  return async (request, fileId) => {
    const found = readSessionToken(request.headers.get("cookie"));
    const session = found ? verifySession(found.token) : null;

    if (!session) return plainResponse(401, SIGN_IN_MESSAGE);

    let file: Awaited<ReturnType<ArtworkDownloadDeps["downloadFile"]>>;

    try {
      file = await deps.downloadFile(
        { customerId: session.userId, fileId, }, session
      );
    } catch (error) {
      // Other CMS failures propagate; the request wrapper logs them once and answers 500.
      if (!isDefinedError(error)) throw error;

      // The CMS code is an open string: only the session and ownership answers are mapped.
      return match(error.code)
        .with("UNAUTHORIZED", () => plainResponse(401, SIGN_IN_MESSAGE))
        .with("FORBIDDEN", "NOT_FOUND", () => plainResponse(404, "فایل پیدا نشد."))
        .otherwise(() => { throw error; });
    }

    return new Response(
      new Uint8Array(Buffer.from(file.contentBase64, "base64")), {
        headers: {
          "Cache-Control": "private, no-store",
          "Content-Disposition": `attachment; filename*=UTF-8''${encodeFilename(file.filename)}`,
          "Content-Type": file.mimeType,
          "X-Content-Type-Options": "nosniff",
        },
        status: 200,
      }
    );
  };
}

export const handleArtworkDownload = createArtworkDownloadHandler({
  downloadFile: (input, session) => cms.operations.customOrders.downloadFile(
    input, { headers: customerAssertionHeaders(session), }
  ),
});
