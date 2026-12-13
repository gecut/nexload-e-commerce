import assert from "node:assert/strict";
import test from "node:test";

import type { WizardStage } from "./_wizard-state.util";

import { createStageHistory, historyMove, stageFromHistoryState } from "./_stage-history.util";

test("a forward move by the visitor pushes an entry", () => {
  assert.deepEqual(historyMove("base", "matrix", "visitor", 0), { kind: "push" });
});

test("an in-app back move rewinds at most the entries this mount pushed", () => {
  assert.deepEqual(historyMove("review", "base", "visitor", 3), { kind: "rewind", steps: 3 });
  assert.deepEqual(historyMove("review", "base", "visitor", 1), { kind: "rewind", steps: 1 });
  assert.deepEqual(historyMove("placements", "matrix", "visitor", 2), { kind: "rewind", steps: 1 });
});

test("an in-app back move with no pushed entry re-marks the current entry", () => {
  assert.deepEqual(historyMove("review", "placements", "visitor", 0), { kind: "replace" });
});

test("a restore re-marks the current entry, however far it jumps", () => {
  assert.deepEqual(historyMove("base", "review", "restore", 0), { kind: "replace" });
});

test("a move caused by the Back button touches nothing", () => {
  assert.deepEqual(historyMove("matrix", "base", "pop", 1), { kind: "none" });
});

test("no stage change touches nothing", () => {
  assert.deepEqual(historyMove("matrix", "matrix", "visitor", 1), { kind: "none" });
});

test("only a known stage is read back from history", () => {
  assert.equal(stageFromHistoryState({ customOrderStage: "placements" }), "placements");
  assert.equal(stageFromHistoryState({ customOrderStage: "nope" }), null);
  assert.equal(stageFromHistoryState(null), null);
  assert.equal(stageFromHistoryState("review"), null);
});

type Entry = Record<string, unknown> | null;

/**
 * A browser tab: `/` then `/custom-order` (the arrival entry, index 1). `history.go` is asynchronous like
 * the real one: it queues the popstate until `flush()`. `wizard` stands in for the page: a pop moves its
 * stage, and every stage change runs the hook's effects (`stageChanged`, then `settle`).
 */
function harness(initialStage: WizardStage = "base") {
  const entries: Entry[] = [{ __NA: true, url: "/" }, { __NA: true, url: "/custom-order" }];
  let index = 1;
  const goCalls: number[] = [];
  const queued: number[] = [];
  const pops: WizardStage[] = [];
  const history = {
    go(delta: number) {
      goCalls.push(delta);
      const target = index + delta;

      if (target >= 0 && target < entries.length) queued.push(target);
    },
    pushState(data: unknown) {
      entries.splice(index + 1, entries.length, data as Entry);
      index += 1;
    },
    replaceState(data: unknown) {
      entries[index] = data as Entry;
    },
    get state(): Entry {
      return entries[index] ?? null;
    },
  };
  let stage = initialStage;
  const controller = createStageHistory({
    history,
    nonce: "mount-1",
    onPop: (next) => {
      pops.push(next);
      stage = next;
      controller.stageChanged(next);
      controller.settle();
    },
    stage: initialStage,
  });
  const moveTo = (next: WizardStage) => {
    stage = next;
    controller.stageChanged(next);
    controller.settle();
  };
  const restoreTo = (next: WizardStage) => {
    controller.markRestore();
    if (next !== stage) {
      stage = next;
      controller.stageChanged(next);
    }
    controller.settle();
  };
  const flush = () => {
    for (const target of queued.splice(0)) {
      index = target;
      controller.popped(entries[index] ?? null);
    }
  };
  const browserBack = () => {
    index -= 1;
    controller.popped(entries[index] ?? null);
  };

  return {
    browserBack,
    controller,
    entries,
    flush,
    goCalls,
    history,
    index: () => index,
    moveTo,
    pops,
    restoreTo,
    stage: () => stage,
  };
}

test("arrival marks the current entry and keeps Next.js keys", () => {
  const tab = harness();

  assert.equal(tab.entries.length, 2);
  assert.deepEqual(tab.entries[1], {
    __NA: true,
    customOrderDepth: 0,
    customOrderNonce: "mount-1",
    customOrderStage: "base",
    url: "/custom-order",
  });
});

