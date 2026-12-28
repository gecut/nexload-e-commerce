const tileClassNames = {
  icon: "admin-brand__tile admin-brand__tile--icon",
  logo: "admin-brand__tile",
} as const;

type BrandTileProps = {
  /** `logo` beside the name on the login page; `icon` in Payload's small header and nav slot. */
  size: keyof typeof tileClassNames;
};

/** The mark of the shop in the event colour on a tile in the brand colour; `pnpm brand:build` draws the file. */
export function BrandTile({ size }: BrandTileProps) {
  return (
    <span aria-hidden className={tileClassNames[size]}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small vector from public/ needs no image service. */}
      <img alt="" src="/brand-mark.svg" />
    </span>
  );
}
