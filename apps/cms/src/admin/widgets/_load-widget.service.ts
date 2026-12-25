import { unstable_rethrow } from "next/navigation";

import { currentCmsLogger, withinPanelLimit } from "@/shared/lib";

import type { ShopWidgetSlug } from "./dashboard.config";

export type WidgetResult<Data> = { data: Data; status: "ready" } | { status: "failed" };

/**
 * Reads the data of one widget. An error in a widget would break the whole start page, so a read that fails or takes
 * longer than 5 seconds becomes a result that the card shows as one sentence, and one log line.
 *
 * It opens no transaction itself, because a load may count the queues, and each count takes a connection. So `load`
 * reads the database through `panelRead` or `readPostgres`.
 */
export async function loadWidget<Data>(
  slug: ShopWidgetSlug,
  load: () => Promise<Data>,
): Promise<WidgetResult<Data>> {
  try {
    return { data: await withinPanelLimit(load), status: "ready" };
  } catch (error) {
    // Next uses errors for "not found" and for redirects. They are not failures.
    unstable_rethrow(error);
    currentCmsLogger("dashboard").warn(
      { err: error, event: "admin.widget.failed", outcome: "failure", widget: slug },
      "Start page widget failed",
    );

    return { status: "failed" };
  }
}
