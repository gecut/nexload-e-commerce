import { defineEntity, field } from "@nexload-sdk/payload-schema";

import {
  canonicalJalaliDate,
  inverseJoinField,
  iranianMobileField,
  virtualFullNameField
} from "../fields/semantic-fields";

export const customerEntity = defineEntity({
  name: "Customer",
  fields: {
    phone: iranianMobileField({
      description: "شماره همراه مشتری؛ شناسه اصلی ورود و اطلاع‌رسانی.",
      index: true,
      required: true,
      unique: true,
      access: { update: () => false, },
    }),
    passwordHash: field.text({
      nullable: true,
      payload: {
        label: "اعتبارنامه رمز",
        admin: {
          description: "مقدار امنیتی داخلی است و در پنل نمایش داده نمی‌شود.",
          hidden: true,
        },
        access: { read: () => false, },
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
        access: { read: () => false, },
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
        access: { read: () => false, },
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
          access: { read: () => false, },
        },
      }
    ),
    sessionVersion: field.number({
      defaultValue: 1,
      integer: true,
      minimum: 1,
      required: true,
      payload: {
        label: "نسخه نشست",
        admin: {
          description: "با افزایش آن همه نشست‌های فعلی مشتری پایان می‌یابد.",
          hidden: true,
        },
        access: { read: () => false, update: () => false, },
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
      payload: { index: true, label: "وضعیت", },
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
          label: "زمان تأیید شماره همراه",
          admin: { date: { displayFormat: "yyyy/MM/dd HH:mm", }, },
        },
      }
    ),
    addresses: inverseJoinField(
      "addresses", "customer"
    ),
    carts: inverseJoinField(
      "carts", "customer"
    ),
    orders: inverseJoinField(
      "orders", "customer"
    ),
    reviews: inverseJoinField(
      "reviews", "customer"
    ),
    wishlist: inverseJoinField(
      "wishlist-items", "customer"
    ),
  },
});

export const customerProfileSchema = customerEntity.schema(({ pick, }) => pick(
  [
    "firstName",
    "lastName"
  ], {
    optional: [
      "firstName",
      "lastName"
    ],
  }
));

export const publicCustomerSchema = customerEntity.schema(({ fields, z, }) => z.object({
  firstName: fields.firstName,
  fullName: fields.fullName,
  id: customerEntity.idSchema,
  lastName: fields.lastName,
}));
