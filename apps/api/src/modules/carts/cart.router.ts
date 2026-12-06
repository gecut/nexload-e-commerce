import { cartCmsOptions, cartOwnerInput, cartProcedures, cms } from "@/shared/lib";

export const cartRouter = {
  clear: cartProcedures.cart.clear.handler(({ context, }) => cms.operations.carts.clear(
    cartOwnerInput(context.cartOwner), cartCmsOptions(context)
  )),
  get: cartProcedures.cart.get.handler(({ context, }) => cms.operations.carts.get(
    cartOwnerInput(context.cartOwner), cartCmsOptions(context)
  )),
  quote: cartProcedures.cart.quote.handler(({ context, input, }) => cms.operations.carts.quote(
    {
      ...cartOwnerInput(context.cartOwner),
      discountCode: input.discountCode,
    }, cartCmsOptions(context)
  )),
  removeItem: cartProcedures.cart.removeItem.handler(({ context, input, }) => cms.operations.carts.removeItem(
    { ...cartOwnerInput(context.cartOwner), itemId: input.itemId, }, cartCmsOptions(context)
  )),
  setItem: cartProcedures.cart.setItem.handler(({ context, input, }) => cms.operations.carts.setItem(
    {
      ...cartOwnerInput(context.cartOwner),
      quantity: input.quantity,
      variantId: input.variantId,
    }, cartCmsOptions(context)
  )),
};
