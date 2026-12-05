"use client";

import {
  Alert,
  Button,
  Card,
  FieldError,
  Input,
  Label,
  Radio,
  RadioGroup,
  TextField,
} from "@heroui/react";
import { refundDestinationInputSchema } from "@repo/contracts/refund-destination";
import { useState } from "react";

import { AccountSurface } from "@/modules/profile";
import { api, readableApiError } from "@/shared/lib/api.client";

import type { OrderRefund } from "./_refund-list";

type DestinationKind = "sheba" | "cardNumber";

type FieldErrors = { holderName?: string; value?: string };

function isDestinationKind(value: string): value is DestinationKind {
  return value === "sheba" || value === "cardNumber";
}

function fieldErrors(
  issues: Array<{ message: string; path: PropertyKey[] }>,
): FieldErrors {
  const errors: FieldErrors = {};

  for (const issue of issues) {
    const key = issue.path[0] === "holderName" ? "holderName" : "value";

    errors[key] ??= issue.message;
  }

  return errors;
}

/** Asks the customer where the first pending refund without a destination should be paid. */
export function RefundDestinationForm({
  onSubmitted,
  orderId,
  refunds,
}: {
  onSubmitted: () => Promise<void>;
  orderId: Awaited<ReturnType<typeof api.orders.detail>>["id"];
  refunds: OrderRefund[];
}) {
  const [kind, setKind] = useState<DestinationKind>("sheba");
  const [value, setValue] = useState("");
  const [holderName, setHolderName] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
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
      setErrors(fieldErrors(parsed.error.issues));

      return;
    }
    setErrors({});
    setMessage(null);
    setPending(true);
    try {
      await api.orders.submitRefundDestination({
        ...parsed.data,
        orderId,
        refundId,
      });
      await onSubmitted();
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <AccountSurface>
      <Card.Header>
        <Card.Title>اطلاعات حساب برای بازگشت وجه</Card.Title>
      </Card.Header>
      <Card.Content className="grid gap-4">
        <p className="text-muted text-sm leading-7">
          برای بازگشت وجه، شماره شبا یا شماره کارت حساب خود را وارد کنید. بازگشت
          وجه به‌صورت دستی و توسط واحد مالی انجام می‌شود. شماره شبا ترجیح داده
          می‌شود.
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
            <Radio.Control>
              <Radio.Indicator />
            </Radio.Control>
            <Radio.Content>
              <Label>شماره شبا</Label>
            </Radio.Content>
          </Radio>
          <Radio value="cardNumber">
            <Radio.Control>
              <Radio.Indicator />
            </Radio.Control>
            <Radio.Content>
              <Label>شماره کارت</Label>
            </Radio.Content>
          </Radio>
        </RadioGroup>
        <TextField
          isInvalid={Boolean(errors.value)}
          isRequired
          name="refund-destination-value"
          onChange={setValue}
          value={value}
        >
          <Label>{kind === "sheba" ? "شماره شبا" : "شماره کارت"}</Label>
          <Input dir="ltr" inputMode={kind === "sheba" ? "text" : "numeric"} />
          <FieldError>{errors.value}</FieldError>
        </TextField>
        <TextField
          isInvalid={Boolean(errors.holderName)}
          isRequired
          name="refund-destination-holder"
          onChange={setHolderName}
          value={holderName}
        >
          <Label>نام صاحب حساب</Label>
          <Input />
          <FieldError>{errors.holderName}</FieldError>
        </TextField>
        {message ? (
          <Alert status="danger">
            <Alert.Content>
              <Alert.Description>{message}</Alert.Description>
            </Alert.Content>
          </Alert>
        ) : null}
      </Card.Content>
      <Card.Footer>
        <Button
          className="w-full"
          isDisabled={pending}
          onPress={() => void submit(refund.id)}
          variant="primary"
        >
          {pending ? "در حال ثبت…" : "ثبت اطلاعات حساب"}
        </Button>
      </Card.Footer>
    </AccountSurface>
  );
}
