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
          "nexload-drawer-backdrop fixed inset-0 z-drawer",
          typeof className === "function" ? className(state) : className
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
          "nexload-drawer-viewport fixed inset-0 z-drawer flex touch-none",
          typeof className === "function"
            ? className(state)
            : className || "items-end justify-center"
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
          "nexload-drawer-popup font-sans type-body bg-surface text-foreground border-border relative flex min-h-0 flex-col shadow-overlay outline-none",
          state.swipeDirection === "right" || state.swipeDirection === "left"
            ? "h-dvh max-h-dvh border-s"
            : "w-full max-w-lg rounded-t-surface border-x border-t",
          typeof className === "function" ? className(state) : className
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
          typeof className === "function" ? className(state) : className
        )
      }
    />
  );
}

// z-10 is a local order, not a layer role (R-17): the only swipe area renders
// inside the fixed, transformed header, so it paints in the header's stacking
// context, which already sits at z-header.
function SwipeArea({ className, ...props }: DrawerSwipeAreaProps) {
  return (
    <BaseDrawer.Drawer.SwipeArea
      {...props}
      className={(state) =>
        cn(
          "fixed z-10 touch-pan-y",
          typeof className === "function" ? className(state) : className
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

