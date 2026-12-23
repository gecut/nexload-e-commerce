import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";

import type { HatFrameMix } from "./_hat-timeline.util";

import { createHatPlayer } from "./_hat-player.util";
import { hatFrameTime } from "./_hat-timeline.util";

const original = {
  cancelAnimationFrame: globalThis.cancelAnimationFrame,
  createImageBitmap: globalThis.createImageBitmap,
  fetch: globalThis.fetch,
  requestAnimationFrame: globalThis.requestAnimationFrame,
  setTimeout: globalThis.setTimeout,
};
const originalDateNow = Date.now;
const allFrames = Array.from({ length: 108 }, (_, index) => index);

let ticks: FrameRequestCallback[] = [];
let decodeCount = 0;
let now = 0;

/** Lets every download, decode and retry that can go on do so. */
async function settle() {
  for (let round = 0; round < 6; round += 1) {
    await new Promise((resolve) => original.setTimeout(resolve, 0));
  }
}

/** Runs display frames until the hat rests; returns how many it took. */
function playToRest() {
  let count = 0;

  for (let tick = ticks.shift(); tick && count < 600; tick = ticks.shift()) {
    now += 1000 / 60;
    count += 1;
    tick(now);
  }
  assert.ok(count < 600, "the hat never came to rest");

  return count;
}

type PlayerSetup = {
  /** Frames whose download breaks off; a test empties the list to bring the connection back. */
  brokenFrames?: number[];
  frames?: number[];
  /** Frames whose download waits until the test calls `log.arrive(index)`. */
  heldFrames?: number[];
  /** The largest side the strips can store. */
  maxSide?: number;
  /** Frames the server does not have. */
  unknownFrames?: number[];
  progress?: number;
};

function openPlayer({
  brokenFrames = [],
  frames = allFrames,
  heldFrames = [],
  maxSide = 960,
  progress = 0,
  unknownFrames = [],
}: PlayerSetup = {}) {
  const held = new Map<number, () => void>();
  const log = {
    arrive: (index: number) => held.get(index)?.(),
    draws: [] as HatFrameMix[],
    isComplete: null as boolean | null,
    progress: [] as number[],
    readyCount: 0,
    requestCount: 0,
    storedAtReady: 0,
    strips: [] as { disposed: boolean; side: number; stored: number[] }[],
  };

  globalThis.fetch = (async (url: string) => {
    const index = Number(url.slice(1));

    log.requestCount += 1;
    if (heldFrames.includes(index)) {
      await new Promise<void>((arrive) => held.set(index, arrive));
    }
    if (brokenFrames.includes(index)) throw new TypeError("Failed to fetch");

    return unknownFrames.includes(index)
      ? new Response(null, { status: 404 })
      : new Response("frame");
  }) as unknown as typeof fetch;

  const canvas = Object.assign(new EventTarget(), { height: 0, width: 0 });
  const player = createHatPlayer({
    canvas: canvas as unknown as HTMLCanvasElement,
    onProgress: (share) => log.progress.push(share),
    onReady: (isComplete) => {
      log.isComplete = isComplete;
      log.readyCount += 1;
      log.storedAtReady = log.strips[0]?.stored.length ?? 0;
    },
    openStrips: () => ({
      maxSide,
      open: (side) => {
        const strip = { disposed: false, side, stored: [] as number[] };

        log.strips.push(strip);

        return {
          dispose: () => {
            strip.disposed = true;
          },
          draw: (picture) => {
            log.draws.push(picture);
          },
          store: (index) => {
            strip.stored.push(index);

            return true;
          },
        };
      },
    }),
    progress,
    side: 600,
    sources: frames.map((index) => ({ index, url: `/${index}` })),
  });

  return { canvas, log, player };
}

