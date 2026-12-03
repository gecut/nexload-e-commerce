type PriceLine = {
  quantity: number;
  unitPrice: number;
};

type OrderAmountInput = {
  discountAmount: number;
  items: PriceLine[];
  shippingAmount: number;
};

export function calculateOrderAmounts(input: OrderAmountInput) {
  const subtotal = input.items.reduce(
    (total, item) => total + item.quantity * item.unitPrice,
    0,
  );
  const beforeDiscount = subtotal + input.shippingAmount;

  if (input.discountAmount > beforeDiscount) {
    throw new RangeError("Discount cannot exceed the payable amount.");
  }

  return {
    discountAmount: input.discountAmount,
    finalAmount: beforeDiscount - input.discountAmount,
    shippingAmount: input.shippingAmount,
    subtotal,
  };
}

export function canCancelOrder(status: string): boolean {
  return status === "pending-payment" || status === "paid";
}
