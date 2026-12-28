import type { PayloadRequest } from "payload";

import {
  customOrderFileExtensions,
  customOrderSettingsBounds,
  customOrderSettingsDefaults,
} from "@repo/schema/custom-orders/settings";
import { z } from "zod";

import { toMedia } from "@/modules/catalog";
import { isShippingMethodAvailableFor } from "@/modules/checkout";
import { readCommercePolicy, readSettingsGlobal, readStoreSettings, settingInteger, settingRowList } from "@/modules/settings";
import { relationId } from "@/shared/lib";

import type {
  DecorationMethod,
  Fabric,
  HatModel,
  HatSize,
  Media,
  ShippingMethod,
} from "../../generated/payload-types";
import type { ArtworkRules } from "./_file.service";
import type { CustomOrderHandlers } from "./custom-order.types";

const settingsSchema = z.object({
  allowedFileExtensions: z.array(z.enum(customOrderFileExtensions)).catch([...customOrderSettingsDefaults.allowedFileExtensions]),
  depositRateBasisPoints: settingInteger(
    customOrderSettingsBounds.depositRateBasisPoints,
    customOrderSettingsDefaults.depositRateBasisPoints,
  ),
  depositTimeoutHours: settingInteger(
    customOrderSettingsBounds.depositTimeoutHours,
    customOrderSettingsDefaults.depositTimeoutHours,
  ),
  fullBoltDiscountBasisPoints: settingInteger(
    customOrderSettingsBounds.fullBoltDiscountBasisPoints,
    customOrderSettingsDefaults.fullBoltDiscountBasisPoints,
  ),
  maxFileSizeMb: settingInteger(customOrderSettingsBounds.maxFileSizeMb, customOrderSettingsDefaults.maxFileSizeMb),
  quantityTiers: settingRowList(z.object({
    discountBasisPoints: z.number().int()
      .min(1)
      .max(10_000),
    minimumQuantity: z.number().int()
      .positive(),
  })),
});

export type CustomOrderSettings = z.infer<typeof settingsSchema> & {
  tax: { enabled: boolean; pricesIncludeTax: boolean; rateBasisPoints: number }
};

/** One placement of a model with only the active methods it allows. */
export type CatalogPlacement = {
  code: string
  methods: DecorationMethod[]
  title: string
};

/** An orderable model: active, with an image, and with its active fabrics, sizes and placements resolved. */
export type CatalogModel = {
  fabrics: Fabric[]
  image: Media
  model: HatModel
  placements: CatalogPlacement[]
  sizes: HatSize[]
};

/** What a customer can order now; the create operation re-resolves it inside its transaction. */
export type ResolvedCustomOrderCatalog = {
  models: CatalogModel[]
  settings: CustomOrderSettings
  shippingMethods: ShippingMethod[]
};

function activeDocs<Doc extends { active?: boolean | null; id: number }>(docs: Doc[]): Map<number, Doc> {
  return new Map(docs.filter((doc) => doc.active !== false).map((doc) => [doc.id, doc]));
}

function pick<Doc>(ids: (number | { id: number })[], active: Map<number, Doc>): Doc[] {
  return ids.flatMap((id) => {
    const doc = active.get(relationId(id));

    return doc ? [doc] : [];
  });
}

/** Fabrics with at least one available colour, carrying only their available colours. */
function withAvailableColors(fabrics: Fabric[]): Fabric[] {
  return fabrics.flatMap((fabric) => {
    const colors = fabric.colors.filter((color) => color.available !== false);

    return colors.length > 0 ? [{ ...fabric, colors, }] : [];
  });
}

function toCatalogModel(
  model: HatModel,
  active: { fabrics: Map<number, Fabric>; methods: Map<number, DecorationMethod>; sizes: Map<number, HatSize> },
): CatalogModel | null {
  const image = typeof model.image === "number" ? null : model.image;
  const fabrics = pick(model.allowedFabrics, active.fabrics);
  const sizes = pick(model.allowedSizes, active.sizes);
  const placements = (model.placements ?? []).flatMap((placement) => {
    const methods = pick(placement.allowedMethods, active.methods);

    return methods.length > 0 ? [{ code: placement.code, methods, title: placement.title, }] : [];
  });

  if (!image || fabrics.length === 0 || sizes.length === 0) return null;

  return { fabrics, image, model, placements, sizes, };
}

function findAll<Slug extends "decoration-methods" | "fabrics" | "hat-models" | "hat-sizes">(
  req: PayloadRequest,
  collection: Slug,
  depth: number,
) {
  return req.payload.find({
    collection,
    depth,
    overrideAccess: false,
    pagination: false,
    req,
    sort: ["sortOrder", "id"],
    where: { active: { equals: true, }, },
  });
}

