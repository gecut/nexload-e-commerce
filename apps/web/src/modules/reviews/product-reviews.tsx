"use client";

import { Button, Chip, Modal } from "@heroui/react";
import { Star as StarIcon } from "@solar-icons/react-perf/category/like/Linear";
import {
  ChatRoundDots as CommentIcon,
  Pen as PenIcon,
} from "@solar-icons/react-perf/category/messages/Linear";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";
import { UserCircle as UserIcon } from "@solar-icons/react-perf/category/users/Linear";
import Link from "next/link";
import { useMemo, useState } from "react";

import { reviewsPageSize } from "@/shared/config/page-sizes";
import { api, readableApiError } from "@/shared/lib/api.client";
import { formatNumber } from "@/shared/lib/format";
import {
  FormField,
  FormInput,
  FormTextArea,
  SubmitButton,
} from "@/shared/ui/form-controls";

import type { Review, ReviewPage } from "./_review-types";

const RATING_LABELS: Record<number, string> = {
  1: "بسیار ضعیف",
  2: "کمتر از حد انتظار",
  3: "معمولی",
  4: "خوب و مناسب",
  5: "عالی، کاملاً پیشنهاد می‌کنم",
};

export function ProductReviews({
  initial,
  productId,
}: {
  /** The first page, loaded on the server; `null` when the CMS could not answer. */
  initial: ReviewPage | null
  productId: number | string
}) {
  const [reviews, setReviews] = useState<Review[]>(initial?.items ?? []);
  const loadFailed = initial === null;
  const [loadMoreMessage, setLoadMoreMessage] = useState<string | null>(null);
  const [submitFailed, setSubmitFailed] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(initial?.page ?? 1);
  const [totalPages, setTotalPages] = useState(initial?.totalPages ?? 0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [rating, setRating] = useState(5);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return 5;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);

    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  async function loadMore() {
    if (loadingMore || page >= totalPages) return;
    setLoadingMore(true);
    setLoadMoreMessage(null);
    try {
      const result = await api.reviews.list({
        page: page + 1,
        pageSize: reviewsPageSize,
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
      setMessage("لطفاً تجربه خرید خود را کامل‌تر بنویسید (حداقل ۳ نویسه).");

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
      setMessage("دیدگاه ارزشمند شما با موفقیت ثبت شد و پس از بازبینی منتشر می‌شود.");
      setIsFormOpen(false);
    } catch (error) {
      setSubmitFailed(true);
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  const activeStarCount = hoveredRating ?? rating;

  return (
    <section aria-labelledby="reviews-heading" className="flex flex-col gap-6">
      {/* Header & Overall Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="type-page-title text-foreground" id="reviews-heading">
              دیدگاه‌ها و تجربیات خریداران
            </h2>
            <Chip size="sm" variant="secondary">
              <Chip.Label>{formatNumber(reviews.length)} نظر</Chip.Label>
            </Chip>
          </div>
          <p className="text-muted type-body mt-1">
            نظرات و بازخوردهای ثبت‌شده توسط خریداران واقعی این محصول
          </p>
        </div>

        <Button
          className="rounded-control font-semibold shadow-surface transition-all active:scale-[0.98]"
          onPress={() => setIsFormOpen(true)}
          variant="primary"
        >
          <PenIcon className="size-4" />
          ثبت دیدگاه جدید
        </Button>
      </div>

      {/* Ratings Overview Card */}
      <div className="bg-surface-secondary/40 rounded-card border border-border/80 p-5 sm:p-6 grid gap-6 sm:grid-cols-12 items-center">
        <div className="sm:col-span-4 flex flex-col items-center sm:items-start border-b sm:border-b-0 sm:border-e border-border/60 pb-5 sm:pb-0 sm:pe-6">
          <div className="flex items-baseline gap-2">
            <span className="type-page-title text-foreground tracking-tight">
              {formatNumber(Number(averageRating))}
            </span>
            <span className="text-muted type-body font-semibold">از ۵</span>
          </div>
          <div className="flex items-center gap-1 mt-2 text-warning-soft-foreground">
            {[1, 2, 3, 4, 5].map((star) => (
              <StarIcon
                key={star}
                className={`size-5 ${
                  star <= Math.round(Number(averageRating))
                    ? "fill-warning text-warning-soft-foreground"
                    : "text-border fill-border"
                }`}
              />
            ))}
          </div>
          <span className="text-muted type-caption mt-2">
            بر اساس {formatNumber(reviews.length)} دیدگاه ثبت‌شده
          </span>
        </div>

        <div className="sm:col-span-8 flex flex-col justify-center gap-2">
          <div className="flex items-center gap-2 type-label text-foreground">
            <CheckIcon className="size-4 text-success-soft-foreground shrink-0" />
            <span>ضمانت اصالت و تطابق محصول ارسالی با تصاویر و مشخصات</span>
          </div>
          <p className="text-muted type-caption">
            تمام نظرات پس از راستی‌آزمایی خرید تأیید و بدون سانسور نمایش داده می‌شوند تا بتوانید خریدی مطمئن‌تر داشته باشید.
          </p>
        </div>
      </div>

      {/* Reviews List */}
      <div className="grid gap-3.5">
        {loadFailed ? (
          <div className="rounded-card border border-danger/30 bg-danger/5 p-5 type-body text-danger-soft-foreground">
            دیدگاه‌ها دریافت نشد. لطفاً اتصال اینترنت خود را بررسی و صفحه را دوباره بارگذاری کنید.
          </div>
        ) : reviews.length > 0 ? (
          <div className="grid gap-3">
            {reviews.map((review) => (
              <article
                key={String(review.id)}
                className="bg-surface rounded-card border border-border/80 p-4 sm:p-5 shadow-surface transition-colors hover:border-border"
              >
                {/* Header: User & Rating */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="bg-surface-secondary text-accent flex size-9 items-center justify-center rounded-control shadow-surface">
                      <UserIcon className="size-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="type-label text-foreground">
                          {review.reviewer.displayName ?? "خریدار کلاهتباکس"}
                        </strong>
                        {review.verifiedPurchase ? (
                          <Chip color="success" size="sm" variant="soft">
                            <CheckIcon className="me-1 inline size-3" />
                            <Chip.Label>خرید تأییدشده</Chip.Label>
                          </Chip>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {/* Stars */}
                  <div className="flex items-center gap-1 text-warning-soft-foreground">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <StarIcon
                        key={star}
                        className={`size-3.5 sm:size-4 ${
                          star <= review.rating
                            ? "fill-warning text-warning-soft-foreground"
                            : "text-border fill-border"
                        }`}
                      />
                    ))}
                    <span className="text-muted ms-1 type-label">
                      {formatNumber(review.rating)} از ۵
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="pt-3">
                  {review.title ? (
                    <h4 className="type-body font-semibold text-foreground mb-1.5">
                      {review.title}
                    </h4>
                  ) : null}
                  <p className="text-foreground type-body whitespace-pre-line">
                    {review.body}
                  </p>
                </div>
              </article>
            ))}

            {page < totalPages ? (
              <div className="flex justify-center pt-2">
                <Button
                  className="min-h-11 rounded-control px-5 type-body font-semibold"
                  isPending={loadingMore}
                  onPress={() => void loadMore()}
                  variant="secondary"
                >
                  {loadingMore ? "در حال بارگذاری…" : "نمایش دیدگاه‌های بیشتر"}
                </Button>
              </div>
            ) : null}

            {loadMoreMessage ? (
              <p className="text-center type-caption text-danger" role="alert">
                {loadMoreMessage}
              </p>
            ) : null}
          </div>
        ) : (
          /* Empty State */
          <div className="bg-surface-secondary/40 rounded-card border border-dashed border-border/80 p-8 sm:p-10 text-center flex flex-col items-center gap-3">
            <div className="bg-surface grid size-14 place-items-center rounded-control shadow-surface text-muted">
              <CommentIcon className="size-7 opacity-40" />
            </div>
            <h3 className="type-body font-semibold text-foreground">
              اولین نفری باشید که نظر می‌دهد!
            </h3>
            <p className="text-muted type-body max-w-md">
              اگر این کلاه را خریده‌اید، با ثبت تجربیات خود به سایر خریداران در انتخاب بهتر کمک کنید.
            </p>
            <Button
              className="mt-2 rounded-control font-semibold shadow-surface"
              onPress={() => setIsFormOpen(true)}
              variant="primary"
            >
              <PenIcon className="size-4" />
              ثبت اولین دیدگاه
            </Button>
          </div>
        )}
      </div>

      {/* Review Submission Modal using HeroUI v3 Modal */}
      <Modal.Backdrop
        isOpen={isFormOpen}
        onOpenChange={setIsFormOpen}
        variant="blur"
      >
        <Modal.Container placement="center" scroll="inside" size="lg">
          <Modal.Dialog className="bg-background max-w-lg overflow-hidden rounded-surface border border-border/80 shadow-overlay p-0">
            <Modal.CloseTrigger />
            <Modal.Header className="border-border/60 border-b px-6 pt-5 pb-4">
              <Modal.Heading className="text-foreground type-body font-semibold">
                ثبت تجربه خرید و دیدگاه
              </Modal.Heading>
              <p className="text-muted mt-1 type-caption">
                نظر و امتیاز شما پس از بررسی، برای راهنمایی سایر خریداران منتشر خواهد شد.
              </p>
            </Modal.Header>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void submit();
              }}
            >
              <Modal.Body className="grid gap-4.5 p-6">
                {/* Interactive Star Rating */}
                <div className="bg-surface-secondary/50 rounded-card border border-border/60 p-4">
                  <span className="text-foreground block type-label mb-2">
                    امتیاز شما به کیفیت کالا:
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    <div
                      aria-label="انتخاب امتیاز از ۱ تا ۵"
                      className="flex items-center gap-1.5"
                      role="group"
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          aria-label={`${star} ستاره`}
                          className="grid size-control-sm place-items-center transition-transform motion-safe:hover:scale-125 active:scale-95 cursor-pointer text-warning-soft-foreground"
                          onClick={() => setRating(star)}
                          onMouseEnter={() => setHoveredRating(star)}
                          onMouseLeave={() => setHoveredRating(null)}
                          type="button"
                        >
                          <StarIcon
                            className={`size-7 transition-colors ${
                              star <= activeStarCount
                                ? "fill-warning text-warning-soft-foreground"
                                : "text-border fill-transparent"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <span className="text-accent bg-accent/10 rounded-control px-2.5 py-1 type-label">
                      {RATING_LABELS[activeStarCount] ?? ""}
                    </span>
                  </div>
                </div>

                {/* Title Input */}
                <FormField label="عنوان دیدگاه (اختیاری)">
                  <FormInput
                    className="min-h-11 rounded-control type-body"
                    maxLength={120}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="مثلاً: کیفیت دوخت عالی و رنگ دقیقاً مطابق تصویر"
                    value={title}
                  />
                </FormField>

                {/* Body Textarea */}
                <FormField label="متن دیدگاه شما">
                  <FormTextArea
                    className="min-h-28 rounded-control type-body"
                    maxLength={4000}
                    onChange={(event) => setBody(event.target.value)}
                    placeholder="درباره جنس کلاه، فرم نقاب، دوام رنگ و راحتی بند تنظیم توضیح دهید…"
                    value={body}
                  />
                </FormField>

                <p className="text-muted type-caption">
                  تنها خریداران کالا پس از{" "}
                  <Link className="text-accent font-semibold underline" href="/auth">
                    ورود به حساب کاربری
                  </Link>{" "}
                  مجاز به ثبت نظر معتبر هستند.
                </p>

                {message ? (
                  <p
                    className={`rounded-card px-3 py-2 type-caption ${
                      submitFailed
                        ? "bg-danger/10 text-danger-soft-foreground border border-danger/20"
                        : "bg-success/10 text-success-soft-foreground border border-success/20"
                    }`}
                    role={submitFailed ? "alert" : "status"}
                  >
                    {message}
                  </p>
                ) : null}
              </Modal.Body>

              <Modal.Footer className="border-border/60 flex items-center justify-end gap-inline border-t px-6 py-4">
                <Button
                  className="rounded-control"
                  onPress={() => setIsFormOpen(false)}
                  variant="secondary"
                >
                  انصراف
                </Button>
                <SubmitButton
                  className="rounded-control px-5 font-semibold"
                  isPending={pending}
                  pendingLabel="در حال ثبت…"
                >
                  ارسال و ثبت دیدگاه
                </SubmitButton>
              </Modal.Footer>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </section>
  );
}
