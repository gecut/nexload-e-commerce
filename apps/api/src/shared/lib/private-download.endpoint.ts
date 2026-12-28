import type { Buffer } from "node:buffer";

import { match } from "ts-pattern";

import { isDefinedError } from "@nexload-sdk/payload-operations/errors";

import { readSessionToken } from "./session-cookie.util";
import { type Session, verifySession } from "./session.util";

const SIGN_IN_MESSAGE = "ابتدا وارد حساب کاربری شوید.";
const PRIVATE_HEADERS = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", };

function plainResponse (
  status: 401 | 404, body: string
): Response {
  return new Response(
    body, { headers: { ...PRIVATE_HEADERS, "Content-Type": "text/plain; charset=utf-8", }, status, }
  );
}

/**
 * A raw route that sends a customer's own file. `read` asks the CMS, which checks that the file belongs to the
 * session's customer; a file of another customer answers 404 like a missing one.
 */
export function createPrivateDownloadHandler (options: {
  notFoundMessage: string
  read(fileId: number, session: Session): Promise<{ bytes: Buffer; contentDisposition: string; contentType: string }>
}): (request: Request, fileId: number) => Promise<Response> {
  return async (request, fileId) => {
    const found = readSessionToken(request.headers.get("cookie"));
    const session = found ? verifySession(found.token) : null;

    if (!session) return plainResponse(401, SIGN_IN_MESSAGE);

    try {
      const file = await options.read(fileId, session);

      return new Response(
        new Uint8Array(file.bytes), {
          headers: {
            ...PRIVATE_HEADERS,
            "Content-Disposition": file.contentDisposition,
            "Content-Type": file.contentType,
          },
          status: 200,
        }
      );
    } catch (error) {
      // Other CMS failures propagate; the request wrapper logs them once and answers 500.
      if (!isDefinedError(error)) throw error;

      // The CMS code is an open string: only the session and ownership answers are mapped.
      return match(error.code)
        .with("UNAUTHORIZED", () => plainResponse(401, SIGN_IN_MESSAGE))
        .with("FORBIDDEN", "NOT_FOUND", () => plainResponse(404, options.notFoundMessage))
        .otherwise(() => { throw error; });
    }
  };
}
