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
  { body: "کف حوله‌ای‌اش در گرما هم عرق نمی‌کند. برای کل خانواده خریدم و همه راضی‌اند.", buyer: "+989130000001", day: 51.2, decision: "approved", rating: 5, slug: p.socks, title: "سبک و خوش‌دوخت", },
  { body: "محکم است و زود سر هم می‌شود. روبانش کمی نازک بود ولی قشنگ بسته شد.", buyer: "+989130000001", day: 50.4, decision: "approved", rating: 4, slug: p.giftBox, title: "برای هدیه خوب است", },
  { body: "رنگش دقیقاً مثل عکس بود و روی دست خوب می‌نشیند.", buyer: "+989350000021", day: 45.3, decision: "approved", rating: 5, slug: p.watch, title: "همان که می‌خواستم", },
  { body: "به سه شکل بسته می‌شود و جای زیادی در کیف نمی‌گیرد. کاش رنگ روشن‌تر هم داشت.", buyer: "+989350000021", day: 44.8, decision: "approved", rating: 4, slug: p.scarf, title: "کاربردی", },
  { body: "برای تور کوه‌نوردی دوازده تا گرفتیم. جادار است و بندهایش شانه را نمی‌زند.", buyer: "+989150000031", day: 42.6, decision: "approved", rating: 5, slug: p.backpack, title: "مناسب کوه", },
  { body: "خوش‌دست است و چای را گرم نگه می‌دارد. لعابش هم لک نمی‌گیرد.", buyer: "+989130000007", day: 33.7, decision: "approved", rating: 5, slug: p.mug, title: "عالی برای هر روز", },
  { body: "دخترم خیلی دوستش دارد. نوک مدادها زود نمی‌شکند.", buyer: "+989130000007", day: 33.1, decision: "approved", rating: 4, slug: p.pencils, title: "بچه‌پسند", },
  { body: "جادار است ولی دسته‌هایش برای شانه من کمی بلند بود.", buyer: "+989130000008", day: 30.5, decision: "approved", rating: 3, slug: p.tote, title: "دسته بلند", },
  { body: "جنس نرمی دارد و بعد از شستن رنگ نداد.", buyer: "+989130000008", day: 30.2, decision: "approved", rating: 5, slug: p.scarf, title: "راضی‌ام", },
  { body: "زیره یکی از کفش‌ها جدا شد. فروشگاه پولش را برگرداند، ولی انتظار داشتم از اول سالم باشد.", buyer: "+989130000010", day: 16.3, decision: "approved", rating: 2, slug: p.sneakers, title: "یکی ایراد داشت", },
  { body: "برای آشپزخانه محل کار گرفتیم. سنگین و محکم است و روی هم جا می‌گیرد.", buyer: "+989120000011", day: 19.4, decision: "approved", rating: 4, slug: p.bowl, title: "محکم و ارزان", },
  { body: "برای کلاس بچه‌ها خریدم. کاغذش ضخیم است و جوهر پس نمی‌دهد.", buyer: "+989130000006", day: 13.8, decision: "approved", rating: 5, slug: p.notebook, title: "کاغذ خوب", },
  { body: "لعابش خیلی خوش‌رنگ است. هدیه دادم و پسندید.", buyer: "+989150000031", day: 7.6, decision: "approved", rating: 5, slug: p.vase, title: "هدیه خوبی شد", },
  { body: "کیفیتش خوب است، فقط بسته‌بندی کمی له شده بود.", buyer: "+989130000007", day: 11.2, decision: "approved", rating: 4, slug: p.watch, title: "خوب", },
  { body: "برای خرید ارزان‌تر به صفحه من سر بزنید.", buyer: "+989130000008", day: 3.7, decision: "rejected", rating: 1, slug: p.sneakers, title: "تبلیغ", },
  { body: "سه رنگش را گرفتم و هر سه خوش‌رنگ است. فقط کاش اندازه بزرگ‌تر هم بود.", buyer: "+989130000009", day: 1.4, rating: 4, slug: p.mug, title: "خوش‌رنگ", },
  { body: "تا می‌شود و در جیب جا می‌گیرد. از نمونه قبلی که داشتم سبک‌تر است.", buyer: "+989130000005", day: 0.8, rating: 5, slug: p.sunglasses, title: "سبک و کم‌جا", },
  { body: "زیپ‌هایش روان است و باران سبک را رد نکرد.", buyer: "+989130000010", day: 0.3, rating: 5, slug: p.backpack, title: "همراه هر روز", },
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
