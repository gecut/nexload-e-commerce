import type { WizardDraft } from "./_wizard-state.util";

/** One quantity of the split: a chosen colour in a chosen size. */
export type SplitCell = { code: string; sizeId: number };

/** The chosen colours in draft order, each with every chosen size (the full grid). */
export function splitCells(draft: WizardDraft): SplitCell[] {
  return draft.colors.flatMap((color) => draft.sizeIds.map((sizeId) => ({ code: color.code, sizeId })));
}

function typedSum(draft: WizardDraft, cells: SplitCell[]): number {
  return cells.slice(0, -1).reduce((sum, cell) => {
    const quantity = draft.colors.find((color) => color.code === cell.code)?.sizes[cell.sizeId] ?? 0;

    return sum + (Number.isSafeInteger(quantity) && quantity > 0 ? quantity : 0);
  }, 0);
}

/**
 * The split as the visitor sees it: only chosen sizes, every cell present, and the last cell
 * holding the rest of the total so the visitor never types a balancing number. Over the total, the
 * last cell is zero and `splitOverBy` says by how much.
 */
export function withAutoLastCell(draft: WizardDraft): WizardDraft {
  const cells = splitCells(draft);
  const last = cells.at(-1);
  const rest = Math.max(0, draft.totalQuantity - typedSum(draft, cells));

  return {
    ...draft,
    colors: draft.colors.map((color) => ({
      code: color.code,
      sizes: Object.fromEntries(draft.sizeIds.map((sizeId) => {
        const isLast = last?.code === color.code && last.sizeId === sizeId;

        return [sizeId, isLast ? rest : (color.sizes[sizeId] ?? 0)];
      })),
    })),
  };
}

/** How many hats the typed cells put over the total; zero when the split fits. */
export function splitOverBy(draft: WizardDraft): number {
  return Math.max(0, typedSum(draft, splitCells(draft)) - draft.totalQuantity);
}
