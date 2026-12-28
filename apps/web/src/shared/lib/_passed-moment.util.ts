/** `setTimeout` keeps its delay in 32 bits: a longer one fires at once. */
const longestDelayMs = 2 ** 31 - 1;

/** The last of `moments` that `now` has reached, in milliseconds; 0 before the first one. */
export function lastPassedMoment(moments: readonly string[], now: number): number {
  return Math.max(0, ...moments.map((moment) => Date.parse(moment)).filter((time) => time <= now));
}

/** How long a timer waits for the next of `moments`; null after the last one. A far moment takes more than one timer. */
export function nextMomentDelay(moments: readonly string[], now: number): number | null {
  const next = Math.min(...moments.map((moment) => Date.parse(moment)).filter((time) => time > now));

  return Number.isFinite(next) ? Math.min(next - now, longestDelayMs) : null;
}
