import type { DiscountEvaluationResult } from "@repo/schema";
import type { PayloadRequest, RequiredDataFromCollectionSlug, Where } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { type cmsOperations } from "@repo/contracts/cms";
import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match } from "ts-pattern";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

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

import { writeCmsEvent } from "../../lib/logging";
import { isUniqueViolation } from "../../lib/postgres-errors";
import {
  lockNewestCartForCustomer,
  lockProductsForPricing,
  postgresTransaction,
} from "../../lib/postgres-transaction";
import { quotePricingItems } from "../catalog/pricing-resolver";
import { adjustStock, StockError } from "../catalog/stock";
import { requireCustomer } from "../customer-assertion";
import { toAddress } from "../customers/address-projection";
import { toOrderSummary } from "../orders/order-projection";
import { orderSummaryContext } from "../orders/order-transitions";
import { readCommercePolicy } from "../settings/commerce-policy";
import { readStoreSettings, type StoreSettings } from "../settings/store-settings";
import { checkoutOperationError, previewOperationError } from "./checkout-errors";
import { resolveDiscountEvaluation } from "./discount-resolver";
import {
  availableShippingMethods,
  freeShippingGap,
  resolveProvinceCode,
  type ShippingContext,
  shippingCost,
  type ShippingRule,
} from "./shipping-policy";
import { computeTax } from "./tax-policy";

type CheckoutHandlers = CMSOperationHandlers<typeof cmsOperations>["checkout"];

type ResolvedItem = {
  appliedTier: {
    discountBasisPoints: number;
    minimumQuantity: number;
  } | null;
  baseUnitPrice: number;
  item: CartItem;
  lineTotal: number;
  product: Product;
  pricingSource: "base" | "tier";
  quantity: number;
  unitPrice: number;
  variant: ProductVariant;
};

type ShippingOption = ShippingRule & { method: ShippingMethod };

type TaxSnapshot = { pricesIncludeTax: boolean; rateBasisPoints: number } | null;

type ResolvedCheckout = {
  /** Null only when the customer has no address. */
  address: Address | null;
  cart: Cart;
  customer: Customer;
  discount: Discount | null;
  discountResult: DiscountEvaluationResult;
  finalAmount: number;
  items: ResolvedItem[];
  settings: StoreSettings;
  /** Null when no method is available for the address and cart. */
  shipping: ShippingOption | null;
  shippingAmount: number;
  shippingContext: ShippingContext;
  /** The methods the address and cart allow, sorted by sortOrder, then id. */
  shippingOptions: ShippingOption[];
  subtotal: number;
  taxAmount: number;
  taxSnapshot: TaxSnapshot;
};

/** What checkout does when the requested method is not available: placing an order rejects, a preview picks another. */
type UnavailableMethodPolicy = "fallback" | "reject";

function relationId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}

async function findCustomerOrderWhere(
  req: PayloadRequest,
  customerId: number,
  condition: Where,
): Promise<Order | null> {
  const result = await req.payload.find({
    collection: "orders",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
    where: { and: [{ customer: { equals: customerId, }, }, condition] },
  });

  return result.docs[0] ?? null;
}

function findOrderByIdempotencyKey(req: PayloadRequest, customerId: number, idempotencyKey: string) {
  return findCustomerOrderWhere(req, customerId, { idempotencyKey: { equals: idempotencyKey, }, });
}

function findOrderBySourceCart(req: PayloadRequest, customerId: number, sourceCart: number) {
  return findCustomerOrderWhere(req, customerId, { sourceCart: { equals: sourceCart, }, });
}

/** A new order has no payment attempt; a replay answers the summary of the same checkout, so it reports none either. */
async function orderSummary(req: PayloadRequest, order: Order) {
  return toOrderSummary(order, orderSummaryContext(await readCommercePolicy(req), { needsRefundDestination: false, verifying: false, }));
}

async function nextOrderNumber(req: PayloadRequest, prefix: string): Promise<string> {
  const sequence = await postgresTransaction(req).execute<{
    value: string;
  }>(sql`
    SELECT nextval('commerce_order_number_seq')::text AS value
  `);
  const value = sequence.rows[0]?.value;

  if (typeof value !== "string") throw new Error("ORDER_SEQUENCE_UNAVAILABLE");

  return `${prefix}-${value.padStart(8, "0")}`;
}

/** The checkout rule of a stored method; nullable columns read as "no limit". */
function toShippingOption(method: ShippingMethod): ShippingOption {
  return {
    active: method.active !== false,
    freeAbove: method.freeAbove ?? null,
    id: method.id,
    maximumOrderAmount: method.maximumOrderAmount ?? null,
    method,
    minimumItemCount: method.minimumItemCount ?? null,
    minimumOrderAmount: method.minimumOrderAmount ?? null,
    paymentMode: method.paymentMode,
    price: method.price,
    provinces: method.provinces ?? [],
    sortOrder: method.sortOrder ?? 0,
  };
}

