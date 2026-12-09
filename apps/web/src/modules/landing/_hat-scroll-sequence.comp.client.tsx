"use client";

import { useReducedMotion } from "@reactuses/core/useReducedMotion";
import { useEffect, useRef, useState } from "react";

import { formatNumber } from "@/shared/lib";

import { preloadHatFrames } from "./_hat-frame-preload.util";
import { createHatScrollSequence } from "./_hat-scroll-sequence.util";

export function HatScrollSequence() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion(false);
  const [progress, setProgress] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  // Start preloading all assets immediately on mount / page load
  useEffect(() => {
    let active = true;

    const onProgress = (loaded: number, total: number) => {
      if (!active) return;
      const pct =
        total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
      setProgress(pct);
      if (loaded >= total) {
        setIsLoaded(true);
      }
    };

    void preloadHatFrames(onProgress).then(() => {
      if (!active) return;
      setIsLoaded(true);
    });

    return () => {
      active = false;
    };
  }, []);

  // Do not show or initialize animation until loading is complete
  useEffect(() => {
    if (!isLoaded) return;
    const canvas = canvasRef.current;

    if (!canvas) return;

    return createHatScrollSequence(canvas, reducedMotion);
  }, [isLoaded, reducedMotion]);

  // SVG circular progress parameters
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress / 100);

  return (
    // No box: the hat stands on the white page. The halo spills past the stage and the floor
    // shade sits under the brim; neither has an edge, so nothing frames the hat.
    <div className="relative isolate flex aspect-square w-full items-center justify-center">
      <div
        aria-hidden="true"
        className="hat-stage-halo pointer-events-none -z-10"
      />
      <div
        aria-hidden="true"
        className="hat-stage-floor pointer-events-none -z-10"
      />

      {/* 360-degree interactive sequence canvas (only displayed once fully loaded). The frames */}
      {/* are opaque white; multiply drops that white into the halo, so no square shows. */}
      <canvas
        ref={canvasRef}
        aria-label="نمای چرخشی ساختار کلاه"
        className={`size-full mix-blend-multiply transition-opacity duration-slow ease-standard ${
          isLoaded ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        role="img"
      />

      {/* Circular Progress Loader Overlay (visible until loading finishes) */}
      {!isLoaded && (
        <div
          aria-live="polite"
          className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center select-none"
        >
          {/* Circular Progress Bar */}
          <div className="relative flex items-center justify-center">
            {/* Ambient accent glow */}
            <div className="bg-accent/15 absolute size-28 rounded-full blur-xl motion-safe:animate-pulse" />

            <svg
              aria-label="در حال بارگذاری"
              aria-valuemax={100}
              aria-valuemin={0}
              aria-valuenow={progress}
              aria-valuetext={`${progress}%`}
              className="size-28 sm:size-32 -rotate-90 transform"
              role="progressbar"
              viewBox="0 0 100 100"
            >
              {/* Background track circle */}
              <circle
                className="stroke-border/80"
                cx="50"
                cy="50"
                fill="transparent"
                r={radius}
                strokeWidth="5"
              />
              {/* Active animated progress circle */}
              <circle
                className="stroke-accent transition-[stroke-dashoffset] duration-base ease-standard"
                cx="50"
                cy="50"
                fill="transparent"
                r={radius}
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                strokeWidth="5.5"
              />
            </svg>

            {/* Centered Persian percentage */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-sans type-page-title tracking-tight text-foreground">
                {formatNumber(progress)}٪
              </span>
            </div>
          </div>

          {/* Clean neutral status text without revealing internal sequence/frames */}
          <p className="text-muted mt-4 type-label">
            در حال آماده‌سازی...
          </p>
        </div>
      )}
    </div>
  );
}
