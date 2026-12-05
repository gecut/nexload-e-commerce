import type { GlobalSlug, PayloadRequest, RequestContext } from "payload";

import { z } from "zod";

// Field schemas for settings readers: a stored value that is missing or invalid never fails the read,
// it falls back to the default the entity ships.

export function settingBoolean(fallback: boolean,) {
  return z.boolean().catch(fallback,);
}

export function settingEnum<const Value extends string>(values: readonly [Value, ...Value[]], fallback: Value,) {
  return z.enum(values,).catch(fallback,);
}

export function settingInteger(bounds: { maximum: number, minimum: number }, fallback: number,) {
  return z
    .number()
    .transform((value,) => Math.min(bounds.maximum, Math.max(bounds.minimum, Math.trunc(value,),),),)
    .catch(fallback,);
}

export function settingText(fallback: string, maxLength?: number,) {
  const text = z.string().trim().min(1,);

  return (maxLength === undefined ? text : text.max(maxLength,)).catch(fallback,);
}

export function settingNullableText() {
  return z
    .string()
    .trim()
    .transform((value,) => (value === "" ? null : value),)
    .nullable()
    .catch(null,);
}

export function settingNullableMoney() {
  return z.int().nonnegative().nullable().catch(null,);
}

const relationId = z.union([
  z.int().positive(),
  z.object({ id: z.int().positive(), },).transform((relation,) => relation.id,),
],);

/** A stored row list: a missing list reads as empty, and a row that fails its schema is dropped. */
export function settingRowList<Row extends z.ZodType>(row: Row,) {
  return z
    .array(z.unknown(),)
    .catch([],)
    .transform((items,) => items.flatMap((item,) => {
      try {
        const parsed = row.safeParse(item,);

        return parsed.success ? [parsed.data,] : [];
      } catch {
        // An entity transform throws on an invalid value (e.g. normalizeIranianMobile): drop the row like an invalid one.
        return [];
      }
    },),);
}

export function settingRelationIds() {
  return settingRowList(relationId,);
}

export function settingEnumList<const Value extends string>(
  values: readonly [Value, ...Value[]],
  fallback: readonly Value[],
) {
  const member = z.enum(values,);

  return z
    .array(z.unknown(),)
    .transform((items,) => [...new Set(items.flatMap((item,) => {
      const parsed = member.safeParse(item,);

      return parsed.success ? [parsed.data,] : [];
    },),),],)
    .catch([...fallback,],);
}

// A missing or `null` group reads as an empty group, so every field takes its default.
export function settingGroup<Shape extends z.ZodRawShape>(shape: Shape,) {
  return z.preprocess(
    (value,) => (typeof value === "object" && value !== null && !Array.isArray(value,) ? value : {}),
    z.object(shape,),
  );
}

// Reads a settings global as the system: depth 0, access overridden, inside the caller's transaction.
// Payload merges `context` into `req.context` for good; a caller that passes one removes its keys afterwards.
export async function readSettingsGlobal<Value>(
  req: PayloadRequest,
  slug: GlobalSlug,
  parse: (raw: unknown,) => Value,
  context?: RequestContext,
): Promise<Value> {
  const raw = await req.payload.findGlobal({
    slug,
    ...(context ? { context, } : {}),
    depth: 0,
    overrideAccess: true,
    req,
  },);

  return parse(raw,);
}
