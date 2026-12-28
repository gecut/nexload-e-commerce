import type { WidgetServerProps } from "payload";

import { match } from "ts-pattern";

import { listUrl } from "@/admin/work-queues/list-url.util";
import { isStaff } from "@/shared/lib";
import { formatStaffNumber } from "@/shared/lib/staff-format.util";

import { readAwaitedVariants } from "./_awaited-variants.service";
import { loadWidget } from "./_load-widget.service";
import { WidgetRow } from "./_widget-row.comp";
import { WidgetCard } from "./widget-card.comp";

const TITLE = "مشتری‌ها منتظر این مدل‌ها هستند";

/** The sold-out models that the most customers wait for. Only for staff, whoever asks for it by its slug. */
export async function AwaitedVariantsWidget({ req }: WidgetServerProps) {
  if (!isStaff(req.user)) return null;

  const result = await loadWidget("awaited-variants", async () => (
    (await readAwaitedVariants(req)).map(({ id, waiting, ...names }) => ({
      ...names,
      href: `${listUrl("product-variants")}/${id}`,
      waiting: `${formatStaffNumber(waiting)} نفر`,
    }))
  ));

  return match(result)
    .with({ status: "failed" }, () => <WidgetCard failed title={TITLE} />)
    .with({ status: "ready" }, ({ data }) => (
      <WidgetCard empty="هیچ مشتری‌ای منتظر موجودشدن کالایی نیست." title={TITLE}>
        {data.length > 0 && (
          <ul className="widget-rows">
            {data.map(({ href, product, title, waiting }) => (
              <WidgetRow href={href} key={href}>
                <span className="widget-row__text">
                  {product}
                  <span className="widget-row__help">{title}</span>
                </span>
                <span className="widget-row__value">{waiting}</span>
              </WidgetRow>
            ))}
          </ul>
        )}
      </WidgetCard>
    ))
    .exhaustive();
}
