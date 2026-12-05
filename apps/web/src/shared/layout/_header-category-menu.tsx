import { Dropdown } from "@heroui/react";
import { AltArrowDown as ArrowDownIcon } from "@solar-icons/react-perf/category/arrows/Linear";

import type { HeaderCategory } from "./_navigation-types";

type HeaderCategoryMenuProps = {
  categories: readonly HeaderCategory[];
};

/** The desktop category menu; renders nothing when the site chrome has no categories (for example the CMS fallback). */
export function HeaderCategoryMenu({ categories }: HeaderCategoryMenuProps) {
  if (categories.length === 0) return null;

  return (
    <Dropdown>
      <Dropdown.Trigger className="text-muted hover:bg-surface-secondary hover:text-surface-foreground min-h-control-sm rounded-control type-body inline-flex items-center gap-1 px-3 font-semibold transition-colors">
        دسته‌بندی‌ها
        <ArrowDownIcon aria-hidden="true" className="size-4" />
      </Dropdown.Trigger>
      <Dropdown.Popover placement="bottom start">
        <Dropdown.Menu aria-label="دسته‌بندی‌ها">
          {categories.map((category) => (
            <Dropdown.Item
              key={category.id}
              className="min-h-control-sm"
              href={`/shop/c/${category.slug}`}
              id={category.slug}
              textValue={category.title}
            >
              {category.title}
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
