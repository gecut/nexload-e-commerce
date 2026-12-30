import assert from "node:assert/strict";
import test from "node:test";

import { runLook } from "@test/run-look";
import { useState } from "react";

import { useReturnedFocus } from "./returned-focus.hook.client";

type After = "button disabled" | "button gone" | "nothing";

function Form({ after }: { after: After }) {
  const [step, setStep] = useState<"done" | "pending" | "start">("start");
  const place = useReturnedFocus<HTMLDivElement>(step === "pending");

  return (
    <>
      <div ref={place}>
        <input aria-label="کد" disabled={step === "pending"} />
        {step === "done" && after === "button gone" ? null : (
          <button disabled={step === "done" && after === "button disabled"} onClick={() => setStep("pending")} type="button">فرستادن</button>
        )}
      </div>
      <button onClick={() => setStep("done")} type="button">پاسخ</button>
    </>
  );
}

const focused = () => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent;

async function run(after: After, from: () => HTMLElement | null) {
  const page = await runLook(<Form after={after} />);

  await page.act(() => from()?.focus());
  await page.press("فرستادن");
  // What a browser does with the focus of a field that is disabled.
  if (document.activeElement?.matches(":disabled")) (document.activeElement as HTMLElement).blur();
  await page.press("پاسخ");
  const now = focused();

  await page.close();

  return now;
}

test("a field that was locked while the request was on its way gets the focus back", async () => {
  assert.equal(await run("nothing", () => document.querySelector("input")), "کد");
});

test("a button that the answer took away or disabled leaves the focus to the first field", async () => {
  assert.equal(await run("button gone", () => document.querySelector("button")), "کد");
  assert.equal(await run("button disabled", () => document.querySelector("button")), "کد");
});

test("a button that is still there keeps the focus", async () => {
  assert.equal(await run("nothing", () => document.querySelector("button")), "فرستادن");
});

test("a visitor who left the field while the request was on its way is not pulled back", async () => {
  function OpenField() {
    const [isPending, setPending] = useState(false);
    const place = useReturnedFocus<HTMLDivElement>(isPending);

    return (
      <>
        <div ref={place}><input aria-label="تعداد" /></div>
        <button onClick={() => setPending(true)} type="button">فرستادن</button>
        <button onClick={() => setPending(false)} type="button">پاسخ</button>
      </>
    );
  }
  const page = await runLook(<OpenField />);

  await page.act(() => document.querySelector("input")?.focus());
  await page.press("فرستادن");
  // The keyboard of a phone was closed.
  await page.act(() => document.querySelector("input")?.blur());
  await page.press("پاسخ");

  assert.equal(document.activeElement, document.body);
  await page.close();
});

test("a block that can take the focus gets it when the pressed button is gone", async () => {
  function Item() {
    const [step, setStep] = useState<"done" | "pending" | "start">("start");
    const place = useReturnedFocus<HTMLDivElement>(step === "pending");

    return (
      <>
        <div ref={place} aria-label="سطر" tabIndex={-1}>
          {step === "done" ? null : <button onClick={() => setStep("pending")} type="button">خواندم</button>}
          <button type="button">همه</button>
        </div>
        <button onClick={() => setStep("done")} type="button">پاسخ</button>
      </>
    );
  }
  const page = await runLook(<Item />);

  await page.act(() => page.button("خواندم").focus());
  await page.press("خواندم");
  await page.press("پاسخ");

  assert.equal(focused(), "سطر");
  await page.close();
});
