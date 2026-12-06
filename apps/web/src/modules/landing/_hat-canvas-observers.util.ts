export type HatCanvasObserverOptions = {
  canvas: HTMLCanvasElement;
  /** Called on window resize with true when the width or pixel ratio changed, and on scroll with false. */
  onViewportChange: (dimensionsChanged: boolean) => void;
  onIntersect: (isIntersecting: boolean) => void;
  onResize: (width: number, height: number) => void;
  reducedMotion: boolean;
};

/** Starts the canvas observers and window listeners; returns the disposer. */
export function observeHatCanvas({
  canvas,
  onIntersect,
  onResize,
  onViewportChange,
  reducedMotion,
}: HatCanvasObserverOptions) {
  const resizeObserver = new ResizeObserver(([entry]) => {
    if (!entry) {
      return;
    }

    onResize(entry.contentRect.width, entry.contentRect.height);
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

          onIntersect(entry.isIntersecting);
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
    const dimensionsChanged =
      currentWidth !== lastWindowWidth || currentDpr !== lastDpr;

    if (dimensionsChanged) {
      lastWindowWidth = currentWidth;
      lastDpr = currentDpr;
    }

    onViewportChange(dimensionsChanged);
  }

  function handleScroll() {
    onViewportChange(false);
  }

  window.addEventListener("resize", handleResize, { passive: true });

  if (!reducedMotion) {
    window.addEventListener("scroll", handleScroll, { passive: true });
  }

  return () => {
    resizeObserver.disconnect();
    intersectionObserver?.disconnect();

    window.removeEventListener("resize", handleResize);

    window.removeEventListener("scroll", handleScroll);
  };
}
