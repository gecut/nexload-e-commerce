"use client";

import { Button, Modal } from "@heroui/react";
import {
  AltArrowLeft as ChevronLeftIcon,
  AltArrowRight as ChevronRightIcon,
} from "@solar-icons/react-perf/category/arrows/Linear";
import { Magnifer as ZoomIcon } from "@solar-icons/react-perf/category/search/Linear";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import Fade from "embla-carousel-fade";
import useEmblaCarousel from "embla-carousel-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

import type { AwaitedProduct } from "./types";

type Gallery = AwaitedProduct["gallery"];

export type ProductGalleryProps = {
  gallery: Gallery;
  title?: string;
};

export function ProductGallery({ gallery, title }: ProductGalleryProps) {
  const [viewportRef, api] = useEmblaCarousel(
    {
      direction: "rtl",
      loop: gallery.length > 1,
    },
    [Fade()],
  );
  const [selected, setSelected] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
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
      <div className="bg-surface text-muted grid aspect-square place-items-center rounded-3xl border border-border/80 text-center">
        <div>
          <div className="bg-surface-secondary mx-auto grid size-16 place-items-center rounded-2xl shadow-xs">
            <BagIcon className="size-8 opacity-40" />
          </div>
          <p className="mt-4 text-sm font-bold">تصویری برای این محصول ثبت نشده است.</p>
        </div>
      </div>
    );
  }

  const currentImage = gallery[selected] ?? gallery[0];

  return (
    <section aria-label="گالری تصاویر محصول" className="relative flex flex-col gap-3.5">
      <p aria-live="polite" className="sr-only">
        تصویر {(selected + 1).toLocaleString("fa-IR")} از{" "}
        {gallery.length.toLocaleString("fa-IR")}
      </p>

      {/* Main Showcase Stage - Managed box without outer padding */}
      <div className="bg-surface group relative aspect-square w-full overflow-hidden rounded-3xl border border-border/80 shadow-xs transition-colors hover:border-border">
        <div ref={viewportRef} className="size-full overflow-hidden">
          <div className="flex size-full touch-pan-y">
            {gallery.map((image, index) => (
              <div
                key={String(image.id)}
                className="relative size-full min-w-0 flex-[0_0_100%] cursor-zoom-in overflow-hidden"
                onClick={() => setIsZoomOpen(true)}
              >
                {failedImages.has(String(image.id)) ? (
                  <div className="text-muted grid h-full place-items-center p-6 text-center text-sm">
                    تصویر در دسترس نیست.
                  </div>
                ) : (
                  <Image
                    alt={image.alt || `${title ?? "محصول"} - تصویر ${index + 1}`}
                    className="size-full object-contain transition-transform duration-500 group-hover:scale-105"
                    fill
                    onError={() =>
                      setFailedImages((current) => {
                        const next = new Set(current);
                        next.add(String(image.id));
                        return next;
                      })
                    }
                    priority={index === 0}
                    sizes="(min-width: 1280px) 560px, (min-width: 1024px) 46vw, 100vw"
                    src={image.url}
                    unoptimized
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Top Badges / Indicators */}
        <div className="pointer-events-none absolute inset-x-4 top-4 flex items-center justify-between">
          {gallery.length > 1 ? (
            <span className="bg-surface/90 text-foreground border-border/60 pointer-events-auto rounded-full border px-3 py-1 text-xs font-bold shadow-xs backdrop-blur-md">
              {(selected + 1).toLocaleString("fa-IR")} /{" "}
              {gallery.length.toLocaleString("fa-IR")}
            </span>
          ) : <span />}

          <Button
            aria-label="بزرگ‌نمایی تصویر"
            className="bg-surface/90 text-foreground border-border/60 pointer-events-auto size-9 min-w-9 rounded-full border shadow-xs backdrop-blur-md"
            isIconOnly
            onPress={() => setIsZoomOpen(true)}
            size="sm"
            variant="secondary"
          >
            <ZoomIcon className="size-4" />
          </Button>
        </div>

        {/* Navigation Arrows */}
        {gallery.length > 1 ? (
          <div className="pointer-events-none absolute inset-y-0 inset-x-3 flex items-center justify-between">
            <Button
              aria-label="تصویر بعد"
              className="bg-surface/90 border-border/60 pointer-events-auto size-10 min-w-10 rounded-full border shadow-sm backdrop-blur-md transition-transform hover:scale-105 active:scale-95"
              isIconOnly
              onPress={() => api?.scrollNext()}
              variant="secondary"
            >
              <ChevronLeftIcon className="size-5" />
            </Button>
            <Button
              aria-label="تصویر قبل"
              className="bg-surface/90 border-border/60 pointer-events-auto size-10 min-w-10 rounded-full border shadow-sm backdrop-blur-md transition-transform hover:scale-105 active:scale-95"
              isIconOnly
              onPress={() => api?.scrollPrev()}
              variant="secondary"
            >
              <ChevronRightIcon className="size-5" />
            </Button>
          </div>
        ) : null}
      </div>

      {/* Thumbnail Track - Managed rounded preview boxes */}
      {gallery.length > 1 ? (
        <div className="hide-scrollbar -mx-1 flex gap-2.5 overflow-x-auto px-1 py-1">
          {gallery.map((image, index) => {
            const isSelected = selected === index;
            return (
              <button
                key={String(image.id)}
                aria-label={`نمایش تصویر ${(index + 1).toLocaleString("fa-IR")}`}
                aria-pressed={isSelected}
                className={`bg-surface relative size-16 min-w-16 sm:size-20 sm:min-w-20 shrink-0 cursor-pointer overflow-hidden rounded-2xl border-2 transition-all ${
                  isSelected
                    ? "border-accent ring-accent/20 shadow-xs ring-2"
                    : "border-border/60 hover:border-border opacity-70 hover:opacity-100"
                }`}
                onClick={() => api?.scrollTo(index)}
                type="button"
              >
                {failedImages.has(String(image.id)) ? (
                  <BagIcon className="text-muted mx-auto size-5 opacity-40" />
                ) : (
                  <Image
                    alt={image.alt || `پیش‌نمایش تصویر ${index + 1}`}
                    className="size-full object-cover"
                    fill
                    onError={() =>
                      setFailedImages((current) => {
                        const next = new Set(current);
                        next.add(String(image.id));
                        return next;
                      })
                    }
                    sizes="80px"
                    src={image.url}
                    unoptimized
                  />
                )}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Lightbox / Zoom Modal */}
      <Modal.Backdrop
        isOpen={isZoomOpen}
        onOpenChange={setIsZoomOpen}
        variant="blur"
      >
        <Modal.Container placement="center" size="cover">
          <Modal.Dialog className="bg-background/95 max-w-4xl p-0 overflow-hidden border border-border/80 shadow-2xl">
            <Modal.CloseTrigger />
            <Modal.Header className="px-6 pt-5 pb-3 border-b border-border/60">
              <Modal.Heading className="text-base font-bold">
                {title ? `بررسی جزئیات: ${title}` : "نمایش با کیفیت بالا"}
              </Modal.Heading>
            </Modal.Header>
            <Modal.Body className="p-4 sm:p-6">
              <div className="relative aspect-4/3 sm:aspect-16/10 w-full overflow-hidden rounded-2xl bg-surface">
                {currentImage ? (
                  <Image
                    alt={currentImage.alt || title || "تصویر محصول"}
                    className="size-full object-contain"
                    fill
                    sizes="90vw"
                    src={currentImage.url}
                    unoptimized
                  />
                ) : null}
              </div>

              {gallery.length > 1 ? (
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex gap-2 overflow-x-auto py-1">
                    {gallery.map((img, i) => (
                      <button
                        key={String(img.id)}
                        aria-pressed={selected === i}
                        className={`relative size-12 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                          selected === i ? "border-accent ring-2 ring-accent/30" : "border-border/60 opacity-60"
                        }`}
                        onClick={() => {
                          setSelected(i);
                          api?.scrollTo(i);
                        }}
                        type="button"
                      >
                        <Image
                          alt=""
                          className="size-full object-cover"
                          fill
                          sizes="48px"
                          src={img.url}
                          unoptimized
                        />
                      </button>
                    ))}
                  </div>
                  <span className="text-muted text-xs font-bold">
                    {(selected + 1).toLocaleString("fa-IR")} از {gallery.length.toLocaleString("fa-IR")}
                  </span>
                </div>
              ) : null}
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </section>
  );
}