beforeEach(() => {
  ticks = [];
  decodeCount = 0;
  now = 0;
  globalThis.requestAnimationFrame = (callback) => ticks.push(callback);
  // The pauses between two attempts pass at once; the 30 s limit stays out of the way.
  globalThis.setTimeout = ((run: () => void, durationMs: number) =>
    original.setTimeout(run, durationMs < 1000 ? 0 : durationMs)) as typeof setTimeout;
  globalThis.cancelAnimationFrame = () => {
    ticks = [];
  };
  globalThis.createImageBitmap = (() => {
    decodeCount += 1;

    return Promise.resolve({ close: () => undefined });
  }) as unknown as typeof createImageBitmap;
});

afterEach(() => {
  Object.assign(globalThis, original);
  Date.now = originalDateNow;
});

test("the hat is ready when every frame is stored, at the point already scrolled to", async () => {
  const { log } = openPlayer({ progress: 1 });

  await settle();

  assert.equal(log.readyCount, 1);
  assert.equal(log.storedAtReady, 108);
  assert.equal(log.isComplete, true);
  assert.equal(log.progress.at(-1), 1);
  assert.deepEqual(log.draws.at(-1), { from: 107, mix: 0, to: 107 });
});

test("the frames around the visitor are stored first", async () => {
  const { log } = openPlayer({ progress: 1 });

  await settle();

  assert.deepEqual(
    log.strips[0]?.stored.slice(0, 4).sort((a, b) => a - b),
    [104, 105, 106, 107],
  );
});

test("scrolling draws on every display frame, decodes nothing and rests on a real frame", async () => {
  const { log, player } = openPlayer();

  await settle();
  playToRest();
  log.draws.length = 0;
  decodeCount = 0;
  player.seek(0.5);
  const frameCount = playToRest();

  assert.equal(log.draws.length, frameCount);
  assert.equal(decodeCount, 0);
  assert.deepEqual(log.draws.at(-1), { from: 54, mix: 0, to: 54 });
  assert.equal(ticks.length, 0, "the loop stops at rest");
});

test("wherever the scroll stops, the hat rests on the closest real frame", async () => {
  const { log, player } = openPlayer();

  await settle();
  for (let stop = 0; stop <= 1430; stop += 1) {
    player.seek(stop / 1430);
    playToRest();
    const picture = log.draws.at(-1);
    const distances = allFrames.map((index) => Math.abs(hatFrameTime(index) - stop / 10));

    assert.ok(picture);
    assert.equal(picture.mix, 0, `mixed at ${stop / 10}`);
    assert.ok((distances[picture.from] ?? Infinity) < Math.min(...distances) + 1e-6);
  }
});

test("a display frame that comes a second late still ends on a real frame", async () => {
  const { log, player } = openPlayer();

  await settle();
  for (let stop = 0; stop <= 143; stop += 1) {
    player.seek((stop + 0.3) / 143.3);
    ticks.shift()?.((now += 16));
    ticks.shift()?.((now += 1000));
    playToRest();

    assert.equal(log.draws.at(-1)?.mix, 0, `mixed at ${stop}`);
  }
});

test("a slow scroll moves the hat on every refresh, also between two frames", async () => {
  const { log, player } = openPlayer();

  await settle();
  playToRest();
  log.draws.length = 0;
  // 12 moments of the clip a second: the frames alone would show 12 pictures a second.
  for (let refresh = 1; refresh <= 60; refresh += 1) {
    player.seek((refresh * 0.2) / 143);
    ticks.shift()?.((now += 1000 / 60));
  }
  // The first refreshes belong to the frame the hat still rests on.
  const pictures = log.draws.slice(-50).map(({ from, mix, to }) => `${from} ${to} ${mix}`);

  assert.equal(new Set(pictures).size, 50);
});

