import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { ltrTextField } from "../fields/index";
import { shopIdentity } from "./shop-identity.constants";

// One source for the defaults: the entity applies them in the admin and the CMS reader falls back to them.
export const storeSettingsTaxDefaults = {
  enabled: false,
  rateBasisPoints: 1000,
  pricesIncludeTax: true,
} as const;

// The top-level defaults and bounds; the CMS reader falls back to and clamps by the same constants.
export const storeSettingsDefaults = {
  storeName: shopIdentity.name,
  orderNumberPrefix: shopIdentity.orderNumberPrefix,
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
  { id: "enamadId", code: "enamadCode", idLabel: "شماره اینماد", codeLabel: "کد اینماد", badgeLabel: "اینماد", },
  {
    id: "samandehiId",
    code: "samandehiCode",
    idLabel: "شماره ساماندهی",
    codeLabel: "کد ساماندهی",
    badgeLabel: "ساماندهی",
  },
] as const;

type TrustPair = (typeof storeSettingsTrustPairs)[number];
type TrustValues = Partial<Record<TrustPair["code"] | TrustPair["id"], unknown>>;

function isFilled(value: unknown,): boolean {
  return typeof value === "string" ? value.trim() !== "" : value !== null && value !== undefined;
}

// The Persian message for the first half-filled badge pair, or null when every pair is whole.
export function trustBadgePairError(trust: TrustValues,): string | null {
  for (const pair of storeSettingsTrustPairs) {
    const hasId = isFilled(trust[pair.id],);
    const hasCode = isFilled(trust[pair.code],);

    if (hasId !== hasCode) {
      return `شماره و کد ${pair.badgeLabel} را با هم وارد کنید.`;
    }
  }

  return null;
}

export const storeSettingsEntity = defineEntity({
  name: "StoreSettings",
  fields: {
    storeName: field.text({ payload: { label: "نام فروشگاه", }, required: true, trim: true, }),
    defaultSeoTitle: field.text({ maxLength: 70, nullable: true, }),
    defaultSeoDescription: field.textarea({ maxLength: 170, nullable: true, }),
    orderNumberPrefix: field.text({
      ...storeSettingsBounds.orderNumberPrefix,
      defaultValue: storeSettingsDefaults.orderNumberPrefix,
      payload: {
        admin: {
          rtl: false,
          className: "ltr-field ltr-field--monospace",
          description: "چند حرف یا رقم انگلیسی. فقط روی سفارش‌های بعدی اثر دارد.",
        },
        label: "حروف اول شماره سفارش",
      },
      required: true,
      trim: true,
      uppercase: true,
    }),
    paymentTimeoutMinutes: field.number({
      ...storeSettingsBounds.paymentTimeoutMinutes,
      defaultValue: storeSettingsDefaults.paymentTimeoutMinutes,
      integer: true,
      payload: {
        label: "مهلت پرداخت (دقیقه)",
        admin: { description: "اگر مشتری تا این زمان پرداخت نکند، سفارش منقضی می‌شود.", },
      },
    }),
    tax: field.group({
      payload: { label: "مالیات", },
      fields: {
        enabled: field.boolean({
          defaultValue: storeSettingsTaxDefaults.enabled,
          payload: {
            label: "مالیات حساب شود",
            admin: { description: "اگر روشن باشد، مالیات بر ارزش افزوده در سفارش حساب می‌شود.", },
          },
        }),
        rateBasisPoints: field.number({
          defaultValue: storeSettingsTaxDefaults.rateBasisPoints,
          ...storeSettingsBounds.tax.rateBasisPoints,
          integer: true,
          payload: {
            label: "درصد مالیات",
            admin: { description: "مثلاً ۱۰ یعنی ۱۰ درصد.", },
          },
        }),
        pricesIncludeTax: field.boolean({
          defaultValue: storeSettingsTaxDefaults.pricesIncludeTax,
          payload: {
            label: "مالیات داخل قیمت‌ها حساب شده است",
            admin: { description: "اگر روشن باشد، مالیات دوباره به مبلغ سفارش اضافه نمی‌شود.", },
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
            label: "نکته‌های زیر دکمه خرید",
            admin: { description: "نکته‌هایی که برای همه محصولات درست است؛ هر نکته در یک خط.", },
          },
        }),
        careGuide: field.textarea({
          ...storeSettingsProductPageBounds.careGuide,
          nullable: true,
          trim: true,
          payload: {
            label: "راهنمای سایز و نگهداری",
            admin: { description: "هر نکته در یک خط. پایین صفحه همه محصولات دیده می‌شود.", },
          },
        }),
      },
    }),
    trust: field.group({
      payload: { label: "نمادهای اعتماد", },
      fields: {
        enamadId: ltrTextField({
          ...trustCodeOptions,
          description: "عددی که در پنل اینماد می‌بینید.",
          label: storeSettingsTrustPairs[0].idLabel,
        }),
        enamadCode: ltrTextField({
          ...trustCodeOptions,
          description: "کدی که در پنل اینماد می‌بینید؛ فقط حرف و عدد انگلیسی.",
          label: storeSettingsTrustPairs[0].codeLabel,
        }),
        samandehiId: ltrTextField({
          ...trustCodeOptions,
          description: "عددی که در پنل ساماندهی می‌بینید.",
          label: storeSettingsTrustPairs[1].idLabel,
        }),
        samandehiCode: ltrTextField({
          ...trustCodeOptions,
          description: "کدی که در پنل ساماندهی می‌بینید؛ فقط حرف و عدد انگلیسی.",
          label: storeSettingsTrustPairs[1].codeLabel,
        }),
      },
    }),
  },
});
