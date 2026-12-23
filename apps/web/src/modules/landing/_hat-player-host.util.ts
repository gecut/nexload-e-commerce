import { match } from "ts-pattern";

import { logBrowserFailure } from "@/shared/lib/client";

import type { HatPlayerCommand, HatPlayerReport } from "./_hat-player.job.client";
import type { HatPlayer, HatPlayerOptions } from "./_hat-player.util";

import { createHatPlayer } from "./_hat-player.util";
import { openHatCanvas2d } from "./_hat-strip-canvas.util";
import { openHatWebGl } from "./_hat-strip-webgl.util";

export type HatPlayerHostOptions = Omit<HatPlayerOptions, "canvas" | "openStrips"> & {
  canvas: HTMLCanvasElement;
};

/**
 * WebKit runs a worker's animation frames on a 15 ms timer, not with the display: measured, 1 of
 * 27 refreshes repeats a picture. There the page passes its own frames on, and none repeats. In
 * the other engines the worker keeps the pace by itself, even while the page is busy. Only
 * WebKit has GestureEvent.
 */
const workerClock = () => ("GestureEvent" in window ? "page" : "worker");

const playOnPage = (options: HatPlayerHostOptions) =>
  createHatPlayer({
    ...options,
    openStrips: () => openHatWebGl(options.canvas) ?? openHatCanvas2d(options.canvas),
  });

/**
 * Plays the hat in a worker, so decoding, uploads and drawing never wait for the page and the
 * page never waits for them. A browser that cannot do that gets the same player on the page.
 */
export function openHatPlayer(options: HatPlayerHostOptions): HatPlayer {
  const { canvas, onProgress, onReady, sources } = options;

  if (!("transferControlToOffscreen" in canvas)) return playOnPage(options);

  const worker = new Worker(new URL("./_hat-player.job.client.ts", import.meta.url));
  const send = (command: HatPlayerCommand, transfer: Transferable[] = []) => {
    worker.postMessage(command, transfer);
  };

  // A closed player must not start from a message that was already on its way.
  const listeners = new AbortController();
  const { signal } = listeners;

  let { progress, side } = options;
  let player: HatPlayer | null = null;

  const playHere = () => {
    if (player) return;

    worker.terminate();
    player = playOnPage({ ...options, progress, side });
  };

  const playInWorker = () => {
    const offscreen = canvas.transferControlToOffscreen();

    send(
      { canvas: offscreen, clock: workerClock(), progress, side, sources, type: "start" },
      [offscreen],
    );
    player = {
      dispose: () => {
        worker.terminate();
      },
      resize: (nextSide) => {
        send({ side: nextSide, type: "resize" });
      },
      seek: (nextProgress) => {
        send({ progress: nextProgress, type: "seek" });
      },
    };
  };

  const receive = ({ data }: MessageEvent<HatPlayerReport>) => {
    match(data)
      .with({ canPlay: true, type: "hello" }, playInWorker)
      .with({ canPlay: false, type: "hello" }, playHere)
      .with({ type: "progress" }, ({ loadedShare }) => {
        onProgress(loadedShare);
      })
      .with({ type: "ready" }, ({ isComplete }) => {
        onReady(isComplete);
      })
      .with({ type: "tick-wanted" }, () => {
        requestAnimationFrame((now) => {
          send({ now, type: "tick" });
        });
      })
      .exhaustive();
  };

  const onWorkerError = ({ error }: ErrorEvent) => {
    logBrowserFailure(
      "warn",
      { component: "hat-player", event: "landing.hat-worker.failed" },
      error,
      "Hat worker failed",
    );
    playHere();
  };

  worker.addEventListener("error", onWorkerError, { signal });
  worker.addEventListener("message", receive, { signal });

  // Before the worker answers, the latest size and scroll point wait here.
  return {
    dispose: () => {
      listeners.abort();
      worker.terminate();
      player?.dispose();
    },
    resize: (nextSide) => {
      side = nextSide;
      player?.resize(nextSide);
    },
    seek: (nextProgress) => {
      progress = nextProgress;
      player?.seek(nextProgress);
    },
  };
}
