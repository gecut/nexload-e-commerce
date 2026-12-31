import * as z from "zod";

export const canonicalPhoneSchema = z.string().regex(/^\+989\d{9}$/u);
