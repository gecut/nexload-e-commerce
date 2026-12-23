// The Kolahat Box brandmark (cap over box), from apps/web/public/brand/svg/kolahatbox-brandmark-*.svg.
const MARK_PATH = "M 0 452 C -6 296 55 175 157 91 C 234 28 332 -8 427 1 C 564 12 672 116 706 260 L 680 274 "
  + "C 456 205 267 312 0 452 Z M 2 484 C 173 412 327 325 468 334 C 503 336 532 340 552 350 L 552 528 "
  + "C 405 429 222 427 18 496 Q 8 494 2 484 Z M 576 357 L 716 297 L 716 449 L 576 528 Z";

const tileClassNames = {
  icon: "admin-brand__tile admin-brand__tile--icon",
  logo: "admin-brand__tile",
} as const;

type BrandTileProps = {
  /** `logo` beside the name on the login page; `icon` in Payload's small header and nav slot. */
  size: keyof typeof tileClassNames;
};

/** The brandmark in event orange on the navy brand tile. */
export function BrandTile({ size }: BrandTileProps) {
  return (
    <span aria-hidden className={tileClassNames[size]}>
      <svg viewBox="0 0 780 592" xmlns="http://www.w3.org/2000/svg">
        <path d={MARK_PATH} fill="var(--kb-accent)" transform="translate(32 32)" />
      </svg>
    </span>
  );
}
