import type { CollectionConfig, Field, ImageSize, TextFieldSingleValidation } from "payload";

import path from "node:path";
import { isDeepStrictEqual } from "node:util";

import { mediaEntity } from "@repo/schema/catalog/media";
import { APIError } from "payload";
import { validateMimeType } from "payload/shared";

import { nobody, publicRead, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

const immutableFields = ["crop", "focalX", "focalY", "filename", "mimeType", "filesize", "width", "height", "sizes"];

export const protectMediaBytes: NonNullable<NonNullable<CollectionConfig["hooks"]>["beforeOperation"]>[number] = async ({ args, operation, req }) => {
  if (operation === "delete" || operation === "deleteByID") {
    throw new APIError("تصویرها حذف نمی‌شوند.", 403);
  }
  if (operation !== "update" && operation !== "updateByID") return;
  const data = args.data as Record<string, unknown>;
  const uploadEdits = req.query.uploadEdits as Record<string, unknown> | undefined;

  if (req.file || (uploadEdits && Object.keys(uploadEdits).some((key) => key !== "focalPoint"))) {
    throw new APIError("برای تغییر، تصویر تازه‌ای بارگذاری کنید.", 400);
  }
  const fields = immutableFields.filter((field) => Object.hasOwn(data, field));

  if (fields.length === 0 && !uploadEdits?.focalPoint) return;
  if (operation !== "updateByID") throw new APIError("تصویرها را یکی‌یکی ویرایش کنید.", 400);
  const original = await req.payload.findByID({ collection: "media", id: args.id, overrideAccess: true, req });
  const focalPoint = uploadEdits?.focalPoint as { x?: unknown; y?: unknown } | undefined;

  if (
    fields.some((field) => !isDeepStrictEqual(data[field], original[field as keyof typeof original])) ||
    (focalPoint && (focalPoint.x !== original.focalX || focalPoint.y !== original.focalY))
  ) {
    throw new APIError("برای تغییر، تصویر تازه‌ای بارگذاری کنید.", 400);
  }
};

const mimeTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"];

/**
 * Payload gives a declared text field the check of a text, and that one would replace its own check of the file type.
 */
const checkFileType: TextFieldSingleValidation = (value, { req, siblingData }) => (
  !("filename" in siblingData && siblingData.filename)
  || validateMimeType(value ?? "", mimeTypes)
  || req.t("error:invalidFileType")
);

const offTheList = { disableListColumn: true, disableListFilter: true };

/*
 * Payload adds the fields of a file after the plugins ran and merges a field of the same name into its own. These six
 * say nothing to staff, so the list offers only the name of the file. Without `hidden` the page would have to place them.
 */
const fileFields = ([
  { name: "url", label: "لینک فایل", type: "text" },
  { name: "thumbnailURL", label: "لینک تصویر کوچک", type: "text" },
  {
    name: "mimeType",
    label: "نوع فایل",
    type: "text",
    validate: checkFileType,
  },
  { name: "filesize", label: ({ t }) => t("upload:fileSize"), type: "number" },
  { name: "width", label: ({ t }) => t("upload:width"), type: "number" },
  { name: "height", label: ({ t }) => t("upload:height"), type: "number" },
] satisfies Field[]).map((field): Field => ({ ...field, admin: { ...offTheList, hidden: true } }));

const sizeAdmin: ImageSize["admin"] = { ...offTheList, disableGroupBy: true };

export const Media: CollectionConfig = {
  slug: "media",
  access: {
    create: staffOnly,
    delete: nobody,
    read: publicRead,
    update: staffOnly,
  },
  admin: {
    description: "تصویرهای سایت. تصویر بارگذاری‌شده عوض نمی‌شود؛ برای تغییر، تصویر تازه‌ای بارگذاری کنید.",
    useAsTitle: "filename",
  },
  labels: { plural: "تصویرها", singular: "تصویر", },
  fields: [...payloadFields(mediaEntity).all(), ...fileFields],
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
        admin: sizeAdmin,
        fit: "cover",
        formatOptions: { format: "webp", options: { quality: 80 } },
        height: 160,
        name: "thumbnail",
        width: 160,
      },
      {
        admin: sizeAdmin,
        fit: "inside",
        formatOptions: { format: "webp", options: { quality: 80 } },
        height: 640,
        name: "card",
        width: 640,
        withoutEnlargement: true,
      },
      {
        admin: sizeAdmin,
        fit: "inside",
        formatOptions: { format: "webp", options: { quality: 82 } },
        height: 1280,
        name: "large",
        width: 1280,
        withoutEnlargement: true,
      },
    ],
    mimeTypes,
    resizeOptions: {
      fit: "inside",
      height: 1920,
      width: 1920,
      withoutEnlargement: true,
    },
  },
};
