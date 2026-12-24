import { unstable_rethrow } from "next/navigation";

import { currentCmsLogger } from "@/shared/lib";

import type { ShopWidgetSlug } from "./dashboard.config";

export type WidgetResult<Data> = { data: Data; status: "ready" } | { status: "failed" };

/**
 * Reads the data of one widget. An error in a widget would break the whole start page, so a failed read becomes a
 * result that the card shows as one sentence, and one log line.
 */
export async function loadWidget<Data>(
  slug: ShopWidgetSlug,
  load: () => Promise<Data>,
): Promise<WidgetResult<Data>> {
  try {
    return { data: await load(), status: "ready" };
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
