"use client";

import { Button } from "@heroui/react";
import Fade from "embla-carousel-fade";
import useEmblaCarousel from "embla-carousel-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

import { BagIcon, ChevronLeftIcon, ChevronRightIcon } from "@/shared/ui/icons";

import type { AwaitedProduct } from "./types";

type Gallery = AwaitedProduct["gallery"];

export function ProductGallery({ gallery }: { gallery: Gallery }) {
  const [viewportRef, api] = useEmblaCarousel(
    {
      direction: "rtl",
      loop: gallery.length > 1,
    },
    [Fade()],
  );
  const [selected, setSelected] = useState(0);
  const [failedImages, setFailedImages] = useState<Set<string>>(
    () => new Set(),
  );
  const sync = useCallback(
    () => setSelected(api?.selectedScrollSnap() ?? 0),
    [api],
  );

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
      <div className="bg-surface-secondary text-muted grid aspect-square place-items-center rounded-2xl border text-center">
        <div>
          <BagIcon className="mx-auto size-12" />
          <p className="mt-3 text-sm font-bold">تصویری ثبت نشده است.</p>
        </div>
      </div>
    );
  }

  return (
    <section aria-label="گالری محصول">
      <p aria-live="polite" className="sr-only">
        تصویر {(selected + 1).toLocaleString("fa-IR")} از{" "}
        {gallery.length.toLocaleString("fa-IR")}
      </p>
      <div className="bg-surface-secondary relative overflow-hidden rounded-2xl border">
        <div ref={viewportRef} className="overflow-hidden">
          <div className="flex touch-pan-y">
            {gallery.map((image, index) => (
              <div
                key={String(image.id)}
                className="relative aspect-square min-w-0 flex-[0_0_100%]"
              >
                {failedImages.has(String(image.id)) ? (
                  <div className="text-muted grid h-full place-items-center p-6 text-center text-sm">
                    تصویر محصول در دسترس نیست.
                  </div>
                ) : (
                  <Image
                    alt={image.alt}
                    className="object-contain"
                    fill
                    onError={() =>
                      setFailedImages((current) => {
                        const next = new Set(current);
                        next.add(String(image.id));
                        return next;
                      })
                    }
                    priority={index === 0}
                    sizes="(min-width: 1280px) 616px, (min-width: 1024px) 46vw, 100vw"
                    src={image.url}
                    unoptimized
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {gallery.length > 1 ? (
          <>
            <span className="bg-background/90 absolute start-4 top-4 rounded-full px-3 py-1.5 text-xs font-black shadow-sm">
              {(selected + 1).toLocaleString("fa-IR")} /{" "}
              {gallery.length.toLocaleString("fa-IR")}
            </span>
            <Button
              aria-label="تصویر قبل"
              className="bg-surface absolute end-3 top-1/2 size-11 min-w-11 -translate-y-1/2"
              isIconOnly
              onPress={() => api?.scrollPrev()}
              variant="secondary"
            >
              <ChevronRightIcon className="size-5" />
            </Button>
            <Button
              aria-label="تصویر بعد"
              className="bg-surface absolute start-3 top-1/2 size-11 min-w-11 -translate-y-1/2"
              isIconOnly
              onPress={() => api?.scrollNext()}
              variant="secondary"
            >
              <ChevronLeftIcon className="size-5" />
            </Button>
          </>
        ) : null}
      </div>

      {gallery.length > 1 ? (
        <div className="hide-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
          {gallery.map((image, index) => (
            <Button
              key={String(image.id)}
              aria-label={`نمایش تصویر ${(index + 1).toLocaleString("fa-IR")}`}
              aria-pressed={selected === index}
              className="rounded-field bg-surface-secondary aria-pressed:border-accent relative size-16 min-w-16 shrink-0 overflow-hidden border-2 border-transparent p-0 transition-[border-color,opacity] not-aria-pressed:opacity-60 sm:size-20"
              onPress={() => api?.scrollTo(index)}
              type="button"
            >
              {failedImages.has(String(image.id)) ? (
                <BagIcon className="text-muted size-5" />
              ) : (
                <Image
                  alt={image.alt}
                  className="object-contain"
                  fill
                  onError={() =>
                    setFailedImages((current) => {
                      const next = new Set(current);
                      next.add(String(image.id));
                      return next;
                    })
                  }
                  sizes="(min-width: 640px) 80px, 64px"
                  src={image.url}
                  unoptimized
                />
              )}
            </Button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
