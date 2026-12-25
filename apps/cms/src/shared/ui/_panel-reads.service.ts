import type { PanelState } from "./staff-panel.hook";

import { stateAfterReload } from "./_panel-call.service";

async function readPanel<View>(load: () => Promise<View>): Promise<PanelState<View>> {
  try {
    return { kind: "ready", view: await load() };
  } catch {
    // No admin-side logger exists: `@repo/observability` logs on the server only and the CMS ships no
    // browser log transport. The CMS operation logs its own failure there; the panel only shows the state.
    return { kind: "failed" };
  }
}

/**
 * All reads of one panel. The newest one alone may show its answer: an older one that comes late would bring the old
 * view back, or take the new one away. A failed read keeps the view on the screen only while nothing says that the
 * view is out of date, and that stays said until a read succeeds.
 */
export function createPanelReads<View>(show: (update: (current: PanelState<View>) => PanelState<View>) => void) {
  let newest = 0;
  let isOutdated = false;
  let awaitsRefresh = false;

  const read = async (load: () => Promise<View>, mayKeepOldView: boolean): Promise<boolean> => {
    newest += 1;
    const current = newest;

    isOutdated ||= !mayKeepOldView;
    const next = await readPanel(load);
    const isReady = next.kind === "ready";

    if (current === newest) {
      const mayStay = !isOutdated;

      isOutdated &&= !isReady;
      show((state) => stateAfterReload(state, next, mayStay));
    }

    return isReady;
  };

  return {
    /** Drops the answer that is still on its way. */
    cancel: () => {
      newest += 1;
    },
    /** The panel refreshes the page itself, after it has read its view: the next change of the entry is that one. */
    expectRefresh: () => {
      awaitsRefresh = true;
    },
    forgetRefresh: () => {
      awaitsRefresh = false;
    },
    read,
    /** The entry has changed. A saved form makes the view old; the panel's own refresh does not. */
    readAfterChange: (load: () => Promise<View>) => {
      const isOwnRefresh = awaitsRefresh;

      awaitsRefresh = false;

      return read(load, isOwnRefresh);
    },
  };
}
