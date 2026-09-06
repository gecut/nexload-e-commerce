"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

const frameCount = 108;
const frameSource = (index: number) => `/kolahatbox/quality-frames/frame-${String(index).padStart(3, "0")}.webp`;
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
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    readReducedMotion,
    readReducedMotionServerSnapshot,
  );

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    let currentFrame = reducedMotion ? Math.floor(frameCount / 2) : 0;
    let stopped = false;
    const frames = new Map<number, HTMLImageElement>();

    function draw(image: HTMLImageElement) {
      if (!canvas || !context) return;
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(rect.width * ratio));
      const height = Math.max(1, Math.floor(rect.height * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      context.clearRect(0, 0, width, height);
      const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
      const targetWidth = image.naturalWidth * scale;
      const targetHeight = image.naturalHeight * scale;
      context.drawImage(image, (width - targetWidth) / 2, (height - targetHeight) / 2, targetWidth, targetHeight);
    }

    function loadFrame(index: number) {
      const normalized = Math.max(0, Math.min(frameCount - 1, index));
      const cached = frames.get(normalized);
      if (cached) {
        if (cached.complete && normalized === currentFrame) draw(cached);
        return;
      }
      const image = new window.Image();
      image.decoding = "async";
      image.src = frameSource(normalized);
      image.onload = () => {
        if (!stopped && normalized === currentFrame) draw(image);
      };
      frames.set(normalized, image);
    }

    function renderCurrent() {
      loadFrame(currentFrame);
      for (let offset = 1; offset <= 3; offset += 1) {
        loadFrame(currentFrame + offset);
        loadFrame(currentFrame - offset);
      }
    }

    function showFrame(nextFrame: number) {
      if (nextFrame !== currentFrame) {
        currentFrame = nextFrame;
        renderCurrent();
      }
    }

    function onResize() {
      const image = frames.get(currentFrame);
      if (image?.complete) draw(image);
    }

    renderCurrent();
    const markers = reducedMotion
      ? []
      : Array.from({ length: frameCount, }, (_, index) => {
        const progress = index / (frameCount - 1);
        const marker = document.createElement("span");
        marker.dataset.frame = String(index);
        marker.ariaHidden = "true";
        marker.style.cssText = `position:absolute;inset-inline-start:0;inset-block-start:calc(${progress * 100}% + ${(0.5 - progress) * 100}vh);inline-size:1px;block-size:1px;pointer-events:none`;
        root.append(marker);
        return marker;
      });
    const progressObserver = new IntersectionObserver(
      (entries) => {
        const center = window.innerHeight / 2;
        const nearest = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => Math.abs(a.boundingClientRect.top - center) - Math.abs(b.boundingClientRect.top - center))[0];
        const nextFrame = Number((nearest?.target as HTMLElement | undefined)?.dataset.frame);
        if (Number.isInteger(nextFrame)) showFrame(nextFrame);
      },
      { rootMargin: "-48% 0px", },
    );
    markers.forEach((marker) => progressObserver.observe(marker));
    if (!reducedMotion) {
      window.addEventListener("resize", onResize);
    }
    return () => {
      stopped = true;
      progressObserver.disconnect();
      markers.forEach((marker) => marker.remove());
      window.removeEventListener("resize", onResize);
    };
  }, [reducedMotion]);

  return (
    <div ref={rootRef} className={reducedMotion ? "h-auto" : "relative h-[180vh]"}>
      <div className={reducedMotion ? "relative" : "sticky top-20"}>
        <canvas
          ref={canvasRef}
          aria-label="نمای چرخشی ساختار کلاه"
          className="aspect-square w-full rounded-3xl bg-surface-secondary"
          role="img"
        />
      </div>
    </div>
  );
}
