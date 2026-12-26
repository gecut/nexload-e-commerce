import type { WidgetServerProps } from "payload";

import { match } from "ts-pattern";

import { isAdmin } from "@/shared/lib";
import { formatStaffNumber } from "@/shared/lib/staff-format.util";

import { readBestSellers } from "./_best-sellers.service";
import { loadWidget } from "./_load-widget.service";
import { WidgetCard } from "./widget-card.comp";

const TITLE = "پرفروش‌های ۳۰ روز گذشته";

/** The models with the most pieces sold. Only for admins, whoever asks for it by its slug. */
export async function BestSellersWidget({ req }: WidgetServerProps) {
  if (!isAdmin(req.user)) return null;

  const result = await loadWidget("best-sellers", async () => (
    (await readBestSellers(req)).map(({ quantity, ...model }) => ({
      ...model,
      quantity: `${formatStaffNumber(quantity)} عدد`,
    }))
  ));

  return match(result)
    .with({ status: "failed" }, () => <WidgetCard failed title={TITLE} />)
    .with({ status: "ready" }, ({ data }) => (
      <WidgetCard empty="در ۳۰ روز گذشته فروشی ثبت نشده است." title={TITLE}>
        {data.length > 0 && (
          <ul className="widget-rows">
            {data.map(({ product, quantity, title, variantId }) => (
              // Not a link: the order keeps the names of a model that may be deleted by now.
              <li className="widget-row" key={variantId}>
                <span className="widget-row__text">
                  {product}
                  <span className="widget-row__help">{title}</span>
                </span>
                <span className="widget-row__value">{quantity}</span>
              </li>
            ))}
          </ul>
        )}
      </WidgetCard>
    ))
    .exhaustive();
}