test("a scroll that runs out never turns the hat back", async () => {
  const { log, player } = openPlayer();
  let furthest = 0;

  await settle();
  // The way a trackpad or a finger lets go: ever smaller steps, the last ones far apart.
  for (let refresh = 1; refresh <= 240; refresh += 1) {
    const scrolled = 90.4 * (1 - Math.exp((-refresh * 1000) / 60 / 325));

    player.seek(Math.round(scrolled * 6) / 6 / 143);
    ticks.shift()?.((now += 1000 / 60));
    const { from, mix, to } = log.draws.at(-1) ?? { from: 0, mix: 0, to: 0 };
    const moment = hatFrameTime(from) + (hatFrameTime(to) - hatFrameTime(from)) * mix;

    assert.ok(moment > furthest - 0.05, `back to ${moment} from ${furthest}`);
    furthest = Math.max(furthest, moment);
  }
  // The clip lost moment 90, so 91 is the real frame closest to 90.4.
  assert.equal(furthest, 91);
});

test("the one still frame is drawn, and scrolling past it runs nothing", async () => {
  const progress = 71 / 143;
  const { log, player } = openPlayer({ frames: [53], progress });

  await settle();
  assert.ok(playToRest() <= 2);
  assert.deepEqual(log.draws.at(-1), { from: 53, mix: 0, to: 53 });

  player.seek(progress);
  assert.equal(ticks.length, 0);
});

test("the loader keeps up with the downloads when the visitor scrolls ahead of them", async () => {
  const { log, player } = openPlayer({ heldFrames: allFrames });

  for (const index of allFrames) {
    if (index === 10) player.seek(1);
    await settle();
    log.arrive(index);
    await settle();
    assert.equal(log.progress.at(-1), (index + 1) / 108);
  }
  assert.equal(log.readyCount, 1);
});

test("the last frame arrives in the middle of a scroll and the hat glides on", async () => {
  const { log, player } = openPlayer({ heldFrames: [100] });
  const moments: number[] = [];
  const scrollTo = (refresh: number) => {
    player.seek((refresh * 1.5) / 143);
    ticks.shift()?.((now += 1000 / 60));
    const picture = log.draws.at(-1);

    assert.ok(picture);
    const from = hatFrameTime(picture.from);

    moments.push(from + (hatFrameTime(picture.to) - from) * picture.mix);
  };

  await settle();
  for (let refresh = 1; refresh <= 30; refresh += 1) scrollTo(refresh);
  assert.equal(log.readyCount, 0);
  log.arrive(100);
  await settle();
  assert.equal(log.readyCount, 1);
  for (let refresh = 31; refresh <= 50; refresh += 1) scrollTo(refresh);

  const steps = moments.slice(20).map((moment, index) => moment - (moments[index + 19] ?? 0));

  assert.ok(Math.max(...steps) < 1.7 && Math.min(...steps) > 1.3, steps.join(" "));
});

test("a jump of the page is a glide of the hat, never a step of many frames", async () => {
  const { log, player } = openPlayer();

  await settle();
  playToRest();
  log.draws.length = 0;
  player.seek(0.25);
  playToRest();
  const steps = log.draws.map(({ from }, index) => from - (log.draws[index - 1]?.from ?? 0));

  assert.ok(Math.max(...steps) <= 5, `largest step was ${Math.max(...steps)} frames`);
  assert.ok(Math.min(...steps) >= 0, "it never turns back");
});

test("a frame that cannot be loaded is bridged by its neighbours", async () => {
  const { log, player } = openPlayer({ brokenFrames: [2], frames: [0, 1, 2, 3, 4] });

  await settle();
  player.seek(2.6 / 143);
  playToRest();

  assert.equal(log.readyCount, 1);
  assert.equal(log.isComplete, false);
  assert.ok(log.draws.every(({ from, to }) => from !== 2 && to !== 2));
  assert.deepEqual(log.draws.at(-1), { from: 3, mix: 0, to: 3 });
});

