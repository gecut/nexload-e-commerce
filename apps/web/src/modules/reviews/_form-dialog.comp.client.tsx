"use client";

import { Button, Form, Modal } from "@heroui/react";
import { Star } from "@solar-icons/react-perf/category/like/Linear";
import { useRef, useState } from "react";

import type { Notice } from "@/shared/lib";

import { formatNumber } from "@/shared/lib";
import {
  ModalCloseTrigger,
  StatusMessage,
  SubmitButton,
  submitWithFocus,
} from "@/shared/ui";

import { type GivenRating, reviewRatings } from "./_bounds.constants";
import { ReviewFormFields } from "./_form-fields.comp.client";

const RATING_LABELS: Record<GivenRating, string> = {
  1: "بسیار ضعیف",
  2: "کمتر از حد انتظار",
  3: "معمولی",
  4: "خوب و مناسب",
  5: "عالی، کاملاً پیشنهاد می‌کنم",
};

type ReviewFormDialogProps = {
  body: string;
  bodyError: string | undefined;
  /** Who may write a review. */
  condition: string;
  /** What becomes of a review. */
  explanation: string;
  isOpen: boolean;
  /** The submit failure message; `null` hides the status line. */
  message: Notice | null;
  onBodyChange: (body: string) => void;
  onClose: () => void;
  onRatingChange: (rating: GivenRating) => void;
  onSubmit: () => Promise<void>;
  onTitleChange: (title: string) => void;
  pending: boolean;
  rating: GivenRating;
  title: string;
  titleError: string | undefined;
};

export function ReviewFormDialog({
  body,
  bodyError,
  condition,
  explanation,
  isOpen,
  message,
  onBodyChange,
  onClose,
  onRatingChange,
  onSubmit,
  onTitleChange,
  pending,
  rating,
  title,
  titleError,
}: ReviewFormDialogProps) {
  const [hoveredRating, setHoveredRating] = useState<GivenRating | null>(null);
  const activeStarCount = hoveredRating ?? rating;
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <Modal.Backdrop
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      variant="blur"
    >
      <Modal.Container placement="center" scroll="inside" size="lg">
        {/* flat-exception: floating layer. The grey card is the form's boundary (.form-card): white fields, no lines. */}
        <Modal.Dialog className="form-card bg-surface-secondary rounded-surface shadow-overlay max-w-lg overflow-hidden p-0">
          <ModalCloseTrigger />
          <Modal.Header className="px-6 pt-5 pb-4">
            <Modal.Heading className="text-foreground type-body font-semibold">
              ثبت تجربه خرید و دیدگاه
            </Modal.Heading>
            <p className="text-muted type-caption mt-1">
              {explanation}
            </p>
          </Modal.Header>

          {/* The form sits between the dialog and its body, so it must pass the */}
          {/* dialog's height down as a flex column, or the body cannot scroll. */}
          {/* "aria": the required body shows the Persian message, not the browser's native one. */}
          <Form
            ref={formRef}
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={(event) => {
              event.preventDefault();
              submitWithFocus(formRef.current, onSubmit);
            }}
            validationBehavior="aria"
          >
            <Modal.Body className="grid gap-4.5 p-6">
              {/* Interactive Star Rating */}
              <div className="bg-surface rounded-card p-4">
                <span className="text-foreground type-label mb-2 block">
                  امتیاز شما به کیفیت کالا:
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <div
                    aria-label="انتخاب امتیاز از ۱ تا ۵"
                    className="flex items-center gap-1.5"
                    role="group"
                  >
                    {reviewRatings.map((star) => (
                      <Button
                        key={star}
                        aria-label={`${formatNumber(star)} ستاره`}
                        aria-pressed={star === rating}
                        className="size-control-sm min-w-control-sm text-warning-soft-foreground transition-transform motion-safe:hover:scale-125"
                        isIconOnly
                        onHoverEnd={() => setHoveredRating(null)}
                        onHoverStart={() => setHoveredRating(star)}
                        onPress={() => onRatingChange(star)}
                        type="button"
                        variant="ghost"
                      >
                        <Star
                          className={`size-7 transition-colors ${
                            star <= activeStarCount
                              ? "fill-warning text-warning-soft-foreground"
                              : "text-border fill-transparent"
                          }`}
                        />
                      </Button>
                    ))}
                  </div>
                  <span className="text-accent bg-accent/10 rounded-soft-sm type-label px-2.5 py-1">
                    {RATING_LABELS[activeStarCount]}
                  </span>
                </div>
              </div>

              <ReviewFormFields
                body={body}
                bodyError={bodyError}
                onBodyChange={onBodyChange}
                onTitleChange={onTitleChange}
                title={title}
                titleError={titleError}
              />

              <p className="text-muted type-caption">{condition}</p>

              {message ? (
                <StatusMessage tone={message.tone}>
                  {message.text}
                </StatusMessage>
              ) : null}
            </Modal.Body>

            <Modal.Footer className="gap-inline flex items-center justify-end px-6 py-4">
              <Button
                className="rounded-soft"
                onPress={onClose}
                variant="secondary"
              >
                انصراف
              </Button>
              <SubmitButton
                className="rounded-soft min-w-0 flex-1 px-5 font-semibold sm:w-auto sm:flex-none"
                isPending={pending}
                pendingLabel="در حال ثبت…"
              >
                ارسال و ثبت دیدگاه
              </SubmitButton>
            </Modal.Footer>
          </Form>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
