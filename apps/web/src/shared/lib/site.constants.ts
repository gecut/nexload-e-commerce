import { shopIdentity } from "@repo/contracts/shop-identity";

import { BRAND_NAME } from "./labels.constants";
import { assetUrl } from "./static-assets.util";

export const fallbackNavigation = [
  { label: "خانه", newTab: false, url: "/" },
  { label: "فروشگاه", newTab: false, url: "/shop" },
  { label: "مجله", newTab: false, url: "/blogs" },
  { label: "درباره ما", newTab: false, url: "/about-us" },
  { label: "تماس با ما", newTab: false, url: "/contact" },
] as const;

/** The pictures of the shop itself. To change one, replace its file in `assets/source/shop/` and run `assets:build`. */
export const siteAssets = {
  /** Beside the story on the home page. */
  about: assetUrl("/shop/about.png"),
  /** The banner of the home page until staff choose a photo. */
  bannerDefault: assetUrl("/shop/banner-default.jpg"),
  /** The large and the small cut-out on the brand colour: home hero, about page and sign-in. */
  heroMain: assetUrl("/shop/hero-main.png"),
  heroSide: assetUrl("/shop/hero-side.png"),
} as const;

/** The logo files that `pnpm brand:build` draws from `brand/mark.svg`. Vectors, so they skip `assets/source/`. */
export const brandAssets = {
  /** The bare mark in the event colour: the header logo on the white page. */
  mark: "/brand/mark-color.svg",
  /** The bare mark in black, a mask for quiet placeholders. */
  markBlack: "/brand/mark-black.svg",
  /** The bare mark in white: the header logo over the home hero. */
  markWhite: "/brand/mark-white.svg",
  /** A 1024px bitmap of the tile for structured data, which wants no vector. */
  organizationLogo: "/brand/tile.png",
  /** The rounded tile with the white mark: the logo in the menu and the footer. */
  tile: "/brand/tile.svg",
} as const;

export const storeDescription = shopIdentity.description;

/** The title of the home page and of the installed app. */
export const storeTitle = `${BRAND_NAME} | ${shopIdentity.tagline}`;
