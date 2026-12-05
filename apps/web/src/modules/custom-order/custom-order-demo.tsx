"use client";

import { Button } from "@heroui/react";
import { useUpdateEffect } from "@reactuses/core/useUpdateEffect";
import { useEffect, useRef, useState } from "react";

import { formatNumber } from "@/shared/lib/format";
import { toEnglishDigits } from "@nexload-sdk/persian/digits";

import type { FieldSetter, FormState } from "./_types";
import type { StudioStage } from "./custom-order-data";

import { Customize } from "./_customize";
import { Details } from "./_details";
import { Preview } from "./_preview";
import { Review } from "./_review";
import { Start } from "./_start";
import { Submitted } from "./_submitted";
import {
  colors,
  demoOptions,
  materials,
  models,
  placements,
} from "./custom-order-data";

const stages: Array<{ id: StudioStage; title: string }> = [
  { id: "start", title: "شروع" },
  { id: "customize", title: "شخصی‌سازی" },
  { id: "details", title: "جزئیات سفارش" },
  { id: "review", title: "بازبینی" },
];

const initialForm: FormState = {
  model: models[0].id,
  template: null,
  material: materials[0],
  color: colors[0].id,
  placement: "front",
  logoUrl: null,
  logoName: "",
  logoScale: 0.65,
  logoOffset: 0,
  logoY: 0,
  logoFile: null,
  quantity: 50,
  notes: "",
  fullName: "",
  phone: "",
  business: "",
};

