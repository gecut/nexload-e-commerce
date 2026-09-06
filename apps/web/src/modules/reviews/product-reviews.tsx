"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";
import { CheckIcon, StarIcon } from "@/shared/ui/icons";

type Review = Awaited<ReturnType<typeof api.reviews.list>>["items"][number];

export function ProductReviews({ productId }: { productId: number | string }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    void api.reviews.list({ page: 1, pageSize: 10, productId })
      .then((result) => {
        if (!active) return;
        setPage(result.page);
        setReviews(result.items);
        setTotalPages(result.totalPages);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [productId]);

  async function loadMore() {
    if (loadingMore || page >= totalPages) return;
    setLoadingMore(true);
    try {
      const result = await api.reviews.list({ page: page + 1, pageSize: 10, productId });
      setReviews((current) => [
        ...current,
        ...result.items.filter((item) => current.every((review) => review.id !== item.id)),
      ]);
      setPage(result.page);
      setTotalPages(result.totalPages);
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setLoadingMore(false);
    }
  }

  async function submit() {
    if (body.trim().length < 3) {
      setMessage("لطفاً تجربه خرید خود را کامل‌تر بنویسید.");
      return;
    }
    setPending(true);
    setMessage(null);
    try {
      await api.reviews.submit({
        body: body.trim(),
        productId,
        rating,
        ...(title.trim() ? { title: title.trim(), } : {}),
      });
      setBody("");
      setTitle("");
      setMessage("دیدگاه شما ثبت شد و پس از بررسی نمایش داده می‌شود.");
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-labelledby="reviews-title" className="grid gap-8 lg:grid-cols-[1fr_.85fr]">
      <div>
        <span className="text-sm font-black text-accent">تجربه خریداران</span>
        <h2 className="mt-1 text-2xl font-black md:text-4xl" id="reviews-title">دیدگاه‌های محصول</h2>
        {loading ? <p className="mt-6 text-sm text-foreground/60">در حال دریافت دیدگاه‌ها…</p> : reviews.length > 0 ? (
          <ul className="mt-7 grid gap-4">
            {reviews.map((review) => (
              <li key={String(review.id)} className="rounded-2xl border bg-background p-5 shadow-[0_8px_25px_rgb(20_28_105_/_0.04)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><strong>{review.reviewer.displayName ?? "خریدار کلاهت‌باکس"}</strong>{review.verifiedPurchase ? <span className="ms-2 inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-1 text-[10px] font-black text-success"><CheckIcon className="size-3" />خرید تأییدشده</span> : null}</div>
                  <span className="inline-flex items-center gap-1 text-xs font-black text-accent"><StarIcon className="size-4 fill-current" />{review.rating.toLocaleString("fa-IR")} از ۵</span>
                </div>
                {review.title ? <h3 className="mt-4 font-black">{review.title}</h3> : null}
                <p className="mt-2 text-sm leading-8 text-foreground/65">{review.body}</p>
              </li>
            ))}
          </ul>
        ) : <div className="mt-7 rounded-2xl border border-dashed p-8 text-center text-sm text-foreground/60">هنوز دیدگاهی منتشر نشده است.</div>}
        {page < totalPages ? <button className="mt-5 min-h-12 rounded-xl border px-5 text-sm font-black text-accent disabled:opacity-50" disabled={loadingMore} onClick={() => void loadMore()} type="button">{loadingMore ? "در حال دریافت…" : "نمایش دیدگاه‌های بیشتر"}</button> : null}
      </div>

      <div className="rounded-3xl bg-brand-ink p-5 text-background md:p-7">
        <h3 className="text-xl font-black">دیدگاه شما</h3>
        <p className="mt-2 text-sm leading-7 text-background/65">فقط خریداران تأییدشده می‌توانند دیدگاه ثبت کنند. <Link className="font-black text-accent-on-brand" href="/auth">ورود به حساب</Link></p>
        <div className="mt-5 grid gap-4">
          <label className="grid gap-2 text-sm font-bold">امتیاز
            <select className="field text-foreground" onChange={(event) => setRating(Number(event.target.value))} value={rating}>
              {[5, 4, 3, 2, 1].map((item) => <option key={item} value={item}>{item.toLocaleString("fa-IR")} از ۵</option>)}
            </select>
          </label>
          <label className="grid gap-2 text-sm font-bold">عنوان (اختیاری)<input className="field text-foreground" maxLength={120} onChange={(event) => setTitle(event.target.value)} value={title} /></label>
          <label className="grid gap-2 text-sm font-bold">متن دیدگاه<textarea className="field min-h-32 resize-y text-foreground" maxLength={4000} onChange={(event) => setBody(event.target.value)} value={body} /></label>
          <button className="min-h-12 rounded-xl bg-accent px-5 font-black text-background disabled:opacity-50" disabled={pending} onClick={() => void submit()} type="button">{pending ? "در حال ثبت…" : "ثبت دیدگاه"}</button>
          {message ? <p aria-live="polite" className="rounded-xl bg-background/10 px-4 py-3 text-sm leading-7">{message}</p> : null}
        </div>
      </div>
    </section>
  );
}
