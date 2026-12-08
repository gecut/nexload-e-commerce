import { z } from "zod";

const snapshotIdSchema = z.union([
  z.number().int().safe().positive(),
  z.string().trim().min(1),
]);
const nonEmptyStringSchema = z.string().trim().min(1);
const positiveIntSchema = z.number().int().safe().min(1);
const nonNegativeMoneySchema = z.number().int().safe().nonnegative();
const basisPointsSchema = z.number().int().min(0).max(10_000);
const hexColorSchema = z.string().trim().regex(/^#[0-9a-f]{6}$/i);

const configurationSnapshotSizeSchema = z.object({
  quantity: positiveIntSchema,
  sizeId: snapshotIdSchema,
  title: nonEmptyStringSchema,
});

const configurationSnapshotColorSchema = z.object({
  code: nonEmptyStringSchema,
  fullBolts: z.boolean(),
  hex: hexColorSchema,
  lineTotal: nonNegativeMoneySchema,
  quantity: positiveIntSchema,
  sizes: z.array(configurationSnapshotSizeSchema).min(1),
  title: nonEmptyStringSchema,
});

const configurationSnapshotPlacementSchema = z.object({
  code: nonEmptyStringSchema,
  methodId: snapshotIdSchema,
  methodTitle: nonEmptyStringSchema,
  title: nonEmptyStringSchema,
  unitPrice: nonNegativeMoneySchema,
});

export const configurationSnapshotSchema = z.object({
  appliedTier: z.object({
    discountBasisPoints: z.number().int().min(1).max(10_000),
    minimumQuantity: positiveIntSchema,
  }).nullable(),
  colors: z.array(configurationSnapshotColorSchema).min(1),
  fabric: z.object({
    boltLengthCm: positiveIntSchema,
    boltPrice: nonNegativeMoneySchema,
    capacity: positiveIntSchema,
    id: snapshotIdSchema,
    title: nonEmptyStringSchema,
  }),
  fullBoltDiscountBasisPoints: basisPointsSchema,
  model: z.object({
    consumptionCm: positiveIntSchema,
    id: snapshotIdSchema,
    laborPrice: nonNegativeMoneySchema,
    title: nonEmptyStringSchema,
  }),
  placements: z.array(configurationSnapshotPlacementSchema),
});

export type CustomOrderConfigurationSnapshot = z.infer<typeof configurationSnapshotSchema>;
