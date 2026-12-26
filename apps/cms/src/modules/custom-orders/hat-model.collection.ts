import type { CollectionBeforeValidateHook, CollectionConfig } from "payload";

import { hatModelEntity } from "@repo/schema/custom-orders/hat-model";
import { boltCapacity, CustomOrderPricingError } from "@repo/schema/custom-orders/pricing";
import { APIError } from "payload";

import { customOrderCatalogTags, revalidator } from "@/modules/integration";
import { adminOnly, hiddenUnlessAdmin, publicRead } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

const ZERO_CAPACITY_MESSAGE = "طاقه یکی از این پارچه‌ها برای یک کلاه هم کافی نیست. پارچه دیگری انتخاب کنید.";

function extractId(value: unknown): number | string | null {
  if (typeof value === "number" || typeof value === "string") return value;
  if (typeof value === "object" && value !== null && "id" in value) {
    const id = (value as { id: unknown }).id;

    if (typeof id === "number" || typeof id === "string") return id;
  }

  return null;
}

const validateHatModel: CollectionBeforeValidateHook = async ({
  data,
  originalDoc,
  req,
}) => {
  const consumptionCm = data?.consumptionCm ?? originalDoc?.consumptionCm;
  const allowedFabrics = data?.allowedFabrics ?? originalDoc?.allowedFabrics;

  if (
    typeof consumptionCm === "number"
    && Number.isSafeInteger(consumptionCm)
    && consumptionCm >= 1
    && Array.isArray(allowedFabrics)
  ) {
    for (const entry of allowedFabrics) {
      const fabricId = extractId(entry);

      if (fabricId === null) continue;

      const fabric = await req.payload.findByID({
        collection: "fabrics",
        depth: 0,
        id: fabricId,
        overrideAccess: true,
        req,
      });

      try {
        boltCapacity(fabric.boltLengthCm, consumptionCm);
      } catch (error) {
        if (error instanceof CustomOrderPricingError && error.code === "INVALID_CAPACITY") {
          throw new APIError(ZERO_CAPACITY_MESSAGE, 400);
        }
        throw error;
      }
    }
  }

  const placements = data?.placements;

  if (Array.isArray(placements)) {
    const seenCodes = new Set<string>();

    for (const row of placements) {
      if (typeof row !== "object" || row === null || !("code" in row)) continue;
      const rawCode = (row as { code: unknown }).code;

      if (typeof rawCode !== "string") continue;
      const code = rawCode.trim();

      if (code === "") continue;
      if (seenCodes.has(code)) {
        throw new APIError(`کد جایگاه «${code}» تکراری است.`, 400);
      }
      seenCodes.add(code);
    }
  }

  return data;
};

export const HatModels: CollectionConfig = {
  slug: "hat-models",
  labels: { plural: "مدل‌های کلاه", singular: "مدل کلاه" },
  defaultSort: "sortOrder",
  access: {
    create: adminOnly,
    delete: adminOnly,
    read: publicRead,
    update: adminOnly,
  },
  admin: {
    description: "مدل‌هایی که مشتری برای سفارش اختصاصی انتخاب می‌کند.",
    hidden: hiddenUnlessAdmin,
    useAsTitle: "title",
  },
  fields: [
    ...payloadFields(hatModelEntity).all(),
    {
      name: "boltCapacityPreview",
      type: "ui",
      admin: {
        components: {
          Field: "@/admin/custom-orders/bolt-capacity.comp#BoltCapacityField",
        },
        disableBulkEdit: true,
        disableListColumn: true,
      },
      label: "از هر طاقه چند کلاه درمی‌آید؟",
    },
  ],
  hooks: {
    ...revalidator.hooks("hat-models", {
      isPublic: (doc) => doc.active !== false,
      tags: customOrderCatalogTags,
    }),
    beforeValidate: [validateHatModel],
  },
};
