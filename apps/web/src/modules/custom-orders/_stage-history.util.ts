import { type WizardStage, wizardStages } from "./_wizard-state.util";

export type HistoryMove = { kind: "go"; delta: number } | { kind: "none" } | { kind: "push" };

/** The wizard stage stored in a history entry, or null when the entry holds none (or an unknown one). */
export function stageFromHistoryState(state: unknown): WizardStage | null {
  if (typeof state !== "object" || state === null || !("customOrderStage" in state)) return null;

  return wizardStages.find((stage) => stage === state.customOrderStage) ?? null;
}

/**
 * What browser history must do so it mirrors the stage path: a forward move pushes one entry, an in-app
 * back move rewinds by the stage distance (no stale later entries), a Back-button move changes nothing.
 */
export function historyMove(previous: WizardStage, next: WizardStage, fromPop: boolean): HistoryMove {
  const difference = wizardStages.indexOf(next) - wizardStages.indexOf(previous);

  if (difference === 0 || fromPop) return { kind: "none" };

  return difference > 0 ? { kind: "push" } : { delta: difference, kind: "go" };
}
