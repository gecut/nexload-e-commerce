import { createCmsHealthRoute } from "@/modules/health/route.endpoint";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const revalidate = 0;
export const fetchCache = "force-no-store";

const liveness = createCmsHealthRoute("liveness");
const readiness = createCmsHealthRoute("readiness");

function routeFor(request: Request) {
  const type = new URL(request.url).searchParams.get("type");

  if (!type || type === "liveness") return liveness;
  if (type === "readiness") return readiness;

  return null;
}

function invalidTypeResponse(head = false) {
  return new Response(
    head ? null : JSON.stringify({ message: "نوع بررسی سلامت نامعتبر است." }),
    {
      status: 400,
      headers: {
        "cache-control": "no-store, max-age=0",
        "content-type": "application/json; charset=utf-8",
      },
    },
  );
}

export function GET(request: Request) {
  return routeFor(request)?.GET(request) ?? invalidTypeResponse();
}

export function HEAD(request: Request) {
  return routeFor(request)?.HEAD(request) ?? invalidTypeResponse(true);
}
