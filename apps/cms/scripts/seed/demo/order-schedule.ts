import { startOfTehranDay } from "@/shared/lib";

const HOUR = 3_600_000;
const MINUTE = 60_000;

/** Days from the placement to the door. */
const deliveryDays = { courier: 1, post: 4, tipax: 3, } as const;
const deliveryHour = { courier: 18.5, post: 12.5, tipax: 12.5, } as const;

/** `hour` o'clock in Tehran, `daysBack` days before the day of `now`; 14.5 is half past two. */
export function tehranMoment(now: Date, daysBack: number, hour: number): Date {
  return new Date(startOfTehranDay(now, daysBack).getTime() + Math.round(hour * HOUR));
}

/** A day before the run at an hour of Tehran, or the hours since then for what happened just now. */
export type Placement = { day: number; hour: number } | { hoursAgo: number };

export function placementTime(now: Date, placed: Placement): Date {
  return "day" in placed ? tehranMoment(now, placed.day, placed.hour) : new Date(now.getTime() - placed.hoursAgo * HOUR);
}

/** When each step of an order happens: customers buy at any hour, the shop answers on the next working morning. */
export function orderTimes(placedAt: Date, shipping: keyof typeof deliveryDays) {
  const later = (minutes: number) => new Date(placedAt.getTime() + minutes * MINUTE);

  return {
    cancelledPaid: later(170),
    cancelledUnpaid: later(12),
    delivered: tehranMoment(placedAt, -deliveryDays[shipping], deliveryHour[shipping]),
    paid: later(6),
    placed: placedAt,
    processing: tehranMoment(placedAt, -1, 9.75),
    refunded: tehranMoment(placedAt, -1, 11),
    shipped: tehranMoment(placedAt, -1, 15.25),
  };
}
