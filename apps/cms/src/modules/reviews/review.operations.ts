import { type cmsOperations } from "@repo/contracts/cms";
import { ValidationError } from "payload";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { isStaff } from "../access";
import { hasValidCustomerAssertion } from "../customer-assertion";

type ReviewHandlers = CMSOperationHandlers<typeof cmsOperations>["reviews"];

function isUniqueViolation(error: unknown): boolean {
  if (
    error instanceof ValidationError
    && error.data.collection === "reviews"
    && error.data.errors.some(({ path, }) => (
      path.includes("customer") && path.includes("product")
    ))
  ) return true;
  const visited = new Set<unknown>();
  let current: unknown = error;

  while (current && typeof current === "object" && !visited.has(current)) {
    visited.add(current);
    if ("code" in current && current.code === "23505") return true;
    current = "cause" in current ? current.cause : undefined;
  }

  return false;
}

function customerName(customer: {
  firstName?: string | null
  lastName?: string | null
}): string | null {
  const value = [customer.firstName, customer.lastName].filter(Boolean).join(" ").trim();

  return value || null;
}

export const reviewHandlers: ReviewHandlers = {
  async listForProduct({ input, req, }) {
    const result = await req.payload.find({
      collection: "reviews",
      depth: 1,
      limit: input.pageSize,
      overrideAccess: false,
      page: input.page,
      req,
      sort: "-createdAt",
      where: {
        and: [
          { product: { equals: input.productId, }, },
          { status: { equals: "approved", }, }
        ],
      },
    });

    return {
      items: result.docs.flatMap((review) => {
        if (typeof review.customer === "number") return [];

        return [{
          body: review.body,
          id: review.id,
          rating: review.rating,
          reviewer: {
            displayName: customerName(review.customer),
            id: review.customer.id,
          },
          title: review.title ?? null,
          verifiedPurchase: review.verifiedPurchase === true,
        }];
      }),
      page: result.page ?? input.page,
      totalItems: result.totalDocs,
      totalPages: result.totalPages,
    };
  },

  async moderate({ errors, input, req, }) {
    const staff = req.user;

    if (!staff || !isStaff(staff)) throw errors.FORBIDDEN();
    const review = await req.payload.update({
      collection: "reviews",
      data: {
        moderatedAt: new Date().toISOString(),
        moderatedBy: staff.id,
        status: input.status,
      },
      id: input.reviewId,
      overrideAccess: false,
      req,
      user: req.user,
    });

    return { reviewId: review.id, status: input.status, };
  },

  async submit({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customer)) throw errors.FORBIDDEN();
    const orderItems = await req.payload.find({
      collection: "order-items",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      sort: "id",
      where: {
        and: [
          { "order.customer": { equals: input.customer, }, },
          { "order.status": { in: ["paid", "processing", "shipped", "delivered"], }, },
          { product: { equals: input.product, }, }
        ],
      },
    });
    const verifiedItem = orderItems.docs[0];

    if (!verifiedItem) throw errors.FORBIDDEN();

    let review;

    try {
      review = await req.payload.create({
        collection: "reviews",
        data: {
          body: input.body,
          customer: Number(input.customer),
          orderItem: verifiedItem.id,
          product: Number(input.product),
          rating: input.rating,
          title: input.title ?? null,
        },
        overrideAccess: false,
        req,
        user: req.user,
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw errors.CONFLICT({ cause: error, });
      throw error;
    }
    const customer = await req.payload.findByID({
      collection: "customers",
      depth: 0,
      id: input.customer,
      overrideAccess: false,
      req,
    });

    return {
      body: review.body,
      id: review.id,
      rating: review.rating,
      reviewer: {
        displayName: customerName(customer),
        id: customer.id,
      },
      title: review.title ?? null,
      verifiedPurchase: review.verifiedPurchase === true,
    };
  },
};
