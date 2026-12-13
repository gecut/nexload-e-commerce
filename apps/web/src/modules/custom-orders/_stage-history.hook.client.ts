"use client";

import { useCallback, useEffect, useRef } from "react";

import type { WizardStage } from "./_wizard-state.util";

import { createStageHistory, type StageHistory } from "./_stage-history.util";

function mountNonce(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Keeps browser history in step with the wizard stage, so the phone's Back button steps one stage back
 * instead of leaving the page. `onPop` runs when Back/Forward lands on a stage entry of this mount.
 * Call the returned `markRestore` right before dispatching a restored draft: its stage jump re-marks the
 * current entry instead of pushing one.
 */
export function useStageHistory(stage: WizardStage, onPop: (stage: WizardStage) => void): { markRestore: () => void } {
  const onPopRef = useRef(onPop);
  // The stage on mount; the controller is created in an effect, after the first render.
  const arrivalStageRef = useRef(stage);
  const controllerRef = useRef<StageHistory | null>(null);

  useEffect(() => {
    onPopRef.current = onPop;
  });

  useEffect(() => {
    const controller = createStageHistory({
      history: window.history,
      nonce: mountNonce(),
      onPop: (next) => onPopRef.current(next),
      stage: arrivalStageRef.current,
    });
    const onPopState = (event: PopStateEvent) => controller.popped(event.state);

    controllerRef.current = controller;
    window.addEventListener("popstate", onPopState);

    return () => {
      window.removeEventListener("popstate", onPopState);
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.stageChanged(stage);
  }, [stage]);

  // After every render: a refresh by the router can rewrite the entry's state without the stage.
  useEffect(() => {
    controllerRef.current?.settle();
  });

  const markRestore = useCallback(() => controllerRef.current?.markRestore(), []);

  return { markRestore };
}
