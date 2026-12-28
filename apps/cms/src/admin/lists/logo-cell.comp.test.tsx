import assert from "node:assert/strict";
import test from "node:test";

import { renderCard, textOf } from "../../../test/dashboard-fixtures";
import { LogoImage } from "./logo-cell.comp.client";

type Media = Parameters<typeof LogoImage>[0]["media"];

const logo = (media: Media) => renderCard(<LogoImage media={media} />);

void test("a logo is drawn whole: from the size that keeps its shape, not from the square one", () => {
  const media = {
    sizes: { card: { url: "/api/media/file/logo-391x144.webp" }, thumbnail: { url: "/api/media/file/logo-160x160.webp" } },
    url: "/api/media/file/logo.webp",
  };
  const html = logo(media);

  assert.match(html, /<img[^>]* src="\/api\/media\/file\/logo-391x144\.webp"/u);
  assert.ok(!html.includes("160x160"));
});

void test("a logo without that size is drawn from its own file", () => {
  assert.match(logo({ url: "/api/media/file/logo.webp" }), /<img[^>]* src="\/api\/media\/file\/logo\.webp"/u);
});

void test("a logo keeps its place while it loads, and one that cannot be read is a dash", () => {
  assert.match(logo(null), /<span class="logo-cell"/u);
  assert.equal(textOf(logo(false)), "|—|");
});
