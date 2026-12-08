"use client";

import { Button } from "@heroui/react";
import { useEffect, useReducer, useRef, useState } from "react";
import { match } from "ts-pattern";

import type { LegalLink } from "@/modules/content/client";

import { logBrowserError } from "@/shared/lib/client";

import { useArtworkFiles } from "./_artwork-files.hook.client";
import { loadDraft, saveDraft } from "./_draft-storage.util";
import { estimateFor } from "./_estimate.util";
import { CustomOrderEstimator } from "./_estimator.comp.client";
import { CustomOrderMobileBar } from "./_mobile-bar.comp.client";
import { useReviewAccount } from "./_review-account.hook.client";
import { CustomOrderStepBase } from "./_step-base.comp.client";
import { customOrderStageCopy, CustomOrderStepList } from "./_step-list.comp.client";
import { CustomOrderStepMatrix } from "./_step-matrix.comp.client";
import { CustomOrderStepNotes } from "./_step-notes.comp.client";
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
} from "./_wizard-state.util";

export type CustomOrderWizardProps = {
  catalog: CustomOrderCatalog;
  legalLinks: ReadonlyArray<LegalLink>;
};

const DRAFT_SAVE_DELAY_MS = 300;

/** `/custom-order`: five steps in one card, the live estimate beside it (in the bottom bar on a phone). */
export function CustomOrderWizard({ catalog, legalLinks }: CustomOrderWizardProps) {
  const [state, dispatch] = useReducer(
    (current: WizardState, action: WizardAction) => reduceWizard(catalog, current, action),
    emptyDraft,
    initialWizardState,
  );
  const [picked, setPicked] = useState({ addressId: "", shippingMethodId: "" });
  const [payNotice, setPayNotice] = useState<string | null>(null);
  // A focus move waits for the render that shows its target; `seq` repeats a move to the same target.
  const [focusRequest, setFocusRequest] = useState<{ seq: number; target: WizardFocusTarget } | null>(null);
  const cardRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { account, loadAddresses } = useReviewAccount();
  const { removeFile, selectFile } = useArtworkFiles({ dispatch, files: state.files, settings: catalog.settings });
  const submit = useCustomOrderSubmit({ onConflict: (quote) => dispatch({ quote, type: "price-changed" }) });
  const { draft, stage } = state;
  const estimate = estimateFor(stage, draft, catalog, state.serverQuote);
  const choice = reviewChoice(account.status === "ready" ? account.addresses : [], catalog.shippingMethods, picked);
  const edit = (next: WizardDraft) => dispatch({ draft: next, type: "edit" });
  const reachTier = (quantity: number) => edit({ ...draft, totalQuantity: quantity });

  // Restores the stored draft after hydration; the server render has no storage to read.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const restored = loadDraft(window.localStorage, catalog);

      if (restored) dispatch({ draft: restored.draft, filesDropped: restored.droppedFiles, type: "restore" });
    });

    return () => cancelAnimationFrame(frame);
  }, [catalog]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        saveDraft(window.localStorage, draft);
      } catch (error) {
        // Storage can be full or blocked; the wizard keeps working, only a reload loses the draft.
        logBrowserError({ component: "custom-order", event: "custom-order.draft.failed" }, error, "Custom-order draft not saved");
      }
    }, DRAFT_SAVE_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [draft]);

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

    dispatch({ type: "continue" });
    focusAfterRender(hasErrors ? "invalid" : "heading");
  };

  const goTo = (next: WizardStage) => {
    dispatch({ stage: next, type: "go-to" });
    focusAfterRender("heading");
  };

  const pay = () => {
    setPayNotice(null);
    if (firstInvalidStage(draft, catalog, state.files) !== null) {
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
    <Button className="font-semibold" onPress={continueStep} variant="primary">ادامه</Button>
  );
  const copy = customOrderStageCopy[stage];

  return (
    <div className="gap-block grid items-start lg:grid-cols-3">
      <section ref={cardRef} aria-labelledby="custom-order-step-title" className="form-card bg-surface-secondary rounded-surface scroll-mt-header min-w-0 p-6 sm:p-8 lg:col-span-2">
        <CustomOrderStepList current={stage} onGoTo={goTo} />
        <div key={stage} className="ease-standard duration-base mt-8 grid gap-8 transition-[opacity,translate] starting:translate-y-2 starting:opacity-0 motion-reduce:starting:translate-y-0">
          <header>
            <h2 ref={headingRef} className="type-section-title outline-none" id="custom-order-step-title" tabIndex={-1}>
              {copy.title}
            </h2>
            <p className="text-muted type-body mt-1">{copy.description}</p>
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
            .with("notes", () => <CustomOrderStepNotes draft={draft} errors={state.errors} onChange={edit} />)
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            {stage === "base" ? <span /> : (
              <Button onPress={() => goTo(previousStage(stage))} variant="secondary">مرحله قبل</Button>
            )}
            {stage === "review" ? null : primary}
          </div>
        </div>
      </section>
      <aside className="sticky-aside-max-height hidden lg:sticky lg:top-28 lg:block lg:overflow-y-auto">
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
