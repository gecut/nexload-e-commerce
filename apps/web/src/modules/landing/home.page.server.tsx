import { getLandingData, getSiteChrome } from "@/modules/content/server";

import { LandingView } from "./_view.comp";

export async function LandingPage() {
  const [landing, { contactChannels }] = await Promise.all([getLandingData(), getSiteChrome()]);

  return <LandingView contactChannels={contactChannels} landing={landing} />;
}
