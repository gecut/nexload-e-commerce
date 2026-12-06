import type { SiteChrome } from "@/modules/content/server";

export type NavigationItem = {
  label: string;
  newTab: boolean;
  url: string;
};

export type HeaderCategory = SiteChrome["categories"][number];
