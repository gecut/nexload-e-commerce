import { customerEntity } from "@repo/schema/auth/customer";

import { isStaff, ownCustomerRecord, serviceOrStaff } from "../access";

import type { CollectionConfig } from "payload";

export const Customers: CollectionConfig = {
  slug: "customers",
  labels: { plural: "مشتریان", singular: "مشتری" },
  defaultSort: "-createdAt",
  access: {
    admin: () => false,
    create: serviceOrStaff,
    delete: () => false,
    read: ownCustomerRecord,
    update: ownCustomerRecord,
  },
  admin: {
    defaultColumns: [
      "fullName",
      "phone",
      "status",
      "phoneVerifiedAt",
      "createdAt",
    ],
    group: "فروش و سفارش",
    hidden: ({ user }) => !isStaff(user),
    listSearchableFields: ["firstName", "lastName", "phone"],
    useAsTitle: "phone",
  },
  fields: customerEntity.payload.all(),
};
