import type { AdminView } from "./admin-view.util";

/** What a customer chooses from for a custom order. */
export const customOrderOptionViews: Record<string, AdminView> = {
  "decoration-methods": {
    form: [{ sidebar: ["active", "sortOrder"] }, "title", "unitPrice"],
    list: { columns: ["title", "active", "unitPrice"], search: ["title"] },
  },
  fabrics: {
    form: [{ sidebar: ["active", "sortOrder"] }, "title", ["boltLengthCm", "boltPrice"], "colors"],
    list: { columns: ["title", "active", "boltPrice"], search: ["title"] },
  },
  "hat-models": {
    form: [
      { sidebar: ["active", "sortOrder"] },
      { fields: ["title", "image", "description", "slug"], section: "معرفی" },
      {
        fields: [["consumptionCm", "laborPrice"], "minimumOrderQuantity", "boltCapacityPreview"],
        section: "تولید و قیمت",
      },
      { fields: ["allowedFabrics", "allowedSizes", "placements"], section: "گزینه‌ها" },
    ],
    list: { columns: ["title", "active", "laborPrice", "minimumOrderQuantity"], search: ["title", "slug"] },
  },
  "hat-sizes": {
    form: [{ sidebar: ["active", "sortOrder"] }, "title"],
    list: { columns: ["title", "active"], search: ["title"] },
  },
};
