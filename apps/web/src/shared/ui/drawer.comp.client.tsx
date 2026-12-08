"use client";

import type {
  DrawerBackdropProps,
  DrawerContentProps,
  DrawerPopupProps,
  DrawerSwipeAreaProps,
  DrawerViewportProps,
} from "@base-ui/react/drawer";

import * as BaseDrawer from "@base-ui/react/drawer";
import { cn } from "@heroui/styles";

function Backdrop({ className, ...props }: DrawerBackdropProps) {
  return (
    <BaseDrawer.Drawer.Backdrop
      {...props}
      className={(state) =>
        cn(
          // Position and inset live in drawer.css: iOS needs an absolute backdrop there.
          "nexload-drawer-backdrop z-drawer",
          typeof className === "function" ? className(state) : className,
        )
      }
    />
  );
}

function Viewport({ className, ...props }: DrawerViewportProps) {
  return (
    <BaseDrawer.Drawer.Viewport
      {...props}
      className={(state) =>
        cn(
          "nexload-drawer-viewport z-drawer fixed inset-0 flex touch-none",
          typeof className === "function"
            ? className(state)
            : className || "items-end justify-center",
        )
      }
    />
  );
}

function Popup({ className, ...props }: DrawerPopupProps) {
  return (
    <BaseDrawer.Drawer.Popup
      {...props}
      className={(state) =>
        cn(
          // A floating layer: shadow-overlay gives its depth, with no edge line (spec §1.3).
          /* flat-exception: floating layer. */
          "nexload-drawer-popup type-body bg-surface text-foreground shadow-overlay relative flex min-h-0 flex-col font-sans outline-none",
          state.swipeDirection === "right" || state.swipeDirection === "left"
            ? "h-dvh max-h-dvh"
            : "rounded-t-surface w-full max-w-lg",
          typeof className === "function" ? className(state) : className,
        )
      }
    />
  );
}

function Content({ className, ...props }: DrawerContentProps) {
  return (
    <BaseDrawer.Drawer.Content
      {...props}
      className={(state) =>
        cn(
          "min-h-0 flex-1 touch-auto overflow-y-auto overscroll-contain px-4 py-5 sm:px-6",
          typeof className === "function" ? className(state) : className,
        )
      }
    />
  );
}

// The caller places the swipe area and picks its layer: it sits over the page.
function SwipeArea({ className, ...props }: DrawerSwipeAreaProps) {
  return (
    <BaseDrawer.Drawer.SwipeArea
      {...props}
      className={(state) =>
        cn(
          "fixed touch-pan-y",
          typeof className === "function" ? className(state) : className,
        )
      }
    />
  );
}

export const Drawer = {
  Root: BaseDrawer.Drawer.Root,
  Portal: BaseDrawer.Drawer.Portal,
  Provider: BaseDrawer.Drawer.Provider,
  VirtualKeyboardProvider: BaseDrawer.Drawer.VirtualKeyboardProvider,
  Trigger: BaseDrawer.Drawer.Trigger,
  Close: BaseDrawer.Drawer.Close,
  Title: BaseDrawer.Drawer.Title,
  Description: BaseDrawer.Drawer.Description,
  SwipeArea,
  Backdrop,
  Viewport,
  Popup,
  Content,
};
