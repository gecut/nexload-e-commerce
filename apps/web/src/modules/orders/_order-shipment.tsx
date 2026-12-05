import { Card } from "@heroui/react";

import { AccountSurface } from "@/modules/profile";
import { CodeText } from "@/shared/ui/code-text";

import type { OrderDetail } from "./_order-types";

export type OrderShipmentProps = {
  order: Pick<OrderDetail, "trackingCode" | "trackingUrl"> & {
    shippingMethod: Pick<
      OrderDetail["shippingMethod"],
      "deliveryEstimate" | "title"
    >;
  };
};

/** The shipping method the order recorded and, once shipped, its tracking code. */
export function OrderShipment({ order }: OrderShipmentProps) {
  return (
    <AccountSurface>
      <Card.Header>
        <Card.Title>ارسال</Card.Title>
      </Card.Header>
      <Card.Content className="type-body grid gap-2">
        <p className="font-semibold">{order.shippingMethod.title}</p>
        <p className="type-caption text-muted">
          زمان تحویل: {order.shippingMethod.deliveryEstimate}
        </p>
        {order.trackingCode ? (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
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
      </Card.Content>
    </AccountSurface>
  );
}
