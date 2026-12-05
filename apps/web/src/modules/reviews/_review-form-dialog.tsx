"use client";

import { Button, Form, Modal } from "@heroui/react";
import { Star as StarIcon } from "@solar-icons/react-perf/category/like/Linear";
import Link from "next/link";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import type { StatusMessageState } from "@/shared/ui/status-message";

import { formatNumber } from "@/shared/lib/format";
import { ModalCloseTrigger } from "@/shared/ui/dialog-close-trigger";
import { focusFirstInvalidField } from "@/shared/ui/focus-first-invalid-field";
import {
  FormField,
  FormInput,
  FormTextArea,
  SubmitButton,
} from "@/shared/ui/form-controls";
import { StatusMessage } from "@/shared/ui/status-message";

import { reviewBodyError } from "./_review-body-error";

const RATING_LABELS: Record<number, string> = {
  1: "بسیار ضعیف",
  2: "کمتر از حد انتظار",
  3: "معمولی",
  4: "خوب و مناسب",
  5: "عالی، کاملاً پیشنهاد می‌کنم",
};

export type ReviewFormDialogProps = {
  body: string;
  isOpen: boolean;
  /** The submit failure message; `null` hides the status line. The dialog checks the body itself. */
  message: StatusMessageState | null;
  onBodyChange: (body: string) => void;
  onOpenChange: (isOpen: boolean) => void;
  onRatingChange: (rating: number) => void;
  /** Called only with a body long enough to submit. */
  onSubmit: () => void;
  onTitleChange: (title: string) => void;
  pending: boolean;
  rating: number;
  title: string;
};

export function ReviewFormDialog({
  body,
  isOpen,
  message,
  onBodyChange,
  onOpenChange,
  onRatingChange,
  onSubmit,
  onTitleChange,
  pending,
  rating,
  title,
}: ReviewFormDialogProps) {
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const activeStarCount = hoveredRating ?? rating;
  const [bodyError, setBodyError] = useState<string>();
  const formRef = useRef<HTMLFormElement>(null);

  function submit() {
    const error = reviewBodyError(body);

    if (error) {
      // Commit the error first, then move focus to the body field, so a
      // screen reader announces it with its error text.
      flushSync(() => setBodyError(error));
      focusFirstInvalidField(formRef.current);

      return;
    }
    onSubmit();
  }

  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={onOpenChange} variant="blur">
      <Modal.Container placement="center" scroll="inside" size="lg">
        <Modal.Dialog className="bg-background rounded-surface border-border/80 shadow-overlay max-w-lg overflow-hidden border p-0">
          <ModalCloseTrigger />
          <Modal.Header className="border-border/60 border-b px-6 pt-5 pb-4">
            <Modal.Heading className="text-foreground type-body font-semibold">
              ثبت تجربه خرید و دیدگاه
            </Modal.Heading>
            <p className="text-muted type-caption mt-1">
              نظر و امتیاز شما پس از بررسی، برای راهنمایی سایر خریداران منتشر
              خواهد شد.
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
              submit();
            }}
            validationBehavior="aria"
          >
            <Modal.Body className="grid gap-4.5 p-6">
              {/* Interactive Star Rating */}
              <div className="bg-surface-secondary/50 rounded-card border-border/60 border p-4">
                <span className="text-foreground type-label mb-2 block">
                  امتیاز شما به کیفیت کالا:
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <div
                    aria-label="انتخاب امتیاز از ۱ تا ۵"
                    className="flex items-center gap-1.5"
                    role="group"
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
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
                        <StarIcon
                          className={`size-7 transition-colors ${
                            star <= activeStarCount
                              ? "fill-warning text-warning-soft-foreground"
                              : "text-border fill-transparent"
                          }`}
                        />
                      </Button>
                    ))}
                  </div>
                  <span className="text-accent bg-accent/10 rounded-control type-label px-2.5 py-1">
                    {RATING_LABELS[activeStarCount] ?? ""}
                  </span>
                </div>
              </div>

              {/* Title Input */}
              <FormField label="عنوان دیدگاه (اختیاری)">
                <FormInput
                  className="rounded-control type-body min-h-11"
                  maxLength={120}
                  onChange={(event) => onTitleChange(event.target.value)}
                  placeholder="مثلاً: کیفیت دوخت عالی و رنگ دقیقاً مطابق تصویر"
                  value={title}
                />
              </FormField>

              {/* Body Textarea */}
              <FormField error={bodyError} isRequired label="متن دیدگاه شما">
                <FormTextArea
                  className="rounded-control type-body min-h-28"
                  maxLength={4000}
                  onChange={(event) => {
                    setBodyError(undefined);
                    onBodyChange(event.target.value);
                  }}
                  placeholder="درباره جنس کلاه، فرم نقاب، دوام رنگ و راحتی بند تنظیم توضیح دهید…"
                  value={body}
                />
              </FormField>

              <p className="text-muted type-caption">
                تنها خریداران کالا پس از{" "}
                <Link
                  className="text-accent font-semibold underline"
                  href="/auth"
                >
                  ورود به حساب کاربری
                </Link>{" "}
                مجاز به ثبت نظر معتبر هستند.
              </p>

              {message ? (
                <StatusMessage tone={message.tone}>
                  {message.text}
                </StatusMessage>
              ) : null}
            </Modal.Body>

            <Modal.Footer className="border-border/60 gap-inline flex items-center justify-end border-t px-6 py-4">
              <Button
                className="rounded-control"
                onPress={() => onOpenChange(false)}
                variant="secondary"
              >
                انصراف
              </Button>
              <SubmitButton
                className="rounded-control px-5 font-semibold"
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
