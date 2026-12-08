# Blog redesign on the listing and card patterns — design

Date: 2026-12-08 · Size: small change · Surface: `apps/web` `/blogs`, `/blogs/[slug]`, landing articles row

## Intent

Bring the blog onto the two patterns recorded in `docs/design/DESIGN-SYSTEM.md` the same day:
**Card geometry** (padding and radii from the card's width) and **Listing header: question steps**
(no visible index title, question-labelled steps, a count that summarises the choices).

## Approaches

One sensible way: apply the recorded patterns. Keeping the hero band (title, sentence, decorative
hat image) would contradict the listing pattern the owner approved for the shop; a separate blog
look would split the system.

## Design (approved by the owner)

- **Index:** breadcrumb → step «درباره چه چیزی بخوانید؟» with the category chips → results. The
  `h1` «مجله کلاهت‌باکس» is `sr-only`; with a category, its title is the visible `h1`.
- **Count line:** «{n} مقاله · {category | همه | نتیجهٔ «q»}», the search field beside it on
  desktop (`md:w-80`), under it on mobile.
- **Featured:** the first article leads as a wide card («پیشنهاد سردبیر») only on the unfiltered
  first page; elsewhere every article is an equal cell.
- **`BlogCard`:** `card-fluid` geometry, muted surface, 16:10 media in `radius-inner`; meta line
  (category · date), title `type-body` semibold in two lines, excerpt two lines; the title link
  stretches over the card, so the «مطالعه مقاله» link is gone. `featured` puts media beside text
  from `md`. Grid 1 / 2 / 3 columns.
- **Article page:** breadcrumb (خانه / مجله / category / title) replaces the «بازگشت به مجله» pill;
  title `type-page-title`; meta as one muted line; related products in a 2 / 4 column grid.

## Builder's calls

- The page size stays 13 (featured + 12); on filtered or later pages that leaves one card on the
  last row at three columns. Changing it would shift pagination offsets.
- `siteAssets.blogHero` is removed with the hero; the image file and manifest entry stay.
