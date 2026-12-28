import { getLandingData } from "@/modules/content/server";

import { LandingView } from "./_view.comp";

export async function LandingPage() {
  return <LandingView landing={await getLandingData()} />;
}
