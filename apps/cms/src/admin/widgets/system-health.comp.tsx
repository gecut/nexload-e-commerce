import type { WidgetServerProps } from "payload";

import { match } from "ts-pattern";

import { isAdmin } from "@/shared/lib";
import { formatStaffDateTime, formatStaffNumber } from "@/shared/lib/staff-format.util";

import { loadWidget } from "./_load-widget.service";
import { readSystemHealth } from "./_system-health.service";
import { WidgetCard } from "./widget-card.comp";

const TITLE = "پیامک و پرداخت";

/** The SMS credit, and only the faults that exist. Only for admins, whoever asks for it by its slug. */
export async function SystemHealthWidget({ req }: WidgetServerProps) {
  if (!isAdmin(req.user)) return null;

  const result = await loadWidget("system-health", async () => {
    const { credit, creditReadAt, failedSms, smsEnabled, stuckPayments, unusualPayments } = await readSystemHealth(req);
    const faults = [
      { count: failedSms, title: "پیامک ناموفق در ۲۴ ساعت گذشته" },
      { count: unusualPayments, title: "پرداخت دیرهنگام یا با مبلغ نادرست در ۳۰ روز گذشته" },
      { count: stuckPayments, title: "پرداختی که هنوز روی سفارش ثبت نشده است" },
    ].filter(({ count }) => count !== 0);

    return {
      credit: `اعتبار پیامک: ${credit === null ? "خوانده نشده است" : `${formatStaffNumber(credit)} ریال`}`,
      creditHelp: creditReadAt === null ? null : `آخرین بررسی: ${formatStaffDateTime(creditReadAt)}`,
      faults: faults.map(({ count, title }) => ({ count: formatStaffNumber(count), title })),
      // Without credit no SMS goes out, and a credit that was not read may be used up.
      nothingWrong: smsEnabled && credit !== null && credit > 0 && faults.length === 0,
      smsEnabled,
    };
  });

  return match(result)
    .with({ status: "failed" }, () => <WidgetCard failed title={TITLE} />)
    .with({ status: "ready" }, ({ data: { credit, creditHelp, faults, nothingWrong, smsEnabled } }) => (
      <WidgetCard title={TITLE}>
        <ul className="widget-rows">
          <li className="widget-row">
            <span className="widget-row__text">
              {credit}
              {creditHelp && <span className="widget-row__help">{creditHelp}</span>}
            </span>
          </li>
          {!smsEnabled && (
            <li className="widget-row">
              <span className="widget-row__text">ارسال پیامک خاموش است. فقط کد ورود و خبر تغییر رمز یا شماره مشتری فرستاده می‌شود.</span>
            </li>
          )}
          {faults.map(({ count, title }) => (
            <li className="widget-row" key={title}>
              <span className="widget-row__text">{title}</span>
              <span className="widget-row__value">{count}</span>
            </li>
          ))}
          {nothingWrong && (
            <li className="widget-row">
              <span className="widget-row__text">مشکلی دیده نشد.</span>
            </li>
          )}
        </ul>
      </WidgetCard>
    ))
    .exhaustive();
}
