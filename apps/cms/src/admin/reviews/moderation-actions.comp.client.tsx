"use client";

import { useDocumentDrawerContext, useDocumentInfo, useForm, useFormFields } from "@payloadcms/ui";
import { useEffect, useRef } from "react";

import type { Review } from "@/generated/payload-types";

import { PanelBlockedProvider, usePanelBlocked } from "@/shared/ui/panel-blocked.provider";
import { PanelButton } from "@/shared/ui/panel-button.comp";
import { useStaffPanel } from "@/shared/ui/staff-panel.hook";
import { useUnsentFields } from "@/shared/ui/unsent-fields.hook";

import { type ModerationChoice, moderationChoices } from "./_moderation-choices.util";
import { moderateReview, readReview } from "./_operations.adapter";

const deeds = {
  approved: {
    done: "نظر تأیید شد.",
    help: "بعد از تأیید، نظر در سایت دیده می‌شود.",
    kind: "main",
    label: "تأیید نظر",
  },
  rejected: {
    done: "نظر رد شد.",
    help: "نظر ردشده در سایت دیده نمی‌شود.",
    kind: "quiet",
    label: "رد نظر",
  },
} as const satisfies Record<ModerationChoice, { done: string; help: string; kind: "main" | "quiet"; label: string }>;

/** What only a decision writes. A save that sent it would bring back an older one, without its person. */
const decidedFields = ["status", "moderatedBy", "moderatedAt"];

/** The form below shows the whole review, so this panel reads nothing of its own. */
const loadNothing = () => Promise.resolve(null);

type RefusalNoteProps = { refusal: string | undefined };

/** Why the buttons wait, or why the last decision was refused. */
function RefusalNote({ refusal }: RefusalNoteProps) {
  const blocked = usePanelBlocked();
  const text = blocked?.text ?? refusal;

  return text && <p className="panel-error" id={blocked?.id} role="alert">{text}</p>;
}

type DecisionProps = { reviewId: number | string; status: Review["status"] | null | undefined };

function Decision({ reviewId, status }: DecisionProps) {
  const { blocked, busy, refusal, run } = useStaffPanel(loadNothing);
  const { reset } = useForm();
  const { onSave: tellOpener } = useDocumentDrawerContext();
  useUnsentFields(decidedFields);
  const root = useRef<HTMLDivElement>(null);
  const hadFocus = useRef(false);

  // A decision takes its own button away. The keyboard goes on from the one that is left, unless the person has
  // already gone to another field.
  useEffect(() => {
    if (hadFocus.current && document.activeElement === document.body) root.current?.querySelector("button")?.focus();
  }, [status]);

  const decide = async (choice: ModerationChoice) => {
    await moderateReview({ reviewId, status: choice });
    // The refresh after a deed reaches the page, but not a drawer such as the one of a customer. Its form would keep
    // the old status, and the next save there would write it back and forget who decided.
    if (!tellOpener) return;
    const stored = await readReview(reviewId);

    await reset(stored);
    await tellOpener({ doc: stored, operation: "update", result: stored });
  };

  return (
    <PanelBlockedProvider blocked={blocked}>
      <div
        className="field-type moderation-actions"
        onBlur={({ relatedTarget }) => {
          // A button that goes away names no next place, and neither does a click on the empty page.
          if (relatedTarget) hadFocus.current = false;
        }}
        onFocus={() => {
          hadFocus.current = true;
        }}
        ref={root}
      >
        {moderationChoices(status).map((choice) => (
          <div className="moderation-actions__choice" key={choice}>
            <PanelButton
              disabled={busy}
              kind={deeds[choice].kind}
              onClick={() => {
                void run(() => decide(choice), { done: deeds[choice].done, place: "main" });
              }}
            >
              {deeds[choice].label}
            </PanelButton>
            <p className="panel-note">{deeds[choice].help}</p>
          </div>
        ))}
        <RefusalNote refusal={refusal?.text} />
      </div>
    </PanelBlockedProvider>
  );
}

/** The two buttons that decide on a review and record who did it. The create form has no review yet. */
export function ModerationActions() {
  const { id } = useDocumentInfo();
  const status = useFormFields(([fields]) => fields.status?.value) as DecisionProps["status"];

  if (id === undefined) return null;

  // Payload can go on to another review without a remount; a refusal belongs to its own review.
  return <Decision key={id} reviewId={id} status={status} />;
}
