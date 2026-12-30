import type { SiteChrome } from "@/modules/content/server";

// Taken from the site chrome contract, which is projected from the CMS global.
export type ContactChannel = SiteChrome["contactChannels"][number];

export type ContactChannelKind = ContactChannel["kind"];

export type ContactChannelPlacement = ContactChannel["placements"][number];
