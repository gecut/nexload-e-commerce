import { Button, SearchField } from "@heroui/react";
import { cn } from "@heroui/styles";

type HeaderSearchProps = {
  className?: string;
};

/** A plain GET form to the shop: it submits `q` before hydration and without JavaScript. */
export function HeaderSearch({ className }: HeaderSearchProps) {
  return (
    <form
      action="/shop"
      className={cn("min-w-0", className)}
      method="get"
      role="search"
    >
      <SearchField aria-label="جست‌وجوی محصول" className="w-full min-w-0" name="q">
        <SearchField.Group className="rounded-field border-border/80 bg-surface/80 focus-within:border-accent focus-within:ring-accent/20 min-h-control-sm min-w-0 border transition-colors focus-within:ring-2">
          <Button
            aria-label="جست‌وجو"
            className="text-muted hover:text-foreground size-control-sm min-w-control-sm shrink-0 rounded-control"
            type="submit"
            isIconOnly
            slot={null}
            variant="ghost"
          >
            <SearchField.SearchIcon className="pointer-events-auto ms-0 size-4" />
          </Button>
          <SearchField.Input
            className="placeholder:text-muted type-body min-w-0"
            placeholder="جست‌وجو در محصولات..."
          />
        </SearchField.Group>
      </SearchField>
    </form>
  );
}
