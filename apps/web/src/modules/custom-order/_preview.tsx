"use client";

import { useMediaQuery } from "@reactuses/core/useMediaQuery";

import { siteAssets } from "@/shared/config/site";
import { formatNumber } from "@/shared/lib/format";
import { StaticImage as Image } from "@/shared/ui/static-image";

import type { FormState } from "./_types";
export function Preview({
  form,
  color,
  model,
  placement,
}: {
  form: FormState;
  color: string;
  model: string;
  placement: string;
}) {
  // The aside scrolls inside only from lg up, so only there does it need a tab stop.
  const isDesktop = useMediaQuery("(min-width: 1024px)", false);
  const r =
    form.placement === "front"
      ? { x: 165, y: 160, w: 150, h: 80 }
      : { x: 285, y: 172, w: 70, h: 60 };
  const w = r.w * form.logoScale,
    h = r.h * form.logoScale;
  const x = r.x + ((r.w - w) * (form.logoOffset + 1)) / 2,
    y = r.y + ((r.h - h) * (form.logoY + 1)) / 2;

  return (
    <aside
      aria-label="پیش‌نمایش طرح"
      className="focus-visible:ring-focus lg:sticky lg:top-28 lg:sticky-aside-max-height lg:overflow-y-auto focus-visible:ring-2 focus-visible:outline-none"
      role="region"
      tabIndex={isDesktop ? 0 : undefined}
    >
      <div className="border-border bg-surface overflow-hidden rounded-surface border">
        <div className="border-border flex items-center justify-between border-b p-5">
          <div>
            <p className="text-muted type-caption">طرح شماتیک • نمایشی</p>
            <h2 className="mt-1 font-semibold">{model}</h2>
          </div>
          <span
            className="size-7 rounded-full"
            style={{ backgroundColor: color }}
          />
        </div>
        <div className="bg-surface-secondary p-4">
          <svg
            aria-label={"پیش‌نمایش شماتیک " + model}
            className="w-full"
            role="img"
            viewBox="0 0 480 350"
          >
            <ellipse
              cx="240"
              cy="300"
              fill="currentColor"
              opacity=".06"
              rx="185"
              ry="18"
            />
            {form.model === "bucket" ? (
              <path
                d="M150 90 Q240 50 330 90 L355 240 L418 285 Q240 325 62 285 L125 240Z"
                fill={color}
              />
            ) : (
              <>
                <path d="M90 255 Q80 75 235 68 Q390 75 385 255Z" fill={color} />
                <path
                  d="M90 250 Q210 230 330 250 Q250 340 62 285Z"
                  fill={color}
                  stroke="currentColor"
                  strokeOpacity=".2"
                />
              </>
            )}
            <path
              d="M235 75 Q200 120 200 245 M235 75 Q290 120 290 245"
              fill="none"
              stroke="white"
              strokeDasharray={
                form.material === "مخمل کبریتی" ? "2 4" : undefined
              }
              strokeOpacity=".22"
              strokeWidth="2"
            />
            {form.model === "sport" ? (
              <path
                d="M320 115 L370 220 M335 140 L305 230 M350 160 L320 245"
                stroke="white"
                strokeDasharray="3 5"
                strokeOpacity=".35"
                strokeWidth="12"
              />
            ) : null}
            <rect
              fill="white"
              fillOpacity=".08"
              height={r.h}
              rx="5"
              stroke="white"
              strokeDasharray="5 4"
              width={r.w}
              x={r.x}
              y={r.y}
            />
            {form.logoUrl ? (
              <image
                height={h}
                href={form.logoUrl}
                preserveAspectRatio="xMidYMid meet"
                width={w}
                x={x}
                y={y}
              />
            ) : (
              <text
                fill="white"
                fontSize="12"
                textAnchor="middle"
                x={r.x + r.w / 2}
                y={r.y + r.h / 2 + 4}
              >
                ناحیهٔ لوگو
              </text>
            )}
          </svg>
        </div>
        <div className="border-border grid gap-3 border-t p-5 type-body">
          <div className="flex justify-between">
            <span>جای لوگو</span>
            <b>{placement}</b>
          </div>
          <div className="flex justify-between">
            <span>متریال</span>
            <b>{form.material}</b>
          </div>
          <div className="flex justify-between">
            <span>تعداد درخواستی</span>
            <b>{formatNumber(form.quantity)} عدد</b>
          </div>
        </div>
      </div>
      <p className="text-muted mt-3 type-caption">
        رنگ و شکل تقریبی است؛ این تصویر فایل فنی تولید نیست. حداقل تعداد و امکان
        ساخت را تیم تولید تعیین می‌کند.
      </p>
      <details className="border-border text-muted mt-4 rounded-card border p-3 type-caption">
        <summary className="cursor-pointer">عکس مرجع موجود سایت</summary>
        <Image
          alt="عکس مرجع سایت؛ مستقل از طراحی شما"
          className="mx-auto h-32 w-32 object-contain"
          height={128}
          src={siteAssets.grayHat}
          width={128}
        />
        <p>این عکس دارای نشان قبلی است و نمایندهٔ طرح انتخابی شما نیست.</p>
      </details>
    </aside>
  );
}
