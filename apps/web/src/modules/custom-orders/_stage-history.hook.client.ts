"use client";

import { useEffect, useRef } from "react";
import { match } from "ts-pattern";

import type { WizardStage } from "./_wizard-state.util";

import { historyMove, stageFromHistoryState } from "./_stage-history.util";

/**
 * Keeps browser history in step with the wizard stage, so the phone's Back button steps one stage back
 * instead of leaving the page. `onPop` runs when Back/Forward lands on a stage entry.
 */
export function useStageHistory(stage: WizardStage, onPop: (stage: WizardStage) => void): void {
  const onPopRef = useRef(onPop);
  const previousRef = useRef(stage);
  const fromPopRef = useRef(false);
  const ignorePopsRef = useRef(0);
  const stageRef = useRef(stage);

  useEffect(() => {
    onPopRef.current = onPop;
  });

  // Marks the entry the visitor arrived on; Next.js keeps its own keys in `history.state`, so merge.
  useEffect(() => {
    window.history.replaceState({ ...window.history.state, customOrderStage: stageRef.current }, "");
  }, []);

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      // The popstate that our own `history.go` fires carries no visitor intent.
      if (ignorePopsRef.current > 0) {
        ignorePopsRef.current -= 1;

        return;
      }
      const next = stageFromHistoryState(event.state);

      if (next === null) return;
      fromPopRef.current = true;
      onPopRef.current(next);
    };

    window.addEventListener("popstate", onPopState);

    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    match(historyMove(previousRef.current, stage, fromPopRef.current))
      .with({ kind: "push" }, () => window.history.pushState({ ...window.history.state, customOrderStage: stage }, ""))
      .with({ kind: "go" }, ({ delta }) => {
        ignorePopsRef.current += 1;
        window.history.go(delta);
      })
      .with({ kind: "none" }, () => undefined)
      .exhaustive();
    fromPopRef.current = false;
    previousRef.current = stage;
  }, [stage]);
}
