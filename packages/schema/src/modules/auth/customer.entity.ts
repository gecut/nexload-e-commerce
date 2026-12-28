import { defineEntity, field } from "@nexload-sdk/payload-schema";

import {
  canonicalJalaliDate,
  inverseJoinField,
  iranianMobileField,
  virtualFullNameField
} from "../fields/index";

/** Field access for a value only the server reads or writes (through `overrideAccess: true`). */
const serverOnly = () => false;

/** Whoever writes one of these fields decides who can sign in as the customer, so the operations of the CMS alone do. */
const signInFieldAccess = { create: serverOnly, read: serverOnly, update: serverOnly, };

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
        admin: { hidden: true, },
        access: signInFieldAccess,
      },
    }),
    passwordFailedAttempts: field.number({
      defaultValue: 0,
      integer: true,
      minimum: 0,
      payload: {
        label: "تلاش‌های ناموفق ورود",
        admin: { hidden: true, },
        access: signInFieldAccess,
      },
    }),
    passwordLockUntil: field.date({
      nullable: true,
      payload: {
        label: "پایان قفل ورود",
        admin: { hidden: true, },
        access: signInFieldAccess,
      },
    }),
    passwordChangedAt: canonicalJalaliDate(
      "passwordChangedAt", {
        nullable: true,
        overrides: {
          label: "زمان تغییر رمز",
          admin: { hidden: true, },
          access: signInFieldAccess,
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
        admin: { hidden: true, },
        access: signInFieldAccess,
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
          admin: { readOnly: true, },
          access: { create: serverOnly, update: serverOnly, },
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
