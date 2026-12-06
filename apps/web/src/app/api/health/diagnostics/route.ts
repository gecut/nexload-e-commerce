import { createProtectedWebHealthRoute } from "@/modules/health/server";

export const { GET, HEAD } = createProtectedWebHealthRoute("diagnostics");
