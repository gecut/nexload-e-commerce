import "@payloadcms/next/css";
import {
  REST_DELETE,
  REST_GET,
  REST_OPTIONS,
  REST_PATCH,
  REST_POST,
  REST_PUT,
} from "@payloadcms/next/routes";

import config from "@/payload.config";
import { withCmsRequestLogging } from "@/shared/lib/logging.service";

type RouteArgs = { params: Promise<{ slug?: string[] }> };
type RouteHandler = (request: Request, args: RouteArgs) => Promise<Response>;

function instrumentRoute (handler: RouteHandler): RouteHandler {
  return (request, args) => withCmsRequestLogging(
    request,
    () => handler(request, args),
  );
}

export const GET = instrumentRoute(REST_GET(config));
export const POST = instrumentRoute(REST_POST(config));
export const DELETE = instrumentRoute(REST_DELETE(config));
export const PATCH = instrumentRoute(REST_PATCH(config));

export const PUT = instrumentRoute(REST_PUT(config));
export const OPTIONS = instrumentRoute(REST_OPTIONS(config));
