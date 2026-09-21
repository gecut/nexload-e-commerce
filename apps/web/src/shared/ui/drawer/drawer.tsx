"use client";

import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { cn } from "@heroui/styles";

import type { DrawerBackdropProps, DrawerContentProps, DrawerPopupProps, DrawerViewportProps } from "@base-ui/react/drawer";

function Backdrop({ className, ...props }: DrawerBackdropProps) {
  return <BaseDrawer.Backdrop {...props} className={(state) => cn("nexload-drawer-backdrop fixed inset-0 z-60", typeof className === "function" ? className(state) : className)} />;
}
function Viewport({ className, ...props }: DrawerViewportProps) {
  return <BaseDrawer.Viewport {...props} className={(state) => cn("nexload-drawer-viewport fixed inset-0 z-60 flex touch-none items-end justify-center", typeof className === "function" ? className(state) : className)} />;
}
function Popup({ className, ...props }: DrawerPopupProps) {
  return <BaseDrawer.Popup {...props} className={(state) => cn("nexload-drawer-popup font-sans text-sm leading-relaxed bg-surface text-foreground border-border relative flex w-full max-w-lg min-h-0 flex-col rounded-t-3xl border-x border-t shadow-2xl outline-none", typeof className === "function" ? className(state) : className)} />;
}
function Content({ className, ...props }: DrawerContentProps) {
  return <BaseDrawer.Content {...props} className={(state) => cn("min-h-0 flex-1 touch-auto overflow-y-auto overscroll-contain px-4 py-5 sm:px-6", typeof className === "function" ? className(state) : className)} />;
}
export const Drawer = {
  Root: BaseDrawer.Root,
  Portal: BaseDrawer.Portal,
  VirtualKeyboardProvider: BaseDrawer.VirtualKeyboardProvider,
  Trigger: BaseDrawer.Trigger,
  Close: BaseDrawer.Close,
  Title: BaseDrawer.Title,
  Description: BaseDrawer.Description,
  Backdrop, Viewport, Popup, Content,
};
