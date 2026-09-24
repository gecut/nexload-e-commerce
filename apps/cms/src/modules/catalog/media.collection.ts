import path from "node:path";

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
  upload: {
    staticDir: path.resolve(process.cwd(), "media"),
    formatOptions: {
      format: "webp",
      options: { quality: 82 },
    },
    imageSizes: [
      {
        fit: "cover",
        formatOptions: { format: "webp", options: { quality: 80 } },
        height: 160,
        name: "thumbnail",
        width: 160,
      },
      {
        fit: "inside",
        formatOptions: { format: "webp", options: { quality: 80 } },
        height: 640,
        name: "card",
        width: 640,
        withoutEnlargement: true,
      },
      {
        fit: "inside",
        formatOptions: { format: "webp", options: { quality: 82 } },
        height: 1280,
        name: "large",
        width: 1280,
        withoutEnlargement: true,
      },
    ],
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    resizeOptions: {
      fit: "inside",
      height: 1920,
      width: 1920,
      withoutEnlargement: true,
    },
  },
};
