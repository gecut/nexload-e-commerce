"use client";

import type { DrawerPopupProps, DrawerRootProps } from "@base-ui/react/drawer";
import type { ReactNode } from "react";

import { CloseButton } from "@heroui/react";
import { useEffect, useState } from "react";

import { CLOSE_LABEL } from "./close-labels.constants";
import { Drawer } from "./drawer.comp.client";

export type DrawerSheetProps = Omit<
  DrawerRootProps,
  "children" | "defaultOpen" | "open"
> & {
  open: boolean;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  finalFocus?: DrawerPopupProps["finalFocus"];
};
export function DrawerSheet({
  title,
  description,
  icon,
  children,
  footer,
  finalFocus,
  snapPoints,
  defaultSnapPoint,
  snapPoint,
  onSnapPointChange,
  ...props
}: DrawerSheetProps) {
  const points = snapPoints ?? [0.5, 0.8];
  const [currentSnapPoint, setCurrentSnapPoint] = useState(
    defaultSnapPoint ?? points[0],
  );
  const activeSnapPoint =
    snapPoint === undefined ? currentSnapPoint : snapPoint;
  const [mounted, setMounted] = useState(false);
  // Start closed so Base UI can establish its entering transition and snap point.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));

    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <Drawer.Root
      defaultSnapPoint={defaultSnapPoint ?? (snapPoints ? undefined : 0.5)}
      onSnapPointChange={(point, details) => {
        setCurrentSnapPoint(point ?? undefined);
        onSnapPointChange?.(point, details);
      }}
      snapPoint={activeSnapPoint}
      snapPoints={points}
      snapToSequentialPoints
      swipeDirection="down"
      {...props}
      open={mounted && props.open}
    >
      <Drawer.VirtualKeyboardProvider>
        <Drawer.Portal>
          <Drawer.Backdrop
            data-expanded={
              activeSnapPoint === points[points.length - 1] ? "" : undefined
            }
          />
          <Drawer.Viewport>
            <Drawer.Popup dir="rtl" finalFocus={finalFocus}>
              <header className="shrink-0 touch-none px-6 pb-4 select-none">
                <div
                  aria-hidden="true"
                  className="bg-separator mx-auto mt-3 h-1.5 w-12 rounded-full"
                />
                <div className="mt-3 flex items-start gap-3">
                  {icon ? (
                    <span
                      aria-hidden="true"
                      className="bg-accent/12 text-accent rounded-card grid size-10 shrink-0 place-items-center"
                    >
                      {icon}
                    </span>
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <Drawer.Title className="type-section-title font-semibold">
                      {title}
                    </Drawer.Title>
                    {description ? (
                      <Drawer.Description className="text-muted type-body mt-1">
                        {description}
                      </Drawer.Description>
                    ) : null}
                  </div>
                  <Drawer.Close
                    data-base-ui-swipe-ignore
                    nativeButton
                    render={
                      <CloseButton
                        aria-label={CLOSE_LABEL}
                        className="size-11 shrink-0"
                      />
                    }
                  />
                </div>
              </header>
              <Drawer.Content>{children}</Drawer.Content>
              {/* drawer-footer-safe-padding clears the device safe area and */}
              {/* the on-screen keyboard (see globals.css). */}
              {footer ? (
                <footer
                  className="drawer-footer-safe-padding shrink-0 px-6 pt-4"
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
