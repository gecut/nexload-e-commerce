"use client";

import type { MouseEvent } from "react";

import { Link } from "@payloadcms/ui";
import { usePathname } from "next/navigation";

import { COUNT_FAILED } from "@/admin/work-queues/queues.constants";
import { START_PAGE_PATH } from "@/shared/lib/daily-collections.constants";
import { formatStaffNumber } from "@/shared/lib/staff-format.util";

type DailyLinkProps = {
  /** Work that waits in this list; null when it could not be counted. */
  count?: number | null;
  href: string;
  label: string;
};

// Payload's own rule: a list is also the current page while one of its documents is open. `/admin` begins every address.
const isCurrentPage = (pathname: string, href: string) => (
  pathname === href || (href !== START_PAGE_PATH && pathname.startsWith(`${href}/`))
);

/** `Link` acts on the click after this and would open the page inside the page. Without it the browser loads anew. */
const leaveToBrowser = (event: MouseEvent) => {
  event.stopPropagation();
};

/**
 * One row of the daily block, in the shape of Payload's own rows.
 *
 * The link of the open list means "show all of it again". Payload keeps the old filter and the typed search while the
 * path stays the same, so the table would show every row under a pressed status tab. A new load drops both.
 */
export function DailyLink({ count = 0, href, label }: DailyLinkProps) {
  const pathname = usePathname();
  const isOpenList = pathname === href && href !== START_PAGE_PATH;

  return (
    <Link
      aria-current={isCurrentPage(pathname, href) ? "page" : undefined}
      className="nav__link"
      href={href}
      onClickCapture={isOpenList ? leaveToBrowser : undefined}
      prefetch={false}
    >
      <span className="nav__link-label">{label}</span>
      {count === null && (
        <span className="rail-count" title={COUNT_FAILED}>
          <span aria-hidden="true">؟</span>
          <span className="rail-count__help">{COUNT_FAILED}</span>
        </span>
      )}
      {count !== null && count > 0 && <span className="rail-count">{formatStaffNumber(count)}</span>}
    </Link>
  );
}
