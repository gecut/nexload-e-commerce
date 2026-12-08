"use client";

import { Button, cn, Label, Radio, RadioGroup } from "@heroui/react";
import { FileTrigger } from "react-aria-components";

import {
  FormField,
  FormNumberInput,
  FormSelect,
  RadioTile,
  SectionHeader,
} from "@/shared/ui";

import type {
  CustomOrderFieldSetter,
  CustomOrderFormState,
} from "./_form.types";

import { CustomOrderDemoSlider } from "./_demo-slider.comp.client";
import {
  isCustomOrderColor,
  isCustomOrderMaterial,
  isCustomOrderPlacement,
  readCustomOrderQuantityField,
} from "./_form-values.util";
import {
  customOrderColors,
  customOrderDemoOptions,
  customOrderMaterials,
  customOrderPlacements,
} from "./studio.constants";

export function CustomOrderCustomize({
  form,
  set,
  onUpload,
}: {
  form: CustomOrderFormState;
  set: CustomOrderFieldSetter;
  onUpload: (file: File | undefined) => void;
}) {
  return (
    <div>
      <SectionHeader
        className="mb-6"
        description="ترکیب‌ها و محدوده‌ها فقط نمونهٔ دمو هستند؛ قابلیت تولید هنوز تأیید نشده است."
        title="جزئیات طراحی"
      />
      <FormSelect
        className="mb-5"
        label="متریال"
        onChange={(value) => {
          if (value !== null && isCustomOrderMaterial(value))
            set("material", value);
        }}
        options={customOrderMaterials
          .filter((m) =>
            customOrderDemoOptions[form.model]?.materials.includes(m),
          )
          .map((item) => ({ id: item, label: item }))}
        value={form.material}
      />
      <RadioGroup
        className="mb-5"
        onChange={(value) => {
          if (isCustomOrderColor(value)) set("color", value);
        }}
        orientation="horizontal"
        value={form.color}
      >
        <Label className="type-body font-semibold">رنگ</Label>
        <div className="mt-2 flex flex-wrap gap-2">
          {customOrderColors
            .filter((c) =>
              customOrderDemoOptions[form.model]?.colors.includes(c.id),
            )
            .map((item) => (
              <Radio
                key={item.id}
                aria-label={item.title}
                className="m-0"
                value={item.id}
              >
                <Radio.Content
                  className={({ isFocusVisible, isSelected }) =>
                    cn(
                      "size-control-sm m-0 cursor-pointer rounded-full transition-transform outline-none",
                      /* flat-exception: focus ring. */
                      isFocusVisible && "ring-accent ring-2",
                      isSelected && "scale-125",
                    )
                  }
                  style={{ backgroundColor: item.value }}
                />
              </Radio>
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
          <span className="text-success-soft-foreground type-caption mt-2 block">
            {form.logoName}
          </span>
        ) : null}
      </div>
      <RadioGroup
        onChange={(value) => {
          if (isCustomOrderPlacement(value)) set("placement", value);
        }}
        value={form.placement}
      >
        <Label className="type-body font-semibold">جایگاه لوگو</Label>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {customOrderPlacements
            .filter((p) =>
              customOrderDemoOptions[form.model]?.placements.includes(p.id),
            )
            .map((item) => (
              <RadioTile
                key={item.id}
                className="type-body block p-3"
                value={item.id}
              >
                <b className="block">{item.title}</b>
                <small className="text-muted type-caption">
                  {item.description}
                </small>
              </RadioTile>
            ))}
        </div>
      </RadioGroup>
      <CustomOrderDemoSlider
        className="mt-5"
        label="اندازهٔ نمایشی لوگو"
        maxValue={1}
        minValue={0.3}
        onChange={(value) => set("logoScale", value)}
        step={0.05}
        value={form.logoScale}
      />
      <p className="text-muted type-caption mt-3">
        ویرایش سادهٔ دمو: جای لوگو را با کنترل‌های افقی و عمودی تنظیم کنید. این
        محدوده‌ها اندازهٔ تولید نیستند.
      </p>
      <CustomOrderDemoSlider
        className="mt-4"
        label="جابه‌جایی افقی"
        maxValue={1}
        minValue={-1}
        onChange={(value) => set("logoOffset", value)}
        step={0.01}
        value={form.logoOffset}
      />
      <CustomOrderDemoSlider
        className="mt-4"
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
        onChange={(value) => {
          const quantity = readCustomOrderQuantityField(value);

          if (quantity !== null) set("quantity", quantity);
        }}
        value={String(form.quantity)}
      >
        <FormNumberInput />
      </FormField>
    </div>
  );
}
