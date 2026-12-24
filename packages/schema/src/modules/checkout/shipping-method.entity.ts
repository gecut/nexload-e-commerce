import { defineEntity, field } from "@nexload-sdk/payload-schema";
import { IRAN_PROVINCES, PROVINCE_CODES, type ProvinceCode } from "@nexload-sdk/persian/geo";

import { canonicalMoney, ltrTextField } from "../fields/index";

// The carriers and payment modes a method declares; the order snapshot, the contracts and the lifecycle use the same tuples.
export const shippingProviders = ["post", "tipax", "courier", "freight", "pickup", "other"] as const;

export const shippingAvailabilities = ["storefront", "custom-order", "both"] as const;

export type ShippingAvailability = (typeof shippingAvailabilities)[number];

export const shippingPaymentModes = ["prepaid", "pay-on-delivery"] as const;

export const shippingProviderLabels = {
  post: "پست",
  tipax: "تیپاکس",
  courier: "پیک",
  freight: "باربری",
  pickup: "تحویل حضوری",
  other: "سایر",
} as const satisfies Record<(typeof shippingProviders)[number], string>;

export const shippingPaymentModeLabels = {
  prepaid: "همراه سفارش",
  "pay-on-delivery": "هنگام تحویل",
} as const satisfies Record<(typeof shippingPaymentModes)[number], string>;

const provinceLabels = Object.fromEntries(IRAN_PROVINCES.map((province) => [province.code, province.nameFa])) as Record<ProvinceCode, string>;

// https:// at the start and the literal {code} exactly once.
const trackingUrlTemplatePattern = /^https:\/\/(?!(?:.*\{code\}){2})\S*\{code\}\S*$/u;

export function trackingUrlTemplateField (options: { description?: string } = {}) {
  return ltrTextField({
    description: options.description,
    label: "لینک پیگیری مرسوله",
    maxLength: 500,
    nullable: true,
    pattern: trackingUrlTemplatePattern,
    patternMessage: "نشانی باید با https:// شروع شود و دقیقاً یک بار {code} داشته باشد.",
  });
}

const maximumBelowMinimumMessage = "حداکثر مبلغ سفارش باید از حداقل مبلغ سفارش بیشتر باشد.";

// A bound pair where the maximum does not exceed the minimum matches no order, so the method would hide silently.
function maximumAboveMinimum (value: unknown, { siblingData, }: { siblingData: Partial<Record<string, unknown>> }): string | true {
  const minimum = siblingData.minimumOrderAmount;

  if (typeof value !== "number" || typeof minimum !== "number") return true;

  return value > minimum ? true : maximumBelowMinimumMessage;
}

export const shippingMethodEntity = defineEntity({
  name: "ShippingMethod",
  fields: {
    code: field.text({
      lowercase: true,
      payload: { index: true, label: "کد", unique: true, },
      required: true,
      trim: true,
    }),
    title: field.text({ required: true, trim: true, }),
    provider: field.select({
      defaultValue: "other",
      labels: shippingProviderLabels,
      payload: { label: "شرکت ارسال", },
      required: true,
      values: shippingProviders,
    }),
    description: field.textarea({
      maxLength: 300,
      nullable: true,
      payload: { label: "توضیحات", },
      trim: true,
    }),
    paymentMode: field.select({
      defaultValue: "prepaid",
      labels: shippingPaymentModeLabels,
      payload: { label: "شیوه پرداخت هزینه ارسال", },
      required: true,
      values: shippingPaymentModes,
    }),
    availableIn: field.select({
      defaultValue: "storefront",
      labels: { storefront: "فروشگاه", "custom-order": "سفارش اختصاصی", both: "هر دو" },
      payload: { index: true, label: "کانال فروش" },
      required: true,
      values: shippingAvailabilities,
    }),
    trackingUrlTemplate: trackingUrlTemplateField({ description: "نشانی صفحه پیگیری مرسوله؛ {code} با کد رهگیری جایگزین می‌شود.", }),
    provinces: field.select({
      defaultValue: [],
      hasMany: true,
      labels: provinceLabels,
      payload: {
        label: "استان‌های قابل ارسال",
        admin: { description: "اگر خالی باشد، روش ارسال برای همه استان‌ها نمایش داده می‌شود.", },
      },
      values: PROVINCE_CODES,
    }),
    price: canonicalMoney("price"),
    freeAbove: canonicalMoney(
      "freeAbove", { nullable: true, }
    ),
    minimumOrderAmount: canonicalMoney(
      "minimumOrderAmount", { nullable: true, overrides: { label: "حداقل مبلغ سفارش", }, }
    ),
    maximumOrderAmount: canonicalMoney(
      "maximumOrderAmount", {
        nullable: true,
        overrides: {
          admin: { description: "باید از حداقل مبلغ سفارش بیشتر باشد.", },
          label: "حداکثر مبلغ سفارش",
          validate: maximumAboveMinimum,
        },
      }
    ),
    minimumItemCount: field.number({
      integer: true,
      minimum: 1,
      nullable: true,
      payload: { label: "حداقل تعداد کالا", },
    }),
    active: field.boolean({ defaultValue: true, payload: { index: true, }, }),
    deliveryEstimate: field.text({ required: true, trim: true, }),
    sortOrder: field.number({ defaultValue: 0, integer: true, payload: { index: true, }, }),
  },
});