function selectShippingOption(
  options: ShippingOption[],
  requestedId: string | number | undefined,
  onUnavailable: UnavailableMethodPolicy,
): ShippingOption | null {
  const requested = requestedId === undefined
    ? undefined
    : options.find(({ id, }) => id === Number(requestedId));

  if (requested) return requested;

  return match(onUnavailable)
    .with("fallback", () => options[0] ?? null)
    .with("reject", () => {
      throw new Error("SHIPPING_METHOD_UNAVAILABLE");
    })
    .exhaustive();
}

/** The customer's addresses, the default first, then the newest. */
async function listCustomerAddresses(req: PayloadRequest, customerId: string | number): Promise<Address[]> {
  const result = await req.payload.find({
    collection: "addresses",
    depth: 0,
    limit: 100,
    overrideAccess: false,
    req,
    sort: ["-isDefault", "-createdAt"],
    where: { customer: { equals: customerId, }, },
  });

  return result.docs;
}

type ResolveCheckoutOptions = {
  /** Absent only when the customer has no address. */
  addressId?: string | number;
  /** Restricts the lookup to this active cart. */
  cartId?: number;
  customerId: string | number;
  discountCode?: string;
  /** Locks the cart's products for pricing until the transaction ends. */
  lockPricing?: boolean;
  onUnavailableMethod: UnavailableMethodPolicy;
  shippingMethodId?: string | number;
};

