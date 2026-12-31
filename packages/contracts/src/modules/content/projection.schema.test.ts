import assert from "node:assert/strict";
import test from "node:test";

import { homeSectionKeys, homeSections } from "@repo/schema/content/home-sections";
import * as z from "zod";

import { homePageProjectionSchema, homeSectionProjectionSchema } from "./projection.schema";

test("the home page can show every section in every variant it has", async () => {
  const sections = homeSectionKeys.flatMap((key) => homeSections[key].variants.map((variant) => ({ key, variant, })));
  const home = homePageProjectionSchema.parse({ bannerImage: null, heroVariant: "compact", sections, });

  assert.deepEqual(home.sections, sections);
  assert.deepEqual(await z.encodeAsync(homePageProjectionSchema, home), home);
});

test("a section with a variant of another section is refused", () => {
  assert.equal(homeSectionProjectionSchema.safeParse({ key: "banner", variant: "band", }).success, false);
  assert.equal(homeSectionProjectionSchema.safeParse({ key: "hero", variant: "full", }).success, false);
});
