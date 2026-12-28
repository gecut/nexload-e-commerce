import type { SanitizedCollectionConfig, ServerProps } from "payload";

import { getTranslation } from "@payloadcms/translations";
import { shopIdentity } from "@repo/schema/content/shop-identity";

import { BrandIcon } from "@/admin/brand/icon.comp";
import { countQueues, type QueueCount } from "@/admin/work-queues/count.service";
import { listUrl } from "@/admin/work-queues/list-url.util";
import { dailyCollections, START_PAGE_LABEL, START_PAGE_PATH } from "@/shared/lib/daily-collections.constants";

import { DailyLink } from "./_daily-link.comp.client";
import { KeepOpen } from "./_keep-open.comp.client";

type Hidden = SanitizedCollectionConfig["admin"]["hidden"];

const isHidden = (hidden: Hidden, user: ServerProps["user"]) => (
  typeof hidden === "function" ? hidden({ user: user as Parameters<typeof hidden>[0]["user"] }) : hidden === true
);

/** One failed count makes the sum unknown: a number that is too small would hide work. */
const sumOf = (counts: QueueCount[]) => (
  counts.reduce<number | null>((sum, { count }) => (sum === null || count === null ? null : sum + count), 0)
);

/**
 * Payload `beforeNavLinks`: the shop's name, the start page and the lists of the daily work with what waits in each.
 *
 * Payload tells this slot neither which collections are hidden nor which it left out, so the block asks both itself.
 */
export async function DailyLinks({ i18n, payload, permissions, user }: ServerProps) {
  const counts = await countQueues("waiting", payload, user, permissions);
  const visibleCollections = dailyCollections.filter((slug) => (
    permissions?.collections?.[slug]?.read && !isHidden(payload.collections[slug].config.admin.hidden, user)
  ));

  return (
    <div className="daily-links">
      <KeepOpen />
      <div className="daily-links__brand">
        <BrandIcon />
        <span>{shopIdentity.name}</span>
      </div>
      <DailyLink href={START_PAGE_PATH} label={START_PAGE_LABEL} />
      {visibleCollections.map((slug) => (
        <DailyLink
          count={sumOf(counts.filter(({ queue }) => queue.collection === slug))}
          href={listUrl(slug)}
          key={slug}
          label={getTranslation(payload.collections[slug].config.labels.plural, i18n)}
        />
      ))}
    </div>
  );
}
