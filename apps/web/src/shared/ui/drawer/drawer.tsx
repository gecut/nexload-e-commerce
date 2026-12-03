"use client";

import type {
  DrawerBackdropProps,
  DrawerContentProps,
  DrawerPopupProps,
  DrawerSwipeAreaProps,
  DrawerViewportProps,
} from "@base-ui/react/drawer";

import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { cn } from "@heroui/styles";

function Backdrop({ className, ...props }: DrawerBackdropProps) {
  return (
    <BaseDrawer.Backdrop
      {...props}
      className={(state) =>
        cn(
          "nexload-drawer-backdrop fixed inset-0 z-60",
          typeof className === "function" ? className(state) : className
        )
      }
    />
  );
}

function Viewport({ className, ...props }: DrawerViewportProps) {
  return (
    <BaseDrawer.Viewport
      {...props}
      className={(state) =>
        cn(
          "nexload-drawer-viewport fixed inset-0 z-60 flex touch-none",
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
    <BaseDrawer.Popup
      {...props}
      className={(state) =>
        cn(
          "nexload-drawer-popup font-sans text-sm leading-relaxed bg-surface text-foreground border-border relative flex min-h-0 flex-col shadow-2xl outline-none",
          state.swipeDirection === "right" || state.swipeDirection === "left"
            ? "h-dvh max-h-dvh border-s"
            : "w-full max-w-lg rounded-t-3xl border-x border-t",
          typeof className === "function" ? className(state) : className
        )
      }
    />
  );
}

function Content({ className, ...props }: DrawerContentProps) {
  return (
    <BaseDrawer.Content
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

function SwipeArea({ className, ...props }: DrawerSwipeAreaProps) {
  return (
    <BaseDrawer.SwipeArea
      {...props}
      className={(state) =>
        cn(
          "fixed z-40 touch-pan-y",
          typeof className === "function" ? className(state) : className
        )
      }
    />
  );
}

export const Drawer = {
  Root: BaseDrawer.Root,
  Portal: BaseDrawer.Portal,
  Provider: BaseDrawer.Provider,
  VirtualKeyboardProvider: BaseDrawer.VirtualKeyboardProvider,
  Trigger: BaseDrawer.Trigger,
  Close: BaseDrawer.Close,
  Title: BaseDrawer.Title,
  Description: BaseDrawer.Description,
  SwipeArea,
  Backdrop,
  Viewport,
  Popup,
  Content,
};

