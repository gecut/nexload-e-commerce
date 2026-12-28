import assert from "node:assert/strict";
import test from "node:test";

import { homePageEntity } from "./home-page.entity";
import { homeSectionKeys, homeSections } from "./home-sections.constants";
import { defaultHomeSections } from "./home-sections.service";

const { fields, } = homePageEntity;

test("the global stores the default page", () => {
  assert.equal(fields.sections.schema.safeParse(defaultHomeSections).success, true);
});

test("the global can store every variant of every section", () => {
  const rows = homeSectionKeys.flatMap((key) => homeSections[key].variants.map((variant) => ({ key, variant, visible: true, })));

  assert.equal(fields.sections.schema.safeParse(rows).success, true);
});

test("the global knows no other section, variant or hero", () => {
  assert.equal(fields.sections.schema.safeParse([{ key: "reviews", variant: "grid", visible: true, }]).success, false);
  assert.equal(fields.sections.schema.safeParse([{ key: "about", variant: "wall", visible: true, }]).success, false);
  assert.equal(fields.heroVariant.schema.safeParse("compact").success, true);
  assert.equal(fields.heroVariant.schema.safeParse("hidden").success, false);
});

test("the banner photo is optional", () => {
  assert.equal(fields.bannerImage.schema.safeParse(null).success, true);
});
