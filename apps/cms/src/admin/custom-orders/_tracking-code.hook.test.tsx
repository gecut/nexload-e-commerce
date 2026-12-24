import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { useTrackingCode } from "./_tracking-code.hook";

/** The hook as it is before a person types: the box shows the stored code. */
function untouchedBox(stored: string | null) {
  const steps: string[] = [];
  let box: ReturnType<typeof useTrackingCode> | undefined;
  const Probe = () => {
    box = useTrackingCode({
      dismiss: () => {
        steps.push("dismiss");
      },
      required: false,
      stored,
    });

    return null;
  };

  renderToStaticMarkup(<Probe />);
  assert.ok(box);

  return { box, steps };
}

void test("the button that only saves sends no unchanged code: a colleague may have saved a newer one", async () => {
  const { box, steps } = untouchedBox("1234-AB");

  await box.saveOnly(async (code) => {
    steps.push(`send ${code}`);

    return true;
  });
  assert.deepEqual(steps, ["dismiss"]);
});

void test("the button that only saves needs a code", async () => {
  const { box, steps } = untouchedBox(null);

  await box.saveOnly(async (code) => {
    steps.push(`send ${code}`);

    return true;
  });
  assert.deepEqual(steps, ["dismiss"]);
});
