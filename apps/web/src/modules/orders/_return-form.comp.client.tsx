"use client";

import { Button, Form } from "@heroui/react";
import {
  orderReturnBounds,
  returnReasonLabels,
} from "@repo/contracts/return-labels";
import { useEffect, useRef } from "react";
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
import type { ReturnFormContext } from "./_return.types";

import { returnDeadlineText } from "./_return-draft.util";
import { ReturnItemChoice } from "./_return-item-choice.comp.client";
import { ReturnPhotoPicker } from "./_return-photo-picker.comp.client";
import { useOrderReturnForm } from "./return-form.feature.client";

export type ReturnFormProps = {
  context: ReturnFormContext;
  /** The request was sent, or nothing is left to ask for, or the customer changed their mind. */
  onClose: (reason: "closed" | "sent") => void;
  options: ReturnOptions;
};

/** One request for one item of the order. The conditions of the shop and the deadline come before the first question. */
export function ReturnForm({ context, onClose, options }: ReturnFormProps) {
  const {
    check,
    errors,
    isPending,
    isPreparing,
    item,
    notice,
    photos,
    send,
    setDescription,
    setItem,
    setQuantity,
    setReason,
    values,
  } = useOrderReturnForm({ ...context, options });
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const reasons = options.acceptedReasons.map((reason) => ({
    id: reason,
    label: returnReasonLabels[reason],
  }));

  // The conditions are read before the fields, by eye and by a screen reader.
  useEffect(() => {
    heading.current?.focus();
  }, []);

  async function submit() {
    // Commit the errors first, so a screen reader announces the focused field with its error text.
    const found = flushSync(check);

    if (found.itemId)
      form.current
        ?.querySelector<HTMLElement>('[role="radiogroup"] input')
        ?.focus();
    else focusFirstInvalidField(form.current);
    const result = await send();

    if (result !== "open") onClose(result);
  }

  return (
    <AccountSurface className="form-card rounded-surface p-5 sm:p-8">
      <Form
        className="grid gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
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
          onChange={setItem}
          options={options}
          value={values.itemId}
        />
        {item && item.returnableQuantity > 1 ? (
          <div className="reveal-in grid justify-items-start gap-2">
            <span className="type-label">تعداد</span>
            <div className="tone-on-soft flex flex-wrap items-center gap-3">
              <QuantityStepper
                isDisabled={isPending}
                label="تعداد کالایی که بازمی‌گردانید"
                max={item.returnableQuantity}
                onChange={setQuantity}
                value={values.quantity}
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
          onChange={setReason}
          options={reasons}
          placeholder="انتخاب کنید"
          value={values.reason}
        />
        <FormField
          description="هرچه دقیق‌تر بنویسید، زودتر پاسخ می‌گیرید."
          error={errors.description}
          isDisabled={isPending}
          isRequired
          label="توضیح"
          name="return-description"
          onChange={setDescription}
          value={values.description}
        >
          <FormTextArea maxLength={orderReturnBounds.description.maxLength} />
        </FormField>
        <ReturnPhotoPicker isDisabled={isPending} photos={photos} />
        <div className="grid">
          <StatusRegion
            className={notice ? "mb-4" : undefined}
            message={notice}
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
              onPress={() => onClose("closed")}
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
