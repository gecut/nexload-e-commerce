import type { StaffReturnView } from "@repo/contracts/cms";

import { match } from "ts-pattern";

type ReturnStep = {
  /** What support has to leave to an admin; an admin gets none. */
  followUp?: string;
  sentence: string;
};

/** The next step of a request: what the page says. `actions` is empty for support. */
export function returnNextStep({ actions, request }: Pick<StaffReturnView, "actions"> & { request: Pick<StaffReturnView["request"], "status"> }): ReturnStep {
  const followUp = actions.length === 0 ? "این کار را فقط مدیر انجام می‌دهد. به او خبر دهید." : undefined;

  return match(request.status)
    .returnType<ReturnStep>()
    .with("pending", () => ({
      followUp,
      sentence: "توضیح و عکس‌های مشتری را ببینید. بعد درخواست را تأیید یا رد کنید.",
    }))
    .with("approved", () => ({
      followUp,
      sentence: "درخواست تأیید شده است. وقتی کار کالا تمام شد، نتیجه را بنویسید و درخواست را ببندید.",
    }))
    .with("rejected", () => ({ sentence: "درخواست رد شده است. کاری لازم نیست." }))
    .with("closed", () => ({ sentence: "کار این درخواست تمام شده است. کاری لازم نیست." }))
    .exhaustive();
}
