"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

import { createHatScrollSequence } from "./_hat-scroll-sequence-runtime";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onStoreChange: () => void) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

function readReducedMotion() {
  return window.matchMedia(reducedMotionQuery).matches;
}

function readReducedMotionServerSnapshot() {
  return false;
}

export function HatScrollSequence() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    readReducedMotion,
    readReducedMotionServerSnapshot,
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    return createHatScrollSequence(canvas, reducedMotion);
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="نمای چرخشی ساختار کلاه"
      className="bg-surface-secondary aspect-square w-full rounded-3xl"
      role="img"
    />
  );
}
