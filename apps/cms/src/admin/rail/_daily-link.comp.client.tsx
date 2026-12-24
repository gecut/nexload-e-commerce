"use client";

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

/** One row of the daily block, in the shape of Payload's own rows. */
export function DailyLink({ count = 0, href, label }: DailyLinkProps) {
  const pathname = usePathname();

  return (
    <Link
      aria-current={isCurrentPage(pathname, href) ? "page" : undefined}
      className="nav__link"
      href={href}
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
