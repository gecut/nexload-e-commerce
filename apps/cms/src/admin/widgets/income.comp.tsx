import type { WidgetServerProps } from "payload";

import { match } from "ts-pattern";

import { isAdmin } from "@/shared/lib";
import { formatStaffNumber, formatToman } from "@/shared/lib/staff-format.util";

import { type Income, readIncome } from "./_income.service";
import { loadWidget } from "./_load-widget.service";
import { WidgetCard } from "./widget-card.comp";

const TITLE = "دریافتی فروشگاه";

const WINDOW_TITLES = { 1: "امروز", 7: "۷ روز گذشته", 30: "۳۰ روز گذشته" } as const satisfies Record<Income["days"], string>;

/** The money that customers paid today, in 7 and in 30 days. Only for admins, whoever asks for it by its slug. */
export async function IncomeWidget({ req }: WidgetServerProps) {
  if (!isAdmin(req.user)) return null;

  const result = await loadWidget("income", async () => (
    (await readIncome(req)).map(({ days, payments, received, returned }) => ({
      payments: `${formatStaffNumber(payments)} پرداخت`,
      received: formatToman(received),
      returned: returned > 0 ? formatToman(returned) : null,
      title: WINDOW_TITLES[days],
    }))
  ));

  return match(result)
    .with({ status: "failed" }, () => <WidgetCard failed title={TITLE} />)
    .with({ status: "ready" }, ({ data }) => (
      <WidgetCard
        help="پولی که مشتریان پرداخت کرده‌اند. پرداخت دیرهنگام یا با مبلغ نادرست در آن نیست."
        title={TITLE}
      >
        <dl className="widget-sums">
          {data.map(({ payments, received, returned, title }) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd className="widget-sums__amount">{received}</dd>
              <dd className="widget-sums__note">{payments}</dd>
              {returned && <dd className="widget-sums__note">{`بازگشت وجه: ${returned}`}</dd>}
            </div>
          ))}
        </dl>
      </WidgetCard>
    ))
    .exhaustive();
}
