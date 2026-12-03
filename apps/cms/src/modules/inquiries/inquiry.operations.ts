import { type cmsOperations } from "@repo/contracts/cms";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

type InquiryHandlers = CMSOperationHandlers<typeof cmsOperations>["inquiries"];

function optionalValue(value: string | undefined): string | null {
  const normalized = value?.trim();

  return normalized ? normalized : null;
}

export const inquiryHandlers: InquiryHandlers = {
  async submitContact({ input, req, }) {
    const inquiry = await req.payload.create({
      collection: "inquiries",
      data: {
        email: optionalValue(input.email),
        fullName: input.fullName,
        kind: "contact",
        message: input.message,
        phone: input.phone,
        status: "new",
        subject: input.subject,
      },
      overrideAccess: false,
      req,
      user: req.user,
    });

    return { inquiryId: inquiry.id, received: true, };
  },

  async submitSupplierApplication({ input, req, }) {
    const inquiry = await req.payload.create({
      collection: "inquiries",
      data: {
        businessName: input.businessName,
        city: input.city,
        email: optionalValue(input.email),
        fullName: input.fullName,
        kind: "supplier",
        message: input.message,
        monthlyCapacity: optionalValue(input.monthlyCapacity),
        phone: input.phone,
        productCategories: input.productCategories,
        status: "new",
        website: optionalValue(input.website),
      },
      overrideAccess: false,
      req,
      user: req.user,
    });

    return { inquiryId: inquiry.id, received: true, };
  },
};
