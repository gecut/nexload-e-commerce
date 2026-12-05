/**
 * Lets one call of `run` be in flight at a time: while it runs, every other
 * call returns the same promise; after it settles, the next call runs again.
 */
export function singleFlight<T>(run: () => Promise<T>): () => Promise<T> {
  let current: Promise<T> | null = null;

  return () => {
    current ??= (async () => {
      try {
        return await run();
      } finally {
        current = null;
      }
    })();

    return current;
  };
}
