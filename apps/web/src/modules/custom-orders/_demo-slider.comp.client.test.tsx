import assert from "node:assert/strict";
import test from "node:test";

import { I18nProvider } from "@heroui/react";
import { renderToStaticMarkup } from "react-dom/server";

import { CustomOrderDemoSlider } from "./_demo-slider.comp.client";

test("the demo slider keeps its left-to-right axis under the storefront's RTL locale", () => {
  const markup = renderToStaticMarkup(
    <I18nProvider locale="fa-IR">
      <CustomOrderDemoSlider
        className=""
        label="جابه‌جایی افقی"
        maxValue={1}
        minValue={-1}
        onChange={() => {}}
        step={0.01}
        value={0.2}
      />
    </I18nProvider>,
  );

  // Under fa-IR, React Aria would mirror the axis: the right arrow would lower
  // the value and the fill would start at the right end, against the preview.
  assert.match(markup, /left:60%/);
  assert.match(markup, /aria-valuetext="0\.2"/);
});