export function CustomOrderDemo() {
  const [stage, setStage] = useState<StudioStage>("start");
  const [form, setForm] = useState<FormState>(initialForm);
  const [error, setError] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  useUpdateEffect(() => {
    panel.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [stage]);

  useEffect(
    () => () => {
      if (form.logoUrl) URL.revokeObjectURL(form.logoUrl);
    },
    [form.logoUrl],
  );

  const model = models.find((item) => item.id === form.model) ?? models[0];
  const color = colors.find((item) => item.id === form.color) ?? colors[0];
  const placement =
    placements.find((item) => item.id === form.placement) ?? placements[0];
  const canContinue =
    stage === "start"
      ? Boolean(form.model)
      : stage === "customize"
        ? form.quantity >= 1
        : true;
  const set: FieldSetter = (key, value) => {
    setError("");
    setForm((current) => {
      const next = { ...current, [key]: value };

      if (key === "model") {
        const options = demoOptions[next.model];

        if (options) {
          next.material =
            materials.find((m) => options.materials.includes(m)) ??
            materials[0];
          next.color =
            colors.find((c) => options.colors.includes(c.id))?.id ??
            colors[0].id;
          next.placement = options.placements[0] ?? "front";
          next.logoOffset = 0;
          next.logoY = 0;
        }
      }

      return next;
    });
  };
  const stageIndex = stages.findIndex((item) => item.id === stage);

  function next() {
    setError("");
    if (
      stage === "customize" &&
      (!Number.isSafeInteger(form.quantity) || form.quantity < 1)
    ) {
      setError("تعداد باید حداقل یک عدد باشد.");

      return;
    }
    if (
      stage === "details" &&
      (!form.fullName.trim() ||
        !/^(?:\+98|0)?9\d{9}$/.test(toEnglishDigits(form.phone)))
    ) {
      setError("نام و شماره موبایل معتبر را وارد کنید.");

      return;
    }
    if (stage === "review") {
      setStage("submitted");

      return;
    }
    const nextStage = stages[Math.min(stageIndex + 1, stages.length - 1)];

    if (nextStage) setStage(nextStage.id);
  }

  function back() {
    setError("");
    if (stage === "submitted") {
      setStage("review");

      return;
    }
    const previousStage = stages[Math.max(stageIndex - 1, 0)];

    if (previousStage) setStage(previousStage.id);
  }

  const uploadRevision = useRef(0);
  useEffect(
    () => () => {
      uploadRevision.current += 1;
    },
    [],
  );
  async function uploadLogo(file: File | undefined) {
    if (!file) return;
    const revision = ++uploadRevision.current;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("یک فایل تصویری معتبر انتخاب کنید.");

      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("برای دمو تصویری کوچک‌تر از ۵ مگابایت انتخاب کنید.");

      return;
    }
    const url = URL.createObjectURL(file);

    try {
      const image = new window.Image();
      image.src = url;
      await image.decode();
      if (revision !== uploadRevision.current) {
        URL.revokeObjectURL(url);

        return;
      }
      setError("");
      setForm((current) => ({
        ...current,
        logoFile: file,
        logoName: file.name,
        logoUrl: url,
      }));
    } catch {
      URL.revokeObjectURL(url);
      if (revision === uploadRevision.current)
        setError("تصویر خوانده نشد؛ فایل سالم دیگری انتخاب کنید.");
    }
  }

  return (
    <div className="bg-background min-h-svh pt-48 pb-section">
      <div className="site-container space-y-block">
        <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-accent type-body font-semibold">دموی تجربهٔ محصول</p>
            <h1 className="mt-2 type-display">
              استودیو سفارش اختصاصی
            </h1>
            <p className="text-muted mt-3 max-w-2xl type-body">
              طرح سازمانتان را بسازید؛ مسیر درخواست تولید را بدون ارسال واقعی
              تجربه کنید.
            </p>
          </div>
          <span className="bg-warning/20 text-warning-soft-foreground rounded-full px-4 py-2 type-label">
            قیمت نهایی پس از بررسی تولید
          </span>
        </header>

        <nav
          aria-label="مراحل سفارش"
          className="border-border bg-surface grid grid-cols-4 gap-2 rounded-card border p-2"
        >
          {stages.map((item, index) => (
            <div
              key={item.id}
              aria-current={stage === item.id ? "step" : undefined}
              className={`rounded-control px-2 py-3 text-center type-label ${index <= stageIndex || stage === "submitted" ? "bg-accent text-accent-foreground" : "text-muted"}`}
            >
              <span className="me-1">
                {formatNumber(index + 1)}
              </span>
              {item.title}
            </div>
          ))}
        </nav>

        <div ref={panel} className="scroll-mt-48 outline-none" tabIndex={-1}>
          {stage === "submitted" ? (
            <Submitted onBack={back} />
          ) : (
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.82fr)]">
              <Preview
                color={color.value}
                form={form}
                model={model.title}
                placement={placement?.title ?? ""}
              />
              <section className="border-border bg-surface rounded-surface border p-5 shadow-surface md:p-7">
                {stage === "start" ? <Start form={form} set={set} /> : null}
                {stage === "customize" ? (
                  <Customize
                    form={form}
                    onUpload={(file) => {
                      void uploadLogo(file);
                    }}
                    set={set}
                  />
                ) : null}
                {stage === "details" ? <Details form={form} set={set} /> : null}
                {stage === "review" ? (
                  <Review
                    color={color.title}
                    form={form}
                    material={form.material}
                    model={model.title}
                    placement={placement?.title ?? ""}
                  />
                ) : null}
                {error ? (
                  <p
                    aria-live="polite"
                    className="bg-danger/10 text-danger-soft-foreground mt-4 rounded-card px-4 py-3 type-body"
                  >
                    {error}
                  </p>
                ) : null}
                <div className="mt-7 flex gap-3">
                  {stageIndex > 0 ? (
                    <Button
                      className="border-border min-h-12 flex-1 rounded-control border px-4 font-semibold"
                      onPress={back}
                      type="button"
                    >
                      بازگشت
                    </Button>
                  ) : null}
                  <Button
                    className="bg-accent text-accent-foreground min-h-12 flex-1 rounded-control px-4 font-semibold"
                    isDisabled={!canContinue}
                    onPress={next}
                    type="button"
                  >
                    {stage === "review" ? "ثبت درخواست نمایشی" : "ادامه"}
                  </Button>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
