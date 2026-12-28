"use client";

import { Button, Card, Form, Label, Radio, RadioGroup } from "@heroui/react";
import { refundDestinationInputSchema } from "@repo/contracts/refund-destination";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import type { StatusMessageState } from "@/shared/ui";

import { AccountSurface } from "@/modules/account";
import { browserApi, readableApiError } from "@/shared/lib/client";
import {
  focusFirstInvalidField,
  FormField,
  FormInput,
  StatusRegion,
} from "@/shared/ui";

import type { RefundDestinationFieldErrors } from "./_refund-destination-errors.util";
import type { OrderRefund } from "./_refund-list.comp";

import { refundDestinationFieldErrors } from "./_refund-destination-errors.util";

type DestinationKind = "sheba" | "cardNumber";

function isDestinationKind(value: string): value is DestinationKind {
  return value === "sheba" || value === "cardNumber";
}

/** Asks the customer where the first pending refund without a destination should be paid. */
export function RefundDestinationForm({
  onSubmitted,
  orderId,
  refunds,
}: {
  onSubmitted: () => Promise<void>;
  orderId: Awaited<ReturnType<typeof browserApi.orders.detail>>["id"];
  refunds: OrderRefund[];
}) {
  const [kind, setKind] = useState<DestinationKind>("sheba");
  const [value, setValue] = useState("");
  const [holderName, setHolderName] = useState("");
  const [errors, setErrors] = useState<RefundDestinationFieldErrors>({});
  const [message, setMessage] = useState<StatusMessageState | null>(null);
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const refund = refunds.find(
    (item) => item.status === "pending" && !item.hasDestination,
  );

  if (!refund) return null;

  async function submit(refundId: OrderRefund["id"]) {
    const parsed = refundDestinationInputSchema.safeParse({
      holderName,
      [kind]: value,
    });

    if (!parsed.success) {
      // Commit the errors, then focus the first invalid field so a screen
      // reader announces it with its error text.
      flushSync(() =>
        setErrors(refundDestinationFieldErrors(parsed.error.issues)),
      );
      focusFirstInvalidField(formRef.current);

      return;
    }
    setErrors({});
    setMessage(null);
    setPending(true);
    try {
      await browserApi.orders.submitRefundDestination({
        ...parsed.data,
        orderId,
        refundId,
      });
      await onSubmitted();
    } catch (error) {
      setMessage({ text: readableApiError(error), tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  return (
    <AccountSurface className="form-card">
      <Card.Header>
        <Card.Title>اطلاعات حساب برای بازگشت وجه</Card.Title>
      </Card.Header>
      {/* A form, so Enter in a field submits. "aria": errors come from the */}
      {/* schema in Persian, not from the browser's native bubble. */}
      <Form
        className="contents"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(refund.id);
        }}
        ref={formRef}
        validationBehavior="aria"
      >
        <Card.Content className="grid gap-4">
          <p className="type-body text-muted">
            برای بازگشت وجه، شماره شبا یا شماره کارت حساب خود را وارد کنید.
            بازگشت وجه به‌صورت دستی و توسط واحد مالی انجام می‌شود. شماره شبا
            ترجیح داده می‌شود.
          </p>
          <RadioGroup
            name="refund-destination-kind"
            onChange={(next) => {
              if (isDestinationKind(next)) {
                setKind(next);
                setErrors({});
              }
            }}
            value={kind}
          >
            <Label>نوع حساب</Label>
            <Radio value="sheba">
              <Radio.Content className="min-h-control-sm w-full">
                <Radio.Control>
                  <Radio.Indicator />
                </Radio.Control>
                <Label>شماره شبا</Label>
              </Radio.Content>
            </Radio>
            <Radio value="cardNumber">
              <Radio.Content className="min-h-control-sm w-full">
                <Radio.Control>
                  <Radio.Indicator />
                </Radio.Control>
                <Label>شماره کارت</Label>
              </Radio.Content>
            </Radio>
          </RadioGroup>
          <FormField
            error={errors.value}
            isRequired
            label={kind === "sheba" ? "شماره شبا" : "شماره کارت"}
            name="refund-destination-value"
            onChange={setValue}
            value={value}
          >
            <FormInput
              dir="ltr"
              inputMode={kind === "sheba" ? "text" : "numeric"}
            />
          </FormField>
          <FormField
            error={errors.holderName}
            isRequired
            label="نام صاحب حساب"
            name="refund-destination-holder"
            onChange={setHolderName}
            value={holderName}
          >
            <FormInput />
          </FormField>
          <StatusRegion message={message} />
        </Card.Content>
        <Card.Footer>
          <Button
            className="w-full"
            isDisabled={pending}
            type="submit"
            variant="primary"
          >
            {pending ? "در حال ثبت…" : "ثبت اطلاعات حساب"}
          </Button>
        </Card.Footer>
      </Form>
    </AccountSurface>
  );
}
