"use client";

import { Button, Spinner } from "@heroui/react";
import { orderReturnBounds } from "@repo/contracts/return-labels";
import { CloseCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { CameraAdd } from "@solar-icons/react-perf/category/video/Linear";
import { useId } from "react";
import { FileTrigger } from "react-aria-components";

import { formatNumber } from "@/shared/lib";
import { CdnImage, StatusRegion } from "@/shared/ui";

import type { ReturnPhotos } from "./_return-photos.hook.client";

export type ReturnPhotoPickerProps = {
  isDisabled: boolean;
  photos: ReturnPhotos;
};

/** Up to three photos with their previews. The three places keep their size, so nothing moves while a photo is prepared. */
export function ReturnPhotoPicker({
  isDisabled,
  photos: { add, error, photos, remove },
}: ReturnPhotoPickerProps) {
  const labelId = useId();

  return (
    <div aria-labelledby={labelId} className="grid gap-2" role="group">
      <span className="type-label" id={labelId}>
        عکس{" "}
        <span className="text-muted font-normal">
          (اختیاری، تا {formatNumber(orderReturnBounds.photos)} عکس)
        </span>
      </span>
      <ul className="grid max-w-md grid-cols-3 gap-3">
        {photos.map(({ id, ready }, index) => (
          <li
            aria-busy={ready === null}
            className="bg-surface rounded-control relative grid aspect-square place-items-center overflow-hidden"
            key={id}
          >
            {ready ? (
              <CdnImage
                alt={`عکس ${formatNumber(index + 1)}`}
                className="object-cover"
                fill
                sizes="9rem"
                src={ready.previewUrl}
              />
            ) : (
              <Spinner aria-label="در حال آماده‌سازی عکس" size="sm" />
            )}
            <Button
              aria-label={`حذف عکس ${formatNumber(index + 1)}`}
              className="bg-surface/90 text-foreground size-control absolute end-0 top-0 z-10"
              isDisabled={isDisabled}
              isIconOnly
              onPress={() => remove(id)}
              type="button"
              variant="ghost"
            >
              <CloseCircle className="size-5" />
            </Button>
          </li>
        ))}
        {photos.length < orderReturnBounds.photos ? (
          <li className="aspect-square">
            <FileTrigger
              acceptedFileTypes={["image/*"]}
              allowsMultiple
              onSelect={(files) => add([...(files ?? [])])}
            >
              <Button
                className="bg-surface text-foreground rounded-control data-[hovered=true]:bg-surface-tertiary h-full w-full flex-col gap-1 font-normal"
                isDisabled={isDisabled}
                type="button"
                variant="secondary"
              >
                <CameraAdd aria-hidden="true" className="text-accent size-6" />
                <span className="type-caption">افزودن عکس</span>
              </Button>
            </FileTrigger>
          </li>
        ) : null}
      </ul>
      <StatusRegion message={error ? { text: error, tone: "danger" } : null} />
    </div>
  );
}
