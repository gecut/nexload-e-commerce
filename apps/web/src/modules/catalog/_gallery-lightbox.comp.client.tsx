"use client";

import { Button, Modal } from "@heroui/react";

import { formatNumber } from "@/shared/lib";
import { CdnImage, ModalCloseTrigger } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";

import { galleryImageLabel } from "./_gallery-label.util";

type Gallery = AwaitedProduct["gallery"];

export type ProductGalleryLightboxProps = {
  gallery: Gallery;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSelect: (index: number) => void;
  selected: number;
  title?: string;
};

export function ProductGalleryLightbox({
  gallery,
  isOpen,
  onOpenChange,
  onSelect,
  selected,
  title,
}: ProductGalleryLightboxProps) {
  const currentImage = gallery[selected] ?? gallery[0];

  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={onOpenChange} variant="blur">
      <Modal.Container placement="center" size="cover">
        {/* flat-exception: floating layer. The dialog floats over the page with shadow-overlay and no edge line. */}
        <Modal.Dialog className="bg-background/95 shadow-overlay max-w-4xl overflow-hidden p-0">
          <ModalCloseTrigger />
          <Modal.Header className="px-6 pt-5 pb-3">
            <Modal.Heading className="type-body font-semibold">
              {title ? `بررسی جزئیات: ${title}` : "نمایش با کیفیت بالا"}
            </Modal.Heading>
          </Modal.Header>
          <Modal.Body className="p-4 sm:p-6">
            <div className="rounded-card bg-surface-secondary relative aspect-4/3 w-full overflow-hidden sm:aspect-16/10">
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
                      // Selection reads from opacity, not an edge line: the current image is at full opacity.
                      className={`bg-surface-secondary rounded-card duration-fast ease-standard relative size-12 min-w-12 shrink-0 overflow-hidden p-0 transition-opacity ${
                        selected === i
                          ? "opacity-100"
                          : "opacity-45 pointer-fine:hover:opacity-100"
                      }`}
                      onPress={() => onSelect(i)}
                      type="button"
                      aria-label={galleryImageLabel(i, gallery.length)}
                      isIconOnly
                      variant="ghost"
                    >
                      <CdnImage
                        alt=""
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
  );
}
