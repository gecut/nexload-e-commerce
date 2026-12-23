import { hatContentBox } from "./_hat-frame-box.util";
import { createHatQueue } from "./_hat-queue.util";

export type HatFrameSource = { index: number; url: string };

/**
 * The compressed frame, `gone` when the server does not have it, or `lost` when the connection
 * gave up on it. The frames around it stand in for one that did not come.
 */
export type HatFrameDownload = Blob | "gone" | "lost";
/** Asks up to `maxAttempts` times, 3 unless told otherwise. */
export type HatFrameLoader = (url: string, maxAttempts?: number) => Promise<HatFrameDownload>;

/** Many round trips at once, yet few enough that a slow line finishes frames before the limit. */
const maxDownloads = 24;
const attemptLimitMs = 30_000;

const wait = (durationMs: number) =>
  new Promise((resolve) => setTimeout(resolve, durationMs));

const isTransient = (status: number) => status === 408 || status === 429 || status >= 500;

/** How long to leave lost frames alone: about 5 s, then 10, then 20 every time. */
export const hatRetryPauseMs = (retryCount: number) =>
  Math.min(5000 * 2 ** retryCount, 20_000) * (0.75 + Math.random() / 2);

export function createHatFrameLoader(signal: AbortSignal): HatFrameLoader {
  const inTurn = createHatQueue(maxDownloads);

  return (url, maxAttempts = 3) => inTurn(() => loadFrame(url, maxAttempts, signal));
}

/** The part of the frame with the hat in it, or null for a damaged file. */
export async function decodeHatFrame(blob: Blob) {
  const { height, left, top, width } = hatContentBox;

  try {
    return await createImageBitmap(blob, left, top, width, height);
  } catch {
    // Not asked for again: the server would send the same file.
    return null;
  }
}

async function loadFrame(
  url: string,
  maxAttempts: number,
  signal: AbortSignal,
): Promise<HatFrameDownload> {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    if (signal.aborted) return "lost";

    const download = await requestFrame(url, signal);

    if (download !== "lost") return download;
    if (attempt < maxAttempts) await wait(150 * attempt * (1 + Math.random()));
  }

  return "lost";
}

async function requestFrame(url: string, signal: AbortSignal): Promise<HatFrameDownload> {
  // By hand: Chrome 100 and Safari 15.4 have neither AbortSignal.timeout nor AbortSignal.any.
  const controller = new AbortController();
  const stop = () => {
    controller.abort();
  };
  const timer = setTimeout(stop, attemptLimitMs);

  signal.addEventListener("abort", stop);

  try {
    // Low priority: the page's own images and scripts go first.
    const response = await fetch(url, { priority: "low", signal: controller.signal });

    if (response.ok) return await response.blob();

    return isTransient(response.status) ? "lost" : "gone";
  } catch {
    // A dropped or stalled connection. The player reports once how the whole load went.
    return "lost";
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", stop);
  }
}
