import type { Placement } from "./order-schedule";

type CustomOrderEnd =
  | { reason: string; type: "cancelled" }
  | { trackingCode: string; type: "delivered" | "shipped" }
  | { type: "awaiting-balance" | "awaiting-deposit" | "deposit-paid" | "design-review" | "expired" | "in-production" | "ready-to-ship" };

export type CustomOrderScenario = {
  adjustment?: { amount: number; reason: string }
  buyer: string
  /** Pieces of each size, by the code of the colour. */
  colors: Readonly<Record<string, Readonly<Partial<Record<"L" | "M" | "S" | "XL", number>>>>>
  end: CustomOrderEnd
  fabric: string
  key: string
  model: string
  notes?: string
  placed: Placement
  /** The decoration method of each place on the hat, by the code of the place. */
  placements: Readonly<Record<string, string>>
};

const cotton = "کتان کج‌راه";
const waterproof = "پلی‌استر ضدآب";

/** Hats that groups had made with their own logo, the oldest first. */
export const customOrderScenarios: readonly CustomOrderScenario[] = [
  { key: "c1", buyer: "+989150000031", placed: { day: 54, hour: 11.2, }, colors: { black: { L: 60, M: 60, }, navy: { L: 40, M: 40, }, }, end: { trackingCode: "021114305150907", type: "delivered", }, fabric: cotton, model: "six-panel-cap", notes: "کلاه‌ها برای همایش سالانه است. لطفاً هر رنگ را جدا بسته‌بندی کنید.", placements: { front: "گلدوزی برجسته", side: "چاپ", }, },
  { key: "c2", buyer: "+989130000006", placed: { day: 41, hour: 16.4, }, colors: { white: { M: 50, }, }, end: { type: "expired", }, fabric: cotton, model: "six-panel-cap", placements: { front: "چاپ", }, },
  { key: "c3", buyer: "+989130000008", placed: { day: 33, hour: 12.7, }, colors: { gray: { L: 60, XL: 60, }, }, end: { trackingCode: "021114301120455", type: "shipped", }, fabric: waterproof, model: "bucket-hat", placements: { front: "گلدوزی تخت", }, },
  { key: "c4", buyer: "+989130000005", placed: { day: 26, hour: 10.6, }, colors: { black: { M: 55, }, }, end: { reason: "رویداد مشتری برگزار نمی‌شود و خودش خواست سفارش لغو شود.", type: "cancelled", }, fabric: cotton, model: "six-panel-cap", placements: { front: "گلدوزی تخت", }, },
  { key: "c5", buyer: "+989120000011", placed: { day: 24, hour: 14.1, }, adjustment: { amount: 450_000, reason: "نخ طلایی برای گلدوزی جلو", }, colors: { black: { L: 100, M: 100, }, }, end: { type: "awaiting-balance", }, fabric: cotton, model: "six-panel-cap", placements: { back: "چاپ", front: "گلدوزی برجسته", }, },
  { key: "c6", buyer: "+989130000010", placed: { day: 21, hour: 17.3, }, colors: { navy: { L: 30, M: 30, }, }, end: { type: "ready-to-ship", }, fabric: cotton, model: "six-panel-cap", placements: { front: "گلدوزی تخت", }, },
  { key: "c7", buyer: "+989350000021", placed: { day: 11, hour: 13.5, }, adjustment: { amount: -300_000, reason: "تخفیف همکاری دوباره", }, colors: { black: { L: 80, M: 40, }, gray: { L: 40, }, }, end: { type: "in-production", }, fabric: waterproof, model: "bucket-hat", placements: { front: "چاپ", side: "چاپ", }, },
  { key: "c8", buyer: "+989130000007", placed: { day: 4, hour: 11.8, }, colors: { white: { L: 40, M: 40, S: 20, }, }, end: { type: "design-review", }, fabric: cotton, model: "six-panel-cap", placements: { front: "گلدوزی تخت", side: "گلدوزی تخت", }, },
  { key: "c9", buyer: "+989130000009", placed: { day: 1, hour: 15.2, }, colors: { black: { M: 60, }, }, end: { type: "deposit-paid", }, fabric: cotton, model: "six-panel-cap", placements: { front: "چاپ", }, },
  { key: "c10", buyer: "+989130000001", placed: { hoursAgo: 2, }, colors: { navy: { L: 25, M: 25, }, }, end: { type: "awaiting-deposit", }, fabric: cotton, model: "six-panel-cap", placements: { front: "گلدوزی برجسته", }, },
];
