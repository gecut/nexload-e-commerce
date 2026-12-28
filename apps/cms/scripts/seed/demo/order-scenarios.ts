import type { ReturnReason } from "@repo/schema/returns/labels";

import type { Placement } from "./order-schedule";

type Line = readonly [product: string, variant: number, quantity: number];

export type ReturnScenario = {
  /** The line of the order that comes back. */
  line: number
  quantity: number
  reason: ReturnReason
  description: string
  photos?: number
  requestedAfterDays: number
  /** What the shop did with the request, in order. Nothing means that it still waits. */
  decision?: { reply: string; type: "approved" | "rejected" }
  closing?: { outcome: string; refund?: { amount: number; reference: string } }
};

export type OrderScenario = {
  key: string
  buyer: string
  placed: Placement
  discountCode?: string
  lines: readonly Line[]
  shipping: "courier" | "post" | "tipax"
  end:
    | { type: "cancelled-after-payment"; by: "admin" | "customer"; reason: string; transferReference?: string }
    | { type: "cancelled-before-payment"; reason: string }
    | { type: "delivered" | "shipped"; trackingCode?: string }
    | { type: "expired" | "paid" | "pending-payment" | "processing" }
  returns?: readonly ReturnScenario[]
};

const [maryam, ali, sara, amir, negar, hamid, elham, reza, zahra, mohsen] = [
  "+989130000001", "+989120000011", "+989350000021", "+989150000031", "+989130000005",
  "+989130000006", "+989130000007", "+989130000008", "+989130000009", "+989130000010",
] as const;

/** The products of the stories, by the names the stories use. */
export const demoProducts = {
  backpack: "daily-backpack",
  bottle: "steel-water-bottle",
  bowl: "ceramic-bowl",
  cable: "usb-charging-cable",
  candle: "scented-candle",
  clock: "round-wall-clock",
  cookbook: "illustrated-cookbook",
  cushion: "linen-cushion",
  giftBox: "ribbon-gift-box",
  lamp: "reading-desk-lamp",
  mug: "ceramic-mug",
  notebook: "hardcover-notebook",
  pencils: "desk-pencil-set",
  plant: "potted-green-plant",
  scarf: "soft-winter-scarf",
  sneakers: "canvas-sneakers",
  socks: "striped-socks",
  sunglasses: "folding-sunglasses",
  tote: "canvas-tote-bag",
  tshirt: "plain-cotton-tshirt",
  vase: "flower-vase",
  watch: "classic-wrist-watch",
} as const;

const p = demoProducts;

