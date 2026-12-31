import * as z from "zod";

export const pageNumberSchema = z.number().int()
  .positive()
  .default(1);
export const pageSizeSchema = z.number().int()
  .min(1)
  .max(100)
  .default(24);

export const pageInputSchema = z.object({
  page: z.coerce.number().int()
    .positive()
    .default(1),
  pageSize: z.coerce.number().int()
    .min(1)
    .max(100)
    .default(24),
});
