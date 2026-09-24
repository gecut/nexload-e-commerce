"use client";

import { useReducedMotion } from "@reactuses/core/useReducedMotion";
import { useEffect, useRef } from "react";


import { createHatScrollSequence } from "./_hat-scroll-sequence-runtime";

export function HatScrollSequence() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion(false);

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
