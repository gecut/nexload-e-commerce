import assert from "node:assert/strict";
import test from "node:test";

import {
  cartProjectionSchema,
  cmsOperations,
  orderDetailSchema,
  productCardSchema
} from "./index";

test(
  "preserves tier pricing metadata on product cards and details", () => {
    const card = productCardSchema.parse({
      hasTierPricing: true,
      id: 1,
      image: null,
      maximumPrice: 20_000,
      minimumPrice: 10_000,
      minimumTierPrice: 8_000,
      slug: "sample-product",
      title: "محصول نمونه",
    });
    const detail = cmsOperations.catalog.getProductPage.output.parse({
      ...card,
      description: null,
      gallery: [],
      pricingTiers: [
        {
          id: 3,
          minimumQuantity: 12,
          variantPrices: [{ unitPrice: 8_000, variantId: 2, }],
        }
      ],
      variants: [],
    });

    assert.equal(
      card.hasTierPricing, true
    );
    assert.equal(
      card.minimumTierPrice, 8_000
    );
    assert.deepEqual(
      detail.pricingTiers, [
        {
          id: 3,
          minimumQuantity: 12,
          variantPrices: [{ unitPrice: 8_000, variantId: 2, }],
        }
      ]
    );
  }
);

test(
  "preserves authoritative effective pricing on cart lines", () => {
    const cart = cartProjectionSchema.parse({
      id: "cart-1",
      items: [
        {
          appliedTier: { id: 3, minimumQuantity: 12, },
          baseUnitPrice: 10_000,
          id: 4,
          lineTotal: 96_000,
          nextTier: { id: 5, minimumQuantity: 24, },
          pricingSource: "tier",
          product: {
            id: 1,
            image: null,
            slug: "sample-product",
            title: "محصول نمونه",
          },
          quantity: 12,
          savingsAmount: 24_000,
          unitPrice: 8_000,
          variant: { id: 2, sku: "SKU-1", title: "پایه", },
        }
      ],
      subtotal: 96_000,
    });

    assert.deepEqual(
      cart.items[0], {
        appliedTier: { id: 3, minimumQuantity: 12, },
        baseUnitPrice: 10_000,
        id: 4,
        lineTotal: 96_000,
        nextTier: { id: 5, minimumQuantity: 24, },
        pricingSource: "tier",
        product: {
          id: 1,
          image: null,
          slug: "sample-product",
          title: "محصول نمونه",
        },
        quantity: 12,
        savingsAmount: 24_000,
        unitPrice: 8_000,
        variant: { id: 2, sku: "SKU-1", title: "پایه", },
      }
    );
  }
);

test(
  "preserves the immutable pricing snapshot on order lines", () => {
    const item = orderDetailSchema.shape.items.element.parse({
      id: 6,
      lineTotal: 96_000,
      pricingSnapshot: {
        baseUnitPrice: 10_000,
        effectiveUnitPrice: 8_000,
        minimumQuantity: 12,
        source: "tier",
        tierId: 3,
      },
      productSnapshot: {
        options: [],
        productId: "1",
        sku: "SKU-1",
        slug: "sample-product",
        title: "محصول نمونه",
        variantId: "2",
        variantTitle: "پایه",
      },
      quantity: 12,
      unitPrice: 8_000,
    });

    assert.deepEqual(
      item.pricingSnapshot, {
        baseUnitPrice: 10_000,
        effectiveUnitPrice: 8_000,
        minimumQuantity: 12,
        source: "tier",
        tierId: 3,
      }
    );
  }
);
