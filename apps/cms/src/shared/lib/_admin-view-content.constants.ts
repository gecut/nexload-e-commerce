import { type LegalPageKey, legalPageKeys, legalPageLabels } from "@repo/schema/content/legal-pages";

import type { FormEntry } from "./admin-form-view.util";
import type { AdminView } from "./admin-view.util";

export const contentViews: Record<string, AdminView> = {
  "article-categories": {
    form: [{ sidebar: ["active"] }, "title", "description", "slug"],
    list: { columns: ["title", "active", "updatedAt"], search: ["title", "slug"] },
  },
  articles: {
    form: [
      { sidebar: ["category", "author", "publishedAt", "publishedBy"] },
      { fields: ["title", "excerpt", "featuredImage", "content"], section: "متن" },
      { fields: ["slug", "seoTitle", "seoDescription"], section: "لینک و گوگل" },
    ],
    list: { columns: ["title", "_status", "category", "publishedAt"], search: ["title", "slug", "excerpt"] },
  },
  faqs: {
    form: [{ sidebar: ["published", "sortOrder"] }, "question", "answer", "category"],
    list: { columns: ["question", "published", "category"], search: ["question"] },
  },
  pages: {
    form: [
      { fields: ["title", "content"], section: "متن" },
      { fields: ["slug", "seoTitle", "seoDescription"], section: "لینک و گوگل" },
      { removed: ["publishedAt"] },
    ],
    list: { columns: ["title", "_status", "updatedAt"], search: ["title", "slug"] },
  },
};

/** One legal page. Its tab already carries the name, so the group has no heading. */
const legalPageTab = (key: LegalPageKey) => ({
  fields: [{
    fields: [["title", "updatedOn"], "content", "seoTitle", "seoDescription"],
    group: key,
    label: false,
  } satisfies FormEntry],
  label: legalPageLabels[key],
});

export const contentGlobalViews: Record<string, FormEntry[]> = {
  // The list of the sections draws the shape of the first one, too.
  "home-page": [{ offForm: ["heroVariant"] }, "sections", "bannerImage"],
  "legal-pages": [{ tabs: legalPageKeys.map(legalPageTab) }],
  navigation: ["items"],
};
