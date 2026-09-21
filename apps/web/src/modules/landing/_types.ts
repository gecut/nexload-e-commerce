import type { getLandingData } from "@/modules/content/server";

export type LandingData = Awaited<ReturnType<typeof getLandingData>>;
