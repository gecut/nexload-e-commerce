"use client";

import { Button, Card, Form, Label, Radio, RadioGroup } from "@heroui/react";
import { useRef } from "react";

import { AccountSurface } from "@/modules/account";
import {
  FormField,
  FormInput,
  StatusRegion,
  submitWithFocus,
} from "@/shared/ui";

import { type RefundDestinationOptions, useOrderRefundDestination } from "./refund-destination.feature.client";

/** Asks the customer where the first pending refund without a destination should be paid. */
export function RefundDestinationForm(options: RefundDestinationOptions) {
  const { errors, isNeeded, isPending, notice, setHolderName, setKind, setValue, submit, values } = useOrderRefundDestination(options);
  const formRef = useRef<HTMLFormElement>(null);

  if (!isNeeded) return null;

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
          submitWithFocus(formRef.current, submit);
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
            onChange={setKind}
            value={values.kind}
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
            label={values.kind === "sheba" ? "شماره شبا" : "شماره کارت"}
            name="refund-destination-value"
            onChange={setValue}
            value={values.value}
          >
            <FormInput
              dir="ltr"
              inputMode={values.kind === "sheba" ? "text" : "numeric"}
            />
          </FormField>
          <FormField
            error={errors.holderName}
            isRequired
            label="نام صاحب حساب"
            name="refund-destination-holder"
            onChange={setHolderName}
            value={values.holderName}
          >
            <FormInput />
          </FormField>
          <StatusRegion message={notice} />
        </Card.Content>
        <Card.Footer>
          <Button
            className="w-full"
            isDisabled={isPending}
            type="submit"
            variant="primary"
          >
            {isPending ? "در حال ثبت…" : "ثبت اطلاعات حساب"}
          </Button>
        </Card.Footer>
      </Form>
    </AccountSurface>
  );
}
