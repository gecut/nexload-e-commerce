import { SearchField } from "@heroui/react";
import { cn } from "@heroui/styles";
import { match } from "ts-pattern";

type HeaderSearchFormProps = {
  /**
   * What the field sits on. On the white header it is a white field with the 3:1 field edge (the
   * form-field exception of the flat rule); over the blue home hero it is white with no edge, since
   * white on accent already reaches 3:1.
   */
  backdrop: "hero" | "surface";
  className?: string;
};

/**
 * The header's search row below `lg`, and the server fallback's search slot from `lg`: a real GET
 * form to `/shop`, so it searches before hydration and without JavaScript. The input carries
 * `data-search-trigger` for the mobile search sheet to take focus from.
 */
export function HeaderSearchForm({
  backdrop,
  className,
}: HeaderSearchFormProps) {
  const fieldClassName = match(backdrop)
    .with("hero", () => "bg-surface border-0")
    // flat-exception: form field. HeroUI's search field draws the --field-border edge itself.
    .with("surface", () => "bg-field")
    .exhaustive();

  return (
    <form
      action="/shop"
      className={cn("min-w-0", className)}
      method="get"
      role="search"
    >
      <SearchField aria-label="جست‌وجو در محصولات" className="w-full" name="q">
        {/* flat-exception: focus ring. ring-focus reads --focus, so it turns white over the blue home hero. */}
        <SearchField.Group
          className={cn(
            "header-tone data-focus-within:ring-focus h-11 w-full rounded-soft shadow-none data-focus-within:ring-2",
            fieldClassName,
          )}
        >
          <SearchField.SearchIcon className="text-muted ms-4 size-5" />
          {/* text-base: 16px, so iOS Safari does not zoom the page when the field takes focus. */}
          <SearchField.Input
            autoComplete="off"
            className="placeholder:text-muted h-full min-w-0 px-3 text-base"
            data-search-trigger=""
            enterKeyHint="search"
            placeholder="جست‌وجو در کلاه‌ها…"
          />
        </SearchField.Group>
      </SearchField>
    </form>
  );
}
