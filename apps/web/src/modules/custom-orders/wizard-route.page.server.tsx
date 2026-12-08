import type { Metadata } from "next";

import { Suspense } from "react";

import { getSiteChrome } from "@/modules/content/server";
import { EmptyState, LinkButton, PageHeader } from "@/shared/ui";

import { CustomOrderWizardSkeleton } from "./_wizard.skeleton";
import { loadCustomOrderCatalog } from "./catalog.service.server";
import { CustomOrderWizard } from "./wizard.page.client";

// Filled in Task 19 (indexable metadata, canonical, JSON-LD).
export const customOrderRouteMetadata: Metadata = {
  title: "سفارش اختصاصی کلاه",
};

async function CatalogWizard() {
  const [catalog, { legalLinks }] = await Promise.all([loadCustomOrderCatalog(), getSiteChrome()]);

  if (catalog === null) {
    return (
      <EmptyState
        action={<LinkButton href="/custom-order">تلاش دوباره</LinkButton>}
        description="اطلاعات سفارش اختصاصی بارگذاری نشد. چند لحظه بعد دوباره تلاش کنید."
        title="سفارش اختصاصی فعلاً در دسترس نیست"
      />
    );
  }

  if (catalog.models.length === 0) {
    return (
      <EmptyState
        action={<LinkButton href="/contact">تماس با ما</LinkButton>}
        title="سفارش اختصاصی فعلاً در دسترس نیست"
      />
    );
  }

  return <CustomOrderWizard catalog={catalog} legalLinks={legalLinks} />;
}

/** `/custom-order`: the wizard that prices and places a custom hat order. */
export function CustomOrderRoutePage() {
  return (
    <div className="pb-section pt-header-clear">
      <div className="site-container">
        <PageHeader
          className="mb-8"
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
