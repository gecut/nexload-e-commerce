import { sql } from "@payloadcms/db-postgres";
import { cmsOperations } from "@repo/contracts/cms";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import {
  lockProductsForPricing,
  postgresTransaction,
} from "../../lib/postgres-transaction";
import { quotePricingItems } from "../catalog/pricing-resolver";
import { hasValidCustomerAssertion } from "../customer-assertion";

import type {
  Address,
  Cart,
  CartItem,
  Customer,
  Discount,
  Order,
  Product,
  ProductVariant,
  ShippingMethod,
} from "../../generated/payload-types";
import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";
import type { PayloadRequest, RequiredDataFromCollectionSlug } from "payload";

type CheckoutHandlers = CMSOperationHandlers<typeof cmsOperations>["checkout"];

type ResolvedItem = {
  appliedTier: {
    id: number
    maximumQuantity: number | null
    minimumQuantity: number
  } | null
  baseUnitPrice: number
  item: CartItem
  lineTotal: number
  product: Product
  pricingSource: "base" | "tier"
  quantity: number
  unitPrice: number
  variant: ProductVariant
};

type ResolvedCheckout = {
  address: Address
  cart: Cart
  customer: Customer
  discount: Discount | null
  discountAmount: number
  finalAmount: number
  items: ResolvedItem[]
  shipping: ShippingMethod
  shippingAmount: number
  subtotal: number
};

function relationId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}

async function reserveStock(
  req: PayloadRequest,
  variantId: number,
  quantity: number,
): Promise<void> {
  const result = await postgresTransaction(req).execute<{ id: number }>(sql`
    UPDATE product_variants
    SET stock_quantity = stock_quantity - ${quantity}, updated_at = now()
    WHERE id = ${variantId}
      AND active = true
      AND stock_quantity >= ${quantity}
    RETURNING id
  `);
  if (result.rows.length !== 1) throw new Error("INSUFFICIENT_STOCK");
}

async function nextOrderNumber(req: PayloadRequest): Promise<string> {
  const settings = await req.payload.findGlobal({
    depth: 0,
    overrideAccess: false,
    req,
    slug: "store-settings",
  });
  const sequence = await postgresTransaction(req).execute<{ value: string }>(sql`
    SELECT nextval('commerce_order_number_seq')::text AS value
  `);
  const value = sequence.rows[0]?.value;
  if (typeof value !== "string") throw new Error("ORDER_SEQUENCE_UNAVAILABLE");
  return `${settings.orderNumberPrefix}-${value.padStart(8, "0")}`;
}

async function enforceDiscountLimits(
  req: PayloadRequest,
  discount: Discount,
  customerId: string | number,
) {
  await postgresTransaction(req).execute(sql`
    SELECT id FROM discounts WHERE id = ${discount.id} FOR UPDATE
  `);
  const total = await req.payload.count({
    collection: "discount-redemptions",
    overrideAccess: false,
    req,
    where: { discount: { equals: discount.id, }, },
  });
  const customer = await req.payload.count({
    collection: "discount-redemptions",
    overrideAccess: false,
    req,
    where: {
      and: [
        { discount: { equals: discount.id, }, },
        { customer: { equals: customerId, }, }
      ],
    },
  });
  if (discount.usageLimit && total.totalDocs >= discount.usageLimit) {
    throw new Error("DISCOUNT_USAGE_LIMIT");
  }
  if (discount.perCustomerLimit && customer.totalDocs >= discount.perCustomerLimit) {
    throw new Error("DISCOUNT_CUSTOMER_LIMIT");
  }
}

function toOrderSummary(order: Order) {
  const status = order.status ?? "pending-payment";
  const availableActions: Array<"cancel" | "pay"> = [];
  if (status === "pending-payment") availableActions.push("pay", "cancel");

  return {
    availableActions,
    finalAmount: order.finalAmount ?? 0,
    id: order.id,
    status,
  };
}

