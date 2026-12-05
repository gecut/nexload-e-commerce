"use client";

import type { FieldSetter, FormState } from "./_types";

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
      <label className="mb-5 block type-body font-semibold">
        متریال
        <select
          className="field mt-2"
          onChange={(event) =>
            set("material", event.target.value as FormState["material"])
          }
          value={form.material}
        >
          {materials
            .filter((m) => demoOptions[form.model]?.materials.includes(m))
            .map((item) => (
              <option key={item}>{item}</option>
            ))}
        </select>
      </label>
      <div className="mb-5">
        <p className="type-body font-semibold">رنگ</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {colors
            .filter((c) => demoOptions[form.model]?.colors.includes(c.id))
            .map((item) => (
              <button
                key={item.id}
                aria-label={item.title}
                aria-pressed={form.color === item.id}
                className={`size-control-sm rounded-full border-4 ${form.color === item.id ? "border-accent" : "border-transparent"}`}
                onClick={() => set("color", item.id)}
                style={{ backgroundColor: item.value }}
                type="button"
              />
            ))}
        </div>
      </div>
      <label className="mb-5 block type-body font-semibold">
        لوگو
        <input
          accept="image/png,image/jpeg,image/webp"
          className="field mt-2 p-3 type-body"
          onChange={(event) => onUpload(event.target.files?.[0])}
          type="file"
        />
        {form.logoName ? (
          <span className="text-success-soft-foreground mt-2 block type-caption">
            {form.logoName}
          </span>
        ) : null}
      </label>
      <p className="type-body font-semibold">جایگاه لوگو</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {placements
          .filter((p) => demoOptions[form.model]?.placements.includes(p.id))
          .map((item) => (
            <button
              key={item.id}
              className={`rounded-control border p-3 text-start type-body ${form.placement === item.id ? "border-accent bg-accent/10" : "border-border"}`}
              onClick={() => set("placement", item.id)}
              type="button"
            >
              <b className="block">{item.title}</b>
              <small className="text-muted">{item.description}</small>
            </button>
          ))}
      </div>
      <label className="mt-5 block type-body font-semibold">
        اندازهٔ نمایشی لوگو
        <input
          className="accent-accent mt-3 w-full"
          max="1"
          min="0.3"
          onChange={(event) => set("logoScale", Number(event.target.value))}
          step="0.05"
          type="range"
          value={form.logoScale}
        />
      </label>
      <p className="text-muted mt-3 type-caption">
        ویرایش سادهٔ دمو: جای لوگو را با کنترل‌های افقی و عمودی تنظیم کنید. این
        محدوده‌ها اندازهٔ تولید نیستند.
      </p>
      <label className="mt-4 block type-body font-semibold">
        جابه‌جایی افقی
        <input
          aria-label="جابه‌جایی افقی"
          className="mt-2 w-full"
          dir="ltr"
          max="1"
          min="-1"
          onChange={(event) => set("logoOffset", Number(event.target.value))}
          step="0.01"
          type="range"
          value={form.logoOffset}
        />
      </label>
      <label className="mt-4 block type-body font-semibold">
        جابه‌جایی عمودی
        <input
          aria-label="جابه‌جایی عمودی"
          className="mt-2 w-full"
          dir="ltr"
          max="1"
          min="-1"
          onChange={(event) => set("logoY", Number(event.target.value))}
          step="0.01"
          type="range"
          value={form.logoY}
        />
      </label>
      <p className="text-muted type-caption">
        فقط PNG، JPEG و WebP تا ۵ مگابایت؛ محدودیت فنی همین دمو.
      </p>
      <label className="mt-4 block type-body font-semibold">
        تعداد
        <input
          className="field mt-2"
          min="1"
          onChange={(event) => set("quantity", Number(event.target.value))}
          dir="ltr"
          inputMode="numeric"
          type="number"
          value={form.quantity}
        />
      </label>
    </div>
  );
}
