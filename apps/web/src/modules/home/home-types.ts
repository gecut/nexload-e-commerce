import type { getLandingData } from "@/modules/content/server";

export type HomeLandingData = Awaited<ReturnType<typeof getLandingData>>;
