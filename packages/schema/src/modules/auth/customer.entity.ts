import { defineEntity, field } from "@nexload-sdk/payload-schema";

import {
  canonicalJalaliDate,
  inverseJoinField,
  iranianMobileField,
  virtualFullNameField
} from "../fields/index";

/** Field access for a value only the server reads or writes (through `overrideAccess: true`). */
const serverOnly = () => false;

export const customerEntity = defineEntity({
  name: "Customer",
  fields: {
    phone: iranianMobileField({
      description: "مشتری با این شماره وارد سایت می‌شود و پیامک می‌گیرد.",
      index: true,
      label: "شماره موبایل",
      required: true,
      unique: true,
      access: { update: serverOnly, },
    }),
    passwordHash: field.text({
      nullable: true,
      payload: {
        label: "رمز ذخیره‌شده",
        admin: {
          description: "مقدار امنیتی داخلی است و در پنل نمایش داده نمی‌شود.",
          hidden: true,
        },
        access: { read: serverOnly, },
      },
    }),
    passwordFailedAttempts: field.number({
      defaultValue: 0,
      integer: true,
      minimum: 0,
      payload: {
        label: "تلاش‌های ناموفق ورود",
        admin: {
          description: "برای کنترل قفل موقت ورود با رمز نگهداری می‌شود.",
          hidden: true,
        },
        access: { read: serverOnly, },
      },
    }),
    passwordLockUntil: field.date({
      nullable: true,
      payload: {
        label: "پایان قفل ورود",
        admin: {
          description: "زمان پایان قفل موقت ورود با رمز است.",
          hidden: true,
        },
        access: { read: serverOnly, },
      },
    }),
    passwordChangedAt: canonicalJalaliDate(
      "passwordChangedAt", {
        nullable: true,
        overrides: {
          label: "زمان تغییر رمز",
          admin: {
            description: "زمان آخرین تنظیم موفق رمز مشتری است.",
            hidden: true,
          },
          access: { read: serverOnly, },
        },
      }
    ),
    sessionVersion: field.number({
      defaultValue: 1,
      integer: true,
      minimum: 1,
      required: true,
      payload: {
        label: "شمارنده ورود",
        admin: {
          description: "با افزایش آن همه نشست‌های فعلی مشتری پایان می‌یابد.",
          hidden: true,
        },
        access: { read: serverOnly, update: serverOnly, },
      },
    }),
    firstName: field.text({
      nullable: true,
      payload: { label: "نام", },
      trim: true,
    }),
    lastName: field.text({
      nullable: true,
      payload: { label: "نام خانوادگی", },
      trim: true,
    }),
    fullName: virtualFullNameField(),
    status: field.select({
      defaultValue: "active",
      labels: {
        active: "فعال",
        disabled: "غیرفعال",
        locked: "قفل‌شده",
      },
      payload: {
        index: true,
        label: "وضعیت",
        admin: { description: "فقط مشتری «فعال» می‌تواند وارد حساب خود شود.", },
      },
      values: [
        "active",
        "locked",
        "disabled"
      ] as const,
    }),
    phoneVerifiedAt: canonicalJalaliDate(
      "phoneVerifiedAt", {
        nullable: true,
        overrides: {
          label: "زمان تأیید شماره موبایل",
          admin: { date: { displayFormat: "yyyy/MM/dd HH:mm", }, readOnly: true, },
        },
      }
    ),
    addresses: inverseJoinField(
      "addresses", "customer", "نشانی‌ها"
    ),
    carts: inverseJoinField(
      "carts", "customer", "سبدهای خرید"
    ),
    orders: inverseJoinField(
      "orders", "customer", "سفارش‌ها"
    ),
    reviews: inverseJoinField(
      "reviews", "customer", "نظرها"
    ),
    wishlist: inverseJoinField(
      "wishlist-items", "customer", "علاقه‌مندی‌ها"
    ),
  },
});
