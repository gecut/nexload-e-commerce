"use client";

import { Button, Kbd, SearchField, Spinner } from "@heroui/react";
import { useState } from "react";

import { useCatalogCommands, useCatalogStatus } from "./_context.hook.client";

type CatalogSearchProps = {
  className?: string;
  placeholder: string;
};

function SearchForm({ className, placeholder }: CatalogSearchProps) {
  const { filters, pending } = useCatalogStatus();
  const { commit } = useCatalogCommands();
  const [query, setQuery] = useState(filters.q);

  const handleSearch = (value: string) => {
    const trimmed = value.trim();

    if (trimmed === filters.q) return;
    commit({ type: "search", query: trimmed });
  };

  const handleClear = () => {
    setQuery("");
    if (filters.q) {
      commit({ type: "search", query: "" });
    }
  };

  return (
    <form
      aria-label="جست‌وجوی محصولات"
      className={`w-full lg:ms-auto lg:max-w-md ${className ?? ""}`.trim()}
      onSubmit={(event) => {
        event.preventDefault();
        handleSearch(query);
      }}
      role="search"
    >
      <SearchField
        aria-label="جست‌وجوی محصول"
        className="w-full"
        isDisabled={pending}
        onChange={setQuery}
        onClear={handleClear}
        onSubmit={handleSearch}
        value={query}
      >
        {/* flat-exception: form field. HeroUI's search field draws the --field-border edge itself (3:1 on white). */}
        <SearchField.Group className="bg-field focus-within:border-accent focus-within:ring-accent/20 min-h-control-sm rounded-soft h-10 shadow-none transition-colors focus-within:ring-2">
          <Button
            aria-label="جست‌وجو"
            className="text-muted hover:text-foreground focus-visible:ring-focus size-control-sm min-w-control-sm ms-1 inline-flex shrink-0 items-center justify-center rounded-xs transition-colors hover:bg-transparent focus-visible:ring-1 focus-visible:outline-none"
            isDisabled={pending}
            type="submit"
            isIconOnly
            slot={null}
            variant="ghost"
          >
            <SearchField.SearchIcon className="pointer-events-auto ms-0 size-4" />
          </Button>

          <SearchField.Input
            className="placeholder:text-muted type-body"
            placeholder={placeholder}
          />

          {pending ? (
            <Spinner
              aria-label="در حال جست‌وجو"
              className="text-muted me-2.5 size-4 shrink-0"
              size="sm"
            />
          ) : (
            <>
              <SearchField.ClearButton
                aria-label="پاک کردن جست‌وجو"
                className="size-control-sm rounded-soft me-1.5 sm:me-0"
              />
              <Kbd
                className="bg-surface-tertiary text-muted rounded-card type-label me-3 hidden size-6 select-none sm:inline-flex"
                title="کلید اینتر برای جست‌وجو"
              >
                <Kbd.Abbr keyValue="enter" />
              </Kbd>
            </>
          )}
        </SearchField.Group>
      </SearchField>
    </form>
  );
}

export function CatalogSearch(props: CatalogSearchProps) {
  const { identity } = useCatalogStatus();

  return <SearchForm key={identity} {...props} />;
}
