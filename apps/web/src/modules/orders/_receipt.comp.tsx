import type { ReactNode } from "react";

import { formatDate, formatMobile } from "@/shared/lib";
import { CodeText, Ltr, Money } from "@/shared/ui";

import type { OrderReceipt } from "./_api.types";

import { OrderBreakdown } from "./_breakdown.comp";
import { ReceiptLines } from "./_receipt-lines.comp";

/** The paper of the receipt. It comes with the document, so the site-wide stylesheet sets no paper for other pages. */
const paperStyles = "@page { size: A4 portrait; margin: 12mm; }";

function Fact({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="flex gap-x-2">
      <dt className="text-muted shrink-0">{label}:</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

function Party({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section className="break-inside-avoid">
      <h2 className="font-semibold">{title}</h2>
      <dl className="type-body mt-2 grid gap-1">{children}</dl>
    </section>
  );
}

export type OrderReceiptSheetProps = {
  /** The receipt does not know what happened to the order after the payment. */
  isCancelled: boolean;
  receipt: OrderReceipt;
};

/** The simple invoice of a paid order. It is no tax invoice, and says nothing that sounds like one. */
export function OrderReceiptSheet({
  isCancelled,
  receipt,
}: OrderReceiptSheetProps) {
  const { address, buyer, refunds, seller } = receipt;

  return (
    <article className="grid gap-8 print:gap-6">
      <style>{paperStyles}</style>
      <header className="flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0">
          <h1 className="type-page-title">فاکتور</h1>
          <p className="text-accent mt-2 font-semibold break-words">
            {seller.name}
          </p>
          {seller.phone ? (
            <p className="type-body text-muted">
              <Ltr>{formatMobile(seller.phone)}</Ltr>
            </p>
          ) : null}
        </div>
        <dl className="type-body grid gap-1">
          <Fact label="شماره سفارش">
            <CodeText>{receipt.number}</CodeText>
          </Fact>
          <Fact label="تاریخ سفارش">{formatDate(receipt.createdAt)}</Fact>
          {receipt.paidAt ? (
            <Fact label="تاریخ پرداخت">{formatDate(receipt.paidAt)}</Fact>
          ) : null}
        </dl>
      </header>
      {isCancelled ? (
        <p className="tone-danger rounded-control p-4 font-semibold">
          این سفارش لغو شده است.
        </p>
      ) : null}
      <div className="grid gap-6 sm:grid-cols-2 print:grid-cols-2">
        <Party title="خریدار">
          <Fact label="نام">{buyer.name}</Fact>
          <Fact label="موبایل">
            <Ltr>{formatMobile(buyer.phone)}</Ltr>
          </Fact>
        </Party>
        <Party title="گیرنده">
          <Fact label="نام">{address.receiverName}</Fact>
          <Fact label="موبایل">
            <Ltr>{formatMobile(address.phone)}</Ltr>
          </Fact>
          <Fact label="نشانی">
            {address.province}، {address.city}، {address.fullAddress}
          </Fact>
          <Fact label="کد پستی">
            <Ltr>{address.postalCode}</Ltr>
          </Fact>
          <Fact label="روش ارسال">{receipt.shippingMethod.title}</Fact>
        </Party>
      </div>
      <ReceiptLines lines={receipt.lines} />
      <div className="ms-auto grid w-full break-inside-avoid gap-5 sm:max-w-sm print:max-w-sm">
        {/* The receipt records the discount as an amount, without its code. */}
        <OrderBreakdown order={{ ...receipt, discountSnapshot: null }} />
        {refunds.length > 0 ? (
          <section>
            <h2 className="font-semibold">بازگشت وجه</h2>
            <dl className="type-body mt-2 grid gap-1">
              {refunds.map(({ amount, transferredAt }, index) => (
                // Two refunds may share their day and their amount, and the list of a receipt never changes in place.
                <div className="flex justify-between gap-3" key={index}>
                  <dt className="text-muted">
                    {transferredAt ? formatDate(transferredAt) : "واریزشده"}
                  </dt>
                  <dd className="font-semibold">
                    <Money amount={amount} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}
      </div>
    </article>
  );
}
