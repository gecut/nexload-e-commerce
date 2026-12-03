import type { Access, CollectionConfig, FieldAccess } from "payload";

import { reviewEntity } from "@repo/schema/reviews/review";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { isAdmin, isService, isStaff, publishedOrStaff, staffOnly } from "../access";

const createVerifiedReview: Access = ({ req, }) =>
  isAdmin(req.user) || isService(req.user, "commerce:write");
const immutableServerField: FieldAccess = () => false;
const staffField: FieldAccess = ({ req, }) => isStaff(req.user);

const fields = payloadFields(reviewEntity).all();

for (const field of fields) {
  if (!("name" in field)) continue;
  const access = "access" in field ? field.access : undefined;

  if (field.name === "verifiedPurchase") {
    Object.assign(field, { access: {
      ...access,
      create: immutableServerField,
      update: immutableServerField,
    }, });
  }
  if (["status", "moderatedBy", "moderatedAt"].includes(field.name)) {
    Object.assign(field, { access: {
      ...access,
      create: staffField,
      update: staffField,
    }, });
  }
}

export const Reviews: CollectionConfig = {
  slug: "reviews",
  labels: { plural: "دیدگاه‌ها", singular: "دیدگاه", },
  defaultSort: "-createdAt",
  access: {
    create: createVerifiedReview,
    delete: () => false,
    read: publishedOrStaff("status", "approved"),
    update: staffOnly,
  },
  admin: {
    defaultColumns: ["product", "customer", "rating", "status", "createdAt"],
    group: "فروش و سفارش",
    useAsTitle: "title",
  },
  fields,
  indexes: [{ fields: ["customer", "product"], unique: true }],
};
