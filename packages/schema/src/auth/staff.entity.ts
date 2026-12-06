import { defineEntity, field } from "@nexload-sdk/payload-schema";

import {
  iranianMobileField,
  virtualFullNameField
} from "../fields/semantic-fields";

/** Field access for a value only the server reads or writes (through `overrideAccess: true`). */
const serverOnly = () => false;

const adminOnly = ({ req, }: { req: { user?: unknown } }) =>
  (req.user as { role?: string } | null)?.role === "admin";

export const staffEntity = defineEntity({
  name: "Staff",
  fields: {
    username: iranianMobileField({
      description: "شماره همراه با قالب 09، 98، 0098 یا ‎+98 قابل ورود است.",
      index: true,
      label: "شماره همراه",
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
      labels: { admin: "مدیر", employee: "کارمند", },
      payload: {
        index: true,
        label: "نقش",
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
      },
      values: [
        "active",
        "disabled"
      ] as const,
    }),
  },
});