/** The orders of the last two months, the oldest first, so the order numbers rise with the dates. */
export const orderScenarios: readonly OrderScenario[] = [
  { key: "o01", buyer: maryam, placed: { day: 58, hour: 12.9, }, discountCode: "welcome10", lines: [[p.socks, 0, 6], [p.giftBox, 1, 4]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300058430114111", }, },
  { key: "o02", buyer: ali, placed: { day: 55, hour: 16.8, }, lines: [[p.plant, 0, 12]], shipping: "tipax", end: { type: "delivered", trackingCode: "021114305560012", }, },
  { key: "o03", buyer: sara, placed: { day: 52, hour: 11.6, }, lines: [[p.watch, 0, 1], [p.scarf, 0, 1]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300052210371111", }, },
  { key: "o04", buyer: amir, placed: { day: 49, hour: 18.1, }, lines: [[p.backpack, 0, 12]], shipping: "tipax", end: { type: "delivered", trackingCode: "021114304970318", }, },
  { key: "o05", buyer: negar, placed: { day: 46, hour: 14.2, }, lines: [[p.cookbook, 0, 2]], shipping: "post", end: { type: "cancelled-before-payment", reason: "کتاب دیگری می‌خواهم", }, },
  { key: "o06", buyer: hamid, placed: { day: 43, hour: 10.3, }, lines: [[p.candle, 1, 3]], shipping: "courier", end: { type: "expired", }, },
  { key: "o07", buyer: elham, placed: { day: 40, hour: 19.4, }, lines: [[p.mug, 0, 4], [p.pencils, 0, 2]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300040810411111", }, },
  { key: "o08", buyer: reza, placed: { day: 37, hour: 15.5, }, discountCode: "hediye50", lines: [[p.scarf, 0, 2], [p.tote, 0, 1]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300037510611111", }, },
  { key: "o09", buyer: zahra, placed: { day: 34, hour: 11.6, }, lines: [[p.tote, 0, 10]], shipping: "tipax", end: { type: "cancelled-after-payment", by: "admin", reason: "مشتری تلفنی خواست سفارش لغو شود", transferReference: "14050901887341", }, },
  {
    key: "o10", buyer: mohsen, placed: { day: 31, hour: 10.3, }, lines: [[p.sneakers, 0, 6]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300031110371111", },
    returns: [{
      line: 0, quantity: 1, reason: "defect", requestedAfterDays: 2.2,
      description: "زیره یکی از کفش‌ها جدا شده است. بقیه سالم هستند.",
      decision: { reply: "لطفاً کفش را با پست به نشانی فروشگاه بفرستید. هزینه پست با ماست.", type: "approved", },
      closing: { outcome: "کفش به دست ما رسید و مبلغ آن به کارت شما برگشت.", refund: { amount: 189_000, reference: "14050912440027", }, },
    }],
  },
  { key: "o11", buyer: ali, placed: { day: 27, hour: 16.8, }, lines: [[p.bowl, 0, 6]], shipping: "tipax", end: { type: "delivered", trackingCode: "021114302760554", }, },
  {
    key: "o12", buyer: maryam, placed: { day: 25, hour: 12.9, }, lines: [[p.bottle, 1, 3]], shipping: "courier", end: { type: "delivered", },
    returns: [{
      line: 0, quantity: 1, reason: "change-of-mind", requestedAfterDays: 4.2,
      description: "یکی از قمقمه‌ها را استفاده کردم و دیگر لازم ندارم.",
      decision: { reply: "کالای استفاده‌شده را نمی‌توانیم پس بگیریم. از خرید شما ممنونیم.", type: "rejected", },
    }],
  },
  { key: "o13", buyer: hamid, placed: { day: 22, hour: 20.7, }, discountCode: "tahrir15", lines: [[p.notebook, 0, 6], [p.pencils, 1, 6]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300022910191111", }, },
  {
    key: "o14", buyer: sara, placed: { day: 20, hour: 11.6, }, lines: [[p.mug, 1, 4]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300020210371111", },
    returns: [{
      line: 0, quantity: 1, reason: "wrong-item", requestedAfterDays: 1.4,
      description: "یک ماگ کرم فرستاده‌اید، ولی همه را طوسی سفارش داده بودم.",
      decision: { reply: "ببخشید، اشتباه از ما بود. ماگ کرم را بفرستید تا ماگ طوسی را بفرستیم.", type: "approved", },
      closing: { outcome: "ماگ طوسی با پست پیشتاز برای شما فرستاده شد.", },
    }],
  },
  { key: "o15", buyer: elham, placed: { day: 17, hour: 14.2, }, lines: [[p.watch, 0, 1], [p.giftBox, 0, 2]], shipping: "tipax", end: { type: "delivered", trackingCode: "021114301740871", }, },
  { key: "o16", buyer: amir, placed: { day: 14, hour: 16.8, }, lines: [[p.vase, 0, 2]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300014610811111", }, },
  {
    key: "o17", buyer: reza, placed: { day: 12, hour: 12.9, }, lines: [[p.sneakers, 0, 5]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300012310611111", },
    returns: [{
      line: 0, quantity: 2, reason: "size", requestedAfterDays: 2.1,
      description: "دو جفت از کفش‌ها برای من تنگ است. برچسب آن‌ها را باز نکرده‌ام.",
      decision: { reply: "لطفاً هر دو جفت را در بسته‌بندی خودش بفرستید. بعد از رسیدن، مبلغ آن را برمی‌گردانیم.", type: "approved", },
    }],
  },
  {
    key: "o18", buyer: maryam, placed: { day: 10, hour: 15.5, }, lines: [[p.bottle, 1, 2], [p.cushion, 0, 3]], shipping: "courier", end: { type: "delivered", },
    returns: [{
      line: 1, quantity: 1, reason: "defect", photos: 2, requestedAfterDays: 5.1,
      description: "درز یکی از کوسن‌ها باز شده بود. عکس آن را فرستادم.",
    }],
  },
  { key: "o19", buyer: zahra, placed: { day: 9, hour: 11.6, }, lines: [[p.mug, 2, 3]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300009210311111", }, },
  { key: "o20", buyer: negar, placed: { day: 8, hour: 14.2, }, lines: [[p.sunglasses, 1, 2], [p.notebook, 1, 1]], shipping: "tipax", end: { type: "delivered", trackingCode: "021114300740146", }, },
  {
    key: "o21", buyer: ali, placed: { day: 7, hour: 18.6, }, lines: [[p.tshirt, 0, 3], [p.lamp, 0, 1]], shipping: "tipax", end: { type: "delivered", trackingCode: "021114300700562", },
    returns: [{ line: 0, quantity: 1, reason: "size", requestedAfterDays: 1.3, description: "یکی از تی‌شرت‌ها کوچک است و اندازه‌ام نیست.", }],
  },
  { key: "o22", buyer: mohsen, placed: { day: 6, hour: 12.9, }, lines: [[p.backpack, 1, 1]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300004810371111", }, },
  { key: "o23", buyer: hamid, placed: { day: 4, hour: 17.3, }, lines: [[p.sunglasses, 0, 12]], shipping: "tipax", end: { type: "shipped", trackingCode: "021114300390233", }, },
  { key: "o24", buyer: sara, placed: { day: 3, hour: 13.4, }, lines: [[p.cookbook, 0, 2], [p.clock, 1, 2]], shipping: "post", end: { type: "shipped", trackingCode: "210060114300002610371111", }, },
  { key: "o25", buyer: negar, placed: { day: 3, hour: 16.8, }, lines: [[p.clock, 0, 2]], shipping: "post", end: { type: "cancelled-after-payment", by: "customer", reason: "اشتباه سفارش دادم", }, },
  { key: "o26", buyer: elham, placed: { day: 2, hour: 17.6, }, lines: [[p.vase, 1, 6]], shipping: "tipax", end: { type: "processing", }, },
  { key: "o27", buyer: reza, placed: { day: 2, hour: 20.7, }, lines: [[p.cable, 0, 10]], shipping: "post", end: { type: "processing", }, },
  { key: "o28", buyer: amir, placed: { hoursAgo: 15.2, }, lines: [[p.candle, 0, 1]], shipping: "post", end: { type: "expired", }, },
  { key: "o29", buyer: zahra, placed: { hoursAgo: 9.4, }, lines: [[p.watch, 1, 2]], shipping: "tipax", end: { type: "paid", }, },
  { key: "o30", buyer: maryam, placed: { hoursAgo: 3.6, }, lines: [[p.cushion, 1, 6], [p.giftBox, 2, 3]], shipping: "courier", end: { type: "paid", }, },
  { key: "o31", buyer: hamid, placed: { hoursAgo: 0.3, }, lines: [[p.notebook, 1, 3]], shipping: "courier", end: { type: "pending-payment", }, },
];
