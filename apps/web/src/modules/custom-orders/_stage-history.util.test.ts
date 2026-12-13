import assert from "node:assert/strict";
import test from "node:test";

import { historyMove, stageFromHistoryState } from "./_stage-history.util";

test("a forward move pushes an entry", () => {
  assert.deepEqual(historyMove("base", "matrix", false), { kind: "push" });
});

test("an in-app back move rewinds history by the stage distance", () => {
  assert.deepEqual(historyMove("review", "base", false), { delta: -3, kind: "go" });
  assert.deepEqual(historyMove("placements", "matrix", false), { delta: -1, kind: "go" });
});

test("a move caused by the Back button touches nothing", () => {
  assert.deepEqual(historyMove("matrix", "base", true), { kind: "none" });
});

test("no stage change touches nothing", () => {
  assert.deepEqual(historyMove("matrix", "matrix", false), { kind: "none" });
});

test("only a known stage is read back from history", () => {
  assert.equal(stageFromHistoryState({ customOrderStage: "placements" }), "placements");
  assert.equal(stageFromHistoryState({ customOrderStage: "nope" }), null);
  assert.equal(stageFromHistoryState(null), null);
  assert.equal(stageFromHistoryState("review"), null);
});