test("frames lost to a broken connection come back with a later scroll", async () => {
  let clock = 1_000_000;

  Date.now = () => clock;
  const brokenFrames = [0, 1, 2, 3];
  const { log, player } = openPlayer({ brokenFrames, frames: [0, 1, 2, 3] });

  await settle();
  assert.equal(log.readyCount, 1, "the loader never waits for a frame that is not coming");
  assert.equal(log.draws.length, 0);

  brokenFrames.length = 0;
  player.seek(1 / 143);
  await settle();
  assert.deepEqual(log.strips[0]?.stored, [], "not on every scroll event");

  clock += 10_000;
  player.seek(1.1 / 143);
  await settle();
  playToRest();
  assert.equal(log.strips.length, 1);
  assert.deepEqual(log.strips[0].stored.sort(), [0, 1, 2, 3]);
  assert.deepEqual(log.draws.at(-1), { from: 1, mix: 0, to: 1 });
  assert.equal(log.readyCount, 1);
});

test("a still hat lost to a broken connection comes back too, though its target never moves", async () => {
  let clock = 1_000_000;

  Date.now = () => clock;
  const brokenFrames = [53];
  const { log, player } = openPlayer({ brokenFrames, frames: [53], progress: 71 / 143 });

  await settle();
  brokenFrames.length = 0;
  clock += 10_000;
  player.seek(71 / 143);
  await settle();
  playToRest();
  assert.deepEqual(log.draws.at(-1), { from: 53, mix: 0, to: 53 });
});

test("asking again has an end, and a frame the server does not have is asked for once", async () => {
  let clock = 1_000_000;

  Date.now = () => clock;
  const { log, player } = openPlayer({ brokenFrames: [1], frames: [0, 1, 2], unknownFrames: [2] });

  await settle();
  assert.equal(log.requestCount, 1 + 3 + 1);
  for (let round = 0; round < 40; round += 1) {
    clock += 60_000;
    player.seek(round / 40);
    await settle();
  }
  // A later round asks once: the first load has already asked three times in a row.
  assert.equal(log.requestCount, 5 + 12);
});

test("a server that stays down is asked less and less often", async () => {
  let clock = 1_000_000;

  Date.now = () => clock;
  const { log, player } = openPlayer({ brokenFrames: [0], frames: [0] });
  const askedAt: number[] = [];

  await settle();
  for (let second = 1; second <= 120; second += 1) {
    const before = log.requestCount;

    clock += 1000;
    player.seek(second / 120);
    await settle();
    if (log.requestCount > before) askedAt.push(second);
  }
  const pauses = askedAt.map((second, index) => second - (askedAt[index - 1] ?? 0));

  assert.ok(pauses[0] && pauses[0] <= 8, `first after ${pauses[0]} s`);
  assert.ok(pauses.slice(2).every((pause) => pause >= 14 && pause <= 26), pauses.join(" "));
});

test("a new size stores the frames again for it and drops the old ones after", async () => {
  for (const side of [660, 900, 400]) {
    const { log, player } = openPlayer({ frames: [0, 1, 2, 3] });

    await settle();
    playToRest();
    log.draws.length = 0;
    player.resize(side);
    assert.equal(log.draws.length, 1, "the canvas is empty after a resize, so it is drawn at once");
    assert.equal(log.strips[0]?.disposed, false, "the old frames stay on screen meanwhile");
    await settle();
    assert.deepEqual(
      log.strips.map(({ disposed, side: stored }) => ({ disposed, stored })),
      [
        { disposed: true, stored: 600 },
        { disposed: false, stored: side },
      ],
    );
    assert.equal(log.readyCount, 1);
    assert.equal(log.requestCount, 4, "nothing is downloaded again");
  }
});

test("a window that is dragged stores the frames once, for its last size", async () => {
  const { log, player } = openPlayer({ frames: [0, 1, 2, 3] });
  const pass = (durationMs: number) =>
    new Promise((resolve) => original.setTimeout(resolve, durationMs));

  await settle();
  // In real time: a drag takes longer than the pause that ends it.
  globalThis.setTimeout = original.setTimeout;
  for (let side = 610; side <= 700; side += 10) {
    player.resize(side);
    await pass(40);
  }
  await pass(260);
  assert.deepEqual(log.strips.map(({ side }) => side), [600, 700]);

  player.resize(800);
  player.resize(700);
  await pass(260);
  assert.equal(log.strips.length, 2, "back at the size it has");
});

