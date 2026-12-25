import type { GlobalBeforeValidateHook, GlobalConfig } from "payload";

import { CustomOrderPricingError, validateCustomOrderPricingConfig } from "@repo/schema/custom-orders/pricing";
import { customOrderSettingsEntity } from "@repo/schema/custom-orders/settings";
import { customOrderSettingsDefaults } from "@repo/schema/custom-orders/settings";
import { APIError } from "payload";
import { match } from "ts-pattern";

import { customOrderCatalogTags, revalidator } from "@/modules/integration";
import { adminOnly, hiddenUnlessAdmin, publicRead } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

function settingsErrorMessage(code: CustomOrderPricingError["code"]): string {
  return match(code)
    .with("INVALID_TIER", () => "تعداد هر پله باید از پله قبلی بیشتر و تخفیف آن بین ۰٫۰۱ تا ۱۰۰ درصد باشد.")
    .with("INVALID_RATE", () => "نرخ تخفیف طاقهٔ کامل یا بیعانه خارج از بازهٔ مجاز است.")
    .with("INVALID_CAPACITY", "INVALID_MONEY", "INVALID_QUANTITY", "UNSAFE_INTEGER", () => "تنظیمات قیمت‌گذاری نامعتبر است.")
    .exhaustive();
}

const validateCustomOrderSettings: GlobalBeforeValidateHook = ({
  data,
  originalDoc,
}) => {
  const quantityTiersRaw = data?.quantityTiers ?? originalDoc?.quantityTiers ?? [];
  const fullBoltDiscountBasisPoints = data?.fullBoltDiscountBasisPoints
    ?? originalDoc?.fullBoltDiscountBasisPoints
    ?? customOrderSettingsDefaults.fullBoltDiscountBasisPoints;
  const depositRateBasisPoints = data?.depositRateBasisPoints
    ?? originalDoc?.depositRateBasisPoints
    ?? customOrderSettingsDefaults.depositRateBasisPoints;

  if (!Array.isArray(quantityTiersRaw)) {
    throw new APIError("پله‌های تخفیف تعدادی باید آرایه باشند.", 400);
  }

  const quantityTiers = quantityTiersRaw.map((tier) => {
    const row = typeof tier === "object" && tier !== null ? (tier as Record<string, unknown>) : {};

    return {
      discountBasisPoints: typeof row.discountBasisPoints === "number" ? row.discountBasisPoints : Number.NaN,
      minimumQuantity: typeof row.minimumQuantity === "number" ? row.minimumQuantity : Number.NaN,
    };
  });

  try {
    validateCustomOrderPricingConfig({
      depositRateBasisPoints: typeof depositRateBasisPoints === "number" ? depositRateBasisPoints : Number.NaN,
      fullBoltDiscountBasisPoints: typeof fullBoltDiscountBasisPoints === "number"
        ? fullBoltDiscountBasisPoints
        : Number.NaN,
      quantityTiers,
      tax: { enabled: false, pricesIncludeTax: true, rateBasisPoints: 0 },
    });
  } catch (error) {
    if (error instanceof CustomOrderPricingError) {
      throw new APIError(settingsErrorMessage(error.code), 400);
    }
    throw error;
  }

  return data;
};

export const CustomOrderSettingsGlobal: GlobalConfig = {
  slug: "custom-order-settings",
  label: "قواعد سفارش اختصاصی",
  access: { read: publicRead, update: adminOnly },
  admin: {
    description: "بیعانه، تخفیف خرید تعدادی و فایل‌های قابل قبول.",
    hidden: hiddenUnlessAdmin,
  },
  fields: payloadFields(customOrderSettingsEntity).all(),
  hooks: {
    ...revalidator.globalHooks("custom-order-settings", {
      tags: customOrderCatalogTags,
    }),
    beforeValidate: [validateCustomOrderSettings],
  },
};
