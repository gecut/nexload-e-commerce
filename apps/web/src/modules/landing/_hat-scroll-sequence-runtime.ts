import { assetUrl } from "@/shared/config/static-assets";

export const FRAME_COUNT = 108;
export const LAST_FRAME = FRAME_COUNT - 1;

const VIEWPORT_START = 0.75;
const VIEWPORT_END = 0.25;

const MAX_DEVICE_PIXEL_RATIO = 2;

const PRELOAD_FORWARD = 4;
const PRELOAD_BACKWARD = 2;

const MAX_CACHED_FRAMES = 32;
const MAX_PENDING_FRAMES = 6;

const frameSource = (index: number) =>
  assetUrl(`/kolahatbox/quality-frames/frame-${String(index).padStart(3, "0")}.webp`);

const globalBlobCache = new Map<number, Blob>();
let preloadTask: Promise<void> | null = null;
export type PreloadProgressCallback = (loaded: number, total: number) => void;
const progressListeners = new Set<PreloadProgressCallback>();

export function preloadAllFrames(
  onProgress?: PreloadProgressCallback,
): Promise<void> {
  if (onProgress) {
    progressListeners.add(onProgress);
    onProgress(globalBlobCache.size, FRAME_COUNT);
  }

  if (globalBlobCache.size === FRAME_COUNT) {
    onProgress?.(FRAME_COUNT, FRAME_COUNT);

    return Promise.resolve();
  }

  if (preloadTask) {
    return preloadTask;
  }

  preloadTask = (async () => {
    const concurrency = 6;
    let completedCount = globalBlobCache.size;

    const notify = () => {
      for (const listener of progressListeners) {
        listener(completedCount, FRAME_COUNT);
      }
    };

    notify();

    const queue: number[] = [];

    for (let i = 0; i < FRAME_COUNT; i++) {
      if (!globalBlobCache.has(i)) {
        queue.push(i);
      }
    }

    let cursor = 0;

    async function processNext(): Promise<void> {
      while (cursor < queue.length) {
        const index = queue[cursor++];

        if (index === undefined) break;

        if (globalBlobCache.has(index)) {
          completedCount++;
          notify();
          continue;
        }

        const url = frameSource(index);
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
          globalBlobCache.set(index, blob);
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

type PendingFrame = {
  controller: AbortController;
  promise: Promise<ImageBitmap | null>;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const clampFrame = (index: number) => clamp(index, 0, LAST_FRAME);

export function createHatScrollSequence(
  canvas: HTMLCanvasElement,
  reducedMotion: boolean,
) {
  const context = canvas.getContext("2d");

  if (!context) return;

  let stopped = false;
  let isActive = true;

  let currentFrame = reducedMotion ? Math.floor(LAST_FRAME / 2) : 0;

  let previousFrame = currentFrame;

  let updateRaf: number | null = null;
  let drawRaf: number | null = null;

  let cssWidth = 0;
  let cssHeight = 0;

  let pixelWidth = 0;
  let pixelHeight = 0;

  const frames = new Map<number, ImageBitmap>();
  const pendingFrames = new Map<number, PendingFrame>();

  function resizeCanvas(width: number, height: number) {
    cssWidth = Math.max(1, width);
    cssHeight = Math.max(1, height);

    const pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      MAX_DEVICE_PIXEL_RATIO,
    );

    const nextWidth = Math.max(1, Math.round(cssWidth * pixelRatio));

    const nextHeight = Math.max(1, Math.round(cssHeight * pixelRatio));

    if (pixelWidth === nextWidth && pixelHeight === nextHeight) {
      return;
    }

    pixelWidth = nextWidth;
    pixelHeight = nextHeight;

    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  function draw(bitmap: ImageBitmap) {
    if (
      stopped ||
      pixelWidth === 0 ||
      pixelHeight === 0 ||
      bitmap.width === 0 ||
      bitmap.height === 0
    ) {
      return;
    }

    const scale = Math.min(
      pixelWidth / bitmap.width,
      pixelHeight / bitmap.height,
    );

    const targetWidth = bitmap.width * scale;
    const targetHeight = bitmap.height * scale;

    const x = (pixelWidth - targetWidth) / 2;
    const y = (pixelHeight - targetHeight) / 2;

    context?.clearRect(0, 0, pixelWidth, pixelHeight);

    context?.drawImage(bitmap, x, y, targetWidth, targetHeight);
  }

  function getBestAvailableFrame() {
    const exact = frames.get(currentFrame);

    if (exact) {
      return exact;
    }

    let closestBitmap: ImageBitmap | undefined;
    let closestDistance = Number.POSITIVE_INFINITY;

    for (const [index, bitmap] of frames) {
      const distance = Math.abs(index - currentFrame);

      if (distance >= closestDistance) {
        continue;
      }

      closestDistance = distance;
      closestBitmap = bitmap;
    }

    return closestBitmap;
  }

  function drawCurrentFrame() {
    const bitmap = getBestAvailableFrame();

    if (bitmap) {
      draw(bitmap);
    }
  }

  function scheduleDraw() {
    if (stopped || drawRaf !== null) {
      return;
    }

    drawRaf = window.requestAnimationFrame(() => {
      drawRaf = null;
      drawCurrentFrame();
    });
  }

  function trimFrameCache() {
    if (frames.size <= MAX_CACHED_FRAMES) {
      return;
    }

    const removableFrames = [...frames.keys()].sort(
      (a, b) => Math.abs(b - currentFrame) - Math.abs(a - currentFrame),
    );

    while (frames.size > MAX_CACHED_FRAMES && removableFrames.length > 0) {
      const index = removableFrames.shift();

      if (index === undefined) {
        break;
      }

      const bitmap = frames.get(index);

      if (!bitmap) {
        continue;
      }

      bitmap.close();
      frames.delete(index);
    }
  }

  function prunePendingFrames() {
    if (pendingFrames.size <= MAX_PENDING_FRAMES) {
      return;
    }

    const removableFrames = [...pendingFrames.keys()]
      .filter((index) => index !== currentFrame)
      .sort((a, b) => Math.abs(b - currentFrame) - Math.abs(a - currentFrame));

    while (
      pendingFrames.size > MAX_PENDING_FRAMES &&
      removableFrames.length > 0
    ) {
      const index = removableFrames.shift();

      if (index === undefined) {
        break;
      }

      const pending = pendingFrames.get(index);

      if (!pending) {
        continue;
      }

      pending.controller.abort();
      pendingFrames.delete(index);
    }
  }

  function loadFrame(index: number) {
    const normalized = clampFrame(index);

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
        let blob = globalBlobCache.get(normalized);

        if (!blob) {
          const response = await fetch(frameSource(normalized), {
            signal: controller.signal,
          });

          if (!response.ok) {
            return null;
          }

          blob = await response.blob();
          globalBlobCache.set(normalized, blob);
        }

        if (isAborted()) {
          return null;
        }

        const bitmap = await createImageBitmap(blob);

        if (stopped || isAborted()) {
          bitmap.close();

          return null;
        }

        frames.set(normalized, bitmap);

        trimFrameCache();

        if (normalized === currentFrame) {
          scheduleDraw();
        }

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

    const task: PendingFrame = {
      controller,
      promise,
    };

    pendingFrames.set(normalized, task);

    return promise;
  }

  function preloadFrames() {
    const direction =
      currentFrame === previousFrame
        ? 1
        : currentFrame > previousFrame
          ? 1
          : -1;

    const targets = new Set<number>();

    targets.add(currentFrame);

    for (let offset = 1; offset <= PRELOAD_FORWARD; offset += 1) {
      targets.add(clampFrame(currentFrame + offset * direction));
    }

    for (let offset = 1; offset <= PRELOAD_BACKWARD; offset += 1) {
      targets.add(clampFrame(currentFrame - offset * direction));
    }

    for (const frame of targets) {
      void loadFrame(frame);
    }

    prunePendingFrames();
  }

  function setCurrentFrame(nextFrame: number) {
    const normalized = clampFrame(nextFrame);

    if (normalized === currentFrame) {
      return;
    }

    previousFrame = currentFrame;
    currentFrame = normalized;

    trimFrameCache();
    preloadFrames();
  }

  function calculateProgress(rect: DOMRect) {
    /*
     * Scroll ↓
     *
     * 0% ─────────────────
     * 25% ───── END ──────  frame 107
     *
     *
     * 75% ───── START ────  frame 0
     * 100% ────────────────
     *
     * The animation therefore only runs while the
     * canvas center travels through the middle 50%
     * of the viewport.
     */

    const viewportHeight =
      document.documentElement.clientHeight || window.innerHeight;

    const elementCenter = rect.top + rect.height / 2;

    const startPosition = viewportHeight * VIEWPORT_START;

    const endPosition = viewportHeight * VIEWPORT_END;

    return clamp(
      (startPosition - elementCenter) / (startPosition - endPosition),
      0,
      1,
    );
  }

  function update() {
    updateRaf = null;

    if (stopped || reducedMotion || !isActive) {
      return;
    }

    /*
     * تنها layout read اصلی در scroll cycle.
     * draw() دیگر getBoundingClientRect ندارد.
     */
    const rect = canvas.getBoundingClientRect();

    const progress = calculateProgress(rect);

    const nextFrame = Math.round(progress * LAST_FRAME);

    setCurrentFrame(nextFrame);

    /*
     * اگر فریم دقیق آماده نیست،
     * نزدیک‌ترین فریم موجود نمایش داده می‌شود.
     */
    drawCurrentFrame();
  }

  function scheduleUpdate() {
    if (stopped || reducedMotion || !isActive || updateRaf !== null) {
      return;
    }

    updateRaf = window.requestAnimationFrame(update);
  }

  /*
   * Initial canvas measurement.
   *
   * بعد از این مرحله ResizeObserver مسئول
   * اندازه CSS canvas است.
   */
  const initialRect = canvas.getBoundingClientRect();

  resizeCanvas(initialRect.width, initialRect.height);

  const resizeObserver = new ResizeObserver(([entry]) => {
    if (!entry) {
      return;
    }

    resizeCanvas(entry.contentRect.width, entry.contentRect.height);

    scheduleDraw();
    scheduleUpdate();
  });

  resizeObserver.observe(canvas);

  /*
   * وقتی sequence حتی نزدیک viewport نیست،
   * هیچ محاسبه scroll انجام نمی‌شود.
   *
   * rootMargin باعث می‌شود preload کمی قبل از
   * ورود واقعی canvas شروع شود.
   */
  const intersectionObserver = reducedMotion
    ? null
    : new IntersectionObserver(
        ([entry]) => {
          if (!entry) {
            return;
          }

          isActive = entry.isIntersecting;

          if (isActive) {
            preloadFrames();
            scheduleUpdate();
          }
        },
        {
          root: null,
          rootMargin: "50% 0px",
          threshold: 0,
        },
      );

  intersectionObserver?.observe(canvas);

  let lastWindowWidth = typeof window !== "undefined" ? window.innerWidth : 0;
  let lastDpr = typeof window !== "undefined" ? (window.devicePixelRatio || 1) : 1;

  function handleResize() {
    /*
     * برای تغییر devicePixelRatio، orientation و width اندازه بافر کانواس به روز می‌شود.
     * در مرورگرهای موبایل، با اسکرول کاربر تنها ارتفاع پنجره بر اثر نوار آدرس تغییر می‌کند؛
     * برای جلوگیری از لگ شدید در حین اسکرول، بافر گرافیکی کانواس را تنها در صورت تغییر عرض یا dpr بازسازی می‌کنیم.
     */
    const currentWidth = window.innerWidth;
    const currentDpr = window.devicePixelRatio || 1;

    if (currentWidth !== lastWindowWidth || currentDpr !== lastDpr) {
      lastWindowWidth = currentWidth;
      lastDpr = currentDpr;
      resizeCanvas(cssWidth, cssHeight);
      scheduleDraw();
    }

    scheduleUpdate();
  }

  function handleScroll() {
    scheduleUpdate();
  }

  window.addEventListener("resize", handleResize, { passive: true });

  if (!reducedMotion) {
    window.addEventListener("scroll", handleScroll, { passive: true });
  }

  /*
   * Initial frame.
   */
  preloadFrames();

  if (reducedMotion) {
    scheduleDraw();
  } else {
    scheduleUpdate();
  }

  return () => {
    stopped = true;

    if (updateRaf !== null) {
      window.cancelAnimationFrame(updateRaf);
    }

    if (drawRaf !== null) {
      window.cancelAnimationFrame(drawRaf);
    }

    resizeObserver.disconnect();
    intersectionObserver?.disconnect();

    window.removeEventListener("resize", handleResize);

    window.removeEventListener("scroll", handleScroll);

    for (const pending of pendingFrames.values()) {
      pending.controller.abort();
    }

    pendingFrames.clear();

    for (const bitmap of frames.values()) {
      bitmap.close();
    }

    frames.clear();
  };
}