async function resolveCheckout(
  req: PayloadRequest,
  {
    addressId,
    cartId,
    customerId,
    discountCode,
    lockPricing = false,
    onUnavailableMethod,
    shippingMethodId,
  }: ResolveCheckoutOptions,
): Promise<ResolvedCheckout> {
  const carts = await req.payload.find({
    collection: "carts",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
    where: {
      and: [
        { customer: { equals: customerId } },
        { status: { equals: "active" } },
        ...(cartId === undefined ? [] : [{ id: { equals: cartId } }]),
      ],
    },
  });
  const address = addressId === undefined
    ? null
    : await req.payload.findByID({
        collection: "addresses",
        depth: 0,
        id: addressId,
        overrideAccess: false,
        req,
      });
  const shippingMethods = await req.payload.find({
    collection: "shipping-methods",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    where: { active: { equals: true } },
  });
  const customer = await req.payload.findByID({
    collection: "customers",
    depth: 0,
    id: customerId,
    overrideAccess: false,
    req,
  });
  const cart = carts.docs[0];

  if (!cart) throw new Error("ACTIVE_CART_NOT_FOUND");
  if (address && relationId(address.customer) !== Number(customerId)) {
    throw new Error("ADDRESS_OWNER_MISMATCH");
  }
  if (!customer.firstName?.trim() || !customer.lastName?.trim()) {
    throw new Error("CUSTOMER_PROFILE_INCOMPLETE");
  }

  const cartItems = await req.payload.find({
    collection: "cart-items",
    depth: 2,
    overrideAccess: false,
    pagination: false,
    req,
    where: { cart: { equals: cart.id } },
  });
  let baseItems = cartItems.docs.map((item) => {
    if (
      typeof item.variant === "number" ||
      typeof item.variant.product === "number"
    ) {
      throw new Error("CART_VARIANT_NOT_POPULATED");
    }
    const variant = item.variant;
    const product = variant.product;

    if (typeof product === "number")
      throw new Error("CART_VARIANT_NOT_POPULATED");
    if (
      variant.active === false ||
      product.status !== "published" ||
      (variant.stockQuantity ?? 0) < item.quantity
    ) {
      throw new StockError("INSUFFICIENT_STOCK");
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
      baseItems.map(({ product }) => product.id),
    );
    const refreshedVariants = await req.payload.find({
      collection: "product-variants",
      depth: 1,
      overrideAccess: false,
      pagination: false,
      req,
      where: { id: { in: baseItems.map(({ variant }) => variant.id) } },
    });
    const variantsById = new Map(
      refreshedVariants.docs.map((variant) => [variant.id, variant]),
    );
    baseItems = baseItems.map((item) => {
      const variant = variantsById.get(item.variant.id);

      if (!variant || typeof variant.product === "number") {
        throw new Error("CART_VARIANT_NOT_POPULATED");
      }
      if (
        variant.active === false ||
        variant.product.status !== "published" ||
        (variant.stockQuantity ?? 0) < item.quantity
      ) {
        throw new StockError("INSUFFICIENT_STOCK");
      }

      return { ...item, product: variant.product, variant };
    });
  }
  const pricing = quotePricingItems(
    baseItems.map(({ quantity, variant }) => ({
      baseUnitPrice: variant.price,
      pricingTiers: variant.pricingTiers ?? [],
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
  const discount = await resolveDiscountEvaluation({
    customerId,
    discountCode,
    items: items.map(({ lineTotal, product }) => ({
      lineTotal,
      productId: product.id,
    })),
    lockDiscount: lockPricing,
    req,
  });
  const settings = await readStoreSettings(req);
  const policy = await readCommercePolicy(req);
  const { discountedSubtotal, } = discount.result;
  const shippingContext: ShippingContext = {
    discountedSubtotal,
    globalFreeThreshold: policy.shipping.freeShippingThreshold,
    itemCount: items.reduce((sum, { quantity, }) => sum + quantity, 0),
    provinceCode: address ? resolveProvinceCode(address.province) : null,
  };
  // Without an address no method can be offered.
  const shippingOptions = address
    ? availableShippingMethods(shippingMethods.docs.map(toShippingOption), shippingContext)
    : [];
  const shipping = selectShippingOption(shippingOptions, shippingMethodId, onUnavailableMethod);
  const shippingAmount = shipping ? shippingCost(shipping, shippingContext) : 0;
  const tax = computeTax({ discountedSubtotal, tax: settings.tax, });
  const taxApplies = settings.tax.enabled && settings.tax.rateBasisPoints > 0;

  return {
    address,
    cart,
    customer,
    discount: discount.discount,
    discountResult: discount.result,
    finalAmount: discountedSubtotal + shippingAmount + tax.addedToTotal,
    items,
    settings,
    shipping,
    shippingAmount,
    shippingContext,
    shippingOptions,
    subtotal,
    taxAmount: tax.taxAmount,
    taxSnapshot: taxApplies
      ? { pricesIncludeTax: settings.tax.pricesIncludeTax, rateBasisPoints: settings.tax.rateBasisPoints, }
      : null,
  };
}

export const checkoutHandlers: CheckoutHandlers = {
  async placeOrder({ errors, input, req }) {
    await requireCustomer(req, errors, input.customerId);
    const customerId = Number(input.customerId);
    const started = await initTransaction(req);

    try {
      // The cart lock serialises every placeOrder of this customer.
      const cart = await lockNewestCartForCustomer(req, customerId);
      const existing = await findOrderByIdempotencyKey(req, customerId, input.idempotencyKey);

      if (existing) {
        if (started) await commitTransaction(req);

        return orderSummary(req, existing);
      }
      if (!cart) throw new Error("ACTIVE_CART_NOT_FOUND");
      const converted = await match(cart.status)
        .with("active", () => null)
        .with("abandoned", () => {
          throw new Error("ACTIVE_CART_NOT_FOUND");
        })
        .with("converted", async () => {
          const order = await findOrderBySourceCart(req, customerId, cart.id);

          if (!order) throw errors.CONFLICT();

          return order;
        })
        .exhaustive();

      if (converted) {
        if (started) await commitTransaction(req);

        return orderSummary(req, converted);
      }
      const checkout = await resolveCheckout(req, {
        addressId: input.addressId,
        cartId: cart.id,
        customerId: input.customerId,
        discountCode: input.discountCode,
        lockPricing: true,
        onUnavailableMethod: "reject",
        shippingMethodId: input.shippingMethodId,
      });
      const { address, settings, shipping, } = checkout;

      // A placed order always names an address, and "reject" never leaves the method unset.
      if (!address || !shipping) throw new Error("SHIPPING_METHOD_UNAVAILABLE");

      if (
        input.discountCode !== undefined &&
        (checkout.discount === null ||
          checkout.discountResult.status !== "applied")
      ) {
        throw new Error("DISCOUNT_REJECTED");
      }
      const number = await nextOrderNumber(req, settings.orderNumberPrefix);
      const selectedDiscount = checkout.discount;

      if (selectedDiscount && !selectedDiscount.kind) {
        throw errors.CONFLICT();
      }
      const discountSnapshot =
        selectedDiscount && selectedDiscount.kind
          ? {
              amount: checkout.discountResult.discountAmount,
              code: selectedDiscount.code,
              eligibleSubtotal: checkout.discountResult.eligibleSubtotal,
              kind: selectedDiscount.kind,
              scope: checkout.discountResult.scope,
              value:
                selectedDiscount.kind === "percentage"
                  ? (selectedDiscount.basisPoints ?? 0)
                  : (selectedDiscount.fixedAmount ?? 0),
            }
          : undefined;
      const orderData = {
        customer: Number(input.customerId),
        customerSnapshot: {
          firstName: checkout.customer.firstName ?? "",
          lastName: checkout.customer.lastName ?? "",
          phone: checkout.customer.phone,
        },
        discountAmount: checkout.discountResult.discountAmount,
        discountSnapshot,
        finalAmount: checkout.finalAmount,
        idempotencyKey: input.idempotencyKey,
        number,
        paymentDeadline: new Date(
          Date.now() + settings.paymentTimeoutMinutes * 60_000,
        ).toISOString(),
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
        shippingAmount: checkout.shippingAmount,
        shippingMethodSnapshot: {
          code: shipping.method.code,
          deliveryEstimate: shipping.method.deliveryEstimate,
          freeAbove: shipping.freeAbove,
          paymentMode: shipping.paymentMode,
          price: checkout.shippingAmount,
          provider: shipping.method.provider,
          title: shipping.method.title,
          trackingUrlTemplate: shipping.method.trackingUrlTemplate ?? null,
        },
        sourceCart: checkout.cart.id,
        status: "pending-payment",
        subtotal: checkout.subtotal,
        taxAmount: checkout.taxAmount,
        taxSnapshot: checkout.taxSnapshot,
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
              discountBasisPoints:
                resolved.appliedTier?.discountBasisPoints ?? null,
              effectiveUnitPrice: resolved.unitPrice,
              minimumQuantity: resolved.appliedTier?.minimumQuantity ?? null,
              source: resolved.pricingSource,
            },
            unitPrice: resolved.unitPrice,
            variant: resolved.variant.id,
          },
          overrideAccess: false,
          req,
          user: req.user,
        });
        await adjustStock(req, {
          actor: { id: String(input.customerId), type: "customer", },
          delta: -resolved.quantity,
          orderId: order.id,
          reason: "order-placed",
          variantId: resolved.variant.id,
        });
      }

      if (checkout.discount && checkout.discountResult.status === "applied") {
        await req.payload.create({
          collection: "discount-redemptions",
          data: {
            amount: checkout.discountResult.discountAmount,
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
          actorName:
            `${checkout.customer.firstName} ${checkout.customer.lastName}`.trim(),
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
        data: { status: "converted" },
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
          payload: { orderId: order.id },
          status: "pending",
          type: "order.placed",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });

      if (started) await commitTransaction(req);

      return orderSummary(req, order);
    } catch (error) {
      if (started) await killTransaction(req);
      if (isUniqueViolation(error, { collection: "orders", path: "idempotency", })) {
        // A parallel call with the same key committed first: answer with its order.
        const order = await findOrderByIdempotencyKey(req, customerId, input.idempotencyKey);

        if (order) {
          writeCmsEvent(
            "info",
            { event: "order.placement.replayed", orderId: order.id, outcome: "idempotent-replay", },
            "Order placement answered with the order of a parallel call",
          );

          return orderSummary(req, order);
        }
      }
      throw checkoutOperationError(errors, error);
    }
  },

  async preview({ errors, input, req }) {
    await requireCustomer(req, errors, input.customerId);
    const startedAt = Date.now();

    try {
      const addresses = await listCustomerAddresses(req, input.customerId);
      const checkout = await resolveCheckout(req, {
        addressId: input.addressId ?? addresses[0]?.id,
        customerId: input.customerId,
        discountCode: input.discountCode,
        onUnavailableMethod: "fallback",
        shippingMethodId: input.shippingMethodId,
      });

      if (input.discountCode !== undefined && checkout.discount === null) {
        throw new Error("DISCOUNT_NOT_FOUND");
      }

      return {
        addresses: addresses.map(toAddress),
        availableShippingMethods: checkout.shippingOptions.map((option) => ({
          deliveryEstimate: option.method.deliveryEstimate,
          description: option.method.description ?? null,
          freeShippingGap: freeShippingGap(option, checkout.shippingContext),
          id: option.id,
          paymentMode: option.paymentMode,
          price: shippingCost(option, checkout.shippingContext),
          provider: option.method.provider,
          title: option.method.title,
        })),
        discountAmount: checkout.discountResult.discountAmount,
        discountedSubtotal: checkout.discountResult.discountedSubtotal,
        discountResult: checkout.discountResult,
        finalAmount: checkout.finalAmount,
        selectedAddressId: checkout.address?.id ?? null,
        selectedShippingMethodId: checkout.shipping?.id ?? null,
        shippingAmount: checkout.shippingAmount,
        subtotal: checkout.subtotal,
        taxAmount: checkout.taxAmount,
        // The snapshot is null when no tax applies, so a disabled tax never reads as included.
        taxIncludedInPrices: checkout.taxSnapshot?.pricesIncludeTax ?? false,
      };
    } catch (error) {
      throw previewOperationError(errors, error, startedAt);
    }
  },
};
