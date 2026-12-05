import { BRAND_NAME } from "./labels";
import { assetUrl } from "./static-assets";

export const fallbackNavigation = [
  { label: "خانه", newTab: false, url: "/", },
  { label: "فروشگاه", newTab: false, url: "/shop", },
  { label: "مجله", newTab: false, url: "/blogs", },
  { label: "نمونه‌کارها", newTab: false, url: "/portfolio", },
  { label: "درباره ما", newTab: false, url: "/about-us", },
  { label: "تماس با ما", newTab: false, url: "/contact", },
] as const;

export const siteAssets = {
  aboutPoster: assetUrl("/kolahatbox/about-poster.jpg"),
  blogHero: assetUrl("/kolahatbox/blog-hero.webp"),
  grayHat: assetUrl("/kolahatbox/gray-hat.png"),
  heroBackground: assetUrl("/kolahatbox/hero-bg.png"),
  heroPerson: assetUrl("/kolahatbox/hero-person.png"),
  logo: assetUrl("/kolahatbox/logo.png"),
  orangeHat: assetUrl("/kolahatbox/orange-hat.png"),
  outlineWave: assetUrl("/kolahatbox/outline-wave.svg"),
  star: assetUrl("/kolahatbox/star.png"),
} as const;

export const brandLogos = [
  "1f1acb614ef91eb3832b69eb918f0208aa7480ca.png",
  "290c29b78f613ee1f9efc09d08393c964757f0bb.png",
  "88b3c87c55ef5753d9a78e45aef4d219c86a8843.png",
  "91be6524233631974c49e17393a43726e9680864.png",
  "afc7cbd15be18beb1d44d0845b09bf3cff953c7b.png",
].map((name) => assetUrl(`/kolahatbox/brands/${name}`));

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

export const defaultStoreName = BRAND_NAME;

export const storeDescription =
  "فروشگاه تخصصی کلاه با خرید تکی و قیمت‌گذاری شفاف برای تعداد بالاتر.";
