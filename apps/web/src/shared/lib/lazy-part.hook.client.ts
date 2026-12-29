"use client";

import { type ComponentType, useCallback, useEffect, useRef, useState } from "react";

import { useAfterLoad } from "./after-load.hook.client";
import { logBrowserError } from "./browser-log.service.client";

type LoadedPart<Props, Handover> = { handover: Handover | undefined; Part: ComponentType<Props> };

type LazyPartOptions<Handover> = {
  /** Read right before the plain stand-in leaves: its text, its focus, what somebody pressed. */
  handover?: () => Handover | undefined;
  /** The part comes on its own only where this matches; a request always loads it. */
  media?: string;
};

/**
 * The live version of a part whose plain stand-in is in the server HTML. It comes after the page has loaded, or with
 * `request()` when somebody reaches for it. Until then, and when it cannot be loaded, the caller renders the stand-in.
 * `load` has to be the same function on every render.
 */
export function useLazyPart<Props, Handover = never>(
  load: () => Promise<ComponentType<Props>>,
  { handover, media }: LazyPartOptions<Handover> = {},
) {
  const afterLoad = useAfterLoad();
  const [loaded, setLoaded] = useState<LoadedPart<Props, Handover> | null>(null);
  const handoverRef = useRef(handover);

  useEffect(() => {
    handoverRef.current = handover;
  });

  const request = useCallback(() => {
    load().then(
      (Part) => setLoaded((current) => current ?? { handover: handoverRef.current?.(), Part }),
      (error: unknown) => logBrowserError({ component: "lazy-part", event: "web.part.load_failed" }, error, "A deferred part did not load"),
    );
  }, [load]);

  useEffect(() => {
    if (afterLoad && (media === undefined || window.matchMedia(media).matches)) request();
  }, [afterLoad, media, request]);

  return { loaded, request };
}
