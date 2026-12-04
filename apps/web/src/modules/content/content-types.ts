import type { cms } from "@/shared/lib/cms.server";

// One declaration, taken from the service contract; the loaders, the footer and the checkout share it.
export type SiteChrome = Awaited<ReturnType<typeof cms.operations.content.getSiteChrome>>;

export type LegalLink = SiteChrome["legalLinks"][number];

export type LegalPageKey = LegalLink["key"];

export type TrustBadgeInput = SiteChrome["trust"];

export type TrustBadgePair = NonNullable<TrustBadgeInput["enamad"]>;