test("a size that comes back while the other one is being stored wins", async () => {
  const { log, player } = openPlayer();

  await settle();
  const decodeAtOnce = globalThis.createImageBitmap;
  let release = () => undefined as void;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });

  globalThis.createImageBitmap = (async (blob: Blob) => {
    await released;

    return decodeAtOnce(blob);
  }) as typeof createImageBitmap;

  player.resize(800);
  await settle();
  assert.deepEqual(
    log.strips.map(({ disposed, side, stored }) => [side, stored.length, disposed]),
    [
      [600, 108, false],
      [800, 0, false],
    ],
  );
  log.draws.length = 0;
  player.seek(0.5);
  playToRest();
  assert.deepEqual(log.draws.at(-1), { from: 54, mix: 0, to: 54 }, "the old frames still play");

  player.resize(600);
  await settle();
  release();
  await settle();
  await settle();

  const alive = log.strips.filter(({ disposed }) => !disposed);

  assert.deepEqual(alive.map(({ side, stored }) => [side, stored.length]), [[600, 108]]);
});

test("a canvas beyond the largest side that can be stored changes nothing", async () => {
  const { log, player } = openPlayer({ frames: [0, 1, 2, 3], maxSide: 512 });

  await settle();
  player.resize(900);
  await settle();
  assert.deepEqual(log.strips.map(({ side }) => side), [512]);
});

test("a canvas that grows before the first frame still opens on a real frame", async () => {
  const { log, player } = openPlayer({ heldFrames: allFrames, progress: 2.2 / 143 });

  await settle();
  player.resize(900);
  // The downloads that wait for a place are held as soon as they get one.
  for (let round = 0; round < 6; round += 1) {
    for (const index of allFrames) log.arrive(index);
    await settle();
  }
  assert.equal(log.readyCount, 1);
  playToRest();
  assert.deepEqual(log.draws.at(-1), { from: 2, mix: 0, to: 2 });
});

test("a lost graphics context comes back with every frame", async () => {
  const { canvas, log } = openPlayer({ frames: [0, 1, 2, 3] });

  await settle();
  const lost = new Event("webglcontextlost", { cancelable: true });

  canvas.dispatchEvent(lost);
  assert.equal(lost.defaultPrevented, true, "the browser may restore it");
  canvas.dispatchEvent(new Event("webglcontextrestored"));
  log.draws.length = 0;
  await settle();
  playToRest();

  assert.equal(log.strips.at(-1)?.stored.length, 4);
  assert.deepEqual(log.draws.at(-1), { from: 0, mix: 0, to: 0 });
});

test("a context lost while loading starts over without touching the old frames", async () => {
  const { canvas, log } = openPlayer();

  while (log.strips[0] && log.strips[0].stored.length < 20) await Promise.resolve();
  canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
  await settle();
  assert.equal(log.readyCount, 0, "a lost context shows nothing, so the hat is not ready");

  canvas.dispatchEvent(new Event("webglcontextrestored"));
  await settle();
  assert.equal(log.readyCount, 1);
  assert.equal(log.strips[1]?.stored.length, 108);
  // Deleting objects of a lost context raises an error that the next frame would be blamed for.
  assert.equal(log.strips[0]?.disposed, false);
  assert.deepEqual(log.progress, log.progress.toSorted((a, b) => a - b), "never backwards");
});

test("a closed player draws nothing more", async () => {
  const { log, player } = openPlayer({ frames: [0, 1, 2, 3] });

  await settle();
  player.seek(1);
  player.dispose();
  const drawCount = log.draws.length;

  playToRest();
  await settle();
  assert.equal(log.draws.length, drawCount);
  assert.equal(log.strips[0]?.disposed, true);
});
