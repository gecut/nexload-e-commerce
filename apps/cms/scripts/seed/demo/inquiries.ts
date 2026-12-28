import type { Where } from "payload";

import type { Inquiry } from "@/generated/payload-types";

import { inquiryHandlers } from "@/modules/inquiries";

import type { SeedRuntime } from "../seed-helpers";
import type { DemoShop } from "./orders";

import { daysBefore, recordSeedAction, SEED_CONTEXT } from "../seed-helpers";
import { calls } from "./operation-calls";
import { playStory } from "./shop-story";

type Answer = { afterHours: number; status: Exclude<Inquiry["status"], "new"> };

const contacts: readonly { answer?: Answer; day: number; fullName: string; message: string; phone: string; subject: string }[] = [
  { answer: { afterHours: 5, status: "resolved", }, day: 38.3, fullName: "مهدی رحیمی", message: "برای تیم کوه‌نوردی حدود ۴۰ کلاه لازم داریم. آیا روی مدل آفتابی می‌شود لوگو دوخت؟", phone: "+989130000201", subject: "سفارش گروهی", },
  { answer: { afterHours: 21, status: "resolved", }, day: 16.2, fullName: "الهام پورمحمد", message: "رسید خرید من را برای حسابداری شرکت لازم دارم. از کجا بگیرم؟", phone: "+989130000007", subject: "رسید سفارش", },
  { answer: { afterHours: 3, status: "in-review", }, day: 2.2, fullName: "نسرین فلاح", message: "کلاه بچگانه طرح‌دار برای سر ۵۰ سانتی‌متر مناسب است؟", phone: "+989130000202", subject: "راهنمای اندازه", },
  { day: 0.5, fullName: "کامران وفایی", message: "کلاه پاپیونی طوسی کی دوباره موجود می‌شود؟", phone: "+989130000203", subject: "موجودی کلاه", },
];

const suppliers: readonly {
  answer?: Answer
  businessName: string
  city: string
  day: number
  fullName: string
  message: string
  monthlyCapacity: string
  phone: string
  productCategories: string
}[] = [
  { answer: { afterHours: 48, status: "rejected", }, businessName: "کیف‌دوزی مهتاب", city: "قزوین", day: 27.6, fullName: "پروین زارعی", message: "کیف پارچه‌ای تولید می‌کنیم و دنبال فروشگاه همکار هستیم.", monthlyCapacity: "۵۰۰ عدد", phone: "+989130000204", productCategories: "کیف پارچه‌ای", },
  { answer: { afterHours: 26, status: "in-review", }, businessName: "بافندگی گل‌سنگ", city: "یزد", day: 6.4, fullName: "عباس دهقان", message: "کلاه و شال بافتنی با نخ ایرانی می‌بافیم و می‌توانیم نمونه بفرستیم.", monthlyCapacity: "۲۰۰۰ عدد", phone: "+989130000205", productCategories: "کلاه و شال بافتنی", },
  { businessName: "گلدوزی نقش‌آرا", city: "تهران", day: 1.1, fullName: "شهرام کیانی", message: "گلدوزی صنعتی روی کلاه انجام می‌دهیم. تعداد کم هم قبول می‌کنیم.", monthlyCapacity: "۳۰۰۰ عدد", phone: "+989130000206", productCategories: "کلاه کپ گلدوزی", },
];

/** Messages of the contact form and offers of suppliers, some of them answered. */
export async function seedInquiries(runtime: SeedRuntime, shop: DemoShop): Promise<void> {
  const rows = [
    ...contacts.map(({ answer, day, ...input }) => ({ answer, day, input, kind: "contact" as const, })),
    ...suppliers.map(({ answer, day, ...input }) => ({ answer, day, input, kind: "supplier" as const, })),
  ];

  for (const row of rows) {
    const where: Where = { and: [{ kind: { equals: row.kind, }, }, { phone: { equals: row.input.phone, }, }], };

    if ((await runtime.payload.count({ collection: "inquiries", overrideAccess: true, where, })).totalDocs > 0) continue;
    await playStory(runtime, shop, async (story) => {
      const sentAt = daysBefore(runtime.now, row.day);
      const { inquiryId } = await story.asApi(sentAt, (req) => (row.kind === "contact"
        ? inquiryHandlers.submitContact({ ...calls.submitContact, input: row.input, req, })
        : inquiryHandlers.submitSupplierApplication({ ...calls.submitSupplier, input: row.input, req, })));

      if (!row.answer) return;
      const { afterHours, status } = row.answer;

      await story.asStaff(daysBefore(sentAt, -afterHours / 24), shop.support, (req) => req.payload.update({
        collection: "inquiries",
        context: SEED_CONTEXT,
        data: { status, },
        id: inquiryId,
        overrideAccess: false,
        req,
      }));
    });
    recordSeedAction(runtime.summary, "inquiries", "created");
  }
  shop.clock.moveTo(runtime.now);
}
