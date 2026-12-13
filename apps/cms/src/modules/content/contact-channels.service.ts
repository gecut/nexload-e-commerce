import type { PayloadRequest } from "payload";

import { contactChannelHref, normalizeContactHandle } from "@repo/schema/content/contact-channel-handle";
import {
  type ContactChannelKind,
  contactChannelKindLabels,
  contactChannelKinds,
  type ContactChannelPlacement,
  contactChannelPlacements,
} from "@repo/schema/content/contact-channels";

import { writeCmsEvent } from "@/shared/lib";

export type ContactChannel = {
  handle: string
  href: string
  kind: ContactChannelKind
  label: string
  placements: ContactChannelPlacement[]
};

export type ContactChannels = {
  /** The top banner announcement; null when staff left it empty, which hides the banner. */
  bannerText: string | null
  channels: ContactChannel[]
};

type StoredRow = { handle?: string | null; kind?: string | null; placements?: string[] | null };

function isKind(value: unknown,): value is ContactChannelKind {
  return (contactChannelKinds as readonly unknown[]).includes(value,);
}

function isPlacement(value: unknown,): value is ContactChannelPlacement {
  return (contactChannelPlacements as readonly unknown[]).includes(value,);
}

// Reads the contact-channels global with the caller's access: the banner text, and rows in display order, each with a ready href.
// A stored row that fails the handle rule is skipped and reported by count only; the handle never reaches the log.
// `log` is the CMS logging wrapper; tests pass a recorder.
export async function readContactChannels(
  req: PayloadRequest, log: typeof writeCmsEvent = writeCmsEvent,
): Promise<ContactChannels> {
  const stored = await req.payload.findGlobal({
    slug: "contact-channels",
    depth: 0,
    overrideAccess: false,
    req,
  },);
  const rows: StoredRow[] = stored.channels ?? [];
  const channels: ContactChannel[] = [];
  let skipped = 0;

  for (const row of rows) {
    const result = isKind(row.kind,) ? normalizeContactHandle(row.kind, row.handle ?? "",) : null;

    if (!isKind(row.kind,) || result === null || !result.ok) {
      skipped += 1;
      continue;
    }

    channels.push({
      handle: result.handle,
      href: contactChannelHref(row.kind, result.handle,),
      kind: row.kind,
      label: contactChannelKindLabels[row.kind],
      placements: (row.placements ?? []).filter(isPlacement,),
    },);
  }

  if (skipped > 0) {
    log(
      "warn",
      { event: "content.contact-channels.row-skipped", failed: skipped, },
      "Contact channel rows skipped because the stored handle is invalid",
    );
  }

  return { bannerText: stored.bannerText ? stored.bannerText : null, channels, };
}
