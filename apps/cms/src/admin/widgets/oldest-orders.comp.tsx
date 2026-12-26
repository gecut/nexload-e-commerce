import type { WidgetServerProps } from "payload";

import { match } from "ts-pattern";

import { listUrl } from "@/admin/work-queues/list-url.util";
import { formatAge } from "@/shared/lib/staff-format.util";

import { loadWidget } from "./_load-widget.service";
import { readOldestOrders } from "./_oldest-orders.service";
import { WidgetRow } from "./_widget-row.comp";
import { WidgetCard } from "./widget-card.comp";

const TITLE = "قدیمی‌ترین سفارش‌های منتظر";

/** The orders and custom orders that have waited longest for staff. */
export async function OldestOrdersWidget({ permissions, req }: WidgetServerProps) {
  if (!permissions.collections?.orders?.read || !permissions.collections["custom-orders"]?.read) return null;

  const result = await loadWidget("oldest-orders", async () => {
    const now = new Date();
    const orders = await readOldestOrders(req);

    return orders.map((order) => ({
      ...order,
      age: formatAge(order.createdAt, now),
      href: `${listUrl(order.collection)}/${order.id}`,
    }));
  });

  return match(result)
    .with({ status: "failed" }, () => <WidgetCard failed title={TITLE} />)
    .with({ status: "ready" }, ({ data }) => (
      <WidgetCard empty="سفارشی منتظر رسیدگی نیست." title={TITLE}>
        {data.length > 0 && (
          <ul className="widget-rows">
            {data.map(({ age, buyer, href, number, queueTitle }) => (
              <WidgetRow href={href} key={href}>
                <span className="widget-row__text">
                  <span className="widget-row__line">
                    <bdi className="widget-row__number" dir="ltr">{number}</bdi>
                    <span>{buyer}</span>
                  </span>
                  <span className="widget-row__line widget-row__line--spread widget-row__help">
                    <span>{queueTitle}</span>
                    <span>{`ثبت سفارش: ${age}`}</span>
                  </span>
                </span>
              </WidgetRow>
            ))}
          </ul>
        )}
      </WidgetCard>
    ))
    .exhaustive();
}
