import { assetUrl } from "@/shared/lib";

export const hatFrameCount = 108;
export const hatLastFrameIndex = hatFrameCount - 1;

export const hatFrameSource = (index: number) =>
  assetUrl(`/kolahatbox/quality-frames/frame-${String(index).padStart(3, "0")}.webp`);

export const hatFrameBlobCache = new Map<number, Blob>();
let preloadTask: Promise<void> | null = null;
export type HatPreloadProgressCallback = (loaded: number, total: number) => void;
const progressListeners = new Set<HatPreloadProgressCallback>();

export function preloadHatFrames(
  onProgress?: HatPreloadProgressCallback,
): Promise<void> {
  if (onProgress) {
    progressListeners.add(onProgress);
    onProgress(hatFrameBlobCache.size, hatFrameCount);
  }

  if (hatFrameBlobCache.size === hatFrameCount) {
    onProgress?.(hatFrameCount, hatFrameCount);

    return Promise.resolve();
  }

  if (preloadTask) {
    return preloadTask;
  }

  preloadTask = (async () => {
    const concurrency = 6;
    let completedCount = hatFrameBlobCache.size;

    const notify = () => {
      for (const listener of progressListeners) {
        listener(completedCount, hatFrameCount);
      }
    };

    notify();

    const queue: number[] = [];

    for (let i = 0; i < hatFrameCount; i++) {
      if (!hatFrameBlobCache.has(i)) {
        queue.push(i);
      }
    }

    let cursor = 0;

    async function processNext(): Promise<void> {
      while (cursor < queue.length) {
        const index = queue[cursor++];

        if (index === undefined) break;

        if (hatFrameBlobCache.has(index)) {
          completedCount++;
          notify();
          continue;
        }

        const url = hatFrameSource(index);
        let attempts = 0;
        let blob: Blob | null = null;

        while (attempts < 3) {
          try {
            const response = await fetch(url);

            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            blob = await response.blob();
            break;
          } catch {
            attempts++;
            if (attempts < 3) {
              await new Promise((resolve) => setTimeout(resolve, 150 * attempts));
            }
          }
        }

        if (blob) {
          hatFrameBlobCache.set(index, blob);
        }

        completedCount++;
        notify();
      }
    }

    const workers = Array.from(
      { length: Math.min(concurrency, queue.length) },
      () => processNext(),
    );

    await Promise.all(workers);
    notify();
  })();

  return preloadTask;
}
