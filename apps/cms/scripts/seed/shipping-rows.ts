/** The shipping methods every seed creates; the development seed and the production seed both sync these rows. */
export const seedShippingRows = [
  {
    code: "courier",
    paymentMode: "prepaid",
    provider: "courier",
    deliveryEstimate: "تحویل همان روز در محدوده شهر",
    freeAbove: 3_500_000,
    price: 120_000,
    sortOrder: 0,
    title: "پیک درون‌شهری",
  },
  {
    code: "post",
    paymentMode: "prepaid",
    provider: "post",
    deliveryEstimate: "۲ تا ۴ روز کاری",
    freeAbove: 2_500_000,
    price: 89_000,
    sortOrder: 1,
    title: "پست پیشتاز",
  },
  {
    code: "tipax",
    paymentMode: "prepaid",
    provider: "tipax",
    deliveryEstimate: "۱ تا ۳ روز کاری",
    freeAbove: 4_000_000,
    price: 145_000,
    sortOrder: 2,
    title: "تیپاکس",
  },
] as const;
