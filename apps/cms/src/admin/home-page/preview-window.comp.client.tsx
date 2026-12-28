"use client";

import type { EditViewProps } from "payload";

import { LivePreviewWindow, useLivePreviewContext } from "@payloadcms/ui";
import { useEffect, useRef, useState } from "react";

import { type Box, fitDevice } from "./_fit-device.util";

/** The size of the place for the device, and a new one whenever the window or the form beside it changes. */
function usePaneSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Box>({ height: 0, width: 0 });

  useEffect(() => {
    if (!ref.current) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ height: entry.contentRect.height, width: entry.contentRect.width });
    });

    observer.observe(ref.current);

    return () => { observer.disconnect(); };
  }, []);

  return { ref, size };
}

/**
 * The preview beside the form, with one button for each device of the config. Payload's own bar stays hidden: it has
 * number boxes for size and zoom, English words, and a device that is wider than the window is cut. Here the whole
 * device always fits.
 */
export function PreviewWindow(props: EditViewProps) {
  const { breakpoints = [], isLivePreviewing, setBreakpoint, setSize, setZoom } = useLivePreviewContext();
  // Payload adds a device of its own without a size in pixels.
  const devices = breakpoints.flatMap(({ height, label, name, width }) => (
    typeof height === "number" && typeof width === "number" ? [{ height, label, name, width }] : []
  ));
  const [chosen, setChosen] = useState(devices[0]?.name);
  const device = devices.find(({ name }) => name === chosen);
  const { ref, size: pane } = usePaneSize();
  const [deviceHeight, deviceWidth] = [device?.height ?? 0, device?.width ?? 0];

  useEffect(() => {
    const fit = deviceWidth > 0 ? fitDevice(pane, { height: deviceHeight, width: deviceWidth }) : null;

    if (!fit) return;
    // `custom` is Payload's name for a size that no device of the config sets back.
    setBreakpoint("custom");
    setSize({ type: "reset", value: fit.size });
    setZoom(fit.zoom);
  }, [deviceHeight, deviceWidth, pane, setBreakpoint, setSize, setZoom]);

  return (
    <section aria-label="پیش‌نمایش صفحه اصلی" className="home-preview" hidden={!isLivePreviewing}>
      <div aria-label="اندازه صفحه" className="status-tabs" role="group">
        {devices.map(({ label, name }) => (
          <button
            aria-pressed={name === chosen}
            className="status-tabs__tab"
            key={name}
            onClick={() => { setChosen(name); }}
            type="button"
          >
            {label}
          </button>
        ))}
      </div>
      <div className="home-preview__pane" ref={ref}>
        <LivePreviewWindow {...props} />
      </div>
    </section>
  );
}
