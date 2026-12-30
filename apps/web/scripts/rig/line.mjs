/**
 * The line of one visitor, for an edge that follows the priorities of HTTP/2 and HTTP/3: what the paint waits for goes
 * first, scripts go last. The browser of the rig can throttle too, but it shares the line equally between all files, which
 * no real edge with priorities does.
 */
import { Transform } from "node:stream";

const sliceBytes = 2_048;
const tickMs = 4;
let speed = null;
let waiting = [];
let timer = null;
let credit = 0;
let lastTick = 0;

/** `null` opens the line again. */
export function setLine(kbit, latencyMs) {
  speed = kbit ? { bytesPerMs: (kbit * 1024) / 8 / 1000, latencyMs } : null;
  waiting = [];
}

export const latency = () => speed?.latencyMs ?? 0;

function level(request) {
  const { pathname } = new URL(request.url, "http://rig");

  if (pathname.endsWith(".css") || String(request.headers["sec-fetch-dest"]) === "document") return 0;
  if (/\.woff2?$/u.test(pathname)) return 1;
  if (pathname.endsWith(".js")) return 3;

  return 2;
}

function tick() {
  const now = performance.now();

  // An idle line saves nothing up.
  credit = Math.min(credit + (now - lastTick) * (speed?.bytesPerMs ?? Infinity), sliceBytes * 8);
  lastTick = now;
  while (waiting.length > 0 && credit > 0) {
    let next = 0;

    for (let index = 1; index < waiting.length; index += 1) if (waiting[index].level < waiting[next].level) next = index;
    const [{ bytes, send }] = waiting.splice(next, 1);

    credit -= bytes;
    send();
  }
  if (waiting.length === 0) {
    clearInterval(timer);
    timer = null;
  }
}

/** Sends an answer down the line, slice by slice, in the order of its importance. */
export function paced(request) {
  const own = level(request);

  return new Transform({
    transform(chunk, _encoding, done) {
      if (!speed) {
        done(null, chunk);

        return;
      }
      const slices = [];

      for (let from = 0; from < chunk.length; from += sliceBytes) slices.push(chunk.subarray(from, from + sliceBytes));
      const sendNext = () => {
        const slice = slices.shift();

        waiting.push({
          bytes: slice.length,
          level: own,
          send: () => {
            this.push(slice);
            if (slices.length > 0) sendNext();
            else done();
          },
        });
        if (timer === null) {
          lastTick = performance.now();
          credit = 0;
          timer = setInterval(tick, tickMs);
        }
      };

      sendNext();
    },
  });
}
