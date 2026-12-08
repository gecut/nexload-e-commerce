import { z } from "zod";

type QueryValue = string | string[] | undefined;

export type BlogSearchParams = {
  category?: string;
  page: number;
  q?: string;
};

const categorySchema = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .optional()
  .catch(undefined);
const searchSchema = z.string().trim().max(200).optional().catch(undefined);
const pageSchema = z.coerce.number().int().min(1).catch(1);

function first(value: QueryValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** The blog query is untrusted input: an invalid or blank value means no filter, and an invalid page is the first one. */
export function readBlogSearchParams(
  query: Record<string, QueryValue>,
): BlogSearchParams {
  const category = categorySchema.parse(first(query.category));
  const q = searchSchema.parse(first(query.q));

  return {
    ...(category ? { category } : {}),
    page: pageSchema.parse(first(query.page) ?? 1),
    ...(q ? { q } : {}),
  };
}
