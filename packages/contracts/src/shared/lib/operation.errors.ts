export const commerceOperationErrors = {
  BAD_REQUEST: { message: "درخواست ارسال‌شده نامعتبر است.", status: 400, },
  CONFLICT: { message: "درخواست با وضعیت فعلی سازگار نیست.", status: 409, },
  FORBIDDEN: { message: "اجازه انجام این عملیات را ندارید.", status: 403, },
  NOT_FOUND: { message: "مورد درخواستی پیدا نشد.", status: 404, },
  RATE_LIMITED: { message: "تعداد درخواست‌ها بیش از حد مجاز است.", status: 429, },
  UNAUTHORIZED: { message: "ابتدا وارد حساب کاربری شوید.", status: 401, },
} as const;

/*
 * Answers that only some operations give. Such an operation spreads them beside `commerceOperationErrors`; the API
 * contract declares them all, because the API service hands on a CMS error only under a code that it declares too.
 */

/** The order would cost another amount than the one the customer saw, so no order was made. */
export const placeOrderErrors = {
  PRICE_CHANGED: { message: "مبلغ سفارش تغییر کرده است. مبلغ تازه را ببینید و دوباره تأیید کنید.", status: 409, },
} as const;

/**
 * The answers of the phone and password change. None of them is `UNAUTHORIZED`, because that code signs the customer
 * out. Too many wrong tries answer `RATE_LIMITED`.
 */
export const accountChangeErrors = {
  PHONE_IN_USE: { message: "این شماره برای حساب دیگری است. شماره دیگری وارد کنید.", status: 409, },
  /** The code that was sent to the new number is wrong, used or too old. */
  WRONG_CODE: { message: "کد درست نیست یا زمان آن تمام شده است.", status: 400, },
  /** The current password, or the code that was sent to the current number, is wrong, used or too old. */
  WRONG_PROOF: { message: "رمز یا کد تأیید درست نیست.", status: 400, },
} as const;
