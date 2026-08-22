import { pricingTierPriceEntity } from "@repo/schema/catalog/pricing-tier-price";

import { isService, isStaff, staffOnly } from "../access";
import {
  preventActiveTierPriceDelete,
  validatePricingTierPriceChange,
} from "./pricing-tier.hooks";

import type { Access, CollectionConfig } from "payload";

const activeTierOrPrivileged: Access = ({ req, }) => {
  if (isStaff(req.user) || isService(req.user, "catalog:read")) return true;
  return { "pricingTier.active": { equals: true, }, };
};

export const PricingTierPrices: CollectionConfig = {
  slug: "pricing-tier-prices",
  labels: { plural: "قیمت‌های سطحی", singular: "قیمت سطحی", },
  defaultSort: "pricingTier",
  access: {
    create: staffOnly,
    delete: staffOnly,
    read: activeTierOrPrivileged,
    update: staffOnly,
  },
  admin: {
    defaultColumns: ["pricingTier", "variant", "unitPrice"],
    description: "ثبت قیمت هر تنوع محصول در سطح‌های قیمت تعدادی",
    group: "فروشگاه",
  },
  fields: pricingTierPriceEntity.payload.all(),
  hooks: {
    beforeChange: [validatePricingTierPriceChange],
    beforeDelete: [preventActiveTierPriceDelete],
  },
  indexes: [{ fields: ["pricingTier", "variant"], unique: true, }],
};
