# Currency and Pricing Architecture

## Core Contract

Throughout the entire Nexload Commerce project, the primary and canonical currency contract is the **Iranian Toman (IRT / تومان)**.

```text
Database (PostgreSQL)  ──[ Toman ]──>  CMS Operations  ──[ Toman ]──>  API Service (oRPC)  ──[ Toman ]──>  Web Storefront / UI
                                                                             │
                                                                             ├──[ Toman * 10 = Rial ]──> Payment Gateway (Zibal)
                                                                             │
                                                                             └──[ Rial, with its unit ]<── Gateway Verification
```

## System Rules

1. **Storage & Database Boundary**:
   - All price and financial amount fields (`product-variants.price`, `product-variants.salePrice`, `orders.subtotal`, `orders.finalAmount`, `discounts`, `shipping-methods`, `payments.amount`, etc.) are stored in **Tomans** as non-negative safe integers.
   - Minor units for `IRT` have `fractionDigits: 0`, so 1 stored unit equals 1 Toman.

2. **Payload CMS & Admin Panel**:
   - Admin fields configure `currency: "IRT"` with the Persian label `تومان`.
   - Admin input parses and displays integers in Tomans with Persian grouping and digits.
   - Operations, hooks, and validations execute exclusively in Tomans.

3. **Web Storefront & Customer Experience**:
   - Every price displayed in the storefront (product cards, product detail, cart, checkout, profile, orders, receipt) is in **Tomans**.
   - The formatter `formatMoney(value)` formats integers in Tomans with the `تومان` suffix.
   - Catalog price filters (`min`, `max`) and price sliders operate directly on integer Toman values without any conversion factors.

4. **Payment Gateway Boundary (Isolation Rule)**:
   - The **ONLY** component permitted to convert to **Iranian Rials (IRR / ریال)** is the payment gateway client boundary in `apps/api`.
   - When initiating a payment request with an Iranian payment gateway (e.g. Zibal), the Toman amount is converted to Rials:
     $$\text{amount}_{\text{Rials}} = \text{amount}_{\text{Tomans}} \times 10$$
   - The adapter passes a verified amount on in Rials, together with its unit. The CMS converts it back when it books the payment (`capturedToman` in `apps/cms/src/modules/payments/_settlement.service.ts`):
     $$\text{amount}_{\text{Tomans}} = \frac{\text{amount}_{\text{Rials}}}{10}$$
   - A Rial amount that is not divisible by 10 cannot equal an invoice in Tomans. It is booked as a mismatch, rounded up, and refunded ([PAYMENTS.md](../operations/PAYMENTS.md)).

## Quantity-based pricing

`ProductVariant.pricingTiers` is implemented. Each tier has a strictly increasing `minimumQuantity` and a `discountBasisPoints` value from 1 to 10,000. For a cart line, the highest tier whose minimum quantity is met determines the effective unit price; the cart and order retain the applied tier and pricing source in their snapshots. Tier configuration is validated in `packages/schema/src/modules/catalog/product-pricing.service.ts` and recalculated by CMS operations.

## Timed sale

A variant can have a sale: `salePrice`, `saleFrom` and `saleUntil`, all three or none. The sale price is lower than the price. `quoteVariantPricing(items, now)` in `product-pricing.service.ts` is the only place that decides what a unit costs at a moment:

- The sale runs from `saleFrom` (included) to `saleUntil` (excluded).
- The tier price is always computed from the normal price. The customer pays the lower of the sale price and the tier price. They never combine, and at the same amount the sale wins.
- `pricingSource` is `base`, `sale` or `tier`. `appliedTier` is `null` when the sale wins.
- `nextTier` is the next tier that costs less than the unit price of now. The cart hides it when the stock cannot reach it.
- A discount code applies afterwards, on the subtotal.
- The percent that a card shows is rounded down (`saleDiscountPercent`) and is not shown under 1%.

Lists, filters and sorting need the same answer in SQL: `apps/cms/src/modules/catalog/_variant-offers.service.ts`. Its integration test compares it with the rule above. Change both together. The storefront imports the rule from `@repo/contracts/product-pricing`, so an open page changes its price at the right moment.

The shop names a future sale only within one hour of its start. Before that, no public answer contains it.

`checkout.placeOrder` carries `expectedTotal`, the total the customer saw. When the total has changed, or the code or the shipping method no longer fits, the CMS answers `PRICE_CHANGED` (409) and writes nothing. A repeated request of a placed order gets the same order back, even when the sale has ended. A request with a new key for a cart that already became an order gets that order only with the same total, address and shipping method; any other choice answers `CONFLICT` (409).

## Free-shipping thresholds

A prepaid method is free when `discountedSubtotal >= freeAbove` (the method threshold, else the commerce policy `freeShippingThreshold`): a threshold of 0 means shipping is always free, and `null` means there is no threshold. The rule is in `packages/schema/src/modules/checkout/shipping-policy.service.ts`.

## Tax (VAT)

Tax is computed using the shared `computeVat` (`packages/schema/src/modules/checkout/tax-policy.service.ts`, wrapped by `apps/cms/src/modules/checkout/tax-policy.util.ts` as `computeTax`) from the store settings group `tax`:

- `enabled`: when false, no tax applies.
- `rateBasisPoints`: the VAT rate in basis points (1,000 = 10%). A rate of 0 applies no tax.
- `pricesIncludeTax`: selects one of the two modes below.

The tax base is the goods subtotal after discounts. Shipping is not taxed.

| Mode | `taxAmount` | Added to the order total |
| --- | --- | --- |
| Exclusive (`pricesIncludeTax: false`) | `roundHalfUp(discountedSubtotal × rate / 10,000)` | `taxAmount` |
| Inclusive (`pricesIncludeTax: true`) | `roundHalfUp(discountedSubtotal × rate / (10,000 + rate))` | 0 (the tax is already inside the prices) |

Rounding is half up to a whole Toman and uses integer arithmetic only: `roundHalfUp(n / d) = floor((2n + d) / 2d)`. The formula is exact only within safe integers, so `computeTax` throws `TAX_INPUT_UNSAFE` when `discountedSubtotal × rate × 2` is not a safe integer (about 4.5×10¹¹ Toman at a 100% rate).

The order stores the computed `taxAmount` and a `taxSnapshot` of the applied settings (`rateBasisPoints`, `pricesIncludeTax`), so later setting changes do not alter placed orders.
