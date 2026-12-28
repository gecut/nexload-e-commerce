"use client";

import { Button, Form } from "@heroui/react";
import {
  orderReturnBounds,
  returnReasonLabels,
} from "@repo/contracts/return-labels";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { AccountSurface } from "@/modules/account";
import { formatNumber } from "@/shared/lib";
import {
  focusFirstInvalidField,
  FormField,
  FormSelect,
  FormTextArea,
  QuantityStepper,
  StatusRegion,
  SubmitButton,
} from "@/shared/ui";

import type { ReturnOptions } from "./_api.types";

import {
  emptyReturnDraft,
  returnableItems,
  returnDeadlineText,
  type ReturnDraft,
  returnDraftErrors,
  type ReturnDraftErrors,
  standingErrors,
} from "./_return-draft.util";
import { ReturnItemChoice } from "./_return-item-choice.comp.client";
import { ReturnPhotoPicker } from "./_return-photo-picker.comp.client";
import { useReturnPhotos } from "./_return-photos.hook.client";
import {
  type ReturnSubmitOptions,
  useReturnSubmit,
} from "./_return-submit.hook.client";

export type ReturnFormProps = ReturnSubmitOptions & {
  onCancel: () => void;
  options: ReturnOptions;
};

/** One request for one item of the order. The conditions of the shop and the deadline come before the first question. */
export function ReturnForm({
  onCancel,
  options,
  ...submitOptions
}: ReturnFormProps) {
  const [draft, setDraft] = useState(() => emptyReturnDraft(options));
  const [errors, setErrors] = useState<ReturnDraftErrors>({});
  const photos = useReturnPhotos();
  const { isPending, isSlow, message, send } = useReturnSubmit(submitOptions);
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const isPreparing = photos.photos.some(({ ready }) => ready === null);
  // The options are read again after a conflict, so a chosen item can disappear from them.
  const item = returnableItems(options).find(
    ({ id }) => String(id) === draft.itemId,
  );
  const quantity = Math.min(draft.quantity, item?.returnableQuantity ?? 1);
  const reasons = options.acceptedReasons.map((reason) => ({
    id: reason,
    label: returnReasonLabels[reason],
  }));

  // The conditions are read before the fields, by eye and by a screen reader.
  useEffect(() => {
    heading.current?.focus();
  }, []);

  function change(next: Partial<ReturnDraft>) {
    setDraft((current) => ({ ...current, ...next }));
    setErrors((current) => standingErrors(current, next));
  }

  function submit() {
    const found = returnDraftErrors({
      ...draft,
      itemId: item ? draft.itemId : "",
    });

    // Commit the errors first, so a screen reader announces the focused field with its error text.
    flushSync(() => setErrors(found));
    if (found.itemId)
      form.current
        ?.querySelector<HTMLElement>('[role="radiogroup"] input')
        ?.focus();
    else focusFirstInvalidField(form.current);
    if (!item || !draft.reason || Object.keys(found).length > 0 || isPreparing)
      return;
    void send({
      photos: photos.photos.flatMap(({ ready }) => (ready ? [ready.file] : [])),
      request: {
        description: draft.description,
        orderItemId: item.id,
        quantity,
        reason: draft.reason,
      },
    });
  }

  return (
    <AccountSurface className="form-card rounded-surface p-5 sm:p-8">
      <Form
        className="grid gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        ref={form}
        validationBehavior="aria"
      >
        <div className="grid gap-3">
          <h3 className="type-section-title" ref={heading} tabIndex={-1}>
            درخواست بازگرداندن کالا
          </h3>
          <div className="bg-accent/10 rounded-control type-body grid gap-2 p-4">
            {options.deadline ? (
              <p className="font-semibold">
                {returnDeadlineText(options.deadline)}
              </p>
            ) : null}
            {options.conditionText ? (
              <p className="break-words whitespace-pre-line">
                {options.conditionText}
              </p>
            ) : null}
          </div>
        </div>
        <ReturnItemChoice
          error={errors.itemId}
          isDisabled={isPending}
          onChange={(itemId) => change({ itemId, quantity: 1 })}
          options={options}
          value={draft.itemId}
        />
        {item && item.returnableQuantity > 1 ? (
          <div className="reveal-in grid justify-items-start gap-2">
            <span className="type-label">تعداد</span>
            <div className="tone-on-soft flex flex-wrap items-center gap-3">
              <QuantityStepper
                isDisabled={isPending}
                label="تعداد کالایی که بازمی‌گردانید"
                max={item.returnableQuantity}
                onChange={(next) => change({ quantity: next })}
                value={quantity}
              />
              <span className="type-caption text-muted">
                از {formatNumber(item.returnableQuantity)} عدد
              </span>
            </div>
          </div>
        ) : null}
        <FormSelect
          error={errors.reason}
          isDisabled={isPending}
          isRequired
          label="دلیل"
          onChange={(reason) =>
            change({
              reason:
                options.acceptedReasons.find(
                  (accepted) => accepted === reason,
                ) ?? null,
            })
          }
          options={reasons}
          placeholder="انتخاب کنید"
          value={draft.reason}
        />
        <FormField
          description="هرچه دقیق‌تر بنویسید، زودتر پاسخ می‌گیرید."
          error={errors.description}
          isDisabled={isPending}
          isRequired
          label="توضیح"
          name="return-description"
          onChange={(description) => change({ description })}
          value={draft.description}
        >
          <FormTextArea maxLength={orderReturnBounds.description.maxLength} />
        </FormField>
        <ReturnPhotoPicker isDisabled={isPending} photos={photos} />
        <div className="grid">
          <StatusRegion
            className={message || isSlow ? "mb-4" : undefined}
            message={
              message
                ? { text: message, tone: "danger" }
                : isSlow
                  ? {
                      text: "هنوز در حال ارسال است. با اینترنت کند کمی طول می‌کشد؛ این صفحه را نبندید.",
                      tone: "info",
                    }
                  : null
            }
          />
          <div className="flex gap-3">
            <SubmitButton
              className="flex-1"
              isPending={isPending || isPreparing}
              pendingLabel={
                isPreparing ? "در حال آماده‌سازی عکس…" : "در حال ارسال…"
              }
              size="lg"
            >
              ارسال درخواست
            </SubmitButton>
            <Button
              isDisabled={isPending}
              onPress={onCancel}
              size="lg"
              type="button"
              variant="ghost"
            >
              انصراف
            </Button>
          </div>
        </div>
      </Form>
    </AccountSurface>
  );
}
