import * as z from "zod";

export const IDSchema = z.number().min(1);

export const CoercedIDSchema = z.coerce
  .number()
  .int("شناسه باید عدد صحیح باشد.")
  .positive("شناسه معتبر نیست.");

export const SlugSchema = z.string().min(1);

export const PaginationSchema: z.ZodObject<
  {
    page: z.ZodDefault<z.ZodNumber>
    limit: z.ZodDefault<z.ZodNumber>
  },
  z.core.$strip
> = z.object({
  page: z.number().min(1)
    .default(1),
  limit: z.number().min(1)
    .max(100)
    .default(24),
});

export const PaginationQuerySchema = z.object({
  page: z.coerce
    .number()
    .int("شماره صفحه باید عدد صحیح باشد.")
    .min(1)
    .default(1),
  limit: z.coerce
    .number()
    .int("تعداد آیتم‌ها باید عدد صحیح باشد.")
    .min(1)
    .max(100)
    .default(24),
});
