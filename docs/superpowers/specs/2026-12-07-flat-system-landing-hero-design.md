# Flat system and landing hero — design

Date: 2026-12-07. Status: draft for owner approval.

## Intent

The storefront should feel **beautiful and free**: open space, light objects, nothing boxed in or
weighed down. Two pieces of work serve that:

1. **Site-wide system rules** — one radius scenario, enough touch area on everything pressable, and a
   flat design language (no shadows, no lines, except named cases).
2. **Landing hero rebuild** — a full blue, tall hero where real hats float freely next to the
   headline, ending in a soft white curve with a high-contrast arrow that points to the rest of the
   page.

The system rules ship first; the hero is built on them.

## Goals

- Every corner on the site follows one rule, so shapes feel related even where the numbers differ.
- Every pressable thing is at least 44×44 CSS px on touch, reached by padding, not by fixed heights.
- Depth comes from colour planes only. Shadows and borders disappear from resting UI.
- The hero reads as one calm, airy scene in the first second, at phone and desktop sizes.

## Non-goals

- No redesign of the other landing sections (about, quality, brands, categories, products,
  articles, FAQ) beyond what the system rules change in them.
- No new photography in this work. New hat cutouts are an owner action (below).
- No dark mode, no theme switch (owner rule, unchanged).

## Anti-goals (a failure even if it "works")

- A hero that feels busy, crowded or like a banner ad.
- Form fields that vanish on the white page once their borders go (fails WCAG 1.4.11).
- Motion that delays the headline or the first paint (LCP), or keeps moving for reduced-motion users.
- Hard-coded radius or size numbers in components instead of roles.

## Constraints

- Owner rules stay: white `#ffffff` page; no dark mode or `dark:` classes; headings weight 600, no
  `font-bold`; no eyebrows; no invented data; event colour for moments only.
- RTL only, logical properties only (`docs/design/DESIGN-SYSTEM.md` RTL section).
- Motion: only `transform` and `opacity`, enter curve `cubic-bezier(0.23, 1, 0.32, 1)`,
  `prefers-reduced-motion` stops movement.
- Stack: Next.js 16, HeroUI v3, Tailwind 4, tokens in `apps/web/src/styles/globals.css`.

## Approaches considered (hero skeleton)

1. **Floating hats** — headline and actions on the start side, cutout hats floating freely across the
   rest of the blue, curve and arrow at the bottom. Strongest sense of freedom; works with assets on
   hand. Trade-off: only two hat cutouts exist today. **Chosen by the owner.**
2. **Person breaking out of the curve** — a model photo standing across the curve. Dramatic, but the
   only person cutout is 462×513 px and would look soft at hero size.
3. **Product strip** — a slowly scrolling row of real shop products under the headline. Real data,
   but constant motion and a data dependency make the hero heavy.

## Decisions by the owner (2026-12-07)

- Hero skeleton: approach 1, floating hats.
- On a blue (accent) background, buttons are **white with accent text**. This is the one exception
  to "the accent is the only filled button colour". It applies only on accent-coloured ground.
- Hero is full accent blue, at least 90 % of the viewport tall, no grid/checker pattern.
- Hero ends in a simple, attractive curve, with a high-contrast box and an arrow pointing down at the
  very end of the hero.
- Site-wide: one radius scenario; enough touch area via padding; flat design, shadows and lines
  forbidden except in very specific cases.

## Part 1 — System rules

### 1.1 Radius scenario

Two families, chosen by what an element *is*:

| Family | Members | Radius |
| --- | --- | --- |
| Pressable | buttons, single-line text fields, search bar, chips, segmented controls, the hero arrow | soft: about 38% of the element's height, one step short of a pill (owner revision 2026-12-07: "not fully round"); tokens `--radius-soft-sm` 0.625rem, `--radius-soft` 1rem, `--radius-soft-lg` 1.25rem; `.button` computes it from its height |
| Container — small/medium | thumbnails, cards, product tiles, popovers, menus | `--radius-card`: 1rem (unchanged value) |
| Container — large | panels, sheets, drawers, section-sized blocks | `--radius-surface`: 1.5rem (unchanged value) |

