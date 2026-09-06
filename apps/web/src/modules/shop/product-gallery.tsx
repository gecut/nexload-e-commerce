"use client";

import Fade from "embla-carousel-fade";
import useEmblaCarousel from "embla-carousel-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

import { BagIcon, ChevronLeftIcon, ChevronRightIcon } from "@/shared/ui/icons";

import type { AwaitedProduct } from "./types";

type Gallery = AwaitedProduct["gallery"];

export function ProductGallery({ gallery }: { gallery: Gallery }) {
  const [viewportRef, api] = useEmblaCarousel({
    direction: "rtl",
    loop: gallery.length > 1,
  }, [Fade()]);
  const [selected, setSelected] = useState(0);
  const sync = useCallback(() => setSelected(api?.selectedScrollSnap() ?? 0), [api]);

  useEffect(() => {
    if (!api) return;
    api.on("select", sync);
    api.on("reInit", sync);
    return () => {
      api.off("select", sync);
      api.off("reInit", sync);
    };
  }, [api, sync]);

  if (gallery.length === 0) {
    return (
      <div className="grid aspect-square place-items-center rounded-3xl bg-overlay text-center text-foreground/60">
        <div><BagIcon className="mx-auto size-12" /><p className="mt-3 text-sm font-bold">تصویری ثبت نشده است.</p></div>
      </div>
    );
  }

  return (
    <section aria-label="گالری محصول">
      <p aria-live="polite" className="sr-only">تصویر {(selected + 1).toLocaleString("fa-IR")} از {gallery.length.toLocaleString("fa-IR")}</p>
      <div className="relative overflow-hidden rounded-3xl bg-surface-secondary shadow-[0_22px_60px_rgb(20_28_105_/_0.1)]">
        <div ref={viewportRef} className="overflow-hidden">
          <div className="flex touch-pan-y">
            {gallery.map((image, index) => (
              <div key={String(image.id)} className="relative aspect-square min-w-0 flex-[0_0_100%]">
                <Image
                  alt={image.alt}
                  className="object-contain p-5 drop-shadow-[0_12px_18px_rgb(20_28_105_/_0.14)] sm:p-8"
                  fill
                  priority={index === 0}
                  sizes="(max-width: 1023px) 100vw, 48vw"
                  src={image.url}
                />
              </div>
            ))}
          </div>
        </div>
        {gallery.length > 1 ? (
          <>
            <span className="absolute start-4 top-4 rounded-full bg-background/90 px-3 py-1.5 text-xs font-black shadow-sm">
              {(selected + 1).toLocaleString("fa-IR")} / {gallery.length.toLocaleString("fa-IR")}
            </span>
            <button aria-label="تصویر قبل" className="absolute end-4 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-xl bg-background/90 shadow-md md:grid" onClick={() => api?.scrollPrev()} type="button">
              <ChevronRightIcon className="size-5" />
            </button>
            <button aria-label="تصویر بعد" className="absolute start-4 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-xl bg-background/90 shadow-md md:grid" onClick={() => api?.scrollNext()} type="button">
              <ChevronLeftIcon className="size-5" />
            </button>
          </>
        ) : null}
      </div>
      {gallery.length > 1 ? (
        <div className="hide-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
          {gallery.map((image, index) => (
            <button
              key={String(image.id)}
              aria-label={`نمایش تصویر ${(index + 1).toLocaleString("fa-IR")}`}
              aria-pressed={selected === index}
              className="relative size-20 shrink-0 overflow-hidden rounded-xl border-2 bg-overlay transition-[border-color,opacity] aria-pressed:border-accent not-aria-pressed:opacity-60"
              onClick={() => api?.scrollTo(index)}
              type="button"
            >
              <Image alt="" className="object-contain p-1" fill sizes="80px" src={image.url} />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
