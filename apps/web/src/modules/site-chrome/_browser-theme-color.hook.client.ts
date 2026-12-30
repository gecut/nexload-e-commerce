"use client";

import { useEffect, useState } from "react";

/** The page white: the bar colour whenever the white header holds the top of the screen. */
export const PAGE_THEME_COLOR = "#ffffff";

const BANNER_SELECTOR = "[data-top-banner]";
const HERO_SELECTOR = "[data-landing-hero]";

function themeColorMeta(): HTMLMetaElement {
  const existing = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

  if (existing) return existing;

  const meta = document.createElement("meta");
  meta.name = "theme-color";
  document.head.append(meta);

  return meta;
}

/** Whether the top banner covers the top edge of the screen; it may stream in after the header. */
function useBannerAtTop(pathname: string | null): boolean {
  const [bannerAtTop, setBannerAtTop] = useState(false);

  useEffect(() => {
    let intersection: IntersectionObserver | null = null;

    const watch = (banner: Element) => {
      // The root shrinks to the top line of the screen: the banner intersects only while it covers it.
      intersection = new IntersectionObserver(
        ([entry]) => setBannerAtTop(entry?.isIntersecting ?? false),
        { rootMargin: "0px 0px -99% 0px" },
      );
      intersection.observe(banner);
    };

    const found = document.querySelector(BANNER_SELECTOR);
    const mutation = new MutationObserver(() => {
      const banner = document.querySelector(BANNER_SELECTOR);

      if (!banner) return;
      mutation.disconnect();
      watch(banner);
    });

    if (found) watch(found);
    else mutation.observe(document.body, { childList: true, subtree: true });

    return () => {
      mutation.disconnect();
      intersection?.disconnect();
    };
  }, [pathname]);

  return bannerAtTop;
}

/**
 * Keeps the browser bar (Safari's tinted toolbar and status bar) the colour of what holds the top
 * of the screen: the navy top banner while it shows, the blue home hero while the header floats
 * over it, and the page white everywhere else. A static theme colour paints a navy bar above the
 * white header of every inner page. The colour is read from the element itself, so it always
 * matches the rendered fill.
 */
export function useBrowserThemeColor(onHero: boolean, pathname: string | null) {
  const bannerAtTop = useBannerAtTop(pathname);

  useEffect(() => {
    // The banner may have left the page since it was last seen (the checkout flow hides it).
    const banner = bannerAtTop ? document.querySelector(BANNER_SELECTOR) : null;
    const source = banner
      ? banner
      : onHero
        ? document.querySelector(HERO_SELECTOR)
        : null;
    const color = source ? getComputedStyle(source).backgroundColor : PAGE_THEME_COLOR;

    themeColorMeta().content = color;
  }, [bannerAtTop, onHero, pathname]);
}
