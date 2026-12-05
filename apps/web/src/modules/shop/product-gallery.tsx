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
import { useCallback, useEffect, useState } from "react";

import { formatNumber } from "@/shared/lib/format";
import { CdnImage } from "@/shared/ui/cdn-image";
import { ModalCloseTrigger } from "@/shared/ui/dialog-close-trigger";

import type { AwaitedProduct } from "./types";

import { galleryImageLabel } from "./_gallery-label";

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
      <div className="bg-surface text-muted grid aspect-square place-items-center rounded-surface border border-border/80 text-center">
        <div>
          <div className="bg-surface-secondary mx-auto grid size-16 place-items-center rounded-card shadow-surface">
            <BagIcon className="size-8 opacity-40" />
          </div>
          <p className="mt-4 type-body font-semibold">تصویری برای این محصول ثبت نشده است.</p>
        </div>
      </div>
    );
  }

  const currentImage = gallery[selected] ?? gallery[0];

  return (
    <section aria-label="گالری تصاویر محصول" className="relative flex flex-col gap-3.5">
      <p aria-live="polite" className="sr-only">
        تصویر {formatNumber(selected + 1)} از{" "}
        {formatNumber(gallery.length)}
      </p>

      {/* Main Showcase Stage - Managed box without outer padding */}
      <div className="bg-surface group relative aspect-square w-full overflow-hidden rounded-surface border border-border/80 shadow-surface transition-colors hover:border-border">
        <div ref={viewportRef} className="size-full overflow-hidden">
          <div className="flex size-full touch-pan-y">
            {gallery.map((image, index) => (
              <div
                key={String(image.id)}
                aria-label={galleryImageLabel(index, gallery.length)}
                aria-roledescription="اسلاید"
                role="group"
                className="relative size-full min-w-0 flex-[0_0_100%] cursor-zoom-in overflow-hidden"
                onClick={() => setIsZoomOpen(true)}
              >
                <CdnImage
                  alt={image.alt || `${title ?? "محصول"} - تصویر ${index + 1}`}
                  className="size-full object-contain transition-transform duration-slow motion-safe:group-hover:scale-105"
                  fallbackType="product"
                  fill
                  media={image}
                  preload={index === 0}
                  sizes="(min-width: 1280px) 560px, (min-width: 1024px) 46vw, 100vw"
                  variant="large"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Top Badges / Indicators */}
        <div className="pointer-events-none absolute inset-x-4 top-4 flex items-center justify-between">
          {gallery.length > 1 ? (
            <span className="bg-surface/90 text-foreground border-border/60 pointer-events-auto rounded-full border px-3 py-1 type-label shadow-surface backdrop-blur-md">
              {formatNumber(selected + 1)} /{" "}
              {formatNumber(gallery.length)}
            </span>
          ) : <span />}

          <Button
            aria-label="بزرگ‌نمایی تصویر"
            className="bg-surface/90 text-foreground border-border/60 pointer-events-auto size-control-sm min-w-control-sm rounded-full border shadow-surface backdrop-blur-md"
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
              className="bg-surface/90 border-border/60 pointer-events-auto size-control-sm min-w-control-sm rounded-full border shadow-surface backdrop-blur-md transition-transform motion-safe:hover:scale-105 active:scale-95"
              isIconOnly
              onPress={() => api?.scrollNext()}
              variant="secondary"
            >
              <ChevronLeftIcon className="size-5" />
            </Button>
            <Button
              aria-label="تصویر قبل"
              className="bg-surface/90 border-border/60 pointer-events-auto size-control-sm min-w-control-sm rounded-full border shadow-surface backdrop-blur-md transition-transform motion-safe:hover:scale-105 active:scale-95"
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
              <Button
                key={String(image.id)}
                aria-current={isSelected ? "true" : undefined}
                aria-label={galleryImageLabel(index, gallery.length)}
                className={`bg-surface relative size-16 min-w-16 sm:size-20 sm:min-w-20 shrink-0 cursor-pointer overflow-hidden rounded-control border-2 p-0 transition ${
                  isSelected
                    ? "border-accent ring-accent/20 shadow-surface ring-2"
                    : "border-border/60 hover:border-border opacity-70 hover:opacity-100"
                }`}
                onPress={() => api?.scrollTo(index)}
                type="button"
                isIconOnly
                variant="ghost"
              >
                <CdnImage
                  alt={image.alt || `پیش‌نمایش تصویر ${index + 1}`}
                  allowRetry={false}
                  className="size-full object-cover"
                  fallbackType="product"
                  fill
                  media={image}
                  sizes="80px"
                  variant="thumbnail"
                />
              </Button>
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
          <Modal.Dialog className="bg-background/95 max-w-4xl p-0 overflow-hidden border border-border/80 shadow-overlay">
            <ModalCloseTrigger />
            <Modal.Header className="px-6 pt-5 pb-3 border-b border-border/60">
              <Modal.Heading className="type-body font-semibold">
                {title ? `بررسی جزئیات: ${title}` : "نمایش با کیفیت بالا"}
              </Modal.Heading>
            </Modal.Header>
            <Modal.Body className="p-4 sm:p-6">
              <div className="relative aspect-4/3 sm:aspect-16/10 w-full overflow-hidden rounded-card bg-surface">
                {currentImage ? (
                  <CdnImage
                    alt={currentImage.alt || title || "تصویر محصول"}
                    className="size-full object-contain"
                    fallbackType="product"
                    fill
                    media={currentImage}
                    sizes="90vw"
                    variant="large"
                  />
                ) : null}
              </div>

              {gallery.length > 1 ? (
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex gap-2 overflow-x-auto py-1">
                    {gallery.map((img, i) => (
                      <Button
                        key={String(img.id)}
                        aria-current={selected === i ? "true" : undefined}
                        className={`relative size-12 min-w-12 shrink-0 overflow-hidden rounded-control border-2 p-0 transition ${
                          selected === i ? "border-accent ring-2 ring-accent/30" : "border-border/60 opacity-60"
                        }`}
                        onPress={() => {
                          setSelected(i);
                          api?.scrollTo(i);
                        }}
                        type="button"
                        aria-label={galleryImageLabel(i, gallery.length)}
                        isIconOnly
                        variant="ghost"
                      >
                        <CdnImage
                          alt=""
                          allowRetry={false}
                          className="size-full object-cover"
                          fallbackType="product"
                          fill
                          media={img}
                          sizes="48px"
                          variant="thumbnail"
                        />
                      </Button>
                    ))}
                  </div>
                  <span className="text-muted type-label">
                    {formatNumber(selected + 1)} از {formatNumber(gallery.length)}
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
