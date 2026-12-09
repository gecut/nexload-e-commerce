import assert from "node:assert/strict";
import test from "node:test";

import { promoTags, tagFilterGroups } from "./_tag-groups.util";

const tag = (slug: string, group: "audience" | "material" | "other" | "promo" | "season" | "style") => ({
  group,
  id: slug.length,
  slug,
  title: slug,
});

const tags = [
  tag("winter", "season"),
  tag("wool", "material"),
  tag("cap", "style"),
  tag("unisex", "audience"),
  tag("bestsellers", "promo"),
  tag("misc", "other"),
];

test("filter groups follow the panel order, skip empty groups and leave promo tags out", () => {
  assert.deepEqual(
    tagFilterGroups(tags, []).map((group) => group.group),
    ["season", "material", "style", "audience", "other"],
  );
});

test("season and material open by default; a closed group opens when it holds a selection", () => {
  const groups = tagFilterGroups(tags, ["cap"]);
  const open = Object.fromEntries(groups.map((group) => [group.group, group.defaultOpen]));

  assert.deepEqual(open, { audience: false, material: true, other: false, season: true, style: true });
  assert.equal(groups.find((group) => group.group === "style")?.selectedCount, 1);
});

test("startClosed closes every group except one with a selection", () => {
  const groups = tagFilterGroups(tags, ["cap"], { startClosed: true });
  const open = Object.fromEntries(groups.map((group) => [group.group, group.defaultOpen]));

  assert.deepEqual(open, { audience: false, material: false, other: false, season: false, style: true });
});

test("promo tags are the quick chips", () => {
  assert.deepEqual(promoTags(tags).map((item) => item.slug), ["bestsellers"]);
});
