import type { DiscountEvaluationResult, PricingSource } from "@repo/schema";
import type { ShippingContext, ShippingRule } from "@repo/schema/checkout/shipping-policy";

import type { TaxSnapshot } from "@/modules/orders";
import type { StoreSettings } from "@/modules/settings";

import type {
  Address,
  Cart,
  CartItem,
  Customer,
  Discount,
  Product,
  ProductVariant,
  ShippingMethod,
} from "../../generated/payload-types";

export type ResolvedItem = {
  appliedTier: {
    discountBasisPoints: number;
    minimumQuantity: number;
  } | null;
  baseUnitPrice: number;
  item: CartItem;
  lineTotal: number;
  product: Product;
  pricingSource: PricingSource;
  quantity: number;
  unitPrice: number;
  variant: ProductVariant;
};

export type ShippingOption = ShippingRule & { method: ShippingMethod };

export type ResolvedCheckout = {
  /** Null only when the customer has no address. */
  address: Address | null;
  cart: Cart;
  customer: Customer;
  discount: Discount | null;
  discountResult: DiscountEvaluationResult;
  items: ResolvedItem[];
  settings: StoreSettings;
  shippingContext: ShippingContext;
  /** The methods the address and cart allow, sorted by sortOrder, then id. */
  shippingOptions: ShippingOption[];
  subtotal: number;
  /** The amount the tax adds to the total: the tax when exclusive, 0 when inclusive. */
  taxAddedToTotal: number;
  taxAmount: number;
  taxSnapshot: TaxSnapshot | null;
};

export type ResolveCheckoutOptions = {
  /** Absent only when the customer has no address. */
  addressId?: string | number;
  /** Restricts the lookup to this active cart. */
  cartId?: number;
  customerId: string | number;
  discountCode?: string;
  /** Locks the cart's products for pricing until the transaction ends. */
  lockPricing?: boolean;
  /** The server time of the call; it decides every price of the checkout. */
  now: Date;
};
