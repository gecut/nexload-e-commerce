import type { Metadata } from "next";

import { Suspense } from "react";
import { match } from "ts-pattern";

import { getLandingPreview, getSiteChrome, type LandingPreview } from "@/modules/content/server";

import { PreviewBridge } from "./_preview-bridge.comp.client";
import { PreviewNotice } from "./_preview-notice.comp";
import { previewTokenFromSearch } from "./_preview-token.util";
import { LandingView } from "./_view.comp";

export const homePreviewMetadata: Metadata = {
  referrer: "no-referrer",
  robots: { follow: false, index: false },
  title: "پیش‌نمایش صفحه اصلی",
};

export type HomePreviewPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function readPreview({ searchParams }: HomePreviewPageProps): Promise<LandingPreview> {
  const token = previewTokenFromSearch(await searchParams);

  return token === null ? { state: "denied" } : getLandingPreview(token);
}

/** The draft, or why there is none. It never falls back to the default page: staff would take that for their draft. */
async function HomePreview(props: HomePreviewPageProps) {
  const [preview, { contactChannels }] = await Promise.all([readPreview(props), getSiteChrome()]);

  return match(preview)
    .with({ state: "ready" }, ({ landing }) => <LandingView contactChannels={contactChannels} landing={landing} />)
    .with({ state: "denied" }, () => (
      <PreviewNotice
        description="در پنل، صفحه اصلی را دوباره باز کنید تا پیش‌نمایش تازه شود."
        title="زمان این پیش‌نمایش تمام شده است"
      />
    ))
    .with({ state: "unavailable" }, () => (
      <PreviewNotice
        description="چند لحظه صبر کنید و دوباره باز کنید."
        title="پیش‌نمایش الان آماده نیست"
      />
    ))
    .exhaustive();
}

/** The home page as staff last saved it, inside the preview window of the panel. */
export function HomePreviewPage(props: HomePreviewPageProps) {
  return (
    <>
      <PreviewBridge />
      <Suspense
        fallback={
          <PreviewNotice
            description="آخرین تغییرهای صفحه اصلی خوانده می‌شود."
            isLoading
            title="پیش‌نمایش آماده می‌شود"
          />
        }
      >
        <HomePreview {...props} />
      </Suspense>
    </>
  );
}
