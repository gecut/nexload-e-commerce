import type { PayloadRequest, RequiredDataFromCollectionSlug } from "payload";

import { availableShippingMethods, resolveProvinceCode, shippingCost } from "@repo/schema/checkout/shipping-policy";
import { configurationSnapshotSchema } from "@repo/schema/custom-orders/configuration-snapshot";
import { quoteCustomOrder } from "@repo/schema/custom-orders/pricing";
import { commitTransaction, initTransaction, killTransaction, NotFound } from "payload";
import { match } from "ts-pattern";

import { requireCustomer } from "@/modules/auth";
import { toShippingOption } from "@/modules/checkout";
import { readCommercePolicy } from "@/modules/settings";
import {
  cleanupStagedFiles,
  ensureTargetInvoice,
  isUniqueViolation,
  nextCustomOrderNumber,
  relationId,
  stagedFiles,
  writeCmsEvent,
} from "@/shared/lib";
import { isCMSOperationError } from "@nexload-sdk/payload-operations/errors";

import type { CustomOrder } from "../../generated/payload-types";
import type { CustomOrderHandlers } from "./custom-order.types";

import { type ArtworkUpload, stageArtworkFile } from "./_file.service";
import { CustomOrderSelectionError, resolveSelection } from "./_selection.service";
import { readCustomOrderCatalog } from "./catalog.operations";
import { toCustomOrderSummary } from "./custom-order.mapper";

type CreateArgs = Parameters<CustomOrderHandlers["create"]>[0];
type CreateErrors = CreateArgs["errors"];

async function findByIdempotencyKey(req: PayloadRequest, customerId: number, idempotencyKey: string): Promise<CustomOrder | null> {
  const result = await req.payload.find({
    collection: "custom-orders",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
    where: { and: [{ customer: { equals: customerId, }, }, { idempotencyKey: { equals: idempotencyKey, }, }], },
  });

  return result.docs[0] ?? null;
}

/** The operation error a create failure maps to; an unknown error is returned unchanged to be re-thrown. */
function createOperationError(errors: CreateErrors, error: unknown): unknown {
  if (isCMSOperationError(error)) return error;
  if (error instanceof CustomOrderSelectionError) return errors.BAD_REQUEST({ cause: error, });
  if (error instanceof NotFound) return errors.NOT_FOUND({ cause: error, });
  if (error instanceof Error && error.message === "ADDRESS_OWNER_MISMATCH") return errors.FORBIDDEN({ cause: error, });

  return error;
}

/**
 * Places a custom order with authoritative pricing in one transaction. An idempotency hit answers the stored order;
 * a quote that differs from the customer's expected totals answers CONFLICT with the new quote. Artwork files
 * written before a rollback are deleted again.
 */
