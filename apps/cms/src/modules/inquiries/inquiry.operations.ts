import type { PayloadRequest, RequiredDataFromCollectionSlug } from "payload";

import { type cmsOperations } from "@repo/contracts/cms";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

type InquiryHandlers = CMSOperationHandlers<typeof cmsOperations>["inquiries"];

function optionalValue(value: string | undefined): string | null {
  const normalized = value?.trim();

  return normalized ? normalized : null;
}

/** Creates the inquiry and its `inquiry.submitted` outbox row in one transaction. */
async function submitInquiry(
  req: PayloadRequest,
  data: RequiredDataFromCollectionSlug<"inquiries">,
): Promise<{ inquiryId: number; received: true }> {
  const started = await initTransaction(req);

  try {
    const inquiry = await req.payload.create({
      collection: "inquiries",
      data,
      overrideAccess: false,
      req,
      user: req.user,
    });

    await req.payload.create({
      collection: "outbox-events",
      data: {
        aggregate: "inquiry",
        aggregateId: String(inquiry.id),
        nextAttemptAt: new Date().toISOString(),
        payload: { inquiryId: inquiry.id, },
        status: "pending",
        type: "inquiry.submitted",
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    if (started) await commitTransaction(req);

    return { inquiryId: inquiry.id, received: true, };
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

export const inquiryHandlers: InquiryHandlers = {
  async submitContact({ input, req, }) {
    return submitInquiry(req, {
      email: optionalValue(input.email),
      fullName: input.fullName,
      kind: "contact",
      message: input.message,
      phone: input.phone,
      status: "new",
      subject: input.subject,
    });
  },

  async submitSupplierApplication({ input, req, }) {
    return submitInquiry(req, {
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
    });
  },
};
