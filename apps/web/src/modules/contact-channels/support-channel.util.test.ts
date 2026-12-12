import assert from "node:assert/strict";
import test from "node:test";

import type { ContactChannel } from "./contact-channel.types";

import { channelsFor } from "./channels-for.util";
import { primarySupportChannel } from "./support-channel.util";

const make = (
  kind: ContactChannel["kind"],
  placements: ContactChannel["placements"],
): ContactChannel => ({
  bannerText: null,
  handle: kind,
  href: kind,
  kind,
  label: kind,
  placements,
});

test("the phone wins over an earlier email", () => {
  const email = make("email", ["contact-page"]);
  const phone = make("phone", ["contact-page"]);

  assert.equal(primarySupportChannel([email, phone]), phone);
});

test("without a phone the first email wins; without either it is null", () => {
  const email = make("email", ["contact-page"]);

  assert.equal(
    primarySupportChannel([make("telegram", ["contact-page"]), email]),
    email,
  );
  assert.equal(primarySupportChannel([make("phone", ["footer"])]), null);
});

test("channelsFor keeps the staff order", () => {
  const a = make("telegram", ["fab"]);
  const b = make("phone", ["footer"]);
  const c = make("email", ["fab", "footer"]);

  assert.deepEqual(channelsFor([a, b, c], "fab"), [a, c]);
});