export async function createCustomOrder({
  errors,
  files,
  input,
  req,
}: Pick<CreateArgs, "errors" | "req"> & { files: ArtworkUpload[]; input: Omit<CreateArgs["input"], "files"> }) {
  const customer = await requireCustomer(req, errors, input.customerId);
  const customerId = customer.id;
  const firstName = customer.firstName?.trim() ?? "";
  const lastName = customer.lastName?.trim() ?? "";
  const started = await initTransaction(req);
  const staged = stagedFiles(req, "custom-order-files");

  try {
    const existing = await findByIdempotencyKey(req, customerId, input.idempotencyKey);

    if (existing) {
      if (started) await commitTransaction(req);

      return toCustomOrderSummary(existing);
    }
    if (!firstName || !lastName) throw new CustomOrderSelectionError("CUSTOMER_PROFILE_INCOMPLETE");
    const catalog = await readCustomOrderCatalog(req);
    const selection = resolveSelection(catalog, input, files);
    const quote = match(quoteCustomOrder(selection.pricing))
      .with({ kind: "below-minimum", }, () => {
        throw new CustomOrderSelectionError("QUANTITY_BELOW_MINIMUM");
      })
      .with({ kind: "quote", }, (priced) => priced)
      .exhaustive();

    if (quote.orderTotal !== input.expectedOrderTotal || quote.depositAmount !== input.expectedDepositAmount) {
      throw errors.CONFLICT({ data: { quote, reason: "price-changed", }, });
    }
    const address = await req.payload.findByID({
      collection: "addresses",
      depth: 0,
      id: input.addressId,
      overrideAccess: false,
      req,
    });

    if (relationId(address.customer) !== customerId) throw new Error("ADDRESS_OWNER_MISMATCH");
    const policy = await readCommercePolicy(req);
    const shippingContext = {
      discountedSubtotal: quote.goodsTotal,
      globalFreeThreshold: policy.shipping.freeShippingThreshold,
      itemCount: quote.totalQuantity,
      provinceCode: resolveProvinceCode(address.province),
    };
    const shipping = availableShippingMethods(catalog.shippingMethods.map(toShippingOption), shippingContext)
      .find(({ id, }) => id === Number(input.shippingMethodId));

    if (!shipping) throw new CustomOrderSelectionError("SHIPPING_METHOD_UNAVAILABLE");
    const shippingAmount = shippingCost(shipping, shippingContext);
    const linesByColor = new Map(quote.lines.map((line) => [line.colorCode, line]));
    const configurationSnapshot = configurationSnapshotSchema.parse({
      ...selection.snapshot,
      appliedTier: quote.appliedTier,
      colors: selection.snapshot.colors.map((color) => ({
        ...color,
        fullBolts: linesByColor.get(color.code)?.fullBolts,
        lineTotal: linesByColor.get(color.code)?.lineTotal,
      })),
      fabric: { ...selection.snapshot.fabric, capacity: quote.capacity, },
    });
    const actorName = `${firstName} ${lastName}`;
    const order = await req.payload.create({
      collection: "custom-orders",
      data: {
        adjustmentTotal: 0,
        configurationSnapshot,
        customer: customerId,
        customerSnapshot: { firstName, lastName, phone: customer.phone, },
        depositAmount: quote.depositAmount,
        depositDeadline: new Date(Date.now() + catalog.settings.depositTimeoutHours * 3_600_000).toISOString(),
        depositRateBasisPoints: catalog.settings.depositRateBasisPoints,
        goodsTotal: quote.goodsTotal,
        idempotencyKey: input.idempotencyKey,
        notes: input.notes ?? null,
        number: await nextCustomOrderNumber(req),
        orderTotal: quote.orderTotal,
        shippingAddressSnapshot: {
          addressLine: address.addressLine,
          city: address.city,
          plaque: address.plaque,
          postalCode: address.postalCode,
          province: address.province,
          recipientFirstName: address.recipientFirstName,
          recipientLastName: address.recipientLastName,
          recipientPhone: address.recipientPhone,
          unit: address.unit ?? null,
        },
        shippingAmount,
        shippingMethodSnapshot: {
          code: shipping.method.code,
          deliveryEstimate: shipping.method.deliveryEstimate,
          freeAbove: shipping.freeAbove,
          paymentMode: shipping.paymentMode,
          price: shippingAmount,
          provider: shipping.method.provider,
          title: shipping.method.title,
          trackingUrlTemplate: shipping.method.trackingUrlTemplate ?? null,
        },
        status: "awaiting-deposit",
        taxAddedToTotal: quote.taxAddedToTotal,
        taxAmount: quote.taxAmount,
        taxSnapshot: quote.taxSnapshot,
        totalQuantity: quote.totalQuantity,
      } satisfies RequiredDataFromCollectionSlug<"custom-orders">,
      overrideAccess: false,
      req,
      user: req.user,
    });

    for (const { extension, upload, } of selection.uploads) {
      await stageArtworkFile(req, staged, {
        customOrderId: order.id,
        extension,
        upload,
        uploadedBy: { id: String(customerId), name: actorName, type: "customer", },
      });
    }
    await req.payload.create({
      collection: "custom-order-events",
      data: {
        actor: "customer",
        actorId: String(customerId),
        actorName,
        customOrder: order.id,
        fromStatus: null,
        metadata: {},
        toStatus: "awaiting-deposit",
        type: "placed",
      },
      // Deliberate overrideAccess exception: custom-order events have no create access; the customer is checked above.
      overrideAccess: true,
      req,
    });
    // The deposit is collected through an SDK invoice that expires with the deposit deadline; no deposit, no invoice.
    if (order.depositAmount > 0) await ensureTargetInvoice(req, { customOrderId: order.id, purpose: "deposit", targetType: "custom-order", });

    if (started) await commitTransaction(req);

    return toCustomOrderSummary(order);
  } catch (error) {
    if (started) await killTransaction(req);
    await cleanupStagedFiles(staged);
    if (isUniqueViolation(error, { collection: "custom-orders", path: "idempotency", })) {
      // A parallel call with the same key committed first: answer with its order.
      const order = await findByIdempotencyKey(req, customerId, input.idempotencyKey);

      if (order) {
        writeCmsEvent(
          "info",
          { customOrderId: order.id, event: "custom-order.placement.replayed", outcome: "idempotent-replay", },
          "Custom-order placement answered with the order of a parallel call",
        );

        return toCustomOrderSummary(order);
      }
    }
    throw createOperationError(errors, error);
  }
}
