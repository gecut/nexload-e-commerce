"use client";

import { Button } from "@heroui/react";
import { AltArrowRight as AltArrowRightIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { useEffect, useReducer, useRef, useState } from "react";
import { match } from "ts-pattern";

import type { LegalLink } from "@/modules/content/client";

import { logBrowserError } from "@/shared/lib/client";
import { TextButton } from "@/shared/ui";

import { useArtworkFiles } from "./_artwork-files.hook.client";
import { loadDraft, saveDraft } from "./_draft-storage.util";
import { estimateFor } from "./_estimate.util";
import { CustomOrderEstimator } from "./_estimator.comp.client";
import { CustomOrderMobileBar } from "./_mobile-bar.comp.client";
import { useReviewAccount } from "./_review-account.hook.client";
import { useStageHistory } from "./_stage-history.hook.client";
import { CustomOrderStepBase } from "./_step-base.comp.client";
import { customOrderStageCopy, CustomOrderStepList } from "./_step-list.comp.client";
import { CustomOrderStepMatrix } from "./_step-matrix.comp.client";
import { CustomOrderStepPlacements } from "./_step-placements.comp.client";
import { CustomOrderStepReview } from "./_step-review.comp.client";
import { useCustomOrderSubmit } from "./_submit.hook.client";
import {
  initialWizardState,
  payBlocker,
  previousStage,
  reduceWizard,
  reviewChoice,
  type WizardAction,
  type WizardState,
} from "./_wizard-flow.util";
import { revealWizardTarget, type WizardFocusTarget } from "./_wizard-focus.util";
import {
  type CustomOrderCatalog,
  emptyDraft,
  firstInvalidStage,
  stageErrors,
  type WizardDraft,
  type WizardStage,
  wizardStages,
} from "./_wizard-state.util";

export type CustomOrderWizardProps = {
  catalog: CustomOrderCatalog;
  legalLinks: ReadonlyArray<LegalLink>;
};

const DRAFT_SAVE_DELAY_MS = 300;

/** `/custom-order`: four steps on the open page, the live estimate beside them (in the bottom bar on a phone). */
export function CustomOrderWizard({ catalog, legalLinks }: CustomOrderWizardProps) {
  const [state, dispatch] = useReducer(
    (current: WizardState, action: WizardAction) => reduceWizard(catalog, current, action),
    emptyDraft,
    initialWizardState,
  );
  const [picked, setPicked] = useState({ addressId: "", shippingMethodId: "" });
  const [payNotice, setPayNotice] = useState<string | null>(null);
  // Which way the visitor last moved, so the arriving step enters from that side. Null on the
  // first render and after a restore: a step that was already there does not move.
  const [direction, setDirection] = useState<"back" | "forward" | null>(null);
  // A focus move waits for the render that shows its target; `seq` repeats a move to the same target.
  const [focusRequest, setFocusRequest] = useState<{ seq: number; target: WizardFocusTarget } | null>(null);
  const cardRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { account, loadAddresses } = useReviewAccount();
  const { removeFile, selectFile } = useArtworkFiles({ dispatch, files: state.files, settings: catalog.settings });
  const submit = useCustomOrderSubmit({ onConflict: (quote) => dispatch({ quote, type: "price-changed" }) });
  const { draft, hydrated, stage } = state;
  const estimate = estimateFor(stage, draft, catalog, state.serverQuote);
  const choice = reviewChoice(
    account.status === "ready" ? account.addresses : [],
    catalog.shippingMethods,
    estimate.kind === "quote" ? estimate.quote : { goodsTotal: 0, totalQuantity: draft.totalQuantity },
    picked,
  );
  const edit = (next: WizardDraft) => dispatch({ draft: next, type: "edit" });
  const reachTier = (quantity: number) => edit({ ...draft, totalQuantity: quantity });

  useEffect(() => {
    // Until the stored draft is read, saving would overwrite it with the empty start.
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      try {
        saveDraft(window.localStorage, draft);
      } catch (error) {
        // Storage can be full or blocked; the wizard keeps working, only a reload loses the draft.
        logBrowserError({ component: "custom-order", event: "custom-order.draft.failed" }, error, "Custom-order draft not saved");
      }
    }, DRAFT_SAVE_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [draft, hydrated]);

  // A new step opens at its top, never mid-way; placed before the focus reveal so a reveal wins.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [stage]);

  useEffect(() => {
    if (!focusRequest) return;
    revealWizardTarget(focusRequest.target, {
      account: document.getElementById("custom-order-account"),
      card: cardRef.current,
      heading: headingRef.current,
    });
  }, [focusRequest]);

  const focusAfterRender = (target: WizardFocusTarget) =>
    setFocusRequest((current) => ({ seq: (current?.seq ?? 0) + 1, target }));

  const continueStep = () => {
    const hasErrors = Object.keys(stageErrors(stage, draft, catalog, state.files)).length > 0;

    setDirection("forward");
    dispatch({ type: "continue" });
    focusAfterRender(hasErrors ? "invalid" : "heading");
  };

  const goTo = (next: WizardStage) => {
    setDirection(wizardStages.indexOf(next) < wizardStages.indexOf(stage) ? "back" : "forward");
    dispatch({ stage: next, type: "go-to" });
    focusAfterRender("heading");
  };

  // The phone's Back button steps one stage back; a stage entry in history calls `goTo` with its stage.
  const { markRestore } = useStageHistory(stage, goTo);

  // Restores the stored draft after hydration; the server render has no storage to read. Only until the
  // wizard is hydrated: a new `catalog` must not bring back an older draft. Not a ref: Strict Mode remounts
  // the history controller, and the repeated (identical) restore must mark the new one. No animation
  // frame: a hidden tab holds frames back.
  useEffect(() => {
    if (hydrated) return;
    const restored = loadDraft(window.localStorage, catalog);

    // The restore can jump several stages; history re-marks the current entry instead of pushing.
    if (restored) markRestore();
    dispatch({ stored: restored && { draft: restored.draft, filesDropped: restored.droppedFiles }, type: "restore" });
  }, [catalog, hydrated, markRestore]);

  const pay = () => {
    setPayNotice(null);
    if (firstInvalidStage(draft, catalog, state.files) !== null) {
      setDirection("back");
      dispatch({ type: "reveal-invalid" });
      focusAfterRender("invalid");

      return;
    }
    const blocker = payBlocker(account, choice);

    if (blocker !== null || estimate.kind !== "quote" || !choice.address || !choice.method) {
      setPayNotice(blocker ?? "نشانی و روش ارسال را انتخاب کنید.");
      focusAfterRender("account");

      return;
    }
    void submit.pay({
      addressId: choice.address.id,
      draft,
      files: state.files,
      quote: estimate.quote,
      shippingMethodId: choice.method.id,
    });
  };

  const deposit = estimate.kind === "quote" ? estimate.quote.depositAmount : null;
  const primary = stage === "review" ? (
    <Button className="font-semibold" isPending={submit.pending} onPress={pay} variant="primary">
      پرداخت بیعانه
    </Button>
  ) : (
    <Button className="font-semibold sm:min-w-40" onPress={continueStep} variant="primary">ادامه</Button>
  );
  const copy = customOrderStageCopy[stage];

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-3 lg:items-start lg:gap-block">
      <section ref={cardRef} aria-labelledby="custom-order-step-title" className="form-open scroll-mt-3 lg:scroll-mt-header flex min-h-0 min-w-0 flex-1 flex-col lg:col-span-2 lg:block">
        <div className="max-lg:site-container flex shrink-0 items-start gap-2 pt-3 lg:pt-0">
          {stage === "base" ? null : (
            <TextButton aria-label="مرحلهٔ قبل" className="size-11 shrink-0 lg:hidden" onPress={() => goTo(previousStage(stage))}>
              <AltArrowRightIcon aria-hidden="true" className="size-5" />
            </TextButton>
          )}
          <div className="min-w-0 flex-1">
            <CustomOrderStepList current={stage} onGoTo={goTo} />
          </div>
        </div>
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain lg:overflow-visible" data-wizard-scroll="">
          <div className="max-lg:site-container pb-8 lg:pb-0">
            <div key={stage} className="step-enter mt-6 grid gap-8 lg:mt-8" data-direction={direction ?? undefined}>
              <header>
                <h2 ref={headingRef} className="type-section-title outline-none" id="custom-order-step-title" tabIndex={-1}>
                  {copy.question}
                </h2>
              </header>
              {match(stage)
                .with("base", () => <CustomOrderStepBase catalog={catalog} draft={draft} errors={state.errors} estimate={estimate} onChange={edit} />)
                .with("matrix", () => <CustomOrderStepMatrix catalog={catalog} draft={draft} errors={state.errors} onChange={edit} />)
                .with("placements", () => (
                  <CustomOrderStepPlacements
                    catalog={catalog}
                    draft={draft}
                    errors={state.errors}
                    files={state.files}
                    filesDropped={state.filesDropped}
                    onChange={edit}
                    onRemoveFile={removeFile}
                    onSelectFile={selectFile}
                    rejections={state.rejections}
                  />
                ))
                .with("review", () => (
                  <CustomOrderStepReview
                    account={account}
                    catalog={catalog}
                    choice={choice}
                    draft={draft}
                    files={state.files}
                    legalLinks={legalLinks}
                    onAddressChange={(addressId) => setPicked((current) => ({ ...current, addressId }))}
                    onEdit={goTo}
                    onPay={pay}
                    onRetryAddresses={() => void loadAddresses()}
                    onShippingChange={(shippingMethodId) => setPicked((current) => ({ ...current, shippingMethodId }))}
                    onSignedIn={() => void loadAddresses()}
                    pay={{ deposit, message: payNotice ?? submit.message, pending: submit.pending }}
                    priceChanged={state.serverQuote !== null}
                  />
                ))
                .exhaustive()}
              {/* More space above the step's buttons than between its questions: they close the step. */}
              <div className="hidden flex-wrap items-center justify-between gap-3 pt-4 lg:flex">
                {stage === "base" ? <span /> : (
                  <Button className="sm:min-w-32" onPress={() => goTo(previousStage(stage))} variant="secondary">مرحله قبل</Button>
                )}
                {stage === "review" ? null : primary}
              </div>
            </div>
          </div>
        </div>
      </section>
      <aside className="sticky-aside-max-height hidden lg:sticky lg:top-header-sticky lg:block lg:overflow-y-auto">
        <CustomOrderEstimator
          depositRateBasisPoints={catalog.settings.depositRateBasisPoints}
          estimate={estimate}
          onReachTier={reachTier}
          stage={stage}
        />
      </aside>
      <CustomOrderMobileBar
        action={primary}
        depositRateBasisPoints={catalog.settings.depositRateBasisPoints}
        estimate={estimate}
        onReachTier={reachTier}
        stage={stage}
      />
    </div>
  );
}
