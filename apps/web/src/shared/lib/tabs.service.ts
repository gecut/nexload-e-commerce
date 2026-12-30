/** What a tab tells the others: that something changed, never what it is now. The shop answers that. */
const tabMessages = ["cart", "signed-in", "signed-out", "wishlist"] as const;

export type TabMessage = (typeof tabMessages)[number];

/**
 * The open tabs of one browser. `open` gives the channel between them, or null where there is none; a tab without it goes
 * on alone and learns of a change when it reads again.
 */
export function createTabs(open: () => BroadcastChannel | null) {
  const listeners = new Map<TabMessage, Set<() => void>>();
  let channel: BroadcastChannel | null = null;

  // One channel per tab: a second one would hear what the first one says.
  function connect(): BroadcastChannel | null {
    if (channel) return channel;
    channel = open();
    channel?.addEventListener("message", ({ data }: MessageEvent<unknown>) => {
      const message = tabMessages.find((known) => known === data);

      if (message) for (const listener of listeners.get(message) ?? []) listener();
    });

    return channel;
  }

  return {
    close: () => {
      channel?.close();
      channel = null;
    },
    listen: (message: TabMessage, listener: () => void) => {
      const known = listeners.get(message) ?? new Set();

      listeners.set(message, known.add(listener));
      connect();

      return () => {
        known.delete(listener);
      };
    },
    open: () => {
      if (listeners.size > 0) connect();
    },
    tell: (message: TabMessage) => connect()?.postMessage(message),
  };
}

const isBrowser = typeof window !== "undefined";
const tabs = createTabs(() => (isBrowser && "BroadcastChannel" in window ? new BroadcastChannel("nexload:tabs") : null));

if (isBrowser) {
  // An open channel can keep a page out of the back/forward cache, so a page that is put away has none.
  window.addEventListener("pagehide", tabs.close);
  window.addEventListener("pageshow", tabs.open);
}

/** Tells the other tabs of this browser that something changed. */
export const tellOtherTabs = tabs.tell;

/** Runs `listener` when another tab tells of `message`; returns the way to stop. */
export const onOtherTab = tabs.listen;
