import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { ltrTextField } from "../fields/index";

// One source for the defaults: the entity applies them in the admin and the CMS reader falls back to them.
export const storeSettingsTaxDefaults = {
  enabled: false,
  rateBasisPoints: 1000,
  pricesIncludeTax: true,
} as const;

// The top-level defaults and bounds; the CMS reader falls back to and clamps by the same constants.
export const storeSettingsDefaults = {
  storeName: "کلاهت‌باکس",
  orderNumberPrefix: "NX",
  paymentTimeoutMinutes: 15,
} as const;

export const storeSettingsBounds = {
  orderNumberPrefix: { maxLength: 12, },
  paymentTimeoutMinutes: { minimum: 5, maximum: 120, },
  tax: { rateBasisPoints: { minimum: 0, maximum: 10_000, }, },
} as const;

// The product page copy every product shares. One line of text is one note or one paragraph.
export const storeSettingsProductPageBounds = {
  careGuide: { maxLength: 2000, },
  purchaseNotes: { maxLength: 400, },
} as const;

// The pattern and length every trust badge value must match; the CMS reader applies the same constants.
export const storeSettingsTrustCode = {
  maxLength: 64,
  pattern: /^[A-Za-z0-9]+$/u,
} as const;

const trustCodeOptions = {
  ...storeSettingsTrustCode,
  nullable: true,
} as const;

// Each badge needs both its id and its code. The reader and the global's validation share these pairs.
export const storeSettingsTrustPairs = [
  { id: "enamadId", code: "enamadCode", idLabel: "شناسه اینماد", codeLabel: "کد اینماد", badgeLabel: "اینماد", },
  {
    id: "samandehiId",
    code: "samandehiCode",
    idLabel: "شناسه ساماندهی",
    codeLabel: "کد ساماندهی",
    badgeLabel: "ساماندهی",
  },
] as const;

type TrustPair = (typeof storeSettingsTrustPairs)[number];
type TrustValues = Partial<Record<TrustPair["code"] | TrustPair["id"], unknown>>;

function isFilled(value: unknown,): boolean {
  return typeof value === "string" ? value.trim() !== "" : value !== null && value !== undefined;
}

// The Persian message naming the missing field of the first half-filled badge pair, or null when every pair is whole.
export function trustBadgePairError(trust: TrustValues,): string | null {
  for (const pair of storeSettingsTrustPairs) {
    const hasId = isFilled(trust[pair.id],);
    const hasCode = isFilled(trust[pair.code],);

    if (hasId !== hasCode) {
      const missing = hasId ? pair.codeLabel : pair.idLabel;

      return `${missing} را هم وارد کنید؛ شناسه و کد ${pair.badgeLabel} باید با هم پر شوند.`;
    }
  }

  return null;
}

export const storeSettingsEntity = defineEntity({
  name: "StoreSettings",
  fields: {
    storeName: field.text({ required: true, trim: true, }),
    supportPhone: field.text({ nullable: true, trim: true, }),
    supportEmail: field.text({ lowercase: true, nullable: true, trim: true, }),
    defaultSeoTitle: field.text({ maxLength: 70, nullable: true, }),
    defaultSeoDescription: field.textarea({ maxLength: 170, nullable: true, }),
    orderNumberPrefix: field.text({
      ...storeSettingsBounds.orderNumberPrefix,
      defaultValue: storeSettingsDefaults.orderNumberPrefix,
      payload: {
        admin: { rtl: false, className: "ltr-field ltr-field--monospace", },
        label: "پیشوند شماره سفارش",
      },
      required: true,
      trim: true,
      uppercase: true,
    }),
    paymentTimeoutMinutes: field.number({
      ...storeSettingsBounds.paymentTimeoutMinutes,
      defaultValue: storeSettingsDefaults.paymentTimeoutMinutes,
      integer: true,
      payload: { label: "مهلت پرداخت (دقیقه)", },
    }),
    tax: field.group({
      payload: { label: "مالیات", },
      fields: {
        enabled: field.boolean({
          defaultValue: storeSettingsTaxDefaults.enabled,
          payload: {
            label: "مالیات بر ارزش افزوده فعال است",
            admin: { description: "اگر روشن باشد، مالیات بر ارزش افزوده در سفارش محاسبه و نمایش داده می‌شود.", },
          },
        }),
        rateBasisPoints: field.number({
          defaultValue: storeSettingsTaxDefaults.rateBasisPoints,
          ...storeSettingsBounds.tax.rateBasisPoints,
          integer: true,
          payload: {
            label: "نرخ مالیات (صدم درصد)",
            admin: { description: "نرخ مالیات بر ارزش افزوده بر پایه صدم درصد؛ مثلاً ۱۰۰۰ یعنی ۱۰ درصد.", },
          },
        }),
        pricesIncludeTax: field.boolean({
          defaultValue: storeSettingsTaxDefaults.pricesIncludeTax,
          payload: {
            label: "قیمت‌ها شامل مالیات است",
            admin: { description: "اگر روشن باشد، مالیات داخل قیمت کالا حساب شده و به مبلغ سفارش اضافه نمی‌شود.", },
          },
        }),
      },
    }),
    productPage: field.group({
      payload: { label: "صفحه محصول", },
      fields: {
        purchaseNotes: field.textarea({
          ...storeSettingsProductPageBounds.purchaseNotes,
          nullable: true,
          trim: true,
          payload: {
            label: "یادداشت‌های خرید",
            admin: {
              description: "ادعاهایی که برای همه محصولات درست است، مثل روش ارسال یا مهلت بازگشت؛ هر خط یک یادداشت. زیر دکمه خرید در یک خط نمایش داده می‌شود.",
            },
          },
        }),
        careGuide: field.textarea({
          ...storeSettingsProductPageBounds.careGuide,
          nullable: true,
          trim: true,
          payload: {
            label: "راهنمای سایز و نگهداری",
            admin: { description: "راهنمایی که برای همه محصولات درست است؛ هر خط یک بند. در پایین صفحه محصول نمایش داده می‌شود.", },
          },
        }),
      },
    }),
    trust: field.group({
      payload: { label: "نمادهای اعتماد", },
      fields: {
        enamadId: ltrTextField({
          ...trustCodeOptions,
          description: "شناسه نماد اعتماد الکترونیکی (اینماد)؛ فقط حروف و ارقام لاتین.",
          label: storeSettingsTrustPairs[0].idLabel,
        }),
        enamadCode: ltrTextField({
          ...trustCodeOptions,
          description: "کد نماد اعتماد الکترونیکی (اینماد)؛ فقط حروف و ارقام لاتین.",
          label: storeSettingsTrustPairs[0].codeLabel,
        }),
        samandehiId: ltrTextField({
          ...trustCodeOptions,
          description: "شناسه نماد ساماندهی؛ فقط حروف و ارقام لاتین.",
          label: storeSettingsTrustPairs[1].idLabel,
        }),
        samandehiCode: ltrTextField({
          ...trustCodeOptions,
          description: "کد نماد ساماندهی؛ فقط حروف و ارقام لاتین.",
          label: storeSettingsTrustPairs[1].codeLabel,
        }),
      },
    }),
  },
});
