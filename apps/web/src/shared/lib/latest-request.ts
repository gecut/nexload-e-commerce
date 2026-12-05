export type LatestRequest = {
  /** Starts a request; the returned check is `true` while no later request has started. */
  begin(): () => boolean
};

/** Lets only the latest of several overlapping requests apply its response. */
export function createLatestRequest(): LatestRequest {
  let latest = 0;

  return {
    begin() {
      const request = ++latest;

      return () => request === latest;
    },
  };
}
