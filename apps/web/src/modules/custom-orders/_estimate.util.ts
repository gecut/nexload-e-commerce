import { type CustomOrderQuote, quoteCustomOrder } from "@repo/contracts/custom-orders";

import {
  type CustomOrderCatalog,
  isSplitComplete,
  toPricingInput,
  type WizardDraft,
  type WizardStage,
} from "./_wizard-state.util";

export type PricedQuote = Extract<CustomOrderQuote, { kind: "quote" }>;

/** One colour that reached full bolts, and what the bolt discount saves on it. */
export type BoltSaving = { amount: number; colorCode: string; title: string | null };

export type Estimate =
  /** No price yet: no model and fabric, or fewer hats than the model's minimum (`null` when unknown). */
  | { kind: "unpriced"; minimumOrderQuantity: number | null }
  | {
    boltSavings: BoltSaving[];
    kind: "quote";
    quote: PricedQuote;
    /** The tier discount in Toman; `null` when it cannot be derived (a quote from the CMS). */
    tierSaving: number | null;
    /** The price of one hat before any discount; `null` for a quote from the CMS. */
    unitPrice: number | null;
  };

function minimumFor(draft: WizardDraft, catalog: CustomOrderCatalog): number | null {
  return catalog.models.find((model) => model.id === draft.modelId)?.minimumOrderQuantity ?? null;
}

/**
 * The estimator's numbers for the current step. A quote the CMS returned with a price conflict wins
 * over the local one, since the catalog the page loaded is older than it. The discount rows come
 * from the same pricing function run without the discounts, so they add up to the quote exactly.
 */
export function estimateFor(
  stage: WizardStage,
  draft: WizardDraft,
  catalog: CustomOrderCatalog,
  serverQuote: CustomOrderQuote | null,
): Estimate {
  if (serverQuote) {
    if (serverQuote.kind === "below-minimum") {
      return { kind: "unpriced", minimumOrderQuantity: serverQuote.minimumOrderQuantity };
    }

    return { boltSavings: [], kind: "quote", quote: serverQuote, tierSaving: null, unitPrice: null };
  }

  const input = toPricingInput(stage, draft, catalog);

  if (!input) return { kind: "unpriced", minimumOrderQuantity: minimumFor(draft, catalog) };

  const quote = quoteCustomOrder(input);

  if (quote.kind === "below-minimum") {
    return { kind: "unpriced", minimumOrderQuantity: quote.minimumOrderQuantity };
  }

  const tierOnly = quoteCustomOrder({ ...input, config: { ...input.config, fullBoltDiscountBasisPoints: 0 } });
  const undiscounted = quoteCustomOrder({
    ...input,
    config: { ...input.config, fullBoltDiscountBasisPoints: 0, quantityTiers: [] },
  });

  if (tierOnly.kind !== "quote" || undiscounted.kind !== "quote") {
    return { boltSavings: [], kind: "quote", quote, tierSaving: null, unitPrice: null };
  }

  const fabric = catalog.fabrics.find((item) => item.id === draft.fabricId);
  const boltSavings = quote.lines.flatMap((line, index) => {
    const withoutBolt = tierOnly.lines[index]?.lineTotal ?? line.lineTotal;

    if (!line.fullBolts || withoutBolt <= line.lineTotal) return [];

    // Step 1, and a split that does not yet match the total, price one colour on the order's
    // behalf, so they name none.
    const title = stage === "base" || !isSplitComplete(draft)
      ? null
      : (fabric?.colors.find((color) => color.code === line.colorCode)?.title ?? null);

    return [{ amount: withoutBolt - line.lineTotal, colorCode: line.colorCode, title }];
  });

  return {
    boltSavings,
    kind: "quote",
    quote,
    tierSaving: quote.appliedTier ? undiscounted.goodsTotal - tierOnly.goodsTotal : null,
    unitPrice: Math.round(undiscounted.goodsTotal / undiscounted.totalQuantity),
  };
}
