import type { ReactNode } from "react";

import type { SiteChrome } from "@/modules/content/server";

// Taken from the site chrome contract, which is projected from the CMS global.
export type ContactChannel = SiteChrome["contactChannels"][number];

/** A channel with its icon drawn on the server: the brand glyphs together are 12 KB of script. */
export type ContactChannelWithIcon = ContactChannel & { icon: ReactNode };

export type ContactChannelKind = ContactChannel["kind"];

export type ContactChannelPlacement = ContactChannel["placements"][number];
