"use client";

import type { CSSProperties } from "react";

export type ProgressiveBlurPosition =
  | "both"
  | "bottom"
  | "left"
  | "right"
  | "sides"
  | "top";

export type ProgressiveBlurProps = {
  blurLevels?: number[];
  className?: string;
  height?: string;
  position?: ProgressiveBlurPosition;
  size?: string;
  style?: CSSProperties;
  width?: string;
};

const DEFAULT_BLUR_LEVELS = [0.5, 1, 2, 4, 8, 16, 24, 32];

type SingleDirection = "bottom" | "left" | "right" | "top";

function renderBlurLayers(dir: SingleDirection, blurLevels: number[]) {
  const direction =
    dir === "bottom"
      ? "to bottom"
      : dir === "top"
        ? "to top"
        : dir === "right"
          ? "to right"
          : "to left";

  const intermediateCount = Math.max(0, blurLevels.length - 2);
  const step = 100 / blurLevels.length;

  return (
    <>
      {/* Initial soft blur layer */}
      <div
        className="absolute inset-0"
        style={{
          backdropFilter: `blur(${blurLevels[0]}px)`,
          maskImage: `linear-gradient(${direction}, rgba(0,0,0,0) 0%, rgba(0,0,0,1) ${step}%, rgba(0,0,0,1) ${step * 2}%, rgba(0,0,0,0) ${step * 3}%)`,
          WebkitBackdropFilter: `blur(${blurLevels[0]}px)`,
          WebkitMaskImage: `linear-gradient(${direction}, rgba(0,0,0,0) 0%, rgba(0,0,0,1) ${step}%, rgba(0,0,0,1) ${step * 2}%, rgba(0,0,0,0) ${step * 3}%)`,
          zIndex: 1,
        }}
      />

      {/* Intermediate progressive layers */}
      {Array.from({ length: intermediateCount }).map((_, index) => {
        const blurIndex = index + 1;
        const startPercent = blurIndex * step;
        const midPercent = (blurIndex + 1) * step;
        const endPercent = (blurIndex + 2) * step;
        const endFade = Math.min(100, (blurIndex + 3) * step);

        const gradient = `linear-gradient(${direction}, rgba(0,0,0,0) ${startPercent}%, rgba(0,0,0,1) ${midPercent}%, rgba(0,0,0,1) ${endPercent}%, rgba(0,0,0,0) ${endFade}%)`;

        return (
          <div
            key={`blur-layer-${index}`}
            className="absolute inset-0"
            style={{
              backdropFilter: `blur(${blurLevels[blurIndex]}px)`,
              maskImage: gradient,
              WebkitBackdropFilter: `blur(${blurLevels[blurIndex]}px)`,
              WebkitMaskImage: gradient,
              zIndex: index + 2,
            }}
          />
        );
      })}

      {/* Terminal intense blur layer */}
      <div
        className="absolute inset-0"
        style={{
          backdropFilter: `blur(${blurLevels[blurLevels.length - 1]}px)`,
          maskImage: `linear-gradient(${direction}, rgba(0,0,0,0) ${100 - step}%, rgba(0,0,0,1) 100%)`,
          WebkitBackdropFilter: `blur(${blurLevels[blurLevels.length - 1]}px)`,
          WebkitMaskImage: `linear-gradient(${direction}, rgba(0,0,0,0) ${100 - step}%, rgba(0,0,0,1) 100%)`,
          zIndex: blurLevels.length,
        }}
      />
    </>
  );
}

export function ProgressiveBlur({
  blurLevels = DEFAULT_BLUR_LEVELS,
  className = "",
  height,
  position = "bottom",
  size,
  style,
  width,
}: ProgressiveBlurProps) {
  if (position === "sides") {
    const horizontalWidth = width ?? size ?? "12%";

    return (
      <>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 inset-s-0 z-10 overflow-hidden ${className}`}
          style={{ width: horizontalWidth, ...style }}
        >
          {renderBlurLayers("right", blurLevels)}
        </div>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 inset-e-0 z-10 overflow-hidden ${className}`}
          style={{ width: horizontalWidth, ...style }}
        >
          {renderBlurLayers("left", blurLevels)}
        </div>
      </>
    );
  }

  if (position === "both") {
    const verticalHeight = height ?? size ?? "25%";

    return (
      <>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 z-10 overflow-hidden ${className}`}
          style={{ height: verticalHeight, ...style }}
        >
          {renderBlurLayers("top", blurLevels)}
        </div>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 overflow-hidden ${className}`}
          style={{ height: verticalHeight, ...style }}
        >
          {renderBlurLayers("bottom", blurLevels)}
        </div>
      </>
    );
  }

  const isHorizontal = position === "left" || position === "right";
  const positionClasses =
    position === "left"
      ? "inset-y-0 inset-e-0"
      : position === "right"
        ? "inset-y-0 inset-s-0"
        : position === "top"
          ? "inset-x-0 top-0"
          : "inset-x-0 bottom-0";

  const dimensionStyle: CSSProperties = isHorizontal
    ? { width: width ?? size ?? "12%" }
    : { height: height ?? size ?? "25%" };

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute z-10 overflow-hidden ${positionClasses} ${className}`}
      style={{ ...dimensionStyle, ...style }}
    >
      {renderBlurLayers(position, blurLevels)}
    </div>
  );
}
