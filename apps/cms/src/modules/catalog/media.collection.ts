import { mediaEntity } from "@repo/schema/catalog/media";

import { publicRead, staffOnly } from "../access";

import type { CollectionConfig } from "payload";

export const Media: CollectionConfig = {
  slug: "media",
  access: {
    create: staffOnly,
    delete: async ({ id, req, }) => {
      if (!id || !staffOnly({ id, req, })) return false;
      const [productReferences, categoryReferences] = await Promise.all([
        req.payload.count({
          collection: "product-media",
          overrideAccess: true,
          req,
          where: { media: { equals: id, }, },
        }),
        req.payload.count({
          collection: "categories",
          overrideAccess: true,
          req,
          where: { image: { equals: id, }, },
        })
      ]);
      return productReferences.totalDocs === 0 && categoryReferences.totalDocs === 0;
    },
    read: publicRead,
    update: staffOnly,
  },
  admin: {
    defaultColumns: ["filename", "alt", "updatedAt"],
    group: "فروشگاه",
    listSearchableFields: ["filename", "alt"],
    useAsTitle: "filename",
  },
  labels: { plural: "رسانه‌ها", singular: "رسانه", },
  fields: mediaEntity.payload.all(),
  upload: { imageSizes: [{ height: 640, name: "card", width: 640 }] },
};
