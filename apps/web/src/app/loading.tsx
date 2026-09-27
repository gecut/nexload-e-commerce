export default function Loading() {
  return (
    <div className="site-container min-h-[70svh] pt-32" role="status">
      <span className="sr-only">در حال بارگذاری…</span>
      <div className="h-12 w-48 animate-pulse rounded-xl bg-overlay" />
      <div className="mt-8 h-[28rem] animate-pulse rounded-3xl bg-overlay" />
    </div>
  );
}
