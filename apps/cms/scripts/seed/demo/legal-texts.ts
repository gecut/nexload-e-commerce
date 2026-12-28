import { shopIdentity } from "@repo/schema/content/shop-identity";
import { returnReasonLabels } from "@repo/schema/returns/labels";
import { match } from "ts-pattern";

import type { CommercePolicy } from "@/modules/settings";

import { isEmptyRichText } from "@/modules/content/managed-global.service";
import { readCommercePolicy } from "@/modules/settings";
import { toPersianDigits } from "@nexload-sdk/persian/digits";

import type { SeedRuntime } from "../seed-helpers";

import { richTextFromParagraphs } from "../rich-text";
import { daysBefore, inSeedTransaction, recordSeedAction, SEED_CONTEXT } from "../seed-helpers";

type ReturnPolicy = CommercePolicy["returns"];

/** The text about sending a product back, from the settings that decide it. */
export function returnsParagraphs(policy: ReturnPolicy): string[] {
  if (!policy.enabled) return ["در حال حاضر درخواست بازگرداندن کالا را از راه سایت نمی‌پذیریم. اگر کالا ایراد دارد، با پشتیبانی تماس بگیرید."];
  const start = match(policy.windowStartsAt)
    .with("delivered", () => "از روز تحویل سفارش")
    .with("shipped", () => "از روز ارسال سفارش")
    .exhaustive();

  return [
    `${start}، ${toPersianDigits(policy.windowDays)} روز فرصت دارید درخواست بازگرداندن کالا را ثبت کنید. روز آخر هم حساب است.`,
    policy.conditionText,
    `این دلیل‌ها را می‌پذیریم: ${policy.acceptedReasons.map((reason) => returnReasonLabels[reason]).join("، ")}.`,
    "برای ثبت درخواست، در حساب کاربری سفارش را باز کنید، کالا و دلیل را انتخاب کنید و اگر کالا ایراد دارد عکس آن را بفرستید.",
    "درخواست را بررسی می‌کنیم و جواب را در همان صفحه می‌نویسیم. بعد از تأیید، نشانی فرستادن کالا را می‌گوییم.",
    "وقتی کالا به دست ما رسید و آن را بررسی کردیم، مبلغ آن را به کارت یا شبای شما واریز می‌کنیم.",
  ];
}

function termsParagraphs({ cancellation }: CommercePolicy): string[] {
  const cancel = match(cancellation.customerCancelUntil)
    .with("pending-payment", () => "سفارش را فقط تا قبل از پرداخت می‌توانید لغو کنید.")
    .with("paid", () => "سفارش را تا قبل از شروع آماده‌سازی می‌توانید از حساب کاربری لغو کنید. اگر پول آن را داده باشید، برمی‌گردد.")
    .exhaustive();

  return [
    `با ثبت سفارش در ${shopIdentity.name}، این قوانین را می‌پذیرید.`,
    "قیمت‌ها به تومان است. قیمت و موجودی هنگام ثبت سفارش قطعی می‌شود.",
    "سفارش بعد از پرداخت آماده و فرستاده می‌شود. اگر در مهلت پرداخت پول آن را ندهید، سفارش خودبه‌خود بسته می‌شود.",
    cancel,
    "نشانی و شماره موبایل گیرنده را درست بنویسید. هزینه فرستادن دوباره به خاطر نشانی اشتباه با خریدار است.",
  ];
}

const privacyParagraphs = [
  "برای ثبت و فرستادن سفارش، نام، شماره موبایل و نشانی شما را نگه می‌داریم.",
  "نام، نشانی و شماره گیرنده را فقط به شرکت پستی می‌دهیم تا بسته به دست شما برسد.",
  "پرداخت در صفحه درگاه بانکی انجام می‌شود. اطلاعات کارتی که آن‌جا وارد می‌کنید به دست ما نمی‌رسد.",
  "برای دیدن، اصلاح یا حذف اطلاعات خود با پشتیبانی تماس بگیرید.",
];

/** Fills the legal pages that are still empty. A text that somebody wrote stays. */
export async function seedLegalTexts(runtime: SeedRuntime): Promise<void> {
  await inSeedTransaction(runtime, async (req) => {
    const stored = await req.payload.findGlobal({ depth: 0, req, slug: "legal-pages", });
    const policy = await readCommercePolicy(req);
    const texts = {
      privacy: privacyParagraphs,
      returns: returnsParagraphs(policy.returns),
      terms: termsParagraphs(policy),
    };
    const updatedOn = daysBefore(runtime.now, 90).toISOString();
    const page = (key: keyof typeof texts) => (isEmptyRichText(stored[key].content)
      ? { ...stored[key], content: richTextFromParagraphs(texts[key]), updatedOn, }
      : stored[key]);

    if (!Object.keys(texts).some((key) => isEmptyRichText(stored[key as keyof typeof texts].content))) return;
    await req.payload.updateGlobal({
      context: SEED_CONTEXT,
      data: { privacy: page("privacy"), returns: page("returns"), terms: page("terms"), },
      req,
      slug: "legal-pages",
    });
    recordSeedAction(runtime.summary, "global:legal-pages", "updated");
  });
}
