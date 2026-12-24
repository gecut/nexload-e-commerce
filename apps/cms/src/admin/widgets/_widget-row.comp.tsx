import type { ReactNode } from "react";

import { ChevronIcon, Link } from "@payloadcms/ui";

/** One row of a card in a `ul.widget-rows`: all of it is the link, and the arrow at its end says so. */
export function WidgetRow({ children, href }: { children: ReactNode; href: string }) {
  return (
    <li>
      <Link className="widget-row" href={href} prefetch={false}>
        {children}
        <ChevronIcon className="widget-row__arrow" direction="left" />
      </Link>
    </li>
  );
}
