import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { MobileNavigationBody } from "./_mobile-navigation-body.comp";

const categories = [
  { id: 1, image: null, parentId: null, slug: "hats", title: "کلاه" },
  { id: 2, image: null, parentId: null, slug: "scarves", title: "شال" },
];
const navigation = [
  { label: "فروشگاه", newTab: false, url: "/shop" },
  { label: "درباره ما", newTab: false, url: "/about-us" },
];

function render(pathname: string, userName: string | null) {
  return renderToStaticMarkup(
    <MobileNavigationBody
      categories={categories}
      navigation={navigation}
      onNavigate={() => {}}
      pathname={pathname}
      userName={userName}
    />,
  );
}

test("drawer renders the account, then the page links, then the categories, and has no search form", () => {
  const html = render("/", null);
  const account = html.indexOf("ورود یا ثبت‌نام");
  const pages = html.indexOf('aria-label="صفحه‌ها"');
  const page = html.indexOf('href="/about-us"');
  const category = html.indexOf('href="/shop/c/hats"');
  const signature = html.indexOf("Powered by GecutWeb");

  assert.ok(account >= 0, "the account row is missing");
  assert.ok(account < pages, "the account row comes before the page list");
  assert.ok(pages < page, "the page links sit in the page list");
  assert.ok(page < category, "the categories come after the page links");
  // Flat: spacing, not a divider line, separates the groups.
  assert.doesNotMatch(html, /<hr/);
  assert.ok(category < signature, "the signature closes the drawer");
  assert.doesNotMatch(html, /<form/);
  assert.doesNotMatch(html, /name="q"/);
});

test("the categories are compact text links with no photos", () => {
  const html = render("/", null);
  const categories = html.slice(html.indexOf('aria-label="دسته‌ها"'));

  assert.doesNotMatch(categories.slice(0, categories.indexOf("Powered by")), /<img/);
});

test("the account row links a guest to /auth and a signed-in shopper to /profile by name", () => {
  assert.match(
    render("/", null),
    /<a[^>]*href="\/auth"[^>]*>(?:(?!<\/a>).)*ورود یا ثبت‌نام/,
  );

  const signedIn = render("/", "مریم");

  assert.match(signedIn, /<a[^>]*href="\/profile"[^>]*>(?:(?!<\/a>).)*مریم/);
  assert.doesNotMatch(signedIn, /ورود یا ثبت‌نام/);
});

test("the current category tile is marked current", () => {
  const html = render("/shop/c/hats", null);

  assert.match(
    html,
    /<a[^>]*aria-current="page"[^>]*href="\/shop\/c\/hats"|<a[^>]*href="\/shop\/c\/hats"[^>]*aria-current="page"/,
  );
  assert.doesNotMatch(
    html,
    /<a[^>]*href="\/shop\/c\/scarves"[^>]*aria-current/,
  );
});

test("every page link has an icon, the current one in the accent", () => {
  const html = render("/about-us", null);
  const links = html.slice(html.indexOf('aria-label="صفحه‌ها"'), html.indexOf('aria-label="دسته‌ها"'));
  const rows = links.match(/<a[^>]*>(?:(?!<\/a>).)*<\/a>/g) ?? [];
  const current = rows.find((row) => row.includes('aria-current="page"')) ?? "";

  assert.equal(rows.length, navigation.length);
  for (const row of rows) assert.match(row, /<svg/);
  assert.match(current, /درباره ما/);
  assert.match(current, /\btext-accent\b/);
  assert.match(current, /\bfont-semibold\b/);
});
