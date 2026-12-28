"use client";

import type { FormEvent, ReactNode } from "react";

import { Button, InputGroup, TextField } from "@heroui/react";
import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";

import type { StatusMessageState } from "@/shared/ui";

import { formatNumber } from "@/shared/lib";
import { CodeText, LinkButton, StatusMessage, TomanIcon } from "@/shared/ui";

import type { CartDiscount } from "./_discount.service";
import type { CartSavings } from "./_savings.util";

const noSavings: CartSavings = { sale: 0, tier: 0 };

export type CartOrderSummaryProps = {
  applyDiscount: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  /** The discount the server quoted for the cart as it is now. */
  appliedDiscount: CartDiscount["applied"];
  checkoutHref: string;
  /** A guest's checkout press: opens the account gate instead of following the sign-in href (kept as the no-script fallback). */
  onSignInCheckout?: () => void;
  /** The text in the discount field. */
  discountCode: string;
  discountPending: boolean;
  /** The answer to the last discount request, in its own tone. */
  feedback: StatusMessageState | null;
  flushPendingUpdates?: () => Promise<void>;
  /** Store-wide purchase terms from the CMS, one per entry; empty hides the list. */
  notes?: readonly string[];
  /** What the sales and the quantity tiers already take off the normal prices of the lines. */
  savings?: CartSavings;
  setDiscountCode: (value: string) => void;
  subtotal: number;
  totalQuantity: number;
};

/** Whether the checkout link first sends the visitor to sign in. */
function isSignInCheckout(checkoutHref: string): boolean {
  return checkoutHref.startsWith("/auth");
}

type AmountProps = { amount: number; className?: string };

function Amount({ amount, className }: AmountProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 tabular-nums ${className ?? ""}`}
    >
      {formatNumber(amount)}
      <TomanIcon aria-label="تومان" className="text-muted size-3.5" />
    </span>
  );
}

type RowProps = {
  children: ReactNode;
  label: ReactNode;
  tone?: "default" | "saving";
};

function Row({ children, label, tone = "default" }: RowProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className={tone === "saving" ? "text-accent" : "text-muted"}>
        {label}
      </dt>
      <dd
        className={
          tone === "saving" ? "text-accent font-semibold" : "text-foreground"
        }
      >
        {children}
      </dd>
    </div>
  );
}

/**
 * The order summary: normal prices, what sales, tiers and a code take off, and the payable amount,
 * then the code field folded behind its question, the one accent action and the store's terms.
 * One soft panel, no icons in the heading and no edge lines.
 */
export function CartOrderSummary({
  applyDiscount,
  appliedDiscount,
  checkoutHref,
  onSignInCheckout,
  discountCode,
  discountPending,
  feedback,
  flushPendingUpdates,
  notes = [],
  savings = noSavings,
  setDiscountCode,
  subtotal,
  totalQuantity,
}: CartOrderSummaryProps) {
  const payable = appliedDiscount?.discountedSubtotal ?? subtotal;
  const codeSavings = Math.max(0, subtotal - payable);
  const lineSavings = savings.sale + savings.tier;
  const totalSavings = lineSavings + codeSavings;
  // Open while a code is applied, typed or answered, so the visitor never loses sight of it.
  const isCodeOpen =
    appliedDiscount !== null || feedback !== null || discountCode.trim() !== "";
  const signIn = isSignInCheckout(checkoutHref);

  return (
    <section
      aria-labelledby="cart-summary-title"
      className="form-card bg-surface-secondary/60 rounded-surface grid gap-5 p-5 sm:p-6"
    >
      <h2
        className="type-body text-foreground font-semibold"
        id="cart-summary-title"
      >
        خلاصه سفارش
      </h2>

      <dl className="type-body grid gap-2.5">
        <Row label={`قیمت کالاها (${formatNumber(totalQuantity)} عدد)`}>
          <Amount amount={subtotal + lineSavings} />
        </Row>
        {savings.sale > 0 ? (
          <Row label="تخفیف حراج" tone="saving">
            <span aria-hidden="true">− </span>
            <Amount amount={savings.sale} />
          </Row>
        ) : null}
        {savings.tier > 0 ? (
          <Row label="تخفیف تعداد" tone="saving">
            <span aria-hidden="true">− </span>
            <Amount amount={savings.tier} />
          </Row>
        ) : null}
        {appliedDiscount && codeSavings > 0 ? (
          <Row
            label={
              <span className="inline-flex items-center gap-1.5">
                کد تخفیف
                <span className="type-caption">
                  <CodeText>{appliedDiscount.code}</CodeText>
                </span>
              </span>
            }
            tone="saving"
          >
            <span aria-hidden="true">− </span>
            <Amount amount={codeSavings} />
          </Row>
        ) : null}
        <div className="mt-1.5 flex items-end justify-between gap-3">
          <dt className="text-foreground font-semibold">مبلغ قابل پرداخت</dt>
          <dd className="type-section-title text-foreground font-semibold">
            <Amount amount={payable} />
          </dd>
        </div>
        {totalSavings > 0 ? (
          <p className="type-caption text-accent text-end font-semibold">
            سود شما از این خرید: {formatNumber(totalSavings)} تومان
          </p>
        ) : null}
      </dl>

      <details className="group" open={isCodeOpen}>
        <summary className="type-caption text-accent min-h-control-sm inline-flex cursor-pointer list-none items-center font-semibold [&::-webkit-details-marker]:hidden">
          کد تخفیف دارید؟
        </summary>
        <form className="mt-2 grid gap-2" onSubmit={applyDiscount}>
          <div className="flex items-center gap-2">
            <TextField
              aria-label="کد تخفیف"
              className="flex-1"
              name="discountCode"
            >
              <InputGroup className="rounded-field">
                <InputGroup.Input
                  className="type-body px-3 py-2"
                  dir="ltr"
                  onChange={(event) => setDiscountCode(event.target.value)}
                  placeholder="مثلاً: OFF20"
                  value={discountCode}
                />
              </InputGroup>
            </TextField>
            <Button
              className="type-label rounded-soft h-control min-w-20 shrink-0 cursor-pointer"
              isDisabled={!discountCode.trim()}
              isPending={discountPending}
              type="submit"
              variant="secondary"
            >
              اعمال
            </Button>
          </div>
          {feedback ? (
            <StatusMessage className="type-caption" tone={feedback.tone}>
              {feedback.text}
            </StatusMessage>
          ) : null}
        </form>
      </details>

      <div className="grid gap-2.5">
        <LinkButton
          className="w-full"
          href={checkoutHref}
          onClick={async (event) => {
            if (signIn && onSignInCheckout) {
              event.preventDefault();
              onSignInCheckout();

              return;
            }
            if (flushPendingUpdates) await flushPendingUpdates();
          }}
          size="lg"
        >
          <span>{signIn ? "ورود و ادامه خرید" : "ادامه و انتخاب آدرس"}</span>
          <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
        </LinkButton>
        <p className="type-caption text-muted text-center">
          هزینه ارسال در گام بعد، با انتخاب آدرس، حساب می‌شود.
        </p>
      </div>

      {notes.length > 0 ? (
        <ul
          aria-label="شرایط خرید"
          className="text-muted type-caption grid gap-1.5"
        >
          {notes.map((note) => (
            <li key={note} className="flex items-start gap-1.5">
              <CheckCircle
                aria-hidden="true"
                className="mt-0.5 size-3.5 shrink-0"
              />
              {note}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
