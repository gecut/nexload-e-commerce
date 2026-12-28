/** The pages that start with the home hero: the home page and its preview in the panel. */
export function isHomePath(pathname: string): boolean {
  return pathname === "/" || pathname === "/preview/home";
}

type HeaderOnHeroState = {
  isHomePath: boolean;
  overlayOpen: boolean;
  scrolled: boolean;
};

/**
 * Whether the header floats transparent over the blue home hero, so its logo, links and icons turn
 * white. Only at the top of the home page with no menu, sheet or drawer open; anywhere else the
 * header is the white surface with dark content.
 */
export function isHeaderOnHero({ isHomePath, overlayOpen, scrolled }: HeaderOnHeroState): boolean {
  return isHomePath && !scrolled && !overlayOpen;
}
