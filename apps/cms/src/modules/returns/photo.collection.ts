import type { CollectionConfig } from "payload";

import path from "node:path";

import { returnPhotoEntity } from "@repo/schema/returns/return-photo";

import { nobody, quietFileFields } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

/**
 * The most pixels of a photo that is read; a phone takes up to 48 million. A small file can hold a picture that would
 * fill the memory of the server.
 */
export const PHOTO_PIXEL_LIMIT = 50_000_000;

/** Photos of customers are private: only the operations of this module write them and hand them out. */
export const ReturnPhotos: CollectionConfig = {
  slug: "return-photos",
  labels: { plural: "عکس‌های بازگرداندن کالا", singular: "عکس بازگرداندن کالا" },
  access: { create: nobody, delete: nobody, read: nobody, update: nobody },
  admin: {
    description: "عکس‌هایی که مشتری با درخواست بازگرداندن کالا فرستاده است.",
    hidden: true,
    useAsTitle: "filename",
  },
  fields: [...payloadFields(returnPhotoEntity).all(), ...quietFileFields()],
  upload: {
    constructorOptions: { limitInputPixels: PHOTO_PIXEL_LIMIT },
    crop: false,
    focalPoint: false,
    // A new image is written, so what a phone hides in a photo, such as the place, is not kept.
    formatOptions: { format: "webp", options: { quality: 82 } },
    mimeTypes: ["image/jpeg", "image/png", "image/webp"],
    resizeOptions: { fit: "inside", height: 1920, width: 1920, withoutEnlargement: true },
    staticDir: path.resolve(process.cwd(), "private/return-photos"),
  },
};
