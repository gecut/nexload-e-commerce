import { createProtectedCmsHealthRoute } from "@/health/health-routes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export const { GET, HEAD } = createProtectedCmsHealthRoute("diagnostics");
