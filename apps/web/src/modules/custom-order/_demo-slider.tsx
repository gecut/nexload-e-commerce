"use client";

import { cn, Label, Slider } from "@heroui/react";

export type DemoSliderProps = {
  className: string;
  label: string;
  maxValue: number;
  minValue: number;
  onChange: (value: number) => void;
  step: number;
  value: number;
};

/**
 * A one-thumb demo slider with a visible label. The axis runs left to right
 * like the preview; HeroUI's fill does not mirror in RTL.
 */
export function DemoSlider({
  className,
  label,
  onChange,
  ...props
}: DemoSliderProps) {
  return (
    <Slider
      className={cn("w-full", className)}
      dir="ltr"
      onChange={(value) => {
        if (typeof value === "number") onChange(value);
      }}
      {...props}
    >
      <Label className="type-body font-semibold">{label}</Label>
      <Slider.Track className="mt-3">
        <Slider.Fill />
        <Slider.Thumb />
      </Slider.Track>
    </Slider>
  );
}
