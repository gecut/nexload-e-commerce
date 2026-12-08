"use client";

import { Button } from "@heroui/react";
import { Upload as UploadIcon } from "@solar-icons/react-perf/category/arrows-action/Linear";
import { File as FileIcon } from "@solar-icons/react-perf/category/files/Linear";
import { FileTrigger } from "react-aria-components";

import { formatNumber } from "@/shared/lib";
import { CdnImage, Ltr, StatusRegion, TextButton } from "@/shared/ui";

import type { ArtworkSettings } from "./_wizard-flow.util";
import type { ArtworkPick } from "./_wizard-state.util";

import { acceptedArtworkTypes } from "./_wizard-flow.util";

export type CustomOrderArtworkPickerProps = {
  /** Why the placement's file is missing or was refused, or nothing. */
  error: string | undefined;
  onRemove: () => void;
  /** Receives the chosen file; the caller checks it and keeps it or refuses it. */
  onSelect: (file: File) => void;
  pick: ArtworkPick | undefined;
  placementTitle: string;
  settings: ArtworkSettings;
};

const KILOBYTE = 1024;

function fileSizeLabel(bytes: number): string {
  if (bytes < KILOBYTE * KILOBYTE) return `${formatNumber(Math.max(1, Math.round(bytes / KILOBYTE)))} کیلوبایت`;

  return `${formatNumber(Math.round(bytes / (KILOBYTE * KILOBYTE)))} مگابایت`;
}

/**
 * The artwork file of one placement: a pressable well before a file is chosen, then the file with
 * its thumbnail (PNG and JPEG) or a file icon, and the actions to replace or remove it.
 */
export function CustomOrderArtworkPicker({
  error,
  onRemove,
  onSelect,
  pick,
  placementTitle,
  settings,
}: CustomOrderArtworkPickerProps) {
  const accepted = acceptedArtworkTypes(settings.allowedFileExtensions);
  const formats = settings.allowedFileExtensions.map((extension) => extension.toUpperCase()).join("، ");
  const handleSelect = (files: FileList | null) => {
    const file = files?.item(0);

    if (file) onSelect(file);
  };

  return (
    <div className="grid gap-3">
      {pick ? (
        // The name and thumbnail own the first row at full width; the actions sit on their own row
        // below sm, so a long name is truncated on one line (full name in `title`) instead of squeezed.
        <div className="grid gap-3 sm:flex sm:items-center sm:gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <span className="bg-surface-secondary text-muted rounded-card relative grid size-16 shrink-0 place-items-center overflow-hidden">
              {pick.previewUrl ? (
                <CdnImage alt="" className="object-cover" fill sizes="4rem" src={pick.previewUrl} />
              ) : (
                <FileIcon aria-hidden="true" className="size-7" />
              )}
            </span>
            <span className="grid min-w-0 flex-1 gap-1">
              <span className="block truncate font-semibold" title={pick.file.name}>
                <Ltr>{pick.file.name}</Ltr>
              </span>
              <span className="type-caption text-muted">{fileSizeLabel(pick.file.size)}</span>
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <FileTrigger acceptedFileTypes={accepted} onSelect={handleSelect}>
              <TextButton aria-label={`جایگزینی فایل طرح ${placementTitle}`} className="text-accent cursor-pointer font-semibold">
                جایگزینی
              </TextButton>
            </FileTrigger>
            <Button aria-label={`حذف فایل طرح ${placementTitle}`} onPress={onRemove} variant="danger-soft">
              حذف
            </Button>
          </div>
        </div>
      ) : (
        <FileTrigger acceptedFileTypes={accepted} onSelect={handleSelect}>
          <Button
            aria-label={`انتخاب فایل طرح ${placementTitle}`}
            className="bg-surface-secondary text-foreground rounded-card data-[hovered=true]:bg-surface-tertiary h-auto min-h-24 w-full flex-col gap-1 px-4 py-5 font-normal"
            variant="secondary"
          >
            <UploadIcon aria-hidden="true" className="text-accent size-6" />
            <span className="font-semibold">انتخاب فایل طرح</span>
            <span className="type-caption text-muted">
              <Ltr>{formats}</Ltr> — حداکثر {formatNumber(settings.maxFileSizeMb)} مگابایت
            </span>
          </Button>
        </FileTrigger>
      )}
      <StatusRegion message={error ? { text: error, tone: "danger" } : null} />
    </div>
  );
}
