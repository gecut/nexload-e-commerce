import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { ContactChannel } from "./contact-channel.types";

import { ChannelIcon } from "./channel-icon.comp";
import { ChannelLink } from "./channel-link.comp";

const telegram: ContactChannel = {
  handle: "nexload",
  href: "https://t.me/nexload",
  kind: "telegram",
  label: "تلگرام",
  placements: ["fab"],
};
const phone: ContactChannel = {
  ...telegram,
  handle: "+982100000000",
  href: "tel:+982100000000",
  kind: "phone",
  label: "تلفن",
};

test("an external channel opens in a new tab safely", () => {
  const markup = renderToStaticMarkup(
    <ChannelLink channel={telegram}>x</ChannelLink>,
  );

  assert.match(markup, /target="_blank"/);
  assert.match(markup, /rel="noopener noreferrer"/);
});

test("a phone link opens in place", () => {
  const markup = renderToStaticMarkup(
    <ChannelLink channel={phone}>x</ChannelLink>,
  );

  assert.doesNotMatch(markup, /target=|rel=/);
  assert.match(markup, /href="tel:\+982100000000"/);
});

test("an icon-only link is named by the kind label", () => {
  const markup = renderToStaticMarkup(
    <ChannelLink channel={telegram} iconOnly>
      <ChannelIcon kind="telegram" />
    </ChannelLink>,
  );

  assert.match(markup, /aria-label="تلگرام"/);
  assert.doesNotMatch(
    renderToStaticMarkup(<ChannelLink channel={telegram}>x</ChannelLink>),
    /aria-label/,
  );
});

test("every kind renders a hidden icon", () => {
  for (const kind of [
    "instagram",
    "telegram",
    "whatsapp",
    "eitaa",
    "bale",
    "rubika",
    "soroush",
    "aparat",
    "linkedin",
    "youtube",
    "x",
    "phone",
    "email",
  ] as const)
    assert.match(
      renderToStaticMarkup(<ChannelIcon kind={kind} />),
      /aria-hidden="true"/,
    );
});
