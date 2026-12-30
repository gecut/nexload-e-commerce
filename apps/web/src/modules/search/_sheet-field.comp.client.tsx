"use client";

import type { FormEvent, Ref } from "react";

import { Button, SearchField } from "@heroui/react";
import { AltArrowRight } from "@solar-icons/react-perf/category/arrows/Linear";
import { match } from "ts-pattern";

import { catalogResultsPath } from "@/shared/lib";

import type { SheetClosedBy } from "./_close-focus.util";

export type SearchSheetFieldProps = {
  inputRef: Ref<HTMLInputElement>;
  /** The back arrow: `keyboard` when a key or a screen reader pressed it, `pointer` for a tap or click. */
  onClose: (closedBy: SheetClosedBy) => void;
  onQueryChange: (query: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  /** Closed, every control here leaves the Tab order; the input still takes focus from script. */
  open: boolean;
  query: string;
};

/**
 * The sheet's top row: the back arrow, the field and its clear button, each a 44px target. A real
 * GET form to `/shop/results` with an input named `q`, like the header field it takes over from.
 */
export function SearchSheetField({
  inputRef,
  onClose,
  onQueryChange,
  onSubmit,
  open,
  query,
}: SearchSheetFieldProps) {
  return (
    <form
      action={catalogResultsPath}
      className="flex h-14 shrink-0 items-center gap-1 ps-3 pe-6"
      method="get"
      onSubmit={onSubmit}
      role="search"
    >
      <Button
        aria-label="بستن جست‌وجو"
        className="size-control min-w-control shrink-0"
        excludeFromTabOrder={!open}
        isIconOnly
        onPress={(event) =>
          onClose(
            match(event.pointerType)
              .with("keyboard", "virtual", () => "keyboard" as const)
              .with("mouse", "pen", "touch", () => "pointer" as const)
              .exhaustive(),
          )
        }
        type="button"
        variant="ghost"
      >
        <AltArrowRight aria-hidden="true" className="size-6" />
      </Button>
      <SearchField
        aria-label="جست‌وجو در محصولات"
        className="min-w-0 flex-1"
        name="q"
        onChange={onQueryChange}
        value={query}
      >
        {/* flat-exception: form field. The sheet is white, so HeroUI's search field keeps its --field-border edge (3:1). */}
        <SearchField.Group className="bg-field h-control w-full rounded-soft shadow-none">
          <SearchField.SearchIcon className="text-muted ms-4 size-5" />
          {/* text-base: 16px, so iOS Safari does not zoom the page when the field takes focus. */}
          <SearchField.Input
            ref={inputRef}
            autoComplete="off"
            className="placeholder:text-muted h-full min-w-0 px-3 text-base"
            enterKeyHint="search"
            inputMode="search"
            placeholder="جست‌وجو در محصولات"
            tabIndex={open ? undefined : -1}
          />
          {/* React Aria already keeps the clear button out of the Tab order. */}
          <SearchField.ClearButton
            aria-label="پاک کردن متن"
            className="size-control min-w-control me-0 shrink-0 rounded-soft bg-transparent"
          />
        </SearchField.Group>
      </SearchField>
    </form>
  );
}
