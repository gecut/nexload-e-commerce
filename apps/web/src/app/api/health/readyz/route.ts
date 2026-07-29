import { createWebHealthRoute } from "@/shared/lib/health-routes.server";

export const { GET, HEAD } = createWebHealthRoute("readiness");
