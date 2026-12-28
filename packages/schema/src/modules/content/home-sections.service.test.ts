import assert from "node:assert/strict";
import test from "node:test";

import { heroVariantLabels, heroVariants, homeSectionKeys, homeSections, homeVariantLabels } from "./home-sections.constants";
import {
  defaultHomeSections,
  homeBannerProblem,
  type HomeSection,
  homeSectionsProblem,
  repairHomeSections
} from "./home-sections.service";

const PERSIAN_LETTER = /[\u0600-\u06ff]/u;

const defaults = (): HomeSection[] => defaultHomeSections.map((section) => ({ ...section, }));

/** The default list with one row changed. */
function withRow(key: string, changes: Record<string, unknown>): Record<string, unknown>[] {
  return defaults().map((section) => (section.key === key ? { ...section, ...changes, } : section));
}

test("the default page has every section once, in the agreed order and state", () => {
  assert.deepEqual(defaults(), [
    { key: "about", variant: "story", visible: true, },
    { key: "brands", variant: "marquee", visible: true, },
    { key: "categories", variant: "tiles", visible: true, },
    { key: "products", variant: "band", visible: true, },
    { key: "custom-order", variant: "panel", visible: true, },
    { key: "banner", variant: "split", visible: true, },
    { key: "portfolio", variant: "gallery", visible: false, },
    { key: "articles", variant: "carousel", visible: true, },
    { key: "faq", variant: "hub", visible: true, }
  ]);
});

test("staff read a Persian word for every section and variant", () => {
  for (const key of homeSectionKeys) {
    assert.match(homeSections[key].label, PERSIAN_LETTER);
    for (const variant of homeSections[key].variants) assert.match(homeVariantLabels[variant], PERSIAN_LETTER);
  }
  for (const variant of heroVariants) assert.match(heroVariantLabels[variant], PERSIAN_LETTER);
});

test("any order, any variant of a section and any visibility are accepted", () => {
  assert.equal(homeSectionsProblem(defaults()), null);
  assert.equal(homeSectionsProblem(defaults().reverse()), null);
  assert.equal(homeSectionsProblem(withRow("categories", { variant: "grid", visible: false, })), null);
  // Payload stores each row with an id of its own.
  assert.equal(homeSectionsProblem(defaults().map((section, index) => ({ ...section, id: `row-${index}`, }))), null);
});

test("a list that is not the closed list is refused with a Persian sentence", () => {
  const broken: unknown[] = [
    null,
    "about",
    [],
    defaults().slice(1),
    [...defaults(), { key: "about", variant: "story", visible: true, }],
    withRow("faq", { key: "about", variant: "story", }),
    withRow("faq", { key: "reviews", }),
    withRow("faq", { key: "toString", }),
    [...defaults(), null],
    withRow("products", { variant: "carousel", }),
    withRow("products", { variant: null, }),
    withRow("products", { visible: null, })
  ];

  for (const list of broken) assert.match(homeSectionsProblem(list) ?? "", PERSIAN_LETTER, JSON.stringify(list));
});

test("the refusal names the section that is missing, repeated or has a wrong variant", () => {
  assert.match(homeSectionsProblem(defaults().slice(0, -1)) ?? "", /پرسش‌های متداول/u);
  assert.match(homeSectionsProblem([...defaults(), ...defaults().slice(1, 2)]) ?? "", /برندها/u);
  assert.match(homeSectionsProblem(withRow("products", { variant: "tiles", })) ?? "", /محصولات تازه/u);
});

test("a good list is read as it is, without the row ids", () => {
  const stored = defaults().reverse().map((section, index) => ({ ...section, id: `row-${index}`, }));

  assert.deepEqual(repairHomeSections(stored), { repaired: false, sections: defaults().reverse(), });
});

test("a page that was never saved gets the defaults and is not a repair", () => {
  assert.deepEqual(repairHomeSections(undefined), { repaired: false, sections: defaults(), });
  assert.deepEqual(repairHomeSections(null), { repaired: false, sections: defaults(), });
});

test("a value that is no list becomes the default page", () => {
  for (const value of ["about", 3, {}, []]) {
    assert.deepEqual(repairHomeSections(value), { repaired: true, sections: defaults(), });
  }
});

test("a repair keeps the good rows and their order", () => {
  const stored = [
    { key: "faq", variant: "hub", visible: false, },
    { key: "reviews", variant: "wall", visible: true, },
    { key: "products", variant: "grid", visible: true, },
    null,
    { key: "faq", variant: "hub", visible: true, }
  ];
  const { repaired, sections, } = repairHomeSections(stored);

  assert.equal(repaired, true);
  assert.deepEqual(sections.slice(0, 2), [
    { key: "faq", variant: "hub", visible: false, },
    { key: "products", variant: "grid", visible: true, }
  ]);
  assert.deepEqual(sections.slice(2), defaults().filter(({ key, }) => key !== "faq" && key !== "products"));
  assert.equal(homeSectionsProblem(sections), null);
});

test("a repair replaces a wrong variant or visibility with the default of the section", () => {
  assert.deepEqual(repairHomeSections(withRow("articles", { variant: "tiles", })), { repaired: true, sections: defaults(), });
  assert.deepEqual(repairHomeSections(withRow("portfolio", { visible: null, })), { repaired: true, sections: defaults(), });
});

test("a banner photo is wide enough and close to 16:9", () => {
  for (const [width, height] of [[1920, 1080], [1280, 720], [1366, 768], [1920, 1050], [1920, 1110]] as const) {
    assert.equal(homeBannerProblem({ height, width, }), null, `${width}×${height}`);
  }
  for (const [width, height] of [[1279, 720], [1280, 719], [640, 360], [1920, 1280], [1080, 1920], [1920, 1040], [1920, 1120]] as const) {
    assert.match(homeBannerProblem({ height, width, }) ?? "", PERSIAN_LETTER, `${width}×${height}`);
  }
});

test("the refusal of a banner photo names its size and the wanted size", () => {
  const problem = homeBannerProblem({ height: 600, width: 800, }) ?? "";

  for (const number of ["۸۰۰", "۶۰۰", "۱۹۲۰", "۱۰۸۰"]) assert.ok(problem.includes(number), number);
});
