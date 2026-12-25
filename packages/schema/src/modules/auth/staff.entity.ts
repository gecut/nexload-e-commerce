import { defineEntity, field } from "@nexload-sdk/payload-schema";

import {
  iranianMobileField,
  virtualFullNameField
} from "../fields/index";

/**
 * Payload draws the box of the mobile itself and leaves this text out, so the page of a new colleague says it in a note.
 */
export const staffUsernameHelp = "همکار با این شماره وارد پنل می‌شود. با ۰۹ بنویسید. فقط هنگام ساخت حساب دیده می‌شود.";

/** Field access for a value only the server reads or writes (through `overrideAccess: true`). */
const serverOnly = () => false;

const adminOnly = ({ req, }: { req: { user?: unknown } }) =>
  (req.user as { role?: string } | null)?.role === "admin";

export const staffEntity = defineEntity({
  name: "Staff",
  fields: {
    username: iranianMobileField({
      description: staffUsernameHelp,
      index: true,
      label: "شماره موبایل",
      required: true,
      unique: true,
      access: { read: serverOnly, update: serverOnly, },
    }),
    firstName: field.text({
      payload: { label: "نام", },
      required: true,
      trim: true,
    }),
    lastName: field.text({
      payload: { label: "نام خانوادگی", },
      required: true,
      trim: true,
    }),
    fullName: virtualFullNameField(),
    role: field.select({
      defaultValue: "employee",
      labels: { admin: "مدیر", employee: "پشتیبان", },
      payload: {
        index: true,
        label: "سطح دسترسی",
        access: { update: adminOnly, },
      },
      values: [
        "admin",
        "employee"
      ] as const,
    }),
    status: field.select({
      defaultValue: "active",
      labels: { active: "فعال", disabled: "غیرفعال", },
      payload: {
        index: true,
        label: "وضعیت",
        access: { update: adminOnly, },
        admin: { description: "همکار «غیرفعال» نمی‌تواند وارد پنل شود.", },
      },
      values: [
        "active",
        "disabled"
      ] as const,
    }),
  },
});
