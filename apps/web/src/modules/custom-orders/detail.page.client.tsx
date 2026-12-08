"use client";

import type { CustomOrderDetail } from "@repo/contracts/custom-orders";

import { buttonVariants } from "@heroui/styles";
import { Download as DownloadIcon } from "@solar-icons/react-perf/category/arrows-action/Linear";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";
import { useRef, useState } from "react";

import { formatDate, formatNumber } from "@/shared/lib";
import { browserApi, clientEnv, readableApiError } from "@/shared/lib/client";
import { CodeText, Ltr, Money, PageHeader, SectionHeader } from "@/shared/ui";

import { CustomOrderDetailSummary } from "./_detail-summary.comp.client";
import { CustomOrderProgress } from "./_progress.comp";
import { CustomOrderStatusChip } from "./status-chip.comp";

export type CustomOrderDetailPageProps = {
  initial: CustomOrderDetail;
};

type SnapshotColor = CustomOrderDetail["configurationSnapshot"]["colors"][number];

function collectSizes(colors: readonly SnapshotColor[]) {
  const seen = new Map<string, { id: number | string; title: string }>();

  for (const color of colors) {
    for (const size of color.sizes) {
      const key = String(size.sizeId);

      if (!seen.has(key)) seen.set(key, { id: size.sizeId, title: size.title });
    }
  }

  return [...seen.values()];
}

function artworkDownloadUrl(fileId: number | string): string {
  return `${clientEnv.apiUrl.replace(/\/$/, "")}/custom-orders/files/${encodeURIComponent(String(fileId))}`;
}

function SignedAdjustment({ amount }: { amount: number }) {
  if (amount > 0) {
    return (
      <>
        + <Money amount={amount} />
      </>
    );
  }

  return (
    <>
      − <Money amount={Math.abs(amount)} />
    </>
  );
}

