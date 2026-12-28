import assert from "node:assert/strict";
import test from "node:test";

import { homeSections } from "@repo/schema/content/home-sections";

import { defaultHomePage } from "./default-home-page.constants";
import { homePageProjectionSchema } from "./projection.schema";

test("the default home page is a valid answer with every section that is visible by default, in order", () => {
  const visible = Object.entries<{ defaultVisible: boolean; variants: readonly string[] }>(homeSections)
    .filter(([, { defaultVisible, }]) => defaultVisible)
    .map(([key, { variants, }]) => ({ key, variant: variants[0], }));

  assert.deepEqual(homePageProjectionSchema.parse(defaultHomePage), {
    bannerImage: null,
    heroVariant: "full",
    sections: visible,
  });
});
