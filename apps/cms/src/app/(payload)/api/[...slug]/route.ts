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
import { instrumentPayloadRoute } from "@/shared/lib";

export const GET = instrumentPayloadRoute(REST_GET(config));
export const POST = instrumentPayloadRoute(REST_POST(config));
export const DELETE = instrumentPayloadRoute(REST_DELETE(config));
export const PATCH = instrumentPayloadRoute(REST_PATCH(config));

export const PUT = instrumentPayloadRoute(REST_PUT(config));
export const OPTIONS = instrumentPayloadRoute(REST_OPTIONS(config));
