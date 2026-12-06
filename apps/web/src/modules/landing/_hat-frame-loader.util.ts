import { hatFrameBlobCache, hatFrameSource } from "./_hat-frame-preload.util";

export type HatPendingFrame = {
  controller: AbortController;
  promise: Promise<ImageBitmap | null>;
};

export type HatFrameLoaderDeps = {
  frames: Map<number, ImageBitmap>;
  isStopped: () => boolean;
  onFrameStored: (index: number) => void;
  pendingFrames: Map<number, HatPendingFrame>;
};

export function loadHatFrame(
  normalized: number,
  { frames, isStopped, onFrameStored, pendingFrames }: HatFrameLoaderDeps,
) {
  const cached = frames.get(normalized);

  if (cached) {
    return Promise.resolve(cached);
  }

  const existing = pendingFrames.get(normalized);

  if (existing) {
    return existing.promise;
  }

  const controller = new AbortController();
  // Read through a function: the signal can abort while a fetch is awaited.
  const isAborted = () => controller.signal.aborted;

  const promise = (async (): Promise<ImageBitmap | null> => {
    try {
      let blob = hatFrameBlobCache.get(normalized);

      if (!blob) {
        const response = await fetch(hatFrameSource(normalized), {
          signal: controller.signal,
        });

        if (!response.ok) {
          return null;
        }

        blob = await response.blob();
        hatFrameBlobCache.set(normalized, blob);
      }

      if (isAborted()) {
        return null;
      }

      const bitmap = await createImageBitmap(blob);

      if (isStopped() || isAborted()) {
        bitmap.close();

        return null;
      }

      frames.set(normalized, bitmap);

      onFrameStored(normalized);

      return bitmap;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return null;
      }

      return null;
    } finally {
      if (pendingFrames.get(normalized)?.controller === controller) {
        pendingFrames.delete(normalized);
      }
    }
  })();

  const task: HatPendingFrame = {
    controller,
    promise,
  };

  pendingFrames.set(normalized, task);

  return promise;
}
