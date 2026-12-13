export type AuthFormSkeletonProps = {
  /** How many label-and-field rows the form has. */
  fields?: number;
  /** Whether the rows sit two to a line from sm, as the name fields do. */
  isPaired?: boolean;
  /** Whether the title and its line load with the form (the sign-in card titles its own step). */
  withHeading?: boolean;
};

/**
 * The shape of an auth form while it loads: the same rows, tall field fills and accent button as
 * the form it stands for, so nothing jumps when it arrives. Flat: the fields' grey on the card's
 * faint fill, nothing else.
 */
export function AuthFormSkeleton({
  fields = 1,
  isPaired = false,
  withHeading = false,
}: AuthFormSkeletonProps) {
  return (
    <div
      aria-busy="true"
      className="grid gap-8 motion-safe:animate-pulse"
      role="status"
    >
      <span className="sr-only">در حال آماده‌سازی فرم…</span>
      {withHeading ? (
        <div aria-hidden="true" className="grid gap-3">
          <div className="rounded-soft-sm bg-surface-secondary h-7 w-44 sm:h-9 sm:w-56" />
          <div className="grid gap-2">
            <div className="rounded-soft-sm bg-surface-secondary h-4 w-full" />
            <div className="rounded-soft-sm bg-surface-secondary h-4 w-2/3" />
          </div>
        </div>
      ) : null}
      <div aria-hidden="true" className="grid gap-5">
        <div className={isPaired ? "grid gap-4 sm:grid-cols-2" : "grid gap-5"}>
          {Array.from({ length: fields }, (_, index) => (
            <div key={index} className="grid gap-2">
              <div className="rounded-soft-sm bg-surface-secondary h-4 w-24" />
              <div className="rounded-soft bg-surface-secondary h-control-lg" />
            </div>
          ))}
        </div>
        <div className="rounded-soft bg-accent/25 h-control-lg" />
      </div>
    </div>
  );
}