Builder's call (recorded): container values stay as they are today, so no card or panel on the site
changes size. The change is that pressables move from `--radius-control` (0.75rem) to pill, and
nesting follows the rule below. `--radius-control` is kept only as the radius of multi-line
textareas and other pressable-but-multi-line boxes, then the sweep moves every single-line use to
`rounded-full` (or the `.button` / field overrides do it globally).

Nesting rule: a rounded element inside a rounded container with padding `p` uses
`max(0.5rem, outer − p)`. Implement as a utility (e.g. `radius-nested`) reading `--outer-radius` and
`--outer-padding` variables set by the container, so components do not compute numbers by hand.
Multi-line textareas are pressable but not single-line: they use the small container radius.

HeroUI primitives are restyled globally in the `@layer components` block of `globals.css`, the
pattern already used for `.button` and `.card`: `.button` and the field classes become pill, so most
pressables change without touching each use site. Components that used `rounded-control` on
something that is not pressable move to `rounded-card`.

### 1.2 Touch area

- Every pressable element is at least 44×44 CSS px on a coarse pointer (WCAG 2.5.5 AAA, Apple HIG).
  On a fine pointer the floor is the existing `control-sm` (2.25rem) for dense desktop UI.
- Size comes from padding plus `min-height`/`min-width`, never a fixed `height` that clips a long
  Persian label.
- Neighbouring targets keep at least 8px between their hit areas.
- Icon-only and text buttons whose visible box hugs the content use the existing `hit-area` utility.
- Inline links inside running text are exempt (WCAG 2.5.8 exception).

### 1.3 Flat language

Depth comes from three colour planes: page white → `surface-secondary` → accent. Resting UI has no
shadow and no border. Separation between list rows and sections comes from spacing, not hairlines.

Allowed exceptions (exhaustive):

1. **Floating layers** over content — popover, menu, drawer, sheet, toast, the sticky purchase bar:
   one shadow token, `shadow-overlay`. `shadow-surface` and `shadow-raised` are retired from
   components (product-tile hover lift becomes a colour/scale change).
2. **Form field boundaries** — a field must show a 3:1 boundary against the page (WCAG 1.4.11). Fields
   keep a 1px `--field-border` (`#8490a2`, 3.23:1 on white) or, where a filled style is used, a fill
   that itself reaches 3:1. Focus and error states also reach 3:1.
3. **Focus rings** — always visible; not decoration.
4. **Data tables** (order history, tier price tables) may keep row hairlines where columns would
   otherwise misalign when scanning. Each kept use carries a comment naming this exception.

Definition: a border is decorative unless it is one of the exceptions above. So dividers and
hairlines between rows/sections, card and panel outlines, the header's bottom hairline, avatar
rings and outlined chips all go. Replacements:

- outline buttons and outlined chips/pagination become the soft style (`surface-secondary` fill);
- the article quote's start bar (`globals.css` `border-inline-start`) becomes a `surface-secondary`
  block with the accent text colour kept;
- `tone-*` status messages keep their tinted fill and drop the border.

HeroUI's own resting shadows (`.card`, segmented indicator) are overridden to `none` in
`globals.css`; `shadow-overlay` keeps HeroUI's value as-is.

Decorative patterns (the checker grid in the hero and in the footer) are removed.

### 1.4 Documentation

Update `docs/design/DESIGN-SKILLS.md` §5 and §6 and `docs/design/DESIGN-SYSTEM.md` (radius,
elevation, borders, buttons) to state these rules, including:

