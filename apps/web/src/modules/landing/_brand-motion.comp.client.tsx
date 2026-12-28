"use client";

import type { ReactNode } from "react";

import { Button } from "@heroui/react";
import { Pause, Play } from "@solar-icons/react-perf/category/video/Linear";
import { useState } from "react";

/** The moving rows of logos and the button that stops them, for touch and keyboard too. A row under reduced motion stands still already. */
export function BrandMotion({ children }: { children: ReactNode }) {
  const [isPaused, setIsPaused] = useState(false);
  const Icon = isPaused ? Play : Pause;

  return (
    <div className="grid gap-4" data-marquee-paused={isPaused || undefined}>
      {children}
      <div className="site-container flex justify-end motion-reduce:hidden">
        <Button
          aria-label={isPaused ? "ادامه حرکت نشان‌ها" : "توقف حرکت نشان‌ها"}
          className="size-control-sm min-w-control-sm rounded-soft"
          isIconOnly
          onPress={() => setIsPaused(!isPaused)}
          variant="secondary"
        >
          <Icon aria-hidden="true" className="size-5" />
        </Button>
      </div>
    </div>
  );
}
