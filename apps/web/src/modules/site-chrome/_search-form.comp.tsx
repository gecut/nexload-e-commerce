import { SearchField } from "@heroui/react";
import { cn } from "@heroui/styles";
import { match } from "ts-pattern";

import { catalogResultsPath } from "@/shared/lib";

type HeaderSearchFormProps = {
  /**
   * What the field sits on. On the white header it is a white field with the 3:1 field edge (the
   * form-field exception of the flat rule); over the blue home hero it is a faint glass (white at 10% over a blur)
   * with no edge, the same tone as the account button.
   */
  backdrop: "hero" | "surface";
  className?: string;
};

/**
 * The header's search row below `lg`, and the server fallback's search slot from `lg`: a real GET
 * form to `/shop/results`, so it searches before hydration and without JavaScript. The input carries
 * `data-search-trigger` for the mobile search sheet to take focus from.
 */
export function HeaderSearchForm({
  backdrop,
  className,
}: HeaderSearchFormProps) {
  const fieldClassName = match(backdrop)
    .with(
      "hero",
      () => "border-0 bg-white/10 backdrop-blur-md text-accent-foreground",
    )
    // flat-exception: form field. HeroUI's search field draws the --field-border edge itself.
    .with("surface", () => "bg-field")
    .exhaustive();
  const onHero = backdrop === "hero";

  return (
    <form
      action={catalogResultsPath}
      className={cn("min-w-0", className)}
      method="get"
      role="search"
    >
      <SearchField aria-label="جست‌وجو در محصولات" className="w-full" name="q">
        {/* flat-exception: focus ring. ring-focus reads --focus, so it turns white over the blue home hero. */}
        <SearchField.Group
          className={cn(
            "header-tone data-focus-within:ring-focus rounded-soft h-11 w-full shadow-none data-focus-within:ring-2",
            fieldClassName,
          )}
        >
          <SearchField.SearchIcon
            className={cn(
              "ms-4 size-5",
              onHero ? "text-accent-foreground opacity-80" : "text-muted",
            )}
          />
          {/* text-base: 16px, so iOS Safari does not zoom the page when the field takes focus. */}
          <SearchField.Input
            autoComplete="off"
            className={cn(
              "h-full min-w-0 px-3 text-base",
              onHero
                ? "text-accent-foreground placeholder:text-accent-foreground placeholder:opacity-75"
                : "placeholder:text-muted",
            )}
            data-search-trigger=""
            enterKeyHint="search"
            placeholder="جست‌وجو در محصولات"
          />
        </SearchField.Group>
      </SearchField>
    </form>
  );
}
