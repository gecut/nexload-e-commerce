import * as z from "zod";

export const moneyAmountSchema = z.number().int()
  .nonnegative();