/** Reads the orderable catalog, the custom-order settings, the store tax policy and the custom-order shipping methods. */
export async function readCustomOrderCatalog(req: PayloadRequest): Promise<ResolvedCustomOrderCatalog> {
  const [models, fabrics, sizes, methods, shippingMethods, settings, store] = await Promise.all([
    findAll(req, "hat-models", 1),
    findAll(req, "fabrics", 0),
    findAll(req, "hat-sizes", 0),
    findAll(req, "decoration-methods", 0),
    req.payload.find({
      collection: "shipping-methods",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      req,
      sort: ["sortOrder", "id"],
      where: { active: { equals: true, }, },
    }),
    readSettingsGlobal(req, "custom-order-settings", (raw) => settingsSchema.parse(raw)),
    readStoreSettings(req),
  ]);
  const active = {
    fabrics: activeDocs(withAvailableColors(fabrics.docs)),
    methods: activeDocs(methods.docs),
    sizes: activeDocs(sizes.docs),
  };

  return {
    models: models.docs.flatMap((model) => {
      const resolved = toCatalogModel(model, active);

      return resolved ? [resolved] : [];
    }),
    settings: { ...settings, tax: store.tax, },
    shippingMethods: shippingMethods.docs.filter((method) => isShippingMethodAvailableFor(method, "custom-order")),
  };
}

/** The artwork rules of the custom-order settings: the allowed extensions and the size limit of one file. */
export async function readArtworkRules(req: PayloadRequest): Promise<ArtworkRules> {
  const settings = await readSettingsGlobal(req, "custom-order-settings", (raw) => settingsSchema.parse(raw));

  return { allowedFileExtensions: settings.allowedFileExtensions, maxFileSizeMb: settings.maxFileSizeMb, };
}

function uniqueById<Doc extends { id: number }>(docs: Doc[]): Doc[] {
  return [...new Map(docs.map((doc) => [doc.id, doc])).values()];
}

export const getCatalogHandler: CustomOrderHandlers["getCatalog"] = async ({ req, }) => {
  const [catalog, policy] = await Promise.all([readCustomOrderCatalog(req), readCommercePolicy(req)]);
  const models = catalog.models.flatMap((entry) => {
    const image = toMedia(entry.image, req.url);

    return image ? [{ entry, image, }] : [];
  });

  return {
    decorationMethods: uniqueById(models.flatMap(({ entry, }) => entry.placements.flatMap(({ methods, }) => methods)))
      .map((method) => ({ id: method.id, title: method.title, unitPrice: method.unitPrice, })),
    fabrics: uniqueById(models.flatMap(({ entry, }) => entry.fabrics)).map((fabric) => ({
      boltLengthCm: fabric.boltLengthCm,
      boltPrice: fabric.boltPrice,
      colors: fabric.colors.map((color) => ({
        available: color.available !== false,
        code: color.code,
        hex: color.hex,
        title: color.title,
      })),
      id: fabric.id,
      title: fabric.title,
    })),
    models: models.map(({ entry: { fabrics, model, placements, sizes, }, image, }) => ({
      allowedFabricIds: fabrics.map(({ id, }) => id),
      allowedSizeIds: sizes.map(({ id, }) => id),
      consumptionCm: model.consumptionCm,
      description: model.description ?? null,
      id: model.id,
      image,
      laborPrice: model.laborPrice,
      minimumOrderQuantity: model.minimumOrderQuantity,
      placements: placements.map((placement) => ({
        allowedMethodIds: placement.methods.map(({ id, }) => id),
        code: placement.code,
        title: placement.title,
      })),
      slug: model.slug,
      title: model.title,
    })),
    settings: catalog.settings,
    shippingMethods: catalog.shippingMethods.map((method) => ({
      deliveryEstimate: method.deliveryEstimate,
      description: method.description ?? null,
      freeAbove: method.freeAbove ?? policy.shipping.freeShippingThreshold,
      id: method.id,
      maximumOrderAmount: method.maximumOrderAmount ?? null,
      minimumItemCount: method.minimumItemCount ?? null,
      minimumOrderAmount: method.minimumOrderAmount ?? null,
      paymentMode: method.paymentMode,
      price: method.price,
      provider: method.provider,
      provinces: method.provinces ?? [],
      title: method.title,
    })),
    sizes: uniqueById(models.flatMap(({ entry, }) => entry.sizes)).map((size) => ({ id: size.id, title: size.title, })),
  };
};
