"use client";

import { useEffect, useState } from "react";

import { Drawer } from "./drawer";

import { CloseIcon } from "@/shared/ui/icons";


import type { DrawerPopupProps, DrawerRootProps } from "@base-ui/react/drawer";
import type { ReactNode } from "react";

export type DrawerSheetProps = Omit<DrawerRootProps, "children" | "defaultOpen" | "open"> & {
  open: boolean;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  finalFocus?: DrawerPopupProps["finalFocus"];
};
export function DrawerSheet({ title, description, icon, children, footer, finalFocus, snapPoints, defaultSnapPoint, snapPoint, onSnapPointChange, ...props }: DrawerSheetProps) {
  const points = snapPoints ?? [0.5, 0.8];
  const [currentSnapPoint, setCurrentSnapPoint] = useState(defaultSnapPoint ?? points[0]);
  const activeSnapPoint = snapPoint === undefined ? currentSnapPoint : snapPoint;
  const [mounted, setMounted] = useState(false);
  // Start closed so Base UI can establish its entering transition and snap point.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <Drawer.Root defaultSnapPoint={defaultSnapPoint ?? (snapPoints ? undefined : 0.5)} onSnapPointChange={(point, details) => { setCurrentSnapPoint(point ?? undefined); onSnapPointChange?.(point, details); }} snapPoint={activeSnapPoint} snapPoints={points} snapToSequentialPoints swipeDirection="down" {...props} open={mounted && props.open}>
      <Drawer.VirtualKeyboardProvider>
        <Drawer.Portal>
          <Drawer.Backdrop data-expanded={activeSnapPoint === points[points.length - 1] ? "" : undefined} />
          <Drawer.Viewport>
            <Drawer.Popup dir="rtl" finalFocus={finalFocus}>
              <header className="border-separator shrink-0 touch-none border-b px-4 pb-4 select-none sm:px-6">
                <div aria-hidden="true" className="bg-separator mx-auto mt-3 h-1.5 w-12 rounded-full" />
                <div className="mt-3 flex items-start gap-3">
                  {icon ? <span aria-hidden="true" className="bg-accent/12 text-accent grid size-10 shrink-0 place-items-center rounded-xl">{icon}</span> : null}
                  <div className="min-w-0 flex-1"><Drawer.Title className="text-lg font-semibold leading-normal">{title}</Drawer.Title>{description ? <Drawer.Description className="text-muted mt-1 text-sm leading-relaxed">{description}</Drawer.Description> : null}</div>
                  <Drawer.Close aria-label="بستن" className="hover:bg-surface-secondary focus-visible:outline-focus -me-2 inline-flex size-11 shrink-0 items-center justify-center rounded-field focus-visible:outline-2" data-base-ui-swipe-ignore><CloseIcon aria-hidden="true" className="size-5" /></Drawer.Close>
                </div>
              </header>
              <Drawer.Content>{children}</Drawer.Content>
              {footer ? <footer className="border-separator shrink-0 border-t px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom),var(--drawer-keyboard-inset,0px))] sm:px-6" data-base-ui-swipe-ignore>{footer}</footer> : null}
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.VirtualKeyboardProvider>
    </Drawer.Root>
  );
}
