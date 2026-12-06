import { createWebHealthRoute } from "@/modules/health/server";

export const { GET, HEAD } = createWebHealthRoute("readiness");
