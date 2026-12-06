import { type cmsOperations } from "@repo/contracts/cms";
import { commitTransaction, initTransaction, killTransaction, type PayloadRequest } from "payload";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { isUniqueViolation } from "../../shared/lib/postgres-errors.util";
import { isStaff } from "../../shared/lib/principal.access";
import { relationId } from "../../shared/lib/relation-id.util";
import { requireCustomer } from "../auth/customer-assertion.service";
import { readCommercePolicy } from "../settings/commerce-policy";
import { ratingSummary } from "./review-aggregates";

type ReviewHandlers = CMSOperationHandlers<typeof cmsOperations>["reviews"];

function customerName(customer: {
  firstName?: string | null
  lastName?: string | null
}): string | null {
  const value = [customer.firstName, customer.lastName].filter(Boolean).join(" ").trim();

  return value || null;
}

/**
 * The display names of the reviewers on one page of approved reviews. The public list is read by
 * anonymous callers, who cannot read the customers collection, so this one read overrides access:
 * it selects only the name fields and only for customers whose approved review the caller already
 * read with access applied. No other customer field leaves this function.
 */
async function reviewerNames(req: PayloadRequest, customerIds: number[]): Promise<Map<number, string | null>> {
  if (customerIds.length === 0) return new Map();
  const customers = await req.payload.find({
    collection: "customers",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    req,
    select: { firstName: true, lastName: true, },
    where: { id: { in: [...new Set(customerIds)], }, },
  });

  return new Map(customers.docs.map((customer) => [customer.id, customerName(customer)]));
}

/** Runs one review write in its own transaction, so the collection hooks apply the aggregate with it. */
async function inTransaction<T>(req: PayloadRequest, write: () => Promise<T>): Promise<T> {
  const started = await initTransaction(req);

  try {
    const result = await write();

    if (started) await commitTransaction(req);

    return result;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

export const reviewHandlers: ReviewHandlers = {
  async listForProduct({ input, req, }) {
    const products = await req.payload.find({
      collection: "products",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: { id: { equals: input.productId, }, },
    });
    const product = products.docs[0];
    const result = await req.payload.find({
      collection: "reviews",
      depth: 0,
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
    const names = await reviewerNames(req, result.docs.map((review) => relationId(review.customer)));

    return {
      items: result.docs.map((review) => {
        const customerId = relationId(review.customer);

        return {
          body: review.body,
          id: review.id,
          rating: review.rating,
          reviewer: {
            displayName: names.get(customerId) ?? null,
            id: customerId,
          },
          title: review.title ?? null,
          verifiedPurchase: review.verifiedPurchase === true,
        };
      }),
      page: result.page ?? input.page,
      rating: product ? ratingSummary(product.reviewCount, product.ratingSum) : null,
      totalItems: result.totalDocs,
      totalPages: result.totalPages,
    };
  },

  async moderate({ errors, input, req, }) {
    const staff = req.user;

    if (!staff || !isStaff(staff)) throw errors.FORBIDDEN();
    const review = await inTransaction(req, () => req.payload.update({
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
    }));

    return { reviewId: review.id, status: input.status, };
  },

  async submit({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customer);
    const { buyersOnly, } = (await readCommercePolicy(req)).reviews;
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

    if (buyersOnly && !verifiedItem) throw errors.FORBIDDEN();

    let review;

    try {
      // The reviews collection derives `verifiedPurchase` and the initial status (POL-6).
      review = await inTransaction(req, () => req.payload.create({
        collection: "reviews",
        data: {
          body: input.body,
          customer: Number(input.customer),
          orderItem: verifiedItem?.id ?? null,
          product: Number(input.product),
          rating: input.rating,
          title: input.title ?? null,
        },
        overrideAccess: false,
        req,
        user: req.user,
      }));
    } catch (error) {
      if (isUniqueViolation(error, { collection: "reviews", path: "product", })) throw errors.CONFLICT({ cause: error, });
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
