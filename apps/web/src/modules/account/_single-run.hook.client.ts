"use client";

import { useRef, useState } from "react";

/** Runs one request at a time: a second press before the first render of `isPending` does nothing. */
export function useSingleRun() {
  const isRunning = useRef(false);
  const [isPending, setIsPending] = useState(false);

  async function run(
    request: () => Promise<void>,
    onRefused: (error: unknown) => void,
  ) {
    if (isRunning.current) return;
    isRunning.current = true;
    setIsPending(true);
    try {
      await request();
    } catch (error) {
      onRefused(error);
    } finally {
      isRunning.current = false;
      setIsPending(false);
    }
  }

  return { isPending, run };
}
