type Looks = {
  /** Milliseconds between two looks. */
  every: number;
  /** Where the person clicks and types. */
  page: EventTarget;
  times: number;
};

const SIGNS_OF_THE_PERSON = ["pointerdown", "keydown"];

/**
 * Looks for something that is drawn a little later and hands it over once. It gives up after so many looks, and at the
 * first click or key: then the person has gone on. The answer ends it.
 */
export function lookFor<Found>(
  find: () => Found | undefined,
  onFound: (found: Found) => void,
  { every, page, times }: Looks,
): () => void {
  let looks = 0;
  const stop = () => {
    clearInterval(interval);
    for (const type of SIGNS_OF_THE_PERSON) page.removeEventListener(type, stop, true);
  };
  const interval = setInterval(() => {
    const found = find();

    looks += 1;
    if (found !== undefined || looks === times) stop();
    if (found !== undefined) onFound(found);
  }, every);

  for (const type of SIGNS_OF_THE_PERSON) page.addEventListener(type, stop, true);

  return stop;
}
