import type { Viewport } from "next";

import { Suspense } from "react";

import { getSiteChrome } from "@/modules/content/server";
import { contentPageSeo, getSeoSite } from "@/shared/lib/server";
import { EmptyState, LinkButton, PageHeader } from "@/shared/ui";

import { CustomOrderAppBar } from "./_app-bar.comp";
import { CustomOrderWizardSkeleton } from "./_wizard.skeleton";
import { loadCustomOrderCatalog } from "./catalog.service.server";
import { CustomOrderWizard } from "./wizard.page.client";

/**
 * `interactiveWidget` asks the browser to shrink the page above the keyboard, so the fixed shell keeps
 * its price bar in view; Android Chrome honours it, iOS Safari ignores it. `themeColor` is white from the
 * first paint: the shell hides the navy banner the site's colour follows, so the phone's status bar
 * matches the app bar before hydration.
 */
export const customOrderViewport: Viewport = { interactiveWidget: "resizes-content", themeColor: "#ffffff" };

/** Indexable metadata of the custom-order wizard: Persian title and description, canonical `/custom-order`. */
export async function generateCustomOrderRouteMetadata() {
  return contentPageSeo({
    id: "custom-order",
    path: "/custom-order",
    title: "سفارش اختصاصی کلاه با طرح شما",
    seoDescription: "مدل، پارچه و رنگ را انتخاب کنید و قیمت را همان لحظه ببینید.",
  }, await getSeoSite());
}

async function CatalogWizard() {
  const [catalog, { legalLinks }] = await Promise.all([loadCustomOrderCatalog(), getSiteChrome()]);

  if (catalog === null) {
    return (
      <div className="max-lg:site-container max-lg:pt-6">
        <EmptyState
          action={<LinkButton href="/custom-order">تلاش دوباره</LinkButton>}
          description="اطلاعات سفارش اختصاصی بارگذاری نشد. چند لحظه بعد دوباره تلاش کنید."
          title="سفارش اختصاصی فعلاً در دسترس نیست"
        />
      </div>
    );
  }

  if (catalog.models.length === 0) {
    return (
      <div className="max-lg:site-container max-lg:pt-6">
        <EmptyState
          action={<LinkButton href="/contact">تماس با ما</LinkButton>}
          title="سفارش اختصاصی فعلاً در دسترس نیست"
        />
      </div>
    );
  }

  return <CustomOrderWizard catalog={catalog} legalLinks={legalLinks} />;
}

/**
 * `/custom-order`: the wizard that prices and places a custom hat order. Below lg it is a full-screen
 * app shell (`data-app-shell`): the app bar on top, then a content slot the wizard fills, so the
 * skeleton, the empty states and the wizard share one frame from first paint. From lg it is the
 * ordinary page with its header and grid.
 */
export function CustomOrderRoutePage() {
  return (
    <div className="bg-background flex flex-col max-lg:fixed max-lg:inset-0 lg:pb-section lg:pt-header-clear" data-app-shell="">
      <CustomOrderAppBar />
      <div className="lg:site-container flex min-h-0 flex-1 flex-col">
        <PageHeader
          className="mb-8 hidden lg:block"
          description="مدل، پارچه و تعداد را انتخاب کنید تا قیمت را همین حالا ببینید."
          title="سفارش اختصاصی کلاه"
        />
        <Suspense fallback={<CustomOrderWizardSkeleton />}>
          <CatalogWizard />
        </Suspense>
      </div>
    </div>
  );
}
