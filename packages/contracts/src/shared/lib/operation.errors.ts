export const commerceOperationErrors = {
  BAD_REQUEST: { message: "درخواست ارسال‌شده نامعتبر است.", status: 400, },
  CONFLICT: { message: "درخواست با وضعیت فعلی سازگار نیست.", status: 409, },
  FORBIDDEN: { message: "اجازه انجام این عملیات را ندارید.", status: 403, },
  NOT_FOUND: { message: "مورد درخواستی پیدا نشد.", status: 404, },
  RATE_LIMITED: { message: "تعداد درخواست‌ها بیش از حد مجاز است.", status: 429, },
  UNAUTHORIZED: { message: "ابتدا وارد حساب کاربری شوید.", status: 401, },
} as const;
