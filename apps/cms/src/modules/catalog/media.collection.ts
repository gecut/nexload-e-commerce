import type { CollectionConfig } from "payload";

import path from "node:path";
import { isDeepStrictEqual } from "node:util";

import { mediaEntity } from "@repo/schema/catalog/media";
import { APIError } from "payload";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { nobody, publicRead, staffOnly } from "../../shared/lib/principal.access";

const immutableFields = ["crop", "focalX", "focalY", "filename", "mimeType", "filesize", "width", "height", "sizes"];

export const protectMediaBytes: NonNullable<NonNullable<CollectionConfig["hooks"]>["beforeOperation"]>[number] = async ({ args, operation, req }) => {
  if (operation === "delete" || operation === "deleteByID") {
    throw new APIError("حذف رسانه در این مرحله مجاز نیست.", 403);
  }
  if (operation !== "update" && operation !== "updateByID") return;
  const data = args.data as Record<string, unknown>;
  const uploadEdits = req.query.uploadEdits as Record<string, unknown> | undefined;

  if (req.file || (uploadEdits && Object.keys(uploadEdits).some((key) => key !== "focalPoint"))) {
    throw new APIError("برای تغییر تصویر، رسانهٔ تازه‌ای بارگذاری کنید.", 400);
  }
  const fields = immutableFields.filter((field) => Object.hasOwn(data, field));

  if (fields.length === 0 && !uploadEdits?.focalPoint) return;
  if (operation !== "updateByID") throw new APIError("ویرایش گروهی فایل رسانه مجاز نیست.", 400);
  const original = await req.payload.findByID({ collection: "media", id: args.id, overrideAccess: true, req });
  const focalPoint = uploadEdits?.focalPoint as { x?: unknown; y?: unknown } | undefined;

  if (
    fields.some((field) => !isDeepStrictEqual(data[field], original[field as keyof typeof original])) ||
    (focalPoint && (focalPoint.x !== original.focalX || focalPoint.y !== original.focalY))
  ) {
    throw new APIError("برای تغییر تصویر، رسانهٔ تازه‌ای بارگذاری کنید.", 400);
  }
};

export const Media: CollectionConfig = {
  slug: "media",
  access: {
    create: staffOnly,
    delete: nobody,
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
  fields: payloadFields(mediaEntity).all(),
  hooks: { beforeOperation: [protectMediaBytes] },
  upload: {
    crop: false,
    focalPoint: false,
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
