import type { WidgetServerProps } from "payload";

import { match } from "ts-pattern";

import { listUrl } from "@/admin/work-queues/list-url.util";
import { formatStaffNumber } from "@/shared/lib/staff-format.util";

import { loadWidget } from "./_load-widget.service";
import { lowStockFilter, readLowStock } from "./_low-stock.service";
import { WidgetRow } from "./_widget-row.comp";
import { WidgetCard } from "./widget-card.comp";

const TITLE = "موجودی رو به پایان";

/** The models on sale that are sold out or soon will be. */
export async function LowStockWidget({ permissions, req }: WidgetServerProps) {
  if (!permissions.collections?.["product-variants"]?.read) return null;

  const result = await loadWidget("low-stock", async () => {
    const { rows, threshold } = await readLowStock(req);

    return {
      listHref: listUrl("product-variants", lowStockFilter(threshold)),
      rows: rows.map(({ id, product, stock, title }) => ({
        href: `${listUrl("product-variants")}/${id}`,
        product,
        stock: stock === 0 ? "ناموجود" : `${formatStaffNumber(stock)} عدد`,
        title,
      })),
    };
  });

  return match(result)
    .with({ status: "failed" }, () => <WidgetCard failed title={TITLE} />)
    .with({ status: "ready" }, ({ data: { listHref, rows } }) => (
      <WidgetCard
        empty="موجودی هیچ کالایی رو به پایان نیست."
        // Without a row the list would be empty, too.
        link={rows.length > 0 ? { href: listHref, label: "همه مدل‌های رو به پایان" } : undefined}
        title={TITLE}
      >
        {rows.length > 0 && (
          <ul className="widget-rows">
            {rows.map(({ href, product, stock, title }) => (
              <WidgetRow href={href} key={href}>
                <span className="widget-row__text">
                  {product}
                  <span className="widget-row__help">{title}</span>
                </span>
                <span className="widget-row__value">{stock}</span>
              </WidgetRow>
            ))}
          </ul>
        )}
      </WidgetCard>
    ))
    .exhaustive();
}
