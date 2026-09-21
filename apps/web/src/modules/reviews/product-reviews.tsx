"use client";

import { Button } from "@heroui/react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";
import {
  FormField,
  FormInput,
  FormTextArea,
  SubmitButton,
} from "@/shared/ui/form-controls";
import { CheckIcon, StarIcon } from "@/shared/ui/icons";

type Review = Awaited<ReturnType<typeof api.reviews.list>>["items"][number];

export function ProductReviews({ productId }: { productId: number | string }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadMoreMessage, setLoadMoreMessage] = useState<string | null>(null);
  const [submitFailed, setSubmitFailed] = useState(false);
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
    void api.reviews
      .list({ page: 1, pageSize: 10, productId })
      .then((result) => {
        if (!active) return;
        setPage(result.page);
        setReviews(result.items);
        setTotalPages(result.totalPages);
      })
      .catch(() => {
        if (active) setLoadFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId]);

  async function loadMore() {
    if (loadingMore || page >= totalPages) return;
    setLoadingMore(true);
    setLoadMoreMessage(null);
    try {
      const result = await api.reviews.list({
        page: page + 1,
        pageSize: 10,
        productId,
      });
      setReviews((current) => [
        ...current,
        ...result.items.filter((item) =>
          current.every((review) => review.id !== item.id),
        ),
      ]);
      setPage(result.page);
      setTotalPages(result.totalPages);
    } catch (error) {
      setLoadMoreMessage(readableApiError(error));
    } finally {
      setLoadingMore(false);
    }
  }

  async function submit() {
    setSubmitFailed(false);
    if (body.trim().length < 3) {
      setSubmitFailed(true);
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
        ...(title.trim() ? { title: title.trim() } : {}),
      });
      setBody("");
      setTitle("");
      setMessage("دیدگاه شما ثبت شد و پس از بررسی نمایش داده می‌شود.");
    } catch (error) {
      setSubmitFailed(true);
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      aria-labelledby="reviews-title"
      className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12"
    >
      <div className="min-w-0">
        <h2 className="text-xl font-bold" id="reviews-title">
          دیدگاه‌های خریداران
        </h2>
        {loading ? (
          <div className="mt-6 grid gap-4" role="status">
            <span className="sr-only">در حال دریافت دیدگاه‌ها…</span>
            {[0, 1].map((item) => (
              <div
                key={item}
                aria-hidden="true"
                className="bg-surface h-32 rounded-2xl motion-safe:animate-pulse"
              />
            ))}
          </div>
        ) : loadFailed ? (
          <p
            className="rounded-field border-danger/30 bg-danger/5 mt-6 border p-5 text-sm leading-7"
            role="alert"
          >
            دیدگاه‌ها دریافت نشد. لطفاً صفحه را دوباره بارگذاری کنید.
          </p>
        ) : reviews.length > 0 ? (
          <ul className="mt-6 divide-y">
            {reviews.map((review) => (
              <li
                key={String(review.id)}
                className="grid gap-3 py-5 first:pt-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <strong className="wrap-anywhere">
                      {review.reviewer.displayName ?? "خریدار کلاهت‌باکس"}
                    </strong>
                    {review.verifiedPurchase ? (
                      <span className="rounded-field bg-success/10 inline-flex items-center gap-1 px-2 py-1 text-[10px]">
                        <CheckIcon className="size-3" />
                        خرید تأییدشده
                      </span>
                    ) : null}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold">
                    <StarIcon className="text-accent size-4" />
                    {review.rating.toLocaleString("fa-IR")} از ۵
                  </span>
                </div>
                {review.title ? (
                  <h3 className="text-sm font-bold wrap-anywhere">
                    {review.title}
                  </h3>
                ) : null}
                <p className="text-muted text-sm leading-8 wrap-anywhere whitespace-pre-line">
                  {review.body}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-6 grid gap-2 rounded-2xl border border-dashed p-6">
            <p className="text-sm font-bold">هنوز دیدگاهی منتشر نشده است.</p>
            <p className="text-muted text-sm leading-7">
              اگر این محصول را خریده‌اید، تجربه‌تان را با دیگران به اشتراک
              بگذارید.
            </p>
          </div>
        )}
        {page < totalPages ? (
          <Button
            className="mt-5 min-h-12"
            isPending={loadingMore}
            onPress={() => void loadMore()}
            variant="secondary"
          >
            {loadingMore ? "در حال دریافت…" : "نمایش دیدگاه‌های بیشتر"}
          </Button>
        ) : null}
        {loadMoreMessage ? (
          <p className="mt-3 text-sm leading-7" role="alert">
            {loadMoreMessage}
          </p>
        ) : null}
      </div>
      <form
        className="bg-surface grid min-w-0 gap-5 rounded-2xl border p-5 sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="grid gap-2">
          <h3 className="text-lg font-bold">دیدگاه شما</h3>
          <p className="text-muted text-xs leading-7">
            فقط خریداران تأییدشده می‌توانند دیدگاه ثبت کنند.{" "}
            <Link
              className="text-accent inline-flex min-h-8 items-center font-bold underline underline-offset-4"
              href="/auth"
            >
              ورود به حساب
            </Link>
          </p>
        </div>
        <label className="grid gap-2 text-sm font-bold">
          امتیاز
          <select
            className="rounded-field bg-field text-field-foreground min-h-12 w-full border px-3 py-2"
            onChange={(event) => setRating(Number(event.target.value))}
            value={rating}
          >
            {[5, 4, 3, 2, 1].map((item) => (
              <option key={item} value={item}>
                {item.toLocaleString("fa-IR")} از ۵
              </option>
            ))}
          </select>
        </label>
        <FormField label="عنوان (اختیاری)">
          <FormInput
            maxLength={120}
            onChange={(event) => setTitle(event.target.value)}
            value={title}
          />
        </FormField>
        <FormField label="متن دیدگاه">
          <FormTextArea
            maxLength={4000}
            onChange={(event) => setBody(event.target.value)}
            value={body}
          />
        </FormField>
        <SubmitButton isPending={pending} pendingLabel="در حال ثبت…">
          ثبت دیدگاه
        </SubmitButton>
        {message ? (
          <p
            className={`rounded-field px-3 py-2 text-sm leading-7 ${submitFailed ? "bg-danger/10" : "bg-success/10"}`}
            role={submitFailed ? "alert" : "status"}
          >
            {message}
          </p>
        ) : null}
      </form>
    </section>
  );
}
