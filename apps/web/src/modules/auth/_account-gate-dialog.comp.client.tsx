"use client";

import { Button, Modal } from "@heroui/react";
import { ArrowRight } from "@solar-icons/react-perf/category/arrows/Linear";
import { ClockCircle } from "@solar-icons/react-perf/category/time/Linear";
import { useState } from "react";

import type { AccountGateReason } from "@/shared/lib/client";

import { ModalCloseTrigger, TextButton } from "@/shared/ui";

import { accountGateCopy } from "./_account-gate-reasons.comp";
import { InlineSignIn, type InlineSignInProps } from "./inline-sign-in.comp.client";

export type AccountGateDialogProps = {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  /** The way for a visitor with a password: the sign-in page, which returns here. */
  onPasswordSignIn: () => void;
  onSignedIn: () => void;
  reason: AccountGateReason | null;
  /** From the feature of the gate, for `InlineSignIn`. */
  sentCodesRef: InlineSignInProps["sentCodesRef"];
};

/** `member`: signed in, with only a notice or the name left, so the invitation makes no sense any more. */
type Step = "invite" | "member" | "sign-in";

/**
 * The account gate (owner decision 2026-12-09). Step one invites: why this action needs an
 * account and that it takes under a minute. Step two signs in on the spot with the SMS code, so
 * the page and what the visitor was doing stay put. It always reopens on step one.
 */
export function AccountGateDialog({ isOpen, onOpenChange, onPasswordSignIn, onSignedIn, reason, sentCodesRef }: AccountGateDialogProps) {
  const [step, setStep] = useState<Step>("invite");
  const [wasOpen, setWasOpen] = useState(isOpen);

  // Reset during render when the dialog opens, so a reopened gate never shows a half-done sign-in.
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setStep("invite");
  }

  if (reason === null) return null;

  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={onOpenChange} variant="blur">
      <Modal.Container placement="auto" scroll="inside" size="sm">
        {/* flat-exception: floating layer. The grey card is the form's boundary (.form-card): white fields, no lines. */}
        <Modal.Dialog className="form-card bg-surface-secondary rounded-surface shadow-overlay overflow-hidden p-0">
          <ModalCloseTrigger />
          {step === "invite" ? (
            <AccountGateInvite
              onContinue={() => setStep("sign-in")}
              onPasswordSignIn={onPasswordSignIn}
              reason={reason}
            />
          ) : (
            <>
              <Modal.Header className="flex flex-row items-center gap-2 px-6 pt-5 pb-2">
                {step === "sign-in" ? (
                  <TextButton
                    aria-label="بازگشت"
                    className="text-muted pointer-fine:hover:text-foreground rounded-soft -ms-2 grid size-9 cursor-pointer place-items-center"
                    onPress={() => setStep("invite")}
                    type="button"
                  >
                    <ArrowRight aria-hidden="true" className="size-5" />
                  </TextButton>
                ) : null}
                <Modal.Heading className="type-section-title text-foreground font-semibold">ورود یا ثبت‌نام</Modal.Heading>
              </Modal.Header>
              <Modal.Body className="px-6 pt-2 pb-6">
                <InlineSignIn onRecognised={() => setStep("member")} onSignedIn={onSignedIn} sentCodesRef={sentCodesRef} />
              </Modal.Body>
            </>
          )}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

type AccountGateInviteProps = Pick<AccountGateDialogProps, "onPasswordSignIn"> & {
  onContinue: () => void;
  reason: AccountGateReason;
};

/** Step one of the gate; exported for its render test. */
export function AccountGateInvite({ onContinue, onPasswordSignIn, reason }: AccountGateInviteProps) {
  const copy = accountGateCopy(reason);

  return (
    <div className="grid gap-5 px-6 pt-7 pb-6">
      <span
        aria-hidden="true"
        className="bg-accent text-accent-foreground rounded-card grid size-14 place-items-center [&_svg]:size-7"
      >
        {copy.icon}
      </span>
      <div className="grid gap-2">
        <Modal.Heading className="type-section-title text-foreground font-semibold">{copy.title}</Modal.Heading>
        <p className="type-body text-muted">{copy.body}</p>
      </div>
      <p className="bg-surface text-foreground type-caption rounded-soft flex items-center gap-2 px-3 py-2.5 font-semibold">
        <ClockCircle aria-hidden="true" className="text-accent size-5 shrink-0" />
        کمتر از یک دقیقه، فقط با شماره موبایل
      </p>
      <div className="grid gap-2">
        {/* Same shape as the sign-in submit on step two, so the two steps read as one form. */}
        <Button className="w-full font-semibold" onPress={onContinue} variant="primary">
          ادامه با شماره موبایل
        </Button>
        <TextButton
          className="text-muted pointer-fine:hover:text-accent type-caption min-h-control-sm cursor-pointer justify-self-center px-2 font-semibold"
          onPress={onPasswordSignIn}
          type="button"
        >
          ورود با رمز عبور
        </TextButton>
      </div>
    </div>
  );
}