async function resolveCheckout(
  req: PayloadRequest,
  customerId: string | number,
  addressId: string | number,
  shippingMethodId: string | number | undefined,
  discountCode?: string,
  lockPricing = false,
): Promise<ResolvedCheckout> {
  const carts = await req.payload.find({
    collection: "carts",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
    where: {
      and: [
        { customer: { equals: customerId, }, },
        { status: { equals: "active", }, }
      ],
    },
  });
  const address = await req.payload.findByID({
    collection: "addresses",
    depth: 0,
    id: addressId,
    overrideAccess: false,
    req,
  });
  const shipping = await (shippingMethodId === undefined
    ? req.payload.find({
      collection: "shipping-methods",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      sort: "sortOrder",
      where: { active: { equals: true, }, },
    }).then((result) => result.docs[0] ?? null)
    : req.payload.findByID({
      collection: "shipping-methods",
      depth: 0,
      id: shippingMethodId,
      overrideAccess: false,
      req,
    }));
  const customer = await req.payload.findByID({
    collection: "customers",
    depth: 0,
    id: customerId,
    overrideAccess: false,
    req,
  });
  const cart = carts.docs[0];
  if (!cart) throw new Error("ACTIVE_CART_NOT_FOUND");
  if (relationId(address.customer) !== Number(customerId)) {
    throw new Error("ADDRESS_OWNER_MISMATCH");
  }
  if (!shipping || shipping.active === false) throw new Error("SHIPPING_METHOD_INACTIVE");
  if (!customer.firstName?.trim() || !customer.lastName?.trim()) {
    throw new Error("CUSTOMER_PROFILE_INCOMPLETE");
  }

  const cartItems = await req.payload.find({
    collection: "cart-items",
    depth: 2,
    overrideAccess: false,
    pagination: false,
    req,
    where: { cart: { equals: cart.id, }, },
  });
  let baseItems = cartItems.docs.map((item) => {
    if (typeof item.variant === "number" || typeof item.variant.product === "number") {
      throw new Error("CART_VARIANT_NOT_POPULATED");
    }
    const variant = item.variant;
    const product = variant.product;
    if (typeof product === "number") throw new Error("CART_VARIANT_NOT_POPULATED");
    if (variant.active === false || (variant.stockQuantity ?? 0) < item.quantity) {
      throw new Error("INSUFFICIENT_STOCK");
    }
    return {
      item,
      product,
      quantity: item.quantity,
      variant,
    };
  });
  if (baseItems.length === 0) throw new Error("EMPTY_CART");
  if (lockPricing) {
    await lockProductsForPricing(
      req,
      baseItems.map(({ product, }) => product.id),
    );
    const refreshedVariants = await req.payload.find({
      collection: "product-variants",
      depth: 1,
      overrideAccess: false,
      pagination: false,
      req,
      where: { id: { in: baseItems.map(({ variant, }) => variant.id), }, },
    });
    const variantsById = new Map(refreshedVariants.docs.map((variant) => [variant.id, variant]));
    baseItems = baseItems.map((item) => {
      const variant = variantsById.get(item.variant.id);
      if (!variant || typeof variant.product === "number") {
        throw new Error("CART_VARIANT_NOT_POPULATED");
      }
      if (variant.active === false || (variant.stockQuantity ?? 0) < item.quantity) {
        throw new Error("INSUFFICIENT_STOCK");
      }
      return { ...item, product: variant.product, variant, };
    });
  }
  const pricing = await quotePricingItems(
    req,
    baseItems.map(({ product, quantity, variant, }) => ({
      baseUnitPrice: variant.price ?? 0,
      productId: product.id,
      quantity,
      variantId: variant.id,
    })),
  );
  const items: ResolvedItem[] = baseItems.map((item, index) => {
    const line = pricing.lineQuotes[index];
    if (!line) throw new Error("PRICING_QUOTE_INCOMPLETE");
    return {
      ...item,
      appliedTier: line.appliedTier,
      baseUnitPrice: line.baseUnitPrice,
      lineTotal: line.lineTotal,
      pricingSource: line.pricingSource,
      unitPrice: line.effectiveUnitPrice,
    };
  });
  const subtotal = pricing.subtotal;
  let discount: Discount | null = null;
  let discountAmount = 0;
  if (discountCode) {
    const discounts = await req.payload.find({
      collection: "discounts",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: {
        and: [
          { code: { equals: discountCode.toLowerCase(), }, },
          { active: { equals: true, }, }
        ],
      },
    });
    discount = discounts.docs[0] ?? null;
    const now = Date.now();
    if (
      discount
      && Date.parse(discount.startsAt) <= now
      && Date.parse(discount.endsAt) >= now
      && subtotal >= (discount.minSubtotal ?? 0)
    ) {
      discountAmount = discount.kind === "percentage"
        ? Math.floor(subtotal * (discount.basisPoints ?? 0) / 10_000)
        : Math.min(subtotal, discount.fixedAmount ?? 0);
      if (discount.maxDiscount) {
        discountAmount = Math.min(discountAmount, discount.maxDiscount);
      }
    } else {
      discount = null;
    }
  }

  const shippingAmount = shipping.freeAbove && subtotal >= shipping.freeAbove
    ? 0
    : shipping.price ?? 0;
  return {
    address,
    cart,
    customer,
    discount,
    discountAmount,
    finalAmount: Math.max(0, subtotal + shippingAmount - discountAmount),
    items,
    shipping,
    shippingAmount,
    subtotal,
  };
}

