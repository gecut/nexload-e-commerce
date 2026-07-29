"use client";

import { useEffect, useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";

type Review = Awaited<ReturnType<typeof api.reviews.list>>["items"][number];

export function ProductReviews({ productId }: { productId: number | string }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void api.reviews.list({ page: 1, pageSize: 10, productId })
      .then((result) => setReviews(result.items))
      .catch((error) => setMessage(readableApiError(error)));
  }, [productId]);

  async function submit() {
    try {
      await api.reviews.submit({ body, productId, rating, title });
      setBody("");
      setTitle("");
      setMessage("نظر شما ثبت شد و پس از بررسی نمایش داده می‌شود.");
    } catch (error) {
      setMessage(readableApiError(error));
    }
  }

  async function toggleWishlist() {
    try {
      const result = await api.wishlist.toggle({ productId });
      setMessage(result.wished ? "به علاقه‌مندی‌ها اضافه شد." : "از علاقه‌مندی‌ها حذف شد.");
    } catch (error) {
      setMessage(readableApiError(error));
    }
  }

  return (
    <section className="space-y-5 border-t pt-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">نظر خریداران</h2>
        <button className="rounded-xl border px-4 py-2" onClick={() => void toggleWishlist()} type="button">
          افزودن به علاقه‌مندی‌ها
        </button>
      </div>
      <ul className="space-y-3">
        {reviews.map((review) => (
          <li key={String(review.id)} className="rounded-2xl border bg-white p-4">
            <div className="flex justify-between">
              <strong>{review.title}</strong>
              <span>{review.rating.toLocaleString("fa-IR")} از ۵</span>
            </div>
            <p className="mt-2 text-zinc-700">{review.body}</p>
          </li>
        ))}
      </ul>
      <div className="grid gap-3 rounded-2xl border bg-white p-4">
        <input
          className="rounded-xl border px-4 py-3"
          onChange={(event) => setTitle(event.target.value)}
          placeholder="عنوان نظر"
          value={title}
        />
        <textarea
          className="min-h-28 rounded-xl border px-4 py-3"
          onChange={(event) => setBody(event.target.value)}
          placeholder="تجربه خرید خود را بنویسید"
          value={body}
        />
        <label className="flex items-center gap-3">
          <span>امتیاز</span>
          <select
            className="rounded-lg border px-3 py-2"
            onChange={(event) => setRating(Number(event.target.value))}
            value={rating}
          >
            {[5, 4, 3, 2, 1].map((value) => (
              <option key={value} value={value}>{value.toLocaleString("fa-IR")}</option>
            ))}
          </select>
        </label>
        <button
          className="rounded-xl bg-zinc-900 px-5 py-3 text-white"
          onClick={() => void submit()}
          type="button"
        >
          ثبت نظر
        </button>
      </div>
      {message ? <p aria-live="polite">{message}</p> : null}
    </section>
  );
}
