"use client";

import { useListQuery } from "@payloadcms/ui";

import { activeTab, type StatusTab, tabWhere } from "./_status-tabs.util";

/** On a phone the line of tabs is longer than the screen, and a link may open a list with the last one pressed. */
function bringIntoLine(tab: HTMLButtonElement | null) {
  const line = tab?.parentElement;

  if (!tab || !line) return;
  const { left, width } = tab.getBoundingClientRect();
  const box = line.getBoundingClientRect();

  // Not `scrollIntoView`: that would also move the page.
  line.scrollLeft += left + width / 2 - (box.left + box.width / 2);
}

/**
 * The statuses above a table. A tab takes the place of the filters of the panel and keeps the typed search. In a drawer
 * it changes only the list of that drawer.
 */
export function StatusTabs({ label, tabs }: { label: string; tabs: StatusTab[] }) {
  const { handleWhereChange, query } = useListQuery();
  const active = activeTab(query.where);

  return (
    <div aria-label={label} className="status-tabs" role="group">
      {[{ label: "همه", value: null }, ...tabs].map((tab) => (
        <button
          aria-pressed={tab.value === active}
          className="status-tabs__tab"
          key={tab.value}
          onClick={() => void handleWhereChange?.(tabWhere(tab.value))}
          ref={tab.value === active ? bringIntoLine : undefined}
          type="button"
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
