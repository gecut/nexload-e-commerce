export type SdkFieldCopy = {
  description?: string;
  label?: string;
  options?: Record<string, string>;
  rows?: { plural: string; singular: string };
};

/** The key of `fields` is the exact path of the field. */
export type SdkEntityCopy = {
  description?: string;
  fields: Record<string, SdkFieldCopy>;
  labels: { plural: string; singular: string };
};

const moneyAmount: SdkFieldCopy = { label: "مقدار" };
const moneyUnit: SdkFieldCopy = { label: "واحد پول", options: { IRR: "ریال", IRT: "تومان" } };

/**
 * The texts of the collections that the payment and SMS packages of the SDK add. These have no entity of ours, so
 * their texts stand here. The names of their sections stand in the view entries.
 */
export const adminSdkCopy: Record<string, SdkEntityCopy> = {
  "payment-attempts": {
    description: "هر بار که مشتری خواسته است پرداخت کند، با نتیجه آن.",
    fields: {
      adjustmentAmount: { label: "کارمزد یا تخفیف این روش" },
      "adjustmentAmount.amount": moneyAmount,
      "adjustmentAmount.unit": moneyUnit,
      authority: { label: "کد تراکنش در درگاه" },
      authorityKey: { label: "کد یکتای درگاه" },
      baseAmount: { label: "مبلغ اصلی" },
      "baseAmount.amount": moneyAmount,
      "baseAmount.unit": moneyUnit,
      destinationCard: { label: "کارت فروشگاه" },
      "destinationCard.bankName": { label: "نام بانک" },
      "destinationCard.holderName": { label: "نام صاحب حساب" },
      "destinationCard.number": { label: "شماره کارت" },
      expiresAt: { label: "معتبر تا" },
      failureCode: { label: "کد خطا" },
      idempotencyKey: { label: "کد داخلی ثبت" },
      idempotencyScope: { label: "محدوده کد داخلی ثبت" },
      invoice: { label: "صورت‌حساب" },
      method: { label: "روش پرداخت" },
      methodSnapshot: { label: "روش پرداخت هنگام خرید" },
      "methodSnapshot.adjustmentPercent": { label: "درصد کارمزد یا تخفیف" },
      "methodSnapshot.mode": { label: "حالت درگاه" },
      "methodSnapshot.title": { label: "نام" },
      "methodSnapshot.type": { label: "نوع" },
      nextReconcileAt: { label: "زمان پرسش بعدی از درگاه" },
      overdueNotifiedAt: { label: "زمان هشدار دیرکرد" },
      paidAtClaimed: { label: "زمان واریز (به گفته مشتری)" },
      payableAmount: { label: "مبلغ قابل پرداخت" },
      "payableAmount.amount": moneyAmount,
      "payableAmount.unit": moneyUnit,
      payerCardLast4: { label: "چهار رقم آخر کارت مشتری" },
      providerRef: { label: "کد مرجع درگاه" },
      reconcileTries: { label: "دفعات پرسش از درگاه بعد از مهلت" },
      redirect: { label: "لینک درگاه پرداخت" },
      redirectedAt: { label: "زمان رفتن به درگاه" },
      rejectReason: { label: "دلیل رد" },
      reviewActions: { label: "بررسی رسید" },
      reviewedAt: { label: "زمان بررسی" },
      reviewedBy: { label: "بررسی‌کننده" },
      status: {
        label: "وضعیت",
        options: {
          "awaiting-review": "در انتظار بررسی",
          cancelled: "لغوشده",
          created: "ساخته شد",
          expired: "منقضی‌شده",
          failed: "ناموفق",
          paid: "پرداخت‌شده",
          redirected: "به درگاه رفته",
          rejected: "ردشده",
          verifying: "در حال بررسی با بانک",
        },
      },
      submittedAt: { label: "زمان ثبت رسید" },
      trackingCode: { label: "شماره پیگیری واریز" },
    },
    labels: { plural: "تلاش‌های پرداخت", singular: "تلاش برای پرداخت" },
  },
  "payment-events": {
    description: "خبرهای پرداخت که روی سفارش‌ها ثبت شده است. فقط برای پیگیری مشکل است.",
    fields: {
      dispatchedAt: { label: "زمان ثبت روی سفارش" },
      invoice: { label: "صورت‌حساب" },
      lastError: { label: "آخرین خطا" },
      name: {
        label: "چه اتفاقی افتاد؟",
        options: {
          onAttemptFailed: "پرداخت ناموفق",
          onCardToCardRejected: "رد رسید کارت‌به‌کارت",
          onCardToCardReviewOverdue: "دیرکرد در بررسی رسید",
          onCardToCardSubmitted: "ثبت رسید کارت‌به‌کارت",
          onInvoiceDelivered: "ثبت پرداخت روی سفارش",
          onInvoicePaid: "پرداخت صورت‌حساب",
          onInvoicePaidLate: "پرداخت بعد از مهلت",
          onInvoicePartiallyRefunded: "بازگشت بخشی از وجه",
          onInvoiceRefunded: "بازگشت همه وجه",
          onTaskFailed: "خطا در کار خودکار پرداخت",
        },
      },
      nextDispatchAt: { label: "زمان تلاش بعدی" },
      payload: { label: "اطلاعات فنی" },
      tries: { label: "تعداد تلاش‌ها" },
    },
    labels: { plural: "خبرهای پرداخت", singular: "خبر پرداخت" },
  },
  "payment-invoices": {
    description: "صورت‌حساب هر سفارش، با مبلغ پرداخت‌شده و مبلغ بازگشت وجه.",
    fields: {
      amount: { label: "مبلغ" },
      "amount.amount": moneyAmount,
      "amount.unit": moneyUnit,
      delivery: { label: "ثبت پرداخت روی سفارش" },
      "delivery.deliveredAt": { label: "زمان ثبت" },
      "delivery.invoiceNumber": { label: "شماره صورت‌حساب" },
      "delivery.status": {
        label: "وضعیت",
        options: {
          delivered: "انجام شد",
          failed: "ناموفق",
          "not-required": "لازم نیست",
          pending: "در انتظار",
          queued: "در صف",
        },
      },
      expiresAt: { label: "معتبر تا" },
      items: { label: "کالاها", rows: { plural: "کالاها", singular: "کالا" } },
      "items.itemId": { label: "کد داخلی کالا" },
      "items.quantity": { label: "تعداد" },
      "items.title": { label: "نام کالا" },
      "items.unitPrice": { label: "قیمت هر عدد" },
      "items.unitPrice.amount": moneyAmount,
      "items.unitPrice.unit": moneyUnit,
      owner: { label: "مشتری" },
      paidAmount: { label: "مبلغ پرداخت‌شده" },
      "paidAmount.amount": moneyAmount,
      "paidAmount.unit": moneyUnit,
      paidAt: { label: "زمان پرداخت" },
      paidAttempt: { label: "پرداخت موفق" },
      ref: { description: "سفارشی که این صورت‌حساب برای آن است.", label: "مربوط به" },
      "ref.refId": { label: "کد داخلی" },
      "ref.type": { label: "نوع" },
      refundAction: { label: "ثبت بازگشت وجه" },
      refundedAmount: { label: "مبلغ بازگشت وجه" },
      "refundedAmount.amount": moneyAmount,
      "refundedAmount.unit": moneyUnit,
      status: {
        label: "وضعیت",
        options: {
          "awaiting-review": "در انتظار بررسی",
          cancelled: "لغوشده",
          open: "در انتظار پرداخت",
          paid: "پرداخت‌شده",
          "partially-refunded": "بازگشت بخشی از وجه",
          refunded: "بازگشت وجه انجام شد",
        },
      },
    },
    labels: { plural: "صورت‌حساب‌ها", singular: "صورت‌حساب" },
  },
  "payment-methods": {
    description: "روش‌هایی که مشتری با آن‌ها پرداخت می‌کند. قبل از تغییر «کلیدهای اتصال» با مسئول فنی سایت هماهنگ کنید.",
    fields: {
      adjustmentPercent: {
        description: "درصدی که به مبلغ اضافه می‌شود. برای تخفیف، عدد منفی وارد کنید؛ مثلاً \u200E-۵ یعنی ۵ درصد کمتر.",
        label: "درصد کارمزد یا تخفیف",
      },
      cards: { label: "کارت‌های فروشگاه", rows: { plural: "کارت‌ها", singular: "کارت" } },
      "cards.bankName": { label: "نام بانک" },
      "cards.holderName": { label: "نام صاحب حساب" },
      "cards.isEnabled": { label: "فعال" },
      "cards.number": { label: "شماره کارت" },
      credentialsInput: {
        description: "کلیدهایی که از شرکت درگاه گرفته‌اید. بعد از ذخیره دیده نمی‌شوند. برای نگه‌داشتن کلیدهای فعلی، خالی بگذارید.",
        label: "کلیدهای اتصال",
      },
      hasCredentials: { label: "کلیدهای اتصال ثبت شده است" },
      isEnabled: { description: "اگر خاموش باشد، مشتری این روش را نمی‌بیند.", label: "فعال" },
      logo: { description: "لینک تصویر لوگویی که مشتری می‌بیند.", label: "لوگو" },
      maxAmount: { label: "حداکثر مبلغ" },
      "maxAmount.amount": moneyAmount,
      "maxAmount.unit": moneyUnit,
      minAmount: { label: "حداقل مبلغ" },
      "minAmount.amount": moneyAmount,
      "minAmount.unit": moneyUnit,
      mode: {
        label: "حالت درگاه",
        options: {
          live: "واقعی",
          sandbox: "آزمایشی",
        },
      },
      reviewDeadlineHours: { label: "مهلت بررسی رسید (ساعت)" },
      sealedCredentials: { label: "کلیدهای اتصال ذخیره‌شده" },
      sortOrder: { description: "عدد کوچک‌تر، زودتر دیده می‌شود.", label: "ترتیب نمایش" },
      title: { description: "مشتری همین نام را می‌بیند.", label: "نام روش پرداخت" },
      type: {
        label: "نوع درگاه",
        options: {
          mock: "آزمایشی (پولی جابه‌جا نمی‌شود)",
          zibal: "درگاه زیبال",
        },
      },
    },
    labels: { plural: "روش‌های پرداخت", singular: "روش پرداخت" },
  },
  "payment-refunds": {
    description: "بازگشت وجه‌هایی که روی صورت‌حساب‌ها ثبت شده است. برای پیگیری هر مورد، سفارش آن را باز کنید.",
    fields: {
      amount: { label: "مبلغ" },
      "amount.amount": moneyAmount,
      "amount.unit": moneyUnit,
      attempt: { label: "تلاش برای پرداخت" },
      baseAmount: { label: "مبلغ اصلی" },
      "baseAmount.amount": moneyAmount,
      "baseAmount.unit": moneyUnit,
      idempotencyScope: { label: "کد داخلی ثبت" },
      invoice: { label: "صورت‌حساب" },
      items: { label: "کالاها" },
      kind: {
        label: "روش بازگشت وجه",
        options: {
          manual: "واریز دستی",
          provider: "از طریق درگاه",
        },
      },
      providerData: { label: "پاسخ درگاه" },
      reason: { label: "دلیل" },
      recordedBy: { label: "ثبت‌کننده" },
      status: {
        label: "وضعیت",
        options: {
          failed: "ناموفق",
          queued: "در صف",
          recorded: "ثبت‌شده",
          succeeded: "موفق",
        },
      },
    },
    labels: { plural: "بازگشت وجه درگاه", singular: "بازگشت وجه درگاه" },
  },
  "payment-tasks": {
    description: "کارهایی که سامانه بعد از پرداخت خودش انجام می‌دهد. فقط اگر کاری «ناموفق» است، آن را بررسی کنید.",
    fields: {
      attempt: { label: "تلاش برای پرداخت" },
      claimedAt: { label: "زمان شروع کار" },
      claims: { label: "دفعات برداشت برای انجام" },
      kind: {
        label: "نوع کار",
        options: {
          cancel: "لغو",
          deliver: "ثبت پرداخت روی سفارش",
          update: "به‌روز کردن وضعیت",
        },
      },
      lastError: { label: "آخرین خطا" },
      payload: { label: "اطلاعات فنی" },
      polls: { label: "دفعات پرسیدن نتیجه" },
      result: { label: "نتیجه" },
      retryAction: { label: "تلاش دوباره" },
      runAfter: { label: "زمان اجرای بعدی" },
      status: {
        label: "وضعیت",
        options: {
          claimed: "در حال انجام",
          failed: "ناموفق",
          queued: "در صف",
          succeeded: "موفق",
        },
      },
      tries: { label: "تعداد تلاش‌ها" },
    },
    labels: { plural: "کارهای خودکار پرداخت", singular: "کار خودکار پرداخت" },
  },
  "payment-verifications": {
    description: "پاسخ درگاه درباره هر پرداخت. فقط برای پیگیری مشکل است و کاری لازم ندارد.",
    fields: {
      attempt: { label: "تلاش برای پرداخت" },
      authority: { label: "کد تراکنش در درگاه" },
      cardMasked: { label: "شماره کارت مشتری" },
      outcome: {
        label: "نتیجه",
        options: {
          failed: "ناموفق",
          succeeded: "موفق",
        },
      },
      provider: { label: "درگاه" },
      providerData: { label: "پاسخ کامل درگاه" },
      receivedAt: { label: "زمان دریافت" },
      refNumber: { label: "شماره پیگیری بانک" },
      successKey: { label: "کد داخلی پرداخت موفق" },
      verifiedAmount: { label: "مبلغ تأییدشده" },
      "verifiedAmount.amount": moneyAmount,
      "verifiedAmount.unit": moneyUnit,
    },
    labels: { plural: "پاسخ‌های درگاه", singular: "پاسخ درگاه" },
  },
  "sms-messages": {
    description: "پیامک‌هایی که برای مشتریان و مدیران فرستاده شده و نتیجه هر کدام.",
    fields: {
      claimedAt: { label: "زمان شروع ارسال" },
      claims: { label: "دفعات برداشت برای ارسال" },
      expiresAt: { label: "معتبر تا" },
      heldTries: {
        description: "ارسال‌هایی که به‌خاطر مشکل سرویس پیامک متوقف شده‌اند. تنظیمات سرویس پیامک را بررسی کنید.",
        label: "تلاش‌های متوقف‌شده",
      },
      idempotencyKey: { description: "سایت با این کد نمی‌گذارد یک پیامک دو بار ثبت شود.", label: "کد داخلی ثبت" },
      lastError: { label: "آخرین خطا" },
      mode: {
        label: "نحوه ارسال",
        options: {
          immediate: "بلافاصله",
          queued: "در صف",
        },
      },
      nextAttemptAt: { label: "زمان تلاش بعدی" },
      provider: { label: "سرویس پیامک" },
      providerData: { label: "پاسخ سرویس پیامک" },
      providerMessageId: { label: "کد پیام در سرویس پیامک" },
      providerType: { label: "نوع سرویس پیامک" },
      receptor: { label: "شماره گیرنده" },
      retryAction: { label: "تلاش دوباره" },
      sensitive: { label: "پیامک محرمانه" },
      sentAt: { label: "زمان ارسال" },
      status: {
        label: "وضعیت",
        options: {
          claimed: "در حال ارسال",
          failed: "ناموفق",
          queued: "در صف",
          sent: "ارسال‌شده",
        },
      },
      template: { label: "نوع پیامک" },
      tokens: {
        description: "برای پیامک‌های محرمانه، مثل کد ورود، نمایش داده نمی‌شود.",
        label: "اطلاعات داخل پیامک",
      },
      tries: { label: "تعداد تلاش‌ها" },
    },
    labels: { plural: "پیامک‌ها", singular: "پیامک" },
  },
  "sms-providers": {
    description: "سرویسی که پیامک‌های فروشگاه با آن فرستاده می‌شود. همیشه فقط یک سرویس فعال است.",
    fields: {
      credentialsInput: {
        description: "کلیدهایی که از شرکت پیامک گرفته‌اید. بعد از ذخیره دیده نمی‌شوند. برای نگه‌داشتن کلیدهای فعلی، خالی بگذارید.",
        label: "کلیدهای اتصال",
      },
      hasCredentials: { label: "کلیدهای اتصال ثبت شده است" },
      isActive: { description: "با روشن کردن این سرویس، بقیه خاموش می‌شوند.", label: "فعال" },
      sealedCredentials: { label: "کلیدهای اتصال ذخیره‌شده" },
      sender: {
        description: "پیامک از این شماره فرستاده می‌شود. برای کاوه‌نگار لازم نیست.",
        label: "شماره خط ارسال",
      },
      title: { label: "نام" },
      type: {
        label: "نوع سرویس پیامک",
        options: {
          kavenegar: "کاوه‌نگار",
          mock: "آزمایشی (پیامکی فرستاده نمی‌شود)",
        },
      },
    },
    labels: { plural: "سرویس‌های پیامک", singular: "سرویس پیامک" },
  },
};
