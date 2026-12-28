import type { CustomOrderDetail } from "@repo/contracts/custom-orders";

import { formatMobile } from "@/shared/lib";
import { CodeText, Ltr, SectionHeader } from "@/shared/ui";

export type CustomOrderShippingProps = Pick<
  CustomOrderDetail,
  "address" | "shippingMethod" | "trackingCode" | "trackingUrl"
>;

/** Shipping method, optional tracking code, and delivery address snapshot. */
export function CustomOrderShipping({
  address,
  shippingMethod,
  trackingCode,
  trackingUrl,
}: CustomOrderShippingProps) {
  return (
    <section className="grid gap-4">
      <SectionHeader title="ارسال و نشانی" />
      <div className="type-body grid gap-3">
        <div>
          <p className="font-semibold">{shippingMethod.title}</p>
          <p className="type-caption text-muted">
            زمان تحویل: {shippingMethod.deliveryEstimate}
          </p>
        </div>
        {trackingCode ? (
          <div className="flex flex-wrap items-center gap-3">
            <p>
              <span className="text-muted">کد رهگیری: </span>
              <CodeText>{trackingCode}</CodeText>
            </p>
            {trackingUrl ? (
              <a
                className="text-accent font-semibold underline-offset-4 hover:underline"
                href={trackingUrl}
                rel="noopener noreferrer"
                target="_blank"
              >
                پیگیری مرسوله
              </a>
            ) : null}
          </div>
        ) : null}
        <div className="grid gap-1">
          <p className="font-semibold">{address.receiverName}</p>
          <p className="text-muted">
            {address.province}، {address.city}، {address.fullAddress}
          </p>
          <p className="type-caption text-muted">
            {/* A Persian comma, not a middle dot: `·` next to a Persian digit reads as the zero «۰». */}
            <Ltr>{formatMobile(address.phone)}</Ltr>، <Ltr>{address.postalCode}</Ltr>
          </p>
        </div>
      </div>
    </section>
  );
}