/** `/profile/custom-orders/[id]`: read-only custom-order detail and deposit/balance payment trigger. */
export function CustomOrderDetailPage({ initial }: CustomOrderDetailPageProps) {
  const order = initial;
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const paymentKey = useRef<{ key: string; purpose: "balance" | "deposit" } | null>(null);

  const sizes = collectSizes(order.configurationSnapshot.colors);
  const { fabric, model, placements } = order.configurationSnapshot;

  async function pay(purpose: "balance" | "deposit") {
    setPending(true);
    setMessage(null);
    try {
      if (paymentKey.current?.purpose !== purpose) {
        paymentKey.current = { key: crypto.randomUUID(), purpose };
      }
      const attempt = await browserApi.payments.createAttempt({
        customOrderId: order.id,
        idempotencyKey: paymentKey.current.key,
        purpose,
        targetType: "custom-order",
      });

      window.location.assign(attempt.redirectUrl);
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  return (
    <div className="grid gap-8">
      <Link
        className="type-body text-accent min-h-control-sm inline-flex items-center gap-2 font-semibold"
        href="/profile/custom-orders"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4 rotate-180" />
        بازگشت به سفارش‌های اختصاصی
      </Link>
      <PageHeader
        actions={<CustomOrderStatusChip status={order.status} />}
        description={
          <>
            شماره سفارش <CodeText>{order.number}</CodeText> · {formatDate(order.createdAt)}
          </>
        }
        title="جزئیات سفارش اختصاصی"
      />
      <CustomOrderProgress cancellationReason={order.cancellationReason} status={order.status} />
      <div className="gap-block grid items-start lg:grid-cols-3">
        <div className="grid gap-8 lg:col-span-2">
          <section className="grid gap-4">
            <SectionHeader title="انتخاب‌ها" />
            <dl className="type-body grid gap-2 sm:grid-cols-2">
              <div>
                <dt className="type-caption text-muted">مدل</dt>
                <dd className="font-semibold break-words">{model.title}</dd>
              </div>
              <div>
                <dt className="type-caption text-muted">پارچه</dt>
                <dd className="font-semibold break-words">{fabric.title}</dd>
              </div>
              <div>
                <dt className="type-caption text-muted">تعداد کل</dt>
                <dd className="font-semibold tabular-nums">{formatNumber(order.totalQuantity)} عدد</dd>
              </div>
              {order.notes ? (
                <div className="sm:col-span-2">
                  <dt className="type-caption text-muted">توضیحات</dt>
                  <dd className="break-words whitespace-pre-line">{order.notes}</dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section className="grid gap-4">
            <SectionHeader title="رنگ و سایز" />
            <div className="hidden overflow-x-auto md:block">
              <table className="type-body w-full">
                <caption className="sr-only">تعداد هر رنگ در هر سایز</caption>
                <thead>
                  <tr className="type-label text-muted">
                    <th className="pb-2 text-start font-semibold" scope="col">رنگ</th>
                    {sizes.map((size) => (
                      <th key={String(size.id)} className="pb-2 text-start font-semibold" scope="col">
                        {size.title}
                      </th>
                    ))}
                    <th className="pb-2 text-end font-semibold" scope="col">جمع</th>
                  </tr>
                </thead>
                <tbody>
                  {order.configurationSnapshot.colors.map((color) => (
                    <tr key={color.code}>
                      <th className="py-2 pe-3 text-start font-normal break-words" scope="row">
                        <span className="inline-flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="size-3.5 shrink-0 rounded-full"
                            style={{ backgroundColor: color.hex }}
                          />
                          <span>{color.title}</span>
                          {color.fullBolts ? (
                            <span className="type-caption text-event-soft-foreground">
                              (طاقهٔ کامل)
                            </span>
                          ) : null}
                        </span>
                      </th>
                      {sizes.map((size) => {
                        const qty = color.sizes.find((item) => String(item.sizeId) === String(size.id))?.quantity ?? 0;

                        return (
                          <td key={String(size.id)} className="py-2 pe-3 tabular-nums">
                            {formatNumber(qty)}
                          </td>
                        );
                      })}
                      <td className="py-2 text-end font-semibold tabular-nums">
                        {formatNumber(color.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid gap-4 md:hidden">
              {order.configurationSnapshot.colors.map((color) => (
                <div key={color.code} className="grid gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <span
                        aria-hidden="true"
                        className="size-3.5 shrink-0 rounded-full"
                        style={{ backgroundColor: color.hex }}
                      />
                      {color.title}
                    </span>
                    <span className="type-caption text-muted tabular-nums">
                      {formatNumber(color.quantity)} عدد
                    </span>
                  </div>
                  <ul className="type-body grid gap-1 ps-5">
                    {color.sizes.map((size) => (
                      <li key={String(size.sizeId)} className="flex justify-between gap-3">
                        <span className="text-muted">{size.title}</span>
                        <span className="tabular-nums">{formatNumber(size.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section className="grid gap-4">
            <SectionHeader title="فایل‌های طرح" />
            {placements.length === 0 ? (
              <p className="type-body text-muted">بدون تزئین</p>
            ) : (
              <ul className="grid gap-3">
                {placements.map((placement) => {
                  const file = order.files.find(
                    (entry) => entry.active && entry.placementCode === placement.code,
                  ) ?? order.files.find((entry) => entry.placementCode === placement.code);

                  return (
                    <li
                      key={placement.code}
                      className="flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold break-words">{placement.title}</p>
                        <p className="type-caption text-muted break-words">{placement.methodTitle}</p>
                      </div>
                      {file ? (
                        <a
                          className={buttonVariants({ size: "md", variant: "secondary" })}
                          download
                          href={artworkDownloadUrl(file.id)}
                          rel="noopener noreferrer"
                        >
                          <DownloadIcon aria-hidden="true" className="size-4" />
                          دانلود فایل
                        </a>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {order.adjustments.length > 0 ? (
            <section className="grid gap-4">
              <SectionHeader title="اصلاح‌ها" />
              <ul className="type-body grid gap-2">
                {order.adjustments.map((adjustment) => (
                  <li key={String(adjustment.id)} className="flex flex-wrap items-baseline justify-between gap-2">
                    <span>
                      <span className="font-semibold tabular-nums">
                        <SignedAdjustment amount={adjustment.amount} />
                      </span>
                      {" — "}
                      {adjustment.reason}
                    </span>
                    <span className="type-caption text-muted">{formatDate(adjustment.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="grid gap-4">
            <SectionHeader title="ارسال و نشانی" />
            <div className="type-body grid gap-3">
              <div>
                <p className="font-semibold">{order.shippingMethod.title}</p>
                <p className="type-caption text-muted">
                  زمان تحویل: {order.shippingMethod.deliveryEstimate}
                </p>
              </div>
              {order.trackingCode ? (
                <div className="flex flex-wrap items-center gap-3">
                  <p>
                    <span className="text-muted">کد رهگیری: </span>
                    <CodeText>{order.trackingCode}</CodeText>
                  </p>
                  {order.trackingUrl ? (
                    <a
                      className="text-accent font-semibold underline-offset-4 hover:underline"
                      href={order.trackingUrl}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      پیگیری مرسوله
                    </a>
                  ) : null}
                </div>
              ) : null}
              <div className="grid gap-1">
                <p className="font-semibold">{order.address.receiverName}</p>
                <p className="text-muted">
                  {order.address.province}، {order.address.city}، {order.address.fullAddress}
                </p>
                <p className="type-caption text-muted">
                  <Ltr>{order.address.phone}</Ltr> · <Ltr>{order.address.postalCode}</Ltr>
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-28">
          <CustomOrderDetailSummary
            errorMessage={message}
            onPay={(purpose) => void pay(purpose)}
            order={order}
            pending={pending}
          />
        </aside>
      </div>
    </div>
  );
}
