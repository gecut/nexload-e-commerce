import type { CustomOrderConfigurationSnapshot } from "@repo/schema/custom-orders/configuration-snapshot";
import type { CustomOrderPricingInput } from "@repo/schema/custom-orders/pricing";

import type { CatalogModel, ResolvedCustomOrderCatalog } from "./catalog.operations";
import type { CustomOrderHandlers } from "./custom-order.types";

import { type ArtworkExtension, artworkExtension, type ArtworkUpload } from "./_file.service";

/** The order the customer chose; the artwork bytes arrive separately as `ArtworkUpload`s. */
type CreateInput = Omit<Parameters<CustomOrderHandlers["create"]>[0]["input"], "files">;

/** A selection the current catalog, settings or files do not allow; answered as BAD_REQUEST. */
export class CustomOrderSelectionError extends Error {
  constructor (
    readonly code:
      | "COLOR_UNAVAILABLE"
      | "CUSTOMER_PROFILE_INCOMPLETE"
      | "FABRIC_UNAVAILABLE"
      | "FILE_REJECTED"
      | "FILES_MISMATCH"
      | "MODEL_UNAVAILABLE"
      | "PLACEMENT_UNAVAILABLE"
      | "QUANTITY_BELOW_MINIMUM"
      | "SHIPPING_METHOD_UNAVAILABLE"
      | "SIZE_UNAVAILABLE",
  ) {
    super(`CUSTOM_ORDER_${code}`);
    this.name = "CustomOrderSelectionError";
  }
}

/** A selection resolved against the catalog: the pricing input, the snapshot without line totals and the files to write. */
export type ResolvedSelection = {
  pricing: CustomOrderPricingInput
  snapshot: Omit<CustomOrderConfigurationSnapshot, "appliedTier" | "colors" | "fabric"> & {
    colors: Omit<CustomOrderConfigurationSnapshot["colors"][number], "fullBolts" | "lineTotal">[]
    fabric: Omit<CustomOrderConfigurationSnapshot["fabric"], "capacity">
  }
  uploads: { extension: ArtworkExtension; upload: ArtworkUpload }[]
};

function findOrRefuse<Item>(
  items: Item[],
  predicate: (item: Item) => boolean,
  code: CustomOrderSelectionError["code"],
): Item {
  const found = items.find(predicate);

  if (found === undefined) throw new CustomOrderSelectionError(code);

  return found;
}

/** Every selected placement carries exactly one acceptable file, and no file names an unselected placement. */
function resolveUploads(
  placementCodes: string[],
  files: ArtworkUpload[],
  settings: ResolvedCustomOrderCatalog["settings"],
): ResolvedSelection["uploads"] {
  if (files.length !== placementCodes.length) throw new CustomOrderSelectionError("FILES_MISMATCH");

  return placementCodes.map((code) => {
    const upload = findOrRefuse(files, (file) => file.placementCode === code, "FILES_MISMATCH");
    const extension = artworkExtension(upload, settings);

    if (!extension) throw new CustomOrderSelectionError("FILE_REJECTED");

    return { extension, upload, };
  });
}

/** Resolves the input against the catalog the transaction read; throws CustomOrderSelectionError for anything it does not allow. */
export function resolveSelection(
  catalog: ResolvedCustomOrderCatalog,
  input: CreateInput,
  files: ArtworkUpload[],
): ResolvedSelection {
  const entry: CatalogModel = findOrRefuse(
    catalog.models,
    ({ model, }) => model.id === Number(input.modelId),
    "MODEL_UNAVAILABLE",
  );
  const fabric = findOrRefuse(entry.fabrics, ({ id, }) => id === Number(input.fabricId), "FABRIC_UNAVAILABLE");
  const colors = input.colors.map((color) => {
    const stored = findOrRefuse(fabric.colors, ({ code, }) => code === color.code, "COLOR_UNAVAILABLE");
    const sizes = color.sizes.map((size) => {
      const hatSize = findOrRefuse(entry.sizes, ({ id, }) => id === Number(size.sizeId), "SIZE_UNAVAILABLE");

      return { quantity: size.quantity, sizeId: hatSize.id, title: hatSize.title, };
    });

    return {
      code: stored.code,
      hex: stored.hex,
      quantity: sizes.reduce((sum, { quantity, }) => sum + quantity, 0),
      sizes,
      title: stored.title,
    };
  });
  const placements = input.placements.map((selected) => {
    const placement = findOrRefuse(entry.placements, ({ code, }) => code === selected.code, "PLACEMENT_UNAVAILABLE");
    const method = findOrRefuse(
      placement.methods,
      ({ id, }) => id === Number(selected.methodId),
      "PLACEMENT_UNAVAILABLE",
    );

    return {
      code: placement.code,
      methodId: method.id,
      methodTitle: method.title,
      title: placement.title,
      unitPrice: method.unitPrice,
    };
  });
  const { model, } = entry;
  const { settings, } = catalog;

  return {
    pricing: {
      colors: colors.map(({ code, quantity, }) => ({ colorCode: code, quantity, })),
      config: {
        depositRateBasisPoints: settings.depositRateBasisPoints,
        fullBoltDiscountBasisPoints: settings.fullBoltDiscountBasisPoints,
        quantityTiers: settings.quantityTiers,
        tax: settings.tax,
      },
      fabric: { boltLengthCm: fabric.boltLengthCm, boltPrice: fabric.boltPrice, },
      model: {
        consumptionCm: model.consumptionCm,
        laborPrice: model.laborPrice,
        minimumOrderQuantity: model.minimumOrderQuantity,
      },
      placementUnitPrices: placements.map(({ unitPrice, }) => unitPrice),
    },
    snapshot: {
      colors,
      fabric: {
        boltLengthCm: fabric.boltLengthCm,
        boltPrice: fabric.boltPrice,
        id: fabric.id,
        title: fabric.title,
      },
      fullBoltDiscountBasisPoints: settings.fullBoltDiscountBasisPoints,
      model: { consumptionCm: model.consumptionCm, id: model.id, laborPrice: model.laborPrice, title: model.title, },
      placements,
    },
    uploads: resolveUploads(placements.map(({ code, }) => code), files, settings),
  };
}
