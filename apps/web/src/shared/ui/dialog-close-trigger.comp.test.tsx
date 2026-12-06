import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import {
  AlertDialogCloseTrigger,
  ModalCloseTrigger,
} from "./dialog-close-trigger.comp";

test("the modal close button is named «بستن», not the English default", () => {
  const html = renderToStaticMarkup(<ModalCloseTrigger />);

  assert.match(html, /<button[^>]*aria-label="بستن"/);
  assert.doesNotMatch(html, /aria-label="Close"/);
});

test("the alert dialog close button is named «بستن», not the English default", () => {
  const html = renderToStaticMarkup(<AlertDialogCloseTrigger />);

  assert.match(html, /<button[^>]*aria-label="بستن"/);
  assert.doesNotMatch(html, /aria-label="Close"/);
});
