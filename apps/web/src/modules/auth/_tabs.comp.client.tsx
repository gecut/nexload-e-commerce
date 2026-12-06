"use client";

import type { ReactNode } from "react";

import { cn, Tabs } from "@heroui/react";
import { Phone as PhoneIcon } from "@solar-icons/react-perf/category/call/Linear";
import { Lock as LockIcon } from "@solar-icons/react-perf/category/security/Linear";

export type AuthTabsProps = {
  activeTab: number | string;
  onTabChange: (key: number | string) => void;
  otpPanel: ReactNode;
  passwordPanel: ReactNode;
};

/** The tab chrome of the sign-in card; the page shell is `AuthShell`. */
export function AuthTabs({
  activeTab,
  onTabChange,
  otpPanel,
  passwordPanel,
}: AuthTabsProps) {
  return (
    <Tabs
      className="w-full"
      onSelectionChange={onTabChange}
      selectedKey={activeTab}
    >
      <Tabs.ListContainer className="w-full">
        <Tabs.List
          className={cn(
            "border-border/50 bg-surface-secondary/50 rounded-control grid w-full grid-cols-2 gap-1 border p-1.5",
            "**:data-[slot=tabs-tab]:h-10",
            "**:data-[slot=tabs-tab]:min-h-control-sm",
            // A 375 px phone leaves 99 px per tab: drop the icons and half the padding there so each label keeps one line.
            "max-sm:**:data-[slot=tabs-tab]:px-2",
            "**:data-[slot=tabs-tab]:w-full",
            "**:data-[slot=tabs-tab]:rounded-control",
            "**:data-[slot=tabs-tab]:type-body",
            "**:data-[slot=tabs-tab]:font-semibold",
            "duration-base **:data-[slot=tabs-tab]:transition",
            "**:data-[slot=tabs-tab]:text-muted",
            "**:data-[slot=tabs-tab]:data-[hovered=true]:not-data-[selected=true]:text-foreground",
            "**:data-[slot=tabs-tab]:data-[hovered=true]:not-data-[selected=true]:bg-surface/60",
            "**:data-[slot=tabs-tab]:data-[pressed=true]:scale-[0.98]",
            "**:data-[slot=tabs-tab]:data-[selected=true]:bg-accent",
            "**:data-[slot=tabs-tab]:data-[selected=true]:text-accent-foreground",
            "**:data-[slot=tabs-tab]:data-[selected=true]:shadow-surface",
            "**:data-[slot=tabs-tab]:data-[focus-visible=true]:ring-2",
            "**:data-[slot=tabs-tab]:data-[focus-visible=true]:ring-focus",
          )}
        >
          <Tabs.Tab id="otp">
            <span className="flex items-center justify-center gap-2">
              <PhoneIcon className="size-4 shrink-0 max-sm:hidden" />
              <span className="whitespace-nowrap">ورود با پیامک</span>
            </span>
          </Tabs.Tab>
          <Tabs.Tab id="password">
            <span className="flex items-center justify-center gap-2">
              <LockIcon className="size-4 shrink-0 max-sm:hidden" />
              <span className="whitespace-nowrap">ورود با رمز عبور</span>
            </span>
          </Tabs.Tab>
        </Tabs.List>
      </Tabs.ListContainer>

      <Tabs.Panel className="pt-4" id="otp">
        {otpPanel}
      </Tabs.Panel>

      <Tabs.Panel className="pt-4" id="password">
        {passwordPanel}
      </Tabs.Panel>
    </Tabs>
  );
}
