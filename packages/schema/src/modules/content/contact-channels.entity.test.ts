import assert from "node:assert/strict";
import test from "node:test";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import {
  contactChannelBounds,
  contactChannelKindLabels,
  contactChannelKinds,
  contactChannelPlacementLabels,
  contactChannelPlacements,
  contactChannelsEntity,
  contactChannelsRuleError,
  socialContactKinds
} from "./contact-channels.entity";

const row = { kind: "telegram", handle: "a12345", placements: ["footer"], };

test("kinds and placements keep the owner order", () => {
  assert.deepEqual([...contactChannelKinds], ["instagram", "telegram", "whatsapp", "eitaa", "bale", "rubika", "aparat", "linkedin", "phone", "email"]);
  assert.deepEqual([...contactChannelPlacements], ["banner", "fab", "footer", "contact-page"]);
});

test("every kind and placement has a label", () => {
  for (const kind of contactChannelKinds) {
    assert.ok(contactChannelKindLabels[kind]);
  }
  for (const placement of contactChannelPlacements) {
    assert.ok(contactChannelPlacementLabels[placement]);
  }
});

test("social kinds exclude phone and email", () => {
  assert.deepEqual([...socialContactKinds], contactChannelKinds.filter((kind) => kind !== "phone" && kind !== "email"));
});

test("entity accepts a valid channel row", () => {
  assert.doesNotThrow(() => contactChannelsEntity.fields.channels.schema.parse([{ kind: "telegram", handle: "a12345", bannerText: null, placements: ["banner"], }]));
});

test("entity caps the channel rows at 20 in the compiled Payload field", () => {
  const compiled = payloadFields(contactChannelsEntity).all().find((candidate) => "name" in candidate && candidate.name === "channels");

  assert.ok(compiled && "maxRows" in compiled);
  assert.equal(compiled.maxRows, contactChannelBounds.channels.maxRows);
  assert.equal(contactChannelBounds.channels.maxRows, 20);
});

test("entity rejects banner text of 61 characters", () => {
  assert.throws(() => contactChannelsEntity.fields.channels.schema.parse([{ kind: "telegram", handle: "a12345", bannerText: "x".repeat(61), placements: [], }]));
});

test("entity accepts banner text of 60 characters", () => {
  assert.doesNotThrow(() => contactChannelsEntity.fields.channels.schema.parse([{ kind: "telegram", handle: "a12345", bannerText: "x".repeat(60), placements: [], }]));
});

test("two banner rows give the banner message", () => {
  assert.equal(
    contactChannelsRuleError([{ ...row, placements: ["banner"], }, { kind: "email", handle: "a@b.com", placements: ["banner", "fab"], }]),
    "فقط یک راه ارتباطی می‌تواند در بنر بالای صفحه نمایش داده شود."
  );
});

test("an invalid handle gives its message", () => {
  assert.equal(contactChannelsRuleError([{ kind: "email", handle: "nope", }]), "نشانی ایمیل معتبر نیست.");
});

test("a repeated kind and handle gives the duplicate message", () => {
  assert.equal(
    contactChannelsRuleError([{ kind: "telegram", handle: "@a12345", }, { kind: "telegram", handle: "a12345", }]),
    "تلگرام با این شناسه دو بار وارد شده است."
  );
});

test("a valid list gives null", () => {
  assert.equal(contactChannelsRuleError([row, { kind: "email", handle: "A@b.com", placements: ["banner"], }]), null);
  assert.equal(contactChannelsRuleError([]), null);
});

test("rows without a placements key give null", () => {
  assert.equal(contactChannelsRuleError([{ kind: "telegram", handle: "a12345", }]), null);
});
