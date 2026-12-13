import { match } from "ts-pattern";

import { type WizardStage, wizardStages } from "./_wizard-state.util";

/** Why the stage changed: the visitor pressed something, the Back/Forward button moved it, or a stored draft was restored. */
export type StageChangeCause = "pop" | "restore" | "visitor";

export type HistoryMove = { kind: "none" } | { kind: "push" } | { kind: "replace" } | { kind: "rewind"; steps: number };

/** The part of `window.history` the stage history uses; tests pass a fake. */
export type HistoryPort = {
  go: (delta: number) => void;
  pushState: (data: unknown, unused: string) => void;
  replaceState: (data: unknown, unused: string) => void;
  readonly state: unknown;
};

export type StageHistory = {
  /** The next stage change comes from a restored draft, not from the visitor. */
  markRestore: () => void;
  /** A popstate event's state. */
  popped: (state: unknown) => void;
  /** Runs after every render: drops an unused restore mark, re-marks the entry if something rewrote it. */
  settle: () => void;
  stageChanged: (stage: WizardStage) => void;
};

/** The wizard stage stored in a history entry, or null when the entry holds none (or an unknown one). */
export function stageFromHistoryState(state: unknown): WizardStage | null {
  if (typeof state !== "object" || state === null || !("customOrderStage" in state)) return null;

  return wizardStages.find((stage) => stage === state.customOrderStage) ?? null;
}

/** The entry's depth above this mount's arrival entry, or null when another mount (or no mount) wrote it. */
function ownDepth(state: unknown, nonce: string): number | null {
  if (typeof state !== "object" || state === null) return null;
  if (!("customOrderNonce" in state) || state.customOrderNonce !== nonce) return null;
  if (!("customOrderDepth" in state)) return null;
  const depth = state.customOrderDepth;

  return typeof depth === "number" && Number.isInteger(depth) && depth >= 0 ? depth : null;
}

/**
 * What browser history must do so it mirrors the stage path. A forward move by the visitor pushes one
 * entry. An in-app back move rewinds at most `depth` entries (the ones this mount pushed above its arrival
 * entry), so it never leaves the page; the landing entry is then re-marked with the target stage, and
 * with nothing to rewind the current entry is re-marked at once. `history.go` keeps the later entries,
 * so Forward can still reach them. A restore re-marks the current entry; a Back-button move changes nothing.
 */
export function historyMove(previous: WizardStage, next: WizardStage, cause: StageChangeCause, depth: number): HistoryMove {
  const difference = wizardStages.indexOf(next) - wizardStages.indexOf(previous);

  if (difference === 0) return { kind: "none" };

  return match(cause)
    .with("pop", (): HistoryMove => ({ kind: "none" }))
    .with("restore", (): HistoryMove => ({ kind: "replace" }))
    .with("visitor", (): HistoryMove => {
      if (difference > 0) return { kind: "push" };
      const steps = Math.min(-difference, depth);

      return steps === 0 ? { kind: "replace" } : { kind: "rewind", steps };
    })
    .exhaustive();
}

/**
 * Keeps one mount's history entries in step with the wizard stage. Each entry this mount writes carries
 * the stage, the mount's nonce and its depth above the arrival entry (0). An entry with another nonce
 * (an earlier visit, or the page before a reload) is never trusted for a stage or a depth: popping into
 * it keeps the shown stage and re-marks it as this mount's arrival entry, so no later `go` can rewind
 * past it. Writes spread the entry's state: Next.js keeps its own keys there.
 */
export function createStageHistory({ history, nonce, onPop, stage }: {
  history: HistoryPort;
  nonce: string;
  onPop: (stage: WizardStage) => void;
  stage: WizardStage;
}): StageHistory {
  let current = stage;
  let depth = 0;
  let restoring = false;
  // The stage a Back/Forward pop asked for, until the stage change it causes arrives.
  let poppedTo: WizardStage | null = null;
  // Popstates our own `history.go` fires: they carry no visitor intent.
  let ignorePops = 0;

  const write = (method: "pushState" | "replaceState", value: WizardStage) => {
    const base = typeof history.state === "object" && history.state !== null ? history.state : {};
    const data = { ...base, customOrderDepth: depth, customOrderNonce: nonce, customOrderStage: value };

    if (method === "pushState") history.pushState(data, "");
    else history.replaceState(data, "");
  };

  write("replaceState", current);

  return {
    markRestore: () => {
      restoring = true;
    },
    popped: (state) => {
      if (ignorePops > 0) {
        ignorePops -= 1;
        if (ignorePops === 0) write("replaceState", current);

        return;
      }
      const next = stageFromHistoryState(state);

      if (next === null) return;
      const entryDepth = ownDepth(state, nonce);

      if (entryDepth === null) {
        depth = 0;
        write("replaceState", current);

        return;
      }
      depth = entryDepth;
      if (next === current) return;
      poppedTo = next;
      onPop(next);
    },
    settle: () => {
      restoring = false;
      if (ignorePops > 0 || poppedTo !== null) return;
      if (stageFromHistoryState(history.state) === current && ownDepth(history.state, nonce) === depth) return;
      write("replaceState", current);
    },
    stageChanged: (next) => {
      const cause: StageChangeCause = poppedTo === next ? "pop" : restoring ? "restore" : "visitor";
      const move = historyMove(current, next, cause, depth);

      poppedTo = null;
      restoring = false;
      current = next;
      match(move)
        .with({ kind: "none" }, () => undefined)
        .with({ kind: "push" }, () => {
          depth += 1;
          write("pushState", next);
        })
        .with({ kind: "replace" }, () => write("replaceState", next))
        .with({ kind: "rewind" }, ({ steps }) => {
          depth -= steps;
          ignorePops += 1;
          history.go(-steps);
        })
        .exhaustive();
    },
  };
}