test("a restore to review re-marks the arrival entry, then three in-app backs stay on the page", () => {
  const tab = harness();

  tab.restoreTo("review");
  assert.equal(tab.entries.length, 2);
  assert.equal(stageFromHistoryState(tab.entries[1]), "review");

  tab.moveTo("placements");
  tab.flush();
  tab.moveTo("matrix");
  tab.flush();
  tab.moveTo("base");
  tab.flush();

  assert.deepEqual(tab.goCalls, []);
  assert.equal(tab.index(), 1);
  assert.equal(stageFromHistoryState(tab.history.state), "base");
});

test("after a restore, forward then back never rewinds past the arrival entry", () => {
  const tab = harness();

  tab.restoreTo("placements");
  tab.moveTo("review");
  tab.moveTo("base");
  tab.flush();

  assert.deepEqual(tab.goCalls, [-1]);
  assert.equal(tab.index(), 1);
  assert.equal(stageFromHistoryState(tab.history.state), "base");
});

test("an in-app back over several stages rewinds the pushed entries and marks the target stage", () => {
  const tab = harness();

  tab.moveTo("matrix");
  tab.moveTo("placements");
  tab.moveTo("base");
  tab.flush();

  assert.deepEqual(tab.goCalls, [-2]);
  assert.equal(tab.index(), 1);
  assert.equal(stageFromHistoryState(tab.history.state), "base");
  assert.equal(tab.pops.length, 0);
});

test("an in-app back with no pushed entry never calls go and does not swallow the next Back", () => {
  const tab = harness();

  tab.restoreTo("review");
  tab.moveTo("placements");
  assert.deepEqual(tab.goCalls, []);

  tab.moveTo("review");
  tab.browserBack();

  assert.deepEqual(tab.pops, ["placements"]);
  assert.equal(tab.stage(), "placements");
});

test("the ignore counter drains after its own popstate, so the next real Back moves the stage", () => {
  const tab = harness();

  tab.moveTo("matrix");
  tab.moveTo("placements");
  tab.moveTo("matrix");
  tab.flush();
  tab.moveTo("placements");
  tab.browserBack();

  assert.deepEqual(tab.pops, ["matrix"]);
});

test("a pop onto the stage already shown changes nothing, and the next forward move still pushes", () => {
  const tab = harness();

  tab.controller.popped({ customOrderDepth: 0, customOrderNonce: "mount-1", customOrderStage: "base" });
  assert.deepEqual(tab.pops, []);

  tab.moveTo("matrix");
  assert.equal(tab.entries.length, 3);
  assert.equal(stageFromHistoryState(tab.history.state), "matrix");
});

test("a restore that keeps the stage leaves the next forward move a push", () => {
  const tab = harness();

  tab.restoreTo("base");
  tab.moveTo("matrix");

  assert.equal(tab.entries.length, 3);
});

test("a pop into an entry of another mount keeps the stage and re-marks that entry as this mount's floor", () => {
  const tab = harness();

  tab.moveTo("matrix");
  tab.controller.popped({ __NA: true, customOrderDepth: 2, customOrderNonce: "mount-0", customOrderStage: "review" });

  assert.deepEqual(tab.pops, []);
  assert.equal(stageFromHistoryState(tab.history.state), "matrix");
  assert.equal((tab.history.state as Record<string, unknown>).customOrderNonce, "mount-1");

  tab.moveTo("base");
  assert.deepEqual(tab.goCalls, []);
});

test("a pop into an entry with no stage is left to Next.js", () => {
  const tab = harness();
  const before = [...tab.entries];

  tab.controller.popped({ __NA: true });

  assert.deepEqual(tab.pops, []);
  assert.deepEqual(tab.entries, before);
});

test("settle re-marks the current entry after something else replaced its state", () => {
  const tab = harness();

  tab.moveTo("matrix");
  tab.history.replaceState({ __NA: true, tree: "refreshed" });
  tab.controller.settle();

  assert.deepEqual(tab.history.state, {
    __NA: true,
    customOrderDepth: 1,
    customOrderNonce: "mount-1",
    customOrderStage: "matrix",
    tree: "refreshed",
  });
});

test("settle leaves the entry alone while its own history.go is in flight", () => {
  const tab = harness();

  tab.moveTo("matrix");
  tab.controller.stageChanged("base");
  tab.controller.settle();

  assert.equal(stageFromHistoryState(tab.history.state), "matrix");
  tab.flush();
  assert.equal(stageFromHistoryState(tab.history.state), "base");
});
