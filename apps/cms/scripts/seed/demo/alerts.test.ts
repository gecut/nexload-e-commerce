import assert from "node:assert/strict";
import test from "node:test";

import { requestDays } from "./alerts";

test("the requests spread over the days, and nobody asks before the day after joining", () => {
  assert.deepEqual(requestDays({ days: [1, 9], people: 3, }, [60, 60, 60]), [9, 5, 1]);
  assert.deepEqual(requestDays({ days: [1, 9], people: 3, }, [60, 4, 60]), [9, 3, 1]);
});