- the white-on-accent button exception;
- the superseded 2026-12-06 hero decision ("keep the current composition… product artwork on the end
  side"): the new hero keeps start-aligned copy but replaces the artwork card;
- "text stands between hairlines" becomes "text stands in space; spacing separates".

## Part 2 — Landing hero

Files: `apps/web/src/modules/landing/_hero*.tsx`, `globals.css` utilities, header transparency in
`apps/web/src/modules/site-chrome/_header-bar.comp.client.tsx`.

### Layout

```
┌──────────────────────────── accent blue, full bleed ───────────────────────────┐
│ [header: transparent, white logo / links / icons; search field stays white]    │
│                                                                                │
│  کلاه مناسبت را پیدا کن…        (hat, large, tilted)                             │
│  one supporting line                        (hat, small)                        │
│  [ مشاهده فروشگاه ←  white ]  [ آشنایی با ما  ghost-white ]       (hat, medium)    │
│                                                                                │
│ ╲__________________________╭───╮_____________________________________________╱ │
│        white page           │ ↓ │  ← white pill/circle on the curve apex         │
└─────────────────────────────╰───╯───────────────────────────────────────────────┘
```

- **Size:** `min-height: 90svh` (svh so the mobile browser bar never hides the curve). Content is
  vertically centred in the space between the header and the curve.
- **Background:** `bg-accent` across the full width; text `accent-foreground`. No pattern.
- **Copy:** start-aligned on every width (§5 "a section is not centred"). Headline and line keep the
  current Persian copy. Supporting text uses `accent-foreground` at reduced opacity that still meets
  AA 4.5:1 on the accent.
- **Actions:** primary is the white button (white fill, accent text); secondary is a ghost button with
  white text and no border (white 15 % fill on hover/press). Both pill-shaped, ≥44px.
- **Hats:** cutout PNGs placed absolutely across the end side and partly behind the copy area on
  phones, at three sizes and different rotations, no shadow (flat). On phones the hats sit in the
  lower half above the curve so they never cover the headline. Today: `grayHat` and `orangeHat`
  (two slots filled, one large and one medium, composed so two hats already read as intentional —
  not as gaps); the layout has slots for up to six so new cutouts drop in without code changes
  beyond adding entries to one list. The person photo and the rotated blue card are removed; `heroPerson` is used nowhere else, so
  the asset entry and its source file go too. `grayHat` stays shared with the custom-order preview.
- **Curve:** an inline SVG at the bottom of the hero, filled with the page white, a single soft
  asymmetric arc (horizon-like), height about 3rem on phones and 5rem on desktop. The SVG is
  `aria-hidden` and scales with `preserveAspectRatio="none"` only horizontally so the arc never looks
  stretched at the apex.
- **Arrow box:** a white circle (≥56px) with an accent arrow pointing down, centred on the arc's
  apex, overlapping the blue/white edge — the very end of the hero. It is a link to `#about`; the
  about section gets `id="about"` and a `scroll-mt-*` offset equal to the header height so its title
  lands below the fixed header. Accessible name «ادامه صفحه». Highest-contrast element in the hero.

### Header over the hero

Only `/` changes behaviour. Other routes keep today's header, minus its bottom hairline (flat rule).


While the header is transparent on `/` (not scrolled, no overlay open), logo, links and icons turn
white; the mobile search field stays a white field (unchanged). Once scrolled it returns to the white
surface with dark content. With the flat rule the scrolled header loses its bottom hairline; the
white header on a white page is separated by the page content scrolling under it (my call — revisit
only if the owner finds the edge unclear).

### Motion

- Hats: a very slow float (a few px translate and ≤2° rotate, 6–10 s loops, staggered start), CSS
  keyframes on `transform`, `motion-safe:` only. No entrance animation that delays LCP: the headline
  and the first hat paint immediately.
- Arrow: one gentle bounce shortly after load, then still; press scales to 0.97.
- Reduced motion: everything static.

### Performance

- The headline is the LCP element; hats use `sizes` that match their rendered widths and only the
  largest hat is preloaded.
- Hat cutouts are 540px/500px sources; rendered widths stay ≤ 260px so 2× screens stay sharp.

## Owner actions (outside this work)

- Supply 4–6 more hat cutouts (transparent PNG, ≥1000px on the long side) of real products.

## Out of scope

- The quality section's hat scroll sequence (`_hat-scroll-sequence*`, `_hat-*` utilities) is a
  different section and stays as it is.

## Left to the builder

- Exact hat positions, sizes, rotations and float timings, tuned by eye at 375, 768, 1280 and 1440
  wide.
- Exact curve path, as long as it is one soft asymmetric arc.
- Which existing components move between radius families in the sweep, following 1.1.
- Order of the sweep across files; how to batch it.

## Verification

- `bun test` in `apps/web`, `pnpm --filter web check-types`, `pnpm --filter web lint`,
  `pnpm check-doctrine-names`.
- Browser at 375×812 and 1440×900: hero ≥ 90svh, curve and arrow visible in the first viewport on
  desktop and reachable with a short scroll on phones, header legible over blue, no CLS.
- Grep evidence: no `shadow-surface`/`shadow-raised` and no decorative `border` left in components
  except the named exceptions.
- Contrast checks: white-on-accent text, ghost button text, field borders 3:1.
