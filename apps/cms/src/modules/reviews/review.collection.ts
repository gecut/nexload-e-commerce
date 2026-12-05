import type {
  Access,
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
  CollectionConfig,
  FieldAccess,
  RequestContext,
} from "payload";

import { sql } from "@payloadcms/db-postgres";
import { reviewEntity } from "@repo/schema/reviews/review";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import type { Review } from "../../generated/payload-types";

import { postgresTransaction } from "../../lib/postgres-transaction";
import { relationId } from "../../lib/relation-id";
import { isAdmin, isService, isStaff, publishedOrStaff, serverOnlyField, staffOnly } from "../access";
import { reviewTags } from "../integration/revalidation-rules";
import { revalidator } from "../integration/revalidator";
import { readCommercePolicy } from "../settings/commerce-policy";
import { aggregateDelta } from "./review-aggregates";

type ReviewStatus = NonNullable<Review["status"]>;

const createVerifiedReview: Access = ({ req, }) =>
  isAdmin(req.user) || isService(req.user, "commerce:write");
const staffField: FieldAccess = ({ req, }) => isStaff(req.user);

/** The `req.context` key that carries each review's status under its row lock from `beforeChange` to `afterChange`. */
const lockedStatusesKey = "reviewLockedStatuses";

function lockedStatuses(context: RequestContext): Map<number, ReviewStatus> {
  const existing = context[lockedStatusesKey];

  if (existing instanceof Map) return existing as Map<number, ReviewStatus>;
  const created = new Map<number, ReviewStatus>();

  context[lockedStatusesKey] = created;

  return created;
}

/** POL-6: the server derives the purchase badge and, for a non-staff caller, the initial status. */
const deriveCreatedReview: CollectionBeforeChangeHook<Review> = async ({ data, operation, req, }) => {
  if (operation !== "create") return data;
  data.verifiedPurchase = data.orderItem != null;
  if (!isStaff(req.user)) {
    const { approvalRequired, } = (await readCommercePolicy(req)).reviews;

    data.status = approvalRequired ? "pending" : "approved";
  }

  return data;
};

/** Locks the review row so the status this update replaces is the one the aggregate already counts. */
const lockPreviousStatus: CollectionBeforeChangeHook<Review> = async ({ context, operation, originalDoc, req, }) => {
  if (operation !== "update" || !originalDoc) return;
  const locked = await postgresTransaction(req).execute<{ status: ReviewStatus }>(sql`
    SELECT status FROM reviews WHERE id = ${originalDoc.id} FOR UPDATE
  `);
  const status = locked.rows[0]?.status;

  if (!status) return;
  lockedStatuses(context).set(originalDoc.id, status);
};

/** Applies the approved-review delta to the product with one statement in the write's transaction. */
const applyRatingAggregate: CollectionAfterChangeHook<Review> = async ({ context, doc, operation, req, }) => {
  const statuses = lockedStatuses(context);
  const previous = operation === "create" ? null : statuses.get(doc.id) ?? null;

  statuses.delete(doc.id);
  const delta = aggregateDelta(previous, doc.status ?? "pending", doc.rating);

  if (delta.count === 0) return doc;
  await postgresTransaction(req).execute(sql`
    UPDATE products
    SET review_count = review_count + ${delta.count}, rating_sum = rating_sum + ${delta.sum}
    WHERE id = ${relationId(doc.product)}
  `);

  return doc;
};

const fields = payloadFields(reviewEntity).all();

for (const field of fields) {
  if (!("name" in field)) continue;
  const access = "access" in field ? field.access : undefined;

  if (field.name === "verifiedPurchase") {
    Object.assign(field, { access: {
      ...access,
      create: serverOnlyField,
      update: serverOnlyField,
    }, });
  }
  // R-7: a status change is the only input of the product's rating aggregate.
  if (["rating", "product", "customer", "orderItem"].includes(field.name)) {
    Object.assign(field, { access: { ...access, update: serverOnlyField, }, });
  }
  if (["status", "moderatedBy", "moderatedAt"].includes(field.name)) {
    Object.assign(field, { access: {
      ...access,
      create: staffField,
      update: staffField,
    }, });
  }
}

const reviewRevalidation = revalidator.hooks("reviews", {
  isPublic: (doc,) => doc.status === "approved",
  tags: ({ doc, },) => reviewTags(doc,),
},);

export const Reviews: CollectionConfig = {
  slug: "reviews",
  labels: { plural: "دیدگاه‌ها", singular: "دیدگاه", },
  defaultSort: "-createdAt",
  access: {
    create: createVerifiedReview,
    delete: () => false,
    read: publishedOrStaff("status", "approved"),
    update: staffOnly,
  },
  admin: {
    defaultColumns: ["product", "customer", "rating", "status", "createdAt"],
    group: "فروش و سفارش",
    useAsTitle: "title",
  },
  fields,
  hooks: {
    ...reviewRevalidation,
    afterChange: [applyRatingAggregate, ...reviewRevalidation.afterChange],
    beforeChange: [deriveCreatedReview, lockPreviousStatus],
  },
  indexes: [{ fields: ["customer", "product"], unique: true }],
};
