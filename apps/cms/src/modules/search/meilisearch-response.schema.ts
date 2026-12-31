import * as z from "zod";

const facetCountsSchema = z.record(z.string(), z.number()).default({});

export const productSearchResponseSchema = z.object({
  facetDistribution: z
    .object({
      categorySlugs: facetCountsSchema,
      tagSlugs: facetCountsSchema,
    })
    .default({ categorySlugs: {}, tagSlugs: {} }),
  hits: z.array(z.object({ id: z.number() })),
  totalHits: z.number(),
});
