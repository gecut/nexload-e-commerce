import { oc } from "@orpc/contract";
import { contactInquiryInputSchema, supplierInquiryInputSchema } from "@repo/schema";
import * as z from "zod";

export const inquiriesApiContract = {
  submitContact: oc.route({ method: "POST", path: "/inquiries/contact", })
    .input(contactInquiryInputSchema)
    .output(z.object({
      inquiryId: z.union([
        z.string(),
        z.number()
      ]),
      received: z.literal(true),
    })),
  submitSupplierApplication: oc.route({ method: "POST", path: "/inquiries/supplier", })
    .input(supplierInquiryInputSchema)
    .output(z.object({
      inquiryId: z.union([
        z.string(),
        z.number()
      ]),
      received: z.literal(true),
    })),
};
