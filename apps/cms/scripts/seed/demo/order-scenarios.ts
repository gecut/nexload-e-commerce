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
  baseball: "adult-baseball-cap-mix-embroidery-49970",
  beret: "womens-french-beret-49869",
  blackFur: "mens-black-fur-knit-hat-50413",
  bow: "trendy-bow-knit-beanie-50560",
  colorFur: "mens-colorful-fur-knit-hat-50408",
  daisy: "daisy-fur-knit-hat-50467",
  denim: "embroidered-denim-visored-cap-49775",
  earmuffs: "teddy-folding-earmuffs-50389",
  earmuffsPremium: "teddy-folding-earmuffs-premium-50391",
  headband: "womens-ribbed-headband-50379",
  heartbeat: "black-heartbeat-knit-hat-50425",
  hiking: "shaded-outdoor-hiking-hat-49743",
  kidsDouble: "kids-double-pom-autumn-knit-hat-50527",
  kidsFantasy: "kids-autumn-fantasy-beanie-50549",
  kidsPattern: "kids-patterned-autumn-knit-hat-50535",
  meshCap: "black-mesh-back-cotton-cap-50487",
  printed: "printed-fur-knit-beanie-50574",
  safety: "promotional-mesh-side-safety-hat-50002",
  scarf: "womens-three-way-knit-mini-scarf-50416",
  sportFleece: "sport-fleece-lined-knit-hat-50481",
  teddyPom: "teddy-double-pom-knit-beanie-50568",
  whiteCap: "white-cotton-visored-cap-50189",
} as const;

const p = demoProducts;

