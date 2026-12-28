import type { GlobalConfig } from "payload";

import { homePageEntity } from "@repo/schema/content/home-page";

import { globalTags, revalidator } from "@/modules/integration";
import { publishedOrStaff, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { withHomePageRules } from "./_home-page-rules.service";
import { homePreviewUrl } from "./_home-preview-url.service";

const fields = withHomePageRules(payloadFields(homePageEntity).all());

// The list of sections is closed, so it has no button to add or remove a row.
for (const field of fields) {
  if ("name" in field && field.name === "sections" && field.type === "array") {
    field.admin = {
      ...field.admin,
      components: { ...field.admin?.components, Field: "@/admin/home-page/section-list.comp.client#SectionList" },
    };
  }
}

/**
 * The read rule is a query and not `true`, because Payload also applies it to the versions: a visitor who asks for the
 * draft gets the published page.
 */
export const HomePageGlobal: GlobalConfig = {
  slug: "home-page",
  label: "صفحه اصلی",
  access: {
    read: publishedOrStaff("_status", "published", "content:read"),
    readVersions: staffOnly,
    update: staffOnly,
  },
  admin: {
    components: {
      views: { edit: { livePreview: { Component: "@/admin/home-page/preview-window.comp.client#PreviewWindow" } } },
    },
    description: "ترتیب، شکل و نمایش بخش‌های صفحه اصلی و تصویر بنر را این‌جا عوض کنید. دکمه چشم، پیش‌نمایش را کنار فرم باز "
      + "می‌کند. مشتری تغییرها را بعد از «انتشار» می‌بیند.",
    livePreview: {
      breakpoints: [
        { height: 844, label: "گوشی", name: "phone", width: 390 },
        { height: 800, label: "رایانه", name: "desktop", width: 1280 },
      ],
      url: homePreviewUrl,
    },
  },
  fields,
  hooks: revalidator.globalHooks("home-page", {
    tags: () => globalTags("home-page",),
  },),
  versions: {
    // A draft follows the rules too. Without this Payload saves a wrong one, or hides the sentence below the field.
    drafts: { autosave: true, validate: true, },
    max: 50,
  },
};