export const checkoutHandlers: CheckoutHandlers = {
  async placeOrder({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
    const existing = await req.payload.find({
      collection: "orders",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: {
        and: [
          { customer: { equals: input.customerId, }, },
          { idempotencyKey: { equals: input.idempotencyKey, }, }
        ],
      },
    });
    if (existing.docs[0]) {
      const summary = toOrderSummary(existing.docs[0]);
      if (summary.status !== "pending-payment") throw errors.CONFLICT();
      return { ...summary, status: "pending-payment", };
    }

    const started = await initTransaction(req);
    try {
      const checkout = await resolveCheckout(
        req,
        input.customerId,
        input.addressId,
        input.shippingMethodId,
        input.discountCode,
        true,
      );
      if (checkout.discount) {
        await enforceDiscountLimits(req, checkout.discount, input.customerId);
      }
      const number = await nextOrderNumber(req);
      const settings = await req.payload.findGlobal({
        depth: 0,
        overrideAccess: false,
        req,
        slug: "store-settings",
      });
      const selectedDiscount = checkout.discount;
      if (selectedDiscount && !selectedDiscount.kind) {
        throw errors.CONFLICT();
      }
      const discountSnapshot = selectedDiscount && selectedDiscount.kind
        ? {
          amount: checkout.discountAmount,
          code: selectedDiscount.code,
          kind: selectedDiscount.kind,
          value: selectedDiscount.kind === "percentage"
            ? selectedDiscount.basisPoints ?? 0
            : selectedDiscount.fixedAmount ?? 0,
        }
        : undefined;
      const orderData = {
          customer: Number(input.customerId),
          customerSnapshot: {
            firstName: checkout.customer.firstName ?? "",
            lastName: checkout.customer.lastName ?? "",
            phone: checkout.customer.phone,
          },
          discountAmount: checkout.discountAmount,
          discountSnapshot,
          finalAmount: checkout.finalAmount,
          idempotencyKey: input.idempotencyKey,
          number,
          paymentDeadline: new Date(
            Date.now() + (settings.paymentTimeoutMinutes ?? 15) * 60_000,
          ).toISOString(),
          shippingAddressSnapshot: {
            addressLine: checkout.address.addressLine,
            city: checkout.address.city,
            plaque: checkout.address.plaque,
            postalCode: checkout.address.postalCode,
            province: checkout.address.province,
            recipientFirstName: checkout.address.recipientFirstName,
            recipientLastName: checkout.address.recipientLastName,
            recipientPhone: checkout.address.recipientPhone,
            unit: checkout.address.unit ?? null,
          },
          shippingAmount: checkout.shippingAmount,
          shippingMethodSnapshot: {
            code: checkout.shipping.code,
            deliveryEstimate: checkout.shipping.deliveryEstimate,
            freeAbove: checkout.shipping.freeAbove ?? null,
            price: checkout.shippingAmount,
            title: checkout.shipping.title,
          },
          status: "pending-payment",
          subtotal: checkout.subtotal,
      } satisfies RequiredDataFromCollectionSlug<"orders">;
      const order = await req.payload.create({
        collection: "orders",
        data: orderData,
        overrideAccess: false,
        req,
        user: req.user,
      });

      for (const resolved of checkout.items) {
        await req.payload.create({
          collection: "order-items",
          data: {
            lineTotal: resolved.lineTotal,
            order: order.id,
            product: resolved.product.id,
            productSnapshot: {
              options: resolved.variant.options ?? [],
              productId: String(resolved.product.id),
              sku: resolved.variant.sku,
              slug: resolved.product.slug,
              title: resolved.product.title,
              variantId: String(resolved.variant.id),
              variantTitle: resolved.variant.title,
            },
            quantity: resolved.quantity,
            pricingSnapshot: {
              baseUnitPrice: resolved.baseUnitPrice,
              effectiveUnitPrice: resolved.unitPrice,
              maximumQuantity: resolved.appliedTier?.maximumQuantity ?? null,
              minimumQuantity: resolved.appliedTier?.minimumQuantity ?? null,
              source: resolved.pricingSource,
              tierId: resolved.appliedTier?.id ?? null,
            },
            pricingTier: resolved.appliedTier?.id ?? null,
            unitPrice: resolved.unitPrice,
            variant: resolved.variant.id,
          },
          overrideAccess: false,
          req,
          user: req.user,
        });
        await reserveStock(req, resolved.variant.id, resolved.quantity);
      }

      if (checkout.discount) {
        await req.payload.create({
          collection: "discount-redemptions",
          data: {
            amount: checkout.discountAmount,
            customer: Number(input.customerId),
            discount: checkout.discount.id,
            order: order.id,
          },
          overrideAccess: false,
          req,
          user: req.user,
        });
      }
      await req.payload.create({
        collection: "order-events",
        data: {
          actorId: String(input.customerId),
          actorName: `${checkout.customer.firstName} ${checkout.customer.lastName}`.trim(),
          actorType: "customer",
          metadata: {},
          order: order.id,
          type: "placed",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });
      await req.payload.update({
        collection: "carts",
        data: { status: "converted", },
        id: checkout.cart.id,
        overrideAccess: false,
        req,
        user: req.user,
      });
      await req.payload.create({
        collection: "outbox-events",
        data: {
          aggregate: "order",
          aggregateId: String(order.id),
          nextAttemptAt: new Date().toISOString(),
          payload: { orderId: order.id, },
          status: "pending",
          type: "order.placed",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });

      if (started) await commitTransaction(req);
      return { ...toOrderSummary(order), status: "pending-payment", };
    } catch (error) {
      if (started) await killTransaction(req);
      if (error instanceof Error && [
        "ACTIVE_CART_NOT_FOUND",
        "EMPTY_CART",
        "INSUFFICIENT_STOCK",
        "SHIPPING_METHOD_INACTIVE",
        "CUSTOMER_PROFILE_INCOMPLETE",
        "DISCOUNT_USAGE_LIMIT",
        "DISCOUNT_CUSTOMER_LIMIT",
      ].includes(error.message)) {
        throw errors.CONFLICT({ cause: error, });
      }
      if (error instanceof Error && error.message === "ADDRESS_OWNER_MISMATCH") {
        throw errors.FORBIDDEN({ cause: error, });
      }
      throw error;
    }
  },

  async preview({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
    try {
      const checkout = await resolveCheckout(
        req,
        input.customerId,
        input.addressId,
        input.shippingMethodId,
        input.discountCode,
      );
      const shippingMethods = await req.payload.find({
        collection: "shipping-methods",
        depth: 0,
        limit: 100,
        overrideAccess: false,
        req,
        sort: "sortOrder",
        where: { active: { equals: true, }, },
      });
      return {
        availableShippingMethods: shippingMethods.docs.map((method) => ({
          deliveryEstimate: method.deliveryEstimate ?? "",
          id: method.id,
          price: method.freeAbove && checkout.subtotal >= method.freeAbove
            ? 0
            : method.price ?? 0,
          title: method.title,
        })),
        discountAmount: checkout.discountAmount,
        finalAmount: checkout.finalAmount,
        shippingAmount: checkout.shippingAmount,
        subtotal: checkout.subtotal,
      };
    } catch (error) {
      throw errors.CONFLICT({ cause: error, });
    }
  },
};
