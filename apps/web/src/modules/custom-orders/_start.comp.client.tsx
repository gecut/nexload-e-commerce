"use client";

import { Button } from "@heroui/react";

import { SectionHeader } from "@/shared/ui";

import type { CustomOrderFieldSetter, CustomOrderFormState } from "./_form.types";

import { customOrderModels, customOrderTemplates } from "./studio.constants";
export function CustomOrderStart({ form, set }: { form: CustomOrderFormState; set: CustomOrderFieldSetter }) {
  return (
    <div>
      <SectionHeader
        className="mb-6"
        description="یک مدل خام انتخاب کنید یا از یک ترکیب نمونه الهام بگیرید."
        title="از کجا شروع کنیم؟"
      />
      <div className="grid gap-3">
        {customOrderTemplates.map((item) => (
          <Button
            key={item.id}
            aria-pressed={form.template === item.id}
            className="border-border hover:border-accent flex h-auto w-full items-center justify-start gap-3 rounded-control border p-3 text-start whitespace-normal transition"
            onPress={() => {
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
            variant="ghost"
          >
            <span
              aria-hidden="true"
              className="size-12 shrink-0 rounded-t-full rounded-b-control border-b-8 border-black/15"
              style={{ backgroundColor: item.tone }}
            />
            <span>
              <b className="block">{item.title}</b>
              <small className="text-muted type-caption">{item.description}</small>
            </span>
            <span className="text-accent ms-auto">›</span>
          </Button>
        ))}
      </div>
      <p className="mt-6 mb-3 type-body font-semibold">شروع از مدل خام</p>
      <div className="grid grid-cols-3 gap-2">
        {customOrderModels.map((item) => (
          <Button
            key={item.id}
            aria-pressed={form.template === null && form.model === item.id}
            className={`block h-auto w-full rounded-control border p-3 type-label whitespace-normal ${form.model === item.id ? "border-accent bg-accent/10 text-accent" : "border-border"}`}
            onPress={() => {
              set("template", null);
              set("model", item.id);
            }}
            type="button"
            variant="ghost"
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
          </Button>
        ))}
      </div>
    </div>
  );
}
