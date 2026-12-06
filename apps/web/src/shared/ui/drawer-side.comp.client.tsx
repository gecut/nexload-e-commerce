"use client";

import type { DrawerPopupProps, DrawerRootProps } from "@base-ui/react/drawer";
import type { ReactNode } from "react";

import { CloseButton } from "@heroui/react";
import { useEffect, useState } from "react";

import { CLOSE_MENU_LABEL } from "./close-labels.constants";
import { Drawer } from "./drawer.comp.client";

export type DrawerSideProps = Omit<DrawerRootProps, "children" | "defaultOpen" | "open"> & {
  open: boolean;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  finalFocus?: DrawerPopupProps["finalFocus"];
  side?: "right" | "left";
  showSwipeArea?: boolean;
  swipeAreaClassName?: string;
  headerClassName?: string;
  contentClassName?: string;
  popupClassName?: string;
};

export function DrawerSide({
  open,
  title,
  description,
  children,
  footer,
  finalFocus,
  side = "right",
  showSwipeArea = true,
  swipeAreaClassName,
  headerClassName,
  contentClassName,
  popupClassName,
  ...props
}: DrawerSideProps) {
  const [mounted, setMounted] = useState(false);

  // Start closed on first mount to let Base UI establish transitions cleanly
  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));

    return () => cancelAnimationFrame(frame);
  }, []);

  const swipeDir = side === "right" ? "right" : "left";
  const defaultSwipeAreaPos = side === "right" ? "inset-s-0" : "inset-e-0";

  return (
    <Drawer.Root
      swipeDirection={swipeDir}
      {...props}
      open={mounted && open}
    >
      {/* z-10 orders the swipe area inside the header stacking context (R-17). */}
      {showSwipeArea ? (
        <Drawer.SwipeArea
          className={
            swipeAreaClassName ??
            `fixed inset-y-0 ${defaultSwipeAreaPos} z-10 w-5 touch-pan-y md:hidden`
          }
        />
      ) : null}
      <Drawer.VirtualKeyboardProvider>
        <Drawer.Portal>
          <Drawer.Backdrop />
          <Drawer.Viewport
            className={`fixed inset-0 z-drawer flex touch-none items-stretch ${
              side === "right" ? "justify-start" : "justify-end"
            }`}
            dir="rtl"
          >
            <Drawer.Popup
              className={popupClassName}
              dir="rtl"
              finalFocus={finalFocus}
            >
              {title ? (
                <header
                  className={
                    headerClassName ??
                    "border-separator shrink-0 touch-none border-b px-4 py-4 select-none sm:px-6 flex items-center justify-between"
                  }
                >
                  <div className="min-w-0 flex-1">
                    <Drawer.Title className="type-body font-semibold">
                      {title}
                    </Drawer.Title>
                    {description ? (
                      <Drawer.Description className="text-muted mt-0.5 type-caption">
                        {description}
                      </Drawer.Description>
                    ) : null}
                  </div>
                  <Drawer.Close
                    data-base-ui-swipe-ignore
                    nativeButton
                    render={
                      <CloseButton
                        aria-label={CLOSE_MENU_LABEL}
                        className="size-11 shrink-0"
                      />
                    }
                  />
                </header>
              ) : null}
              <Drawer.Content className={contentClassName}>
                {children}
              </Drawer.Content>
              {/* drawer-footer-safe-padding clears the device safe area and */}
              {/* the on-screen keyboard (see globals.css). */}
              {footer ? (
                <footer
                  className="border-separator shrink-0 border-t px-4 pt-3 drawer-footer-safe-padding sm:px-6"
                  data-base-ui-swipe-ignore
                >
                  {footer}
                </footer>
              ) : null}
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.VirtualKeyboardProvider>
    </Drawer.Root>
  );
}
