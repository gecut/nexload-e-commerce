import { defineEntity, field } from "@nexload-sdk/payload-schema";

import {
  iranianMobileField,
  virtualFullNameField
} from "../fields/semantic-fields";

export const staffEntity = defineEntity({
  name: "Staff",
  fields: {
    username: iranianMobileField({
      description: "شماره همراه با قالب 09، 98، 0098 یا ‎+98 قابل ورود است.",
      index: true,
      label: "شماره همراه",
      required: true,
      unique: true,
      access: { read: () => false, update: () => false, },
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
        access: { update: ({ req, }) => (req.user as { role?: string } | null)?.role === "admin", },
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
        access: { update: ({ req, }) => (req.user as { role?: string } | null)?.role === "admin", },
      },
      values: [
        "active",
        "disabled"
      ] as const,
    }),
  },
});
