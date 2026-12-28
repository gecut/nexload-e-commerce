export type SeedClock = {
  /** The present becomes `moment` and runs on from there. */
  moveTo: (moment: Date) => void
};

/**
 * Runs `work` with a movable present. The services of the shop stamp their rows with the time of the call, so an order
 * of last month is placed, paid and sent by the same code as an order of today. It replaces the global `Date` of this
 * process until the work ends, which only a script that does one thing at a time may do.
 *
 * PostgreSQL keeps its own time: a column that a statement fills with `now()` needs a correction by the caller.
 */
export async function withSeedClock<Result>(work: (clock: SeedClock) => Promise<Result>): Promise<Result> {
  const RealDate = globalThis.Date;
  let offset = 0;
  const now = () => RealDate.now() + offset;

  globalThis.Date = new Proxy(RealDate, {
    apply: () => new RealDate(now()).toString(),
    construct: (target, args, newTarget) => Reflect.construct(target, args.length === 0 ? [now()] : args, newTarget) as Date,
    get: (target, key, receiver) => (key === "now" ? now : Reflect.get(target, key, receiver) as unknown),
  });

  try {
    return await work({ moveTo: (moment) => { offset = moment.getTime() - RealDate.now(); }, });
  } finally {
    globalThis.Date = RealDate;
  }
}
