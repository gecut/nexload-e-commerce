"use client";

import { cn, I18nProvider, Label, Slider } from "@heroui/react";

export type CustomOrderDemoSliderProps = {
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
 * like the preview; HeroUI's fill does not mirror in RTL. The storefront's
 * fa-IR locale would mirror React Aria's thumb position and arrow keys, so
 * the slider keeps an LTR locale of its own.
 */
export function CustomOrderDemoSlider({
  className,
  label,
  onChange,
  ...props
}: CustomOrderDemoSliderProps) {
  return (
    <I18nProvider locale="en-US">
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
    </I18nProvider>
  );
}
