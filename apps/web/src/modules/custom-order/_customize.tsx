"use client";

import { Button, cn, Label, Radio, RadioGroup, Slider } from "@heroui/react";
import { FileTrigger } from "react-aria-components";

import {
  FormField,
  FormNumberInput,
  FormSelect,
} from "@/shared/ui/form-controls";
import { parseNumber } from "@nexload-sdk/persian/digits";

import type { FieldSetter, FormState } from "./_types";
import type { LogoPlacement } from "./custom-order-data";

import { SectionTitle } from "./_section-title";
import {
  colors,
  demoOptions,
  materials,
  placements,
} from "./custom-order-data";

export function Customize({
  form,
  set,
  onUpload,
}: {
  form: FormState;
  set: FieldSetter;
  onUpload: (file: File | undefined) => void;
}) {
  return (
    <div>
      <SectionTitle
        text="ترکیب‌ها و محدوده‌ها فقط نمونهٔ دمو هستند؛ قابلیت تولید هنوز تأیید نشده است."
        title="جزئیات طراحی"
      />
      <FormSelect
        className="mb-5"
        label="متریال"
        onChange={(value) => {
          if (value !== null) set("material", value as FormState["material"]);
        }}
        options={materials
          .filter((m) => demoOptions[form.model]?.materials.includes(m))
          .map((item) => ({ id: item, label: item }))}
        value={form.material}
      />
      <RadioGroup
        className="mb-5"
        onChange={(value) => set("color", value as FormState["color"])}
        orientation="horizontal"
        value={form.color}
      >
        <Label className="type-body font-semibold">رنگ</Label>
        <div className="mt-2 flex flex-wrap gap-2">
          {colors
            .filter((c) => demoOptions[form.model]?.colors.includes(c.id))
            .map((item) => (
              <Radio
                key={item.id}
                aria-label={item.title}
                className={({ isSelected }) =>
                  cn(
                    "size-control-sm data-[focus-visible=true]:ring-accent m-0 cursor-pointer rounded-full border-4 outline-none data-[focus-visible=true]:ring-2",
                    isSelected ? "border-accent" : "border-transparent",
                  )
                }
                style={{ backgroundColor: item.value }}
                value={item.id}
              />
            ))}
        </div>
      </RadioGroup>
      <div className="mb-5">
        <p className="type-body font-semibold">لوگو</p>
        <FileTrigger
          acceptedFileTypes={["image/png", "image/jpeg", "image/webp"]}
          onSelect={(files) => onUpload(files?.[0])}
        >
          <Button className="mt-2" variant="secondary">
            انتخاب فایل لوگو
          </Button>
        </FileTrigger>
        {form.logoName ? (
          <span className="text-success-soft-foreground mt-2 block type-caption">
            {form.logoName}
          </span>
        ) : null}
      </div>
      <RadioGroup
        onChange={(value) => set("placement", value as LogoPlacement)}
        value={form.placement}
      >
        <Label className="type-body font-semibold">جایگاه لوگو</Label>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {placements
            .filter((p) => demoOptions[form.model]?.placements.includes(p.id))
            .map((item) => (
              <Radio
                key={item.id}
                className={({ isSelected }) =>
                  cn(
                    "rounded-control data-[focus-visible=true]:ring-accent m-0 block cursor-pointer border p-3 text-start type-body outline-none data-[focus-visible=true]:ring-2",
                    isSelected ? "border-accent bg-accent/10" : "border-border",
                  )
                }
                value={item.id}
              >
                <b className="block">{item.title}</b>
                <small className="text-muted">{item.description}</small>
              </Radio>
            ))}
        </div>
      </RadioGroup>
      <DemoSlider
        className="mt-5"
        dir="rtl"
        label="اندازهٔ نمایشی لوگو"
        maxValue={1}
        minValue={0.3}
        onChange={(value) => set("logoScale", value)}
        step={0.05}
        value={form.logoScale}
      />
      <p className="text-muted mt-3 type-caption">
        ویرایش سادهٔ دمو: جای لوگو را با کنترل‌های افقی و عمودی تنظیم کنید. این
        محدوده‌ها اندازهٔ تولید نیستند.
      </p>
      <DemoSlider
        className="mt-4"
        dir="ltr"
        label="جابه‌جایی افقی"
        maxValue={1}
        minValue={-1}
        onChange={(value) => set("logoOffset", value)}
        step={0.01}
        value={form.logoOffset}
      />
      <DemoSlider
        className="mt-4"
        dir="ltr"
        label="جابه‌جایی عمودی"
        maxValue={1}
        minValue={-1}
        onChange={(value) => set("logoY", value)}
        step={0.01}
        value={form.logoY}
      />
      <p className="text-muted type-caption">
        فقط PNG، JPEG و WebP تا ۵ مگابایت؛ محدودیت فنی همین دمو.
      </p>
      <FormField
        className="mt-4"
        label="تعداد"
        onChange={(value) => set("quantity", parseNumber(value) ?? 0)}
        value={String(form.quantity)}
      >
        <FormNumberInput />
      </FormField>
    </div>
  );
}

type DemoSliderProps = {
  className: string;
  /** The offsets run left to right like the preview; the scale follows the page. */
  dir: "ltr" | "rtl";
  label: string;
  maxValue: number;
  minValue: number;
  onChange: (value: number) => void;
  step: number;
  value: number;
};

/** A one-thumb demo slider with a visible label. */
function DemoSlider({ className, label, onChange, ...props }: DemoSliderProps) {
  return (
    <Slider
      className={cn("w-full", className)}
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
