import { createProtectedWebHealthRoute } from "@/shared/lib/health-routes.server";

export const { GET, HEAD } = createProtectedWebHealthRoute("diagnostics");