/** The orders of the last two months, the oldest first, so the order numbers rise with the dates. */
export const orderScenarios: readonly OrderScenario[] = [
  { key: "o01", buyer: maryam, placed: { day: 58, hour: 12.9, }, discountCode: "welcome10", lines: [[p.meshCap, 0, 6], [p.headband, 1, 4]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300058430114111", }, },
  { key: "o02", buyer: ali, placed: { day: 55, hour: 16.8, }, lines: [[p.safety, 0, 12]], shipping: "tipax", end: { type: "delivered", trackingCode: "021114305560012", }, },
  { key: "o03", buyer: sara, placed: { day: 52, hour: 11.6, }, lines: [[p.beret, 0, 1], [p.scarf, 0, 1]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300052210371111", }, },
  { key: "o04", buyer: amir, placed: { day: 49, hour: 18.1, }, lines: [[p.hiking, 0, 12]], shipping: "tipax", end: { type: "delivered", trackingCode: "021114304970318", }, },
  { key: "o05", buyer: negar, placed: { day: 46, hour: 14.2, }, lines: [[p.whiteCap, 0, 2]], shipping: "post", end: { type: "cancelled-before-payment", reason: "رنگ دیگری می‌خواهم", }, },
  { key: "o06", buyer: hamid, placed: { day: 43, hour: 10.3, }, lines: [[p.baseball, 1, 3]], shipping: "courier", end: { type: "expired", }, },
  { key: "o07", buyer: elham, placed: { day: 40, hour: 19.4, }, lines: [[p.bow, 0, 4], [p.kidsDouble, 0, 2]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300040810411111", }, },
  { key: "o08", buyer: reza, placed: { day: 37, hour: 15.5, }, discountCode: "hediye50", lines: [[p.scarf, 0, 2], [p.earmuffs, 0, 1]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300037510611111", }, },
  { key: "o09", buyer: zahra, placed: { day: 34, hour: 11.6, }, lines: [[p.earmuffs, 0, 10]], shipping: "tipax", end: { type: "cancelled-after-payment", by: "admin", reason: "مشتری تلفنی خواست سفارش لغو شود", transferReference: "14050901887341", }, },
  {
    key: "o10", buyer: mohsen, placed: { day: 31, hour: 10.3, }, lines: [[p.blackFur, 0, 6]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300031110371111", },
    returns: [{
      line: 0, quantity: 1, reason: "defect", requestedAfterDays: 2.2,
      description: "درز پشت یکی از کلاه‌ها باز است. بقیه سالم هستند.",
      decision: { reply: "لطفاً کلاه را با پست به نشانی فروشگاه بفرستید. هزینه پست با ماست.", type: "approved", },
      closing: { outcome: "کلاه به دست ما رسید و مبلغ آن به کارت شما برگشت.", refund: { amount: 189_000, reference: "14050912440027", }, },
    }],
  },
  { key: "o11", buyer: ali, placed: { day: 27, hour: 16.8, }, lines: [[p.colorFur, 0, 6]], shipping: "tipax", end: { type: "delivered", trackingCode: "021114302760554", }, },
  {
    key: "o12", buyer: maryam, placed: { day: 25, hour: 12.9, }, lines: [[p.sportFleece, 1, 3]], shipping: "courier", end: { type: "delivered", },
    returns: [{
      line: 0, quantity: 1, reason: "change-of-mind", requestedAfterDays: 4.2,
      description: "یکی از کلاه‌ها را استفاده کردم و دیگر لازم ندارم.",
      decision: { reply: "کالای استفاده‌شده را نمی‌توانیم پس بگیریم. از خرید شما ممنونیم.", type: "rejected", },
    }],
  },
  { key: "o13", buyer: hamid, placed: { day: 22, hour: 20.7, }, discountCode: "zemestan15", lines: [[p.kidsPattern, 0, 6], [p.kidsDouble, 1, 6]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300022910191111", }, },
  {
    key: "o14", buyer: sara, placed: { day: 20, hour: 11.6, }, lines: [[p.bow, 1, 4]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300020210371111", },
    returns: [{
      line: 0, quantity: 1, reason: "wrong-item", requestedAfterDays: 1.4,
      description: "یک کلاه کرم فرستاده‌اید، ولی همه را طوسی سفارش داده بودم.",
      decision: { reply: "ببخشید، اشتباه از ما بود. کلاه کرم را بفرستید تا کلاه طوسی را بفرستیم.", type: "approved", },
      closing: { outcome: "کلاه طوسی با پست پیشتاز برای شما فرستاده شد.", },
    }],
  },
  { key: "o15", buyer: elham, placed: { day: 17, hour: 14.2, }, lines: [[p.beret, 0, 1], [p.headband, 0, 2]], shipping: "tipax", end: { type: "delivered", trackingCode: "021114301740871", }, },
  { key: "o16", buyer: amir, placed: { day: 14, hour: 16.8, }, lines: [[p.daisy, 0, 2]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300014610811111", }, },
  {
    key: "o17", buyer: reza, placed: { day: 12, hour: 12.9, }, lines: [[p.blackFur, 0, 5]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300012310611111", },
    returns: [{
      line: 0, quantity: 2, reason: "size", requestedAfterDays: 2.1,
      description: "دو تا از کلاه‌ها برای من تنگ است. برچسب آن‌ها را باز نکرده‌ام.",
      decision: { reply: "لطفاً هر دو کلاه را در بسته‌بندی خودش بفرستید. بعد از رسیدن، مبلغ آن را برمی‌گردانیم.", type: "approved", },
    }],
  },
  {
    key: "o18", buyer: maryam, placed: { day: 10, hour: 15.5, }, lines: [[p.sportFleece, 1, 2], [p.teddyPom, 0, 3]], shipping: "courier", end: { type: "delivered", },
    returns: [{
      line: 1, quantity: 1, reason: "defect", photos: 2, requestedAfterDays: 5.1,
      description: "پوم یکی از کلاه‌ها کنده شده بود. عکس آن را فرستادم.",
    }],
  },
  { key: "o19", buyer: zahra, placed: { day: 9, hour: 11.6, }, lines: [[p.bow, 2, 3]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300009210311111", }, },
  { key: "o20", buyer: negar, placed: { day: 8, hour: 14.2, }, lines: [[p.earmuffsPremium, 1, 2], [p.kidsPattern, 1, 1]], shipping: "tipax", end: { type: "delivered", trackingCode: "021114300740146", }, },
  {
    key: "o21", buyer: ali, placed: { day: 7, hour: 18.6, }, lines: [[p.printed, 0, 3], [p.denim, 0, 1]], shipping: "tipax", end: { type: "delivered", trackingCode: "021114300700562", },
    returns: [{ line: 0, quantity: 1, reason: "size", requestedAfterDays: 1.3, description: "اندازه یکی از کلاه‌ها برای بچه کوچک است.", }],
  },
  { key: "o22", buyer: mohsen, placed: { day: 6, hour: 12.9, }, lines: [[p.hiking, 1, 1]], shipping: "post", end: { type: "delivered", trackingCode: "210060114300004810371111", }, },
  { key: "o23", buyer: hamid, placed: { day: 4, hour: 17.3, }, lines: [[p.earmuffsPremium, 0, 12]], shipping: "tipax", end: { type: "shipped", trackingCode: "021114300390233", }, },
  { key: "o24", buyer: sara, placed: { day: 3, hour: 13.4, }, lines: [[p.whiteCap, 0, 2], [p.kidsFantasy, 1, 2]], shipping: "post", end: { type: "shipped", trackingCode: "210060114300002610371111", }, },
  { key: "o25", buyer: negar, placed: { day: 3, hour: 16.8, }, lines: [[p.kidsFantasy, 0, 2]], shipping: "post", end: { type: "cancelled-after-payment", by: "customer", reason: "اشتباه سفارش دادم", }, },
  { key: "o26", buyer: elham, placed: { day: 2, hour: 17.6, }, lines: [[p.daisy, 1, 6]], shipping: "tipax", end: { type: "processing", }, },
  { key: "o27", buyer: reza, placed: { day: 2, hour: 20.7, }, lines: [[p.heartbeat, 0, 10]], shipping: "post", end: { type: "processing", }, },
  { key: "o28", buyer: amir, placed: { hoursAgo: 15.2, }, lines: [[p.baseball, 0, 1]], shipping: "post", end: { type: "expired", }, },
  { key: "o29", buyer: zahra, placed: { hoursAgo: 9.4, }, lines: [[p.beret, 1, 2]], shipping: "tipax", end: { type: "paid", }, },
  { key: "o30", buyer: maryam, placed: { hoursAgo: 3.6, }, lines: [[p.teddyPom, 1, 6], [p.headband, 2, 3]], shipping: "courier", end: { type: "paid", }, },
  { key: "o31", buyer: hamid, placed: { hoursAgo: 0.3, }, lines: [[p.kidsPattern, 1, 3]], shipping: "courier", end: { type: "pending-payment", }, },
];
