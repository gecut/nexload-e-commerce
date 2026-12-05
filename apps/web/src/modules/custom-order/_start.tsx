"use client";

import type { FieldSetter, FormState } from "./_types";

import { SectionTitle } from "./_section-title";
import { models, templates } from "./custom-order-data";
export function Start({ form, set }: { form: FormState; set: FieldSetter }) {
  return (
    <div>
      <SectionTitle
        text="یک مدل خام انتخاب کنید یا از یک ترکیب نمونه الهام بگیرید."
        title="از کجا شروع کنیم؟"
      />
      <div className="grid gap-3">
        {templates.map((item) => (
          <button
            key={item.id}
            aria-pressed={form.template === item.id}
            className="border-border hover:border-accent flex items-center gap-3 rounded-control border p-3 text-start transition"
            onClick={() => {
              set("template", item.id);
              set(
                "model",
                item.id === "event"
                  ? "sport"
                  : item.id === "minimal"
                    ? "bucket"
                    : "classic",
              );
              set(
                "color",
                item.id === "event"
                  ? "mint"
                  : item.id === "minimal"
                    ? "sand"
                    : "navy",
              );
            }}
            type="button"
          >
            <span
              aria-hidden="true"
              className="size-12 shrink-0 rounded-t-full rounded-b-control border-b-8 border-black/15"
              style={{ backgroundColor: item.tone }}
            />
            <span>
              <b className="block">{item.title}</b>
              <small className="text-muted">{item.description}</small>
            </span>
            <span className="text-accent ms-auto">›</span>
          </button>
        ))}
      </div>
      <p className="mt-6 mb-3 type-body font-semibold">شروع از مدل خام</p>
      <div className="grid grid-cols-3 gap-2">
        {models.map((item) => (
          <button
            key={item.id}
            aria-pressed={form.template === null && form.model === item.id}
            className={`rounded-control border p-3 type-label ${form.model === item.id ? "border-accent bg-accent/10 text-accent" : "border-border"}`}
            onClick={() => {
              set("template", null);
              set("model", item.id);
            }}
            type="button"
          >
            <svg
              aria-hidden="true"
              className="text-accent mx-auto mb-2 h-10 w-16"
              viewBox="0 0 90 60"
            >
              <path
                d={
                  item.id === "bucket"
                    ? "M25 10H65L70 40L85 50H5L20 40Z"
                    : "M15 40Q15 5 45 5Q75 5 75 40L25 55H5Z"
                }
                fill="currentColor"
                opacity=".65"
              />
            </svg>
            {item.title}
          </button>
        ))}
      </div>
    </div>
  );
}
