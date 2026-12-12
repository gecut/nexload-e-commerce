import type { CustomOrderDetail } from "@repo/contracts/custom-orders";

import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { formatDate, formatNumber } from "@/shared/lib";
import { CodeText, PageHeader, SectionHeader } from "@/shared/ui";

import { CustomOrderColorSizeTable } from "./_color-size-table.comp";
import { CustomOrderDetailSummary } from "./_detail-summary.comp";
import { CustomOrderPlacements } from "./_placements.comp";
import { CustomOrderProgress } from "./_progress.comp";
import { CustomOrderShipping } from "./_shipping.comp";
import { SignedMoney } from "./_signed-money.comp";
import { CustomOrderStatusChip } from "./status-chip.comp";

export type CustomOrderDetailPageProps = {
  /** The public API base the artwork download links point at; read on the server by the route. */
  downloadBaseUrl: string;
  initial: CustomOrderDetail;
};

/** `/profile/custom-orders/[id]`: read-only custom-order detail; only the pay trigger is client-side. */
export function CustomOrderDetailPage({ downloadBaseUrl, initial: order }: CustomOrderDetailPageProps) {
  const { fabric, model, placements } = order.configurationSnapshot;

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
            {/* A Persian comma, not a middle dot: `·` next to a Persian digit reads as the zero «۰». */}
            شماره سفارش <CodeText>{order.number}</CodeText>، {formatDate(order.createdAt)}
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

          <CustomOrderColorSizeTable colors={order.configurationSnapshot.colors} />
          <CustomOrderPlacements downloadBaseUrl={downloadBaseUrl} files={order.files} placements={placements} />

          {order.adjustments.length > 0 ? (
            <section className="grid gap-4">
              <SectionHeader title="اصلاح‌ها" />
              <ul className="type-body grid gap-2">
                {order.adjustments.map((adjustment) => (
                  <li key={String(adjustment.id)} className="flex flex-wrap items-baseline justify-between gap-2">
                    <span>
                      <span className="font-semibold tabular-nums">
                        <SignedMoney amount={adjustment.amount} />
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

          <CustomOrderShipping
            address={order.address}
            shippingMethod={order.shippingMethod}
            trackingCode={order.trackingCode}
            trackingUrl={order.trackingUrl}
          />
        </div>

        <aside className="lg:sticky lg:top-header-sticky">
          <CustomOrderDetailSummary order={order} />
        </aside>
      </div>
    </div>
  );
}
