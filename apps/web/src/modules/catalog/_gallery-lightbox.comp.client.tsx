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
    <Modal.Backdrop
      isOpen={isOpen}
      onOpenChange={onOpenChange}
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
