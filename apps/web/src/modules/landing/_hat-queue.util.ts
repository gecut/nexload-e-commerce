/** Runs at most `maxRunning` tasks at once; the others wait in the order they came. */
export function createHatQueue(maxRunning: number) {
  const waiting: (() => void)[] = [];
  let runningCount = 0;

  return async <Result>(task: () => Promise<Result>): Promise<Result> => {
    if (runningCount < maxRunning) runningCount += 1;
    else await new Promise<void>((start) => waiting.push(start));

    try {
      return await task();
    } finally {
      const startNext = waiting.shift();

      // The next one takes over this place.
      if (startNext) startNext();
      else runningCount -= 1;
    }
  };
}
