"use client";

import { AltArrowDown } from "@solar-icons/react-perf/category/arrows/Linear";
import { useRef } from "react";

import { useLazyPart } from "@/shared/lib/client";
import { StandInButton } from "@/shared/ui";

import type { CategoryMenuProps } from "./_category-menu.comp.client";

import { menuTriggerClassName } from "./_menu-trigger-look.constants";

const loadMenu = () => import("./_category-menu.comp.client").then((module) => module.CategoryMenu);

/**
 * The trigger of the category menu. The menu itself comes after the page, or at once when somebody reaches for it, and
 * takes the focus and the press over. Renders nothing when the site chrome has no categories.
 */
export function HeaderCategoryMenu({ categories, pathname }: Omit<CategoryMenuProps, "takeOver">) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const pressedRef = useRef(false);
  const { loaded, request } = useLazyPart(loadMenu, {
    handover: () => (document.activeElement === triggerRef.current || pressedRef.current ? { pressed: pressedRef.current } : undefined),
    media: "(min-width: 64rem)",
  });

  if (categories.length === 0) return null;
  if (loaded) return <loaded.Part categories={categories} pathname={pathname} takeOver={loaded.handover} />;

  return (
    <StandInButton
      ref={triggerRef}
      className={menuTriggerClassName}
      onClick={() => {
        pressedRef.current = true;
        request();
      }}
      onFocus={request}
      onPointerEnter={request}
    >
      دسته‌بندی‌ها
      <AltArrowDown aria-hidden="true" className="size-4 transition-transform duration-fast ease-standard group-aria-expanded/menu:rotate-180" />
    </StandInButton>
  );
}
