import { reviewHandlers } from "@/modules/reviews";

import type { SeedRuntime } from "../seed-helpers";
import type { DemoShop } from "./orders";

import { daysBefore, recordSeedAction, requiredMapValue } from "../seed-helpers";
import { calls } from "./operation-calls";
import { demoProducts as p } from "./order-scenarios";
import { playStory } from "./shop-story";

type DemoReview = {
  body: string
  buyer: string
  /** Days before the run, always after the delivery of the buyer's order. */
  day: number
  rating: number
  slug: string
  /** Nothing means that the review still waits for the shop. */
  decision?: "approved" | "rejected"
  title: string
};

const reviews: readonly DemoReview[] = [
  { body: "دوخت تمیز است و توری پشت کلاه در گرما خیلی کمک می‌کند. برای کل خانواده خریدم و همه راضی‌اند.", buyer: "+989130000001", day: 51.2, decision: "approved", rating: 5, slug: p.meshCap, title: "سبک و خوش‌دوخت", },
  { body: "گرم و نرم است. کمی دیر جا می‌افتد ولی بعد از دو بار استفاده اندازه شد.", buyer: "+989130000001", day: 50.4, decision: "approved", rating: 4, slug: p.headband, title: "برای پیاده‌روی خوب است", },
  { body: "رنگش دقیقاً مثل عکس بود و روی سر فرم قشنگی دارد.", buyer: "+989350000021", day: 45.3, decision: "approved", rating: 5, slug: p.beret, title: "همان که می‌خواستم", },
  { body: "سه مدل بسته می‌شود و جای زیادی در کیف نمی‌گیرد. کاش رنگ روشن‌تر هم داشت.", buyer: "+989350000021", day: 44.8, decision: "approved", rating: 4, slug: p.scarf, title: "کاربردی", },
  { body: "برای تور کوه‌نوردی دوازده تا گرفتیم. سایه خوبی دارد و باد آن را نمی‌برد.", buyer: "+989150000031", day: 42.6, decision: "approved", rating: 5, slug: p.hiking, title: "مناسب کوه", },
  { body: "هم گرم است هم شیک. بافتش ریز است و سر را نمی‌خاراند.", buyer: "+989130000007", day: 33.7, decision: "approved", rating: 5, slug: p.bow, title: "عالی برای زمستان", },
  { body: "دخترم خیلی دوستش دارد. پوم‌ها محکم دوخته شده‌اند.", buyer: "+989130000007", day: 33.1, decision: "approved", rating: 4, slug: p.kidsDouble, title: "بچه‌پسند", },
  { body: "گوش را خوب می‌پوشاند ولی برای سر بزرگ کمی تنگ است.", buyer: "+989130000008", day: 30.5, decision: "approved", rating: 3, slug: p.earmuffs, title: "کمی تنگ", },
  { body: "جنس نرمی دارد و بعد از شستن رنگ نداد.", buyer: "+989130000008", day: 30.2, decision: "approved", rating: 5, slug: p.scarf, title: "راضی‌ام", },
  { body: "یکی از کلاه‌ها درزش باز بود. فروشگاه پولش را برگرداند، ولی انتظار داشتم از اول سالم باشد.", buyer: "+989130000010", day: 16.3, decision: "approved", rating: 2, slug: p.blackFur, title: "یکی ایراد داشت", },
  { body: "برای محل کار گرفتیم. خز داخلش پرپشت است و سرما را رد نمی‌کند.", buyer: "+989120000011", day: 19.4, decision: "approved", rating: 4, slug: p.colorFur, title: "گرم و ارزان", },
  { body: "برای مهدکودک خریدم. طرح‌ها شاد است و بچه‌ها سر رنگ‌ها دعوا نکردند.", buyer: "+989130000006", day: 13.8, decision: "approved", rating: 5, slug: p.kidsPattern, title: "طرح‌های شاد", },
  { body: "گل‌های کوچکش خیلی ظریف است. هدیه دادم و پسندید.", buyer: "+989150000031", day: 7.6, decision: "approved", rating: 5, slug: p.daisy, title: "هدیه خوبی شد", },
  { body: "کیفیتش خوب است، فقط بسته‌بندی کمی له شده بود.", buyer: "+989130000007", day: 11.2, decision: "approved", rating: 4, slug: p.beret, title: "خوب", },
  { body: "برای خرید ارزان‌تر به صفحه من سر بزنید.", buyer: "+989130000008", day: 3.7, decision: "rejected", rating: 1, slug: p.blackFur, title: "تبلیغ", },
  { body: "سه رنگش را گرفتم و هر سه خوش‌رنگ است. فقط کاش سایز بزرگ‌تر هم بود.", buyer: "+989130000009", day: 1.4, rating: 4, slug: p.bow, title: "خوش‌رنگ", },
  { body: "تا می‌شود و در جیب جا می‌گیرد. از نمونه قبلی که داشتم گرم‌تر است.", buyer: "+989130000005", day: 0.8, rating: 5, slug: p.earmuffsPremium, title: "گرم و کم‌جا", },
  { body: "لبه‌اش پهن است و گردن را هم از آفتاب نگه می‌دارد.", buyer: "+989130000010", day: 0.3, rating: 5, slug: p.hiking, title: "آفتاب نمی‌سوزاند", },
];

/** Buyers write about what they got, and the support reads most of it by the next day. */
export async function seedReviews(runtime: SeedRuntime, shop: DemoShop): Promise<void> {
  for (const { body, buyer, day, decision, rating, slug, title } of reviews) {
    const customer = requiredMapValue(shop.customersByPhone, buyer);
    const product = requiredMapValue(shop.catalog.productsBySlug, slug).id;
    const { totalDocs } = await runtime.payload.count({
      collection: "reviews",
      overrideAccess: true,
      where: { and: [{ customer: { equals: customer.id, }, }, { product: { equals: product, }, }], },
    });

    if (totalDocs > 0) continue;
    await playStory(runtime, shop, async (story) => {
      const { id: reviewId } = await story.asCustomer(daysBefore(runtime.now, day), customer, (req) => reviewHandlers.submit({
        ...calls.submitReview,
        input: { body, customer: customer.id, product, rating, title, },
        req,
      }));

      if (!decision) return;
      await story.asStaff(daysBefore(runtime.now, day - 0.7), shop.support, (req) => reviewHandlers.moderate({
        ...calls.moderateReview,
        input: { reviewId, status: decision, },
        req,
      }));
    });
    recordSeedAction(runtime.summary, "reviews", "created");
  }
  shop.clock.moveTo(runtime.now);
}
