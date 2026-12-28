import { assetUrl } from "./static-assets.util";

export const fallbackNavigation = [
  { label: "خانه", newTab: false, url: "/" },
  { label: "فروشگاه", newTab: false, url: "/shop" },
  { label: "سفارش اختصاصی", newTab: false, url: "/custom-order" },
  { label: "مجله", newTab: false, url: "/blogs" },
  { label: "نمونه‌کارها", newTab: false, url: "/portfolio" },
  { label: "درباره ما", newTab: false, url: "/about-us" },
  { label: "تماس با ما", newTab: false, url: "/contact" },
] as const;

export const siteAssets = {
  aboutPoster: assetUrl("/kolahatbox/about-poster.jpg"),
  /** The banner of the home page until staff choose a photo. */
  bannerDefault: assetUrl("/kolahatbox/banner-default.jpg"),
  grayHat: assetUrl("/kolahatbox/gray-hat.png"),
  heroBackground: assetUrl("/kolahatbox/hero-bg.png"),
  orangeHat: assetUrl("/kolahatbox/orange-hat.png"),
  outlineWave: assetUrl("/kolahatbox/outline-wave.svg"),
  star: assetUrl("/kolahatbox/star.png"),
} as const;

/**
 * The KolahatBox identity package, served as-is from `public/brand/`. The marks are vectors, so they skip the
 * raster pipeline in `assets/source/`; `public/brand/README.md` lists every variant and when to use it.
 */
export const brandAssets = {
  /** The bare cap-and-box mark in orange: the header logo on the white page. */
  brandmark: "/brand/svg/kolahatbox-brandmark-color.svg",
  /** The bare cap-and-box mark in carbon, for quiet placeholders. */
  brandmarkBlack: "/brand/svg/kolahatbox-brandmark-black.svg",
  /** The bare cap-and-box mark in white: the header logo over the blue home hero, where orange reads weakly. */
  brandmarkWhite: "/brand/svg/kolahatbox-brandmark-white.svg",
  /** The Latin wordmark in carbon, the second line of the brand placeholder (as a mask). */
  wordmarkBlack: "/brand/svg/kolahatbox-wordmark-black.svg",
  /** The orange rounded tile with the white mark: the site's logo in the menu and the footer. */
  microMark: "/brand/svg/kolahatbox-micro-mark-color.svg",
  /** A 1024px raster of the micro-mark for structured data, which wants a bitmap logo. */
  organizationLogo: "/brand/png/kolahatbox-micro-mark-color.png",
} as const;

export const portfolioImages = [
  "b5a3952bf12ec16ef0dfb92bac90e9fa1a73d6e5.png",
  "dd859fb93c1f34fa215efd72411f8cf521b61926.png",
  "8e6e296bb9e7125578404459a758cbbf2e4517fb.png",
  "2f6de647cd6bb6c92ceb9af7cbfb1824558489ae.png",
  "9c003407313408e36896461d7ba6bf9d272215bc.png",
  "0e637a06e204e4302a772801d867e5ae229a5cd6.png",
  "b35d7d6f19fe3c443b49e9d1f3d485ecee90700c.png",
  "be70c767e2b8219267b67e2c9b7692699023601e.png",
  "c2b3450a855228169b169dcd1225e69ad7b2bd47.png",
  "1ab7ebf8bfecc8e277232580aefac9098ee00096.png",
  "d984b3fb45a22cb639aacbccaa72be85d57dc553.png",
].map((name) => assetUrl(`/kolahatbox/brand-story/${name}`));

export const storeDescription =
  "فروشگاه تخصصی کلاه با خرید تکی و قیمت‌گذاری شفاف برای تعداد بالاتر.";
