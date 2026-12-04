"use client";

import { useReducedMotion } from "@reactuses/core/useReducedMotion";
import Autoplay from "embla-carousel-autoplay";
import useEmblaCarousel from "embla-carousel-react";
import { type ReactNode, useEffect, useMemo, useState } from "react";

import { formatNumber } from "@/shared/lib/format";
import { ProgressiveBlur } from "@/shared/ui/progressive-blur";

// The slides arrive as server-rendered `<li>` elements, so every card is in the HTML before the carousel hydrates.
export type BleedCarouselProps = {
  ariaLabel: string;
  autoplayDelay?: number;
  children: ReactNode;
  counterClassName?: string;
  loop?: boolean;
  showCounter?: boolean;
  stopOnInteraction?: boolean;
};

export function BleedCarousel({
  ariaLabel,
  autoplayDelay = 4000,
  children,
  counterClassName,
  loop = true,
  showCounter = false,
  stopOnInteraction = false,
}: BleedCarouselProps) {
  const prefersReducedMotion = useReducedMotion(false);

  const autoplayPlugin = useMemo(() => {
    if (prefersReducedMotion) return null;

    return Autoplay({
      delay: autoplayDelay,
      stopOnFocusIn: true,
      stopOnInteraction,
      stopOnMouseEnter: true,
    });
  }, [autoplayDelay, prefersReducedMotion, stopOnInteraction]);

  const plugins = useMemo(
    () => (autoplayPlugin ? [autoplayPlugin] : []),
    [autoplayPlugin],
  );

  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      align: "center",
      containScroll: false,
      direction: "rtl",
      dragFree: false,
      duration: 30,
      loop,
    },
    plugins,
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [snapCount, setSnapCount] = useState(0);

  useEffect(() => {
    if (!emblaApi || !showCounter) return;

    const onSelect = () => {
      setSelectedIndex(emblaApi.selectedScrollSnap());
      setSnapCount(emblaApi.scrollSnapList().length);
    };

    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);

    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi, showCounter]);

  return (
    <div className="relative w-full overflow-hidden">
      {/* Side Progressive Blur Fades */}
      <ProgressiveBlur
        className="max-w-16 sm:max-w-24 md:max-w-36"
        position="sides"
        width="8%"
      />

      <div
        ref={emblaRef}
        aria-label={ariaLabel}
        className="w-full cursor-grab select-none overflow-hidden active:cursor-grabbing"
      >
        <ul className="flex">{children}</ul>
      </div>

      {showCounter && snapCount > 1 && (
        <div className="site-container mt-6 flex justify-center">
          <div
            aria-label={`اسلاید ${selectedIndex + 1} از ${snapCount}`}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-mono tracking-widest ${counterClassName ?? "bg-foreground/5 text-foreground/60"}`}
          >
            <span className="font-bold">
              {formatNumber(selectedIndex + 1)}
            </span>
            <span className="opacity-40">/</span>
            <span>{formatNumber(snapCount)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
