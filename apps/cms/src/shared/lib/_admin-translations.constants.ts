/**
 * Texts of the panel that replace Payload's own, by group and key, word for word from the copy file. The presentation
 * plugin merges them into the config.
 *
 * Leave a key out to keep Payload's text. An empty text does not hide anything: Payload prints the key instead.
 */
export const adminTranslations: { fa: Record<string, Record<string, string>> } = {
  fa: {
    authentication: {
      account: "حساب من",
      changePassword: "تغییر رمز",
      confirmPassword: "تکرار رمز",
      emailOrUsername: "شماره موبایل",
      failedToUnlock: "ورود این حساب باز نشد. دوباره تلاش کنید.",
      forceUnlock: "باز کردن ورود این همکار",
      forgotPassword: "فراموشی رمز",
      forgotPasswordUsernameInstructions: "رمز را فراموش کرده‌اید؟ به مدیر فروشگاه بگویید.",
      logBackIn: "ورود دوباره",
      loggedOutInactivity: "چون مدتی کاری نکردید، از پنل خارج شدید.",
      loggedOutSuccessfully: "از پنل خارج شدید.",
      loggingOut: "در حال خروج…",
      newPassword: "رمز تازه",
      stayLoggedIn: "بله، هنوز اینجا هستم",
      successfullyUnlocked: "ورود این حساب باز شد.",
      username: "شماره موبایل",
      usernameNotValid: "شماره موبایل معتبر نیست.",
      youAreInactive: "مدتی است کاری نکرده‌اید و به‌زودی از پنل خارج می‌شوید. هنوز اینجا هستید؟",
    },
    error: {
      logoutFailed: "خروج انجام نشد. دوباره تلاش کنید.",
      notAllowedToAccessPage: "دوباره وارد شوید یا به مدیر بگویید.",
      unauthorized: "از پنل خارج شده‌اید یا اجازه دیدن این بخش را ندارید.",
      unauthorizedAdmin: "این حساب اجازه ورود به پنل را ندارد.",
      userLocked: "ورود این حساب تا ۱۵ دقیقه بسته است. بعد دوباره تلاش کنید یا به مدیر بگویید.",
      usernameAlreadyRegistered: "این شماره موبایل قبلاً برای یک همکار ثبت شده است.",
      usernameOrPasswordIncorrect: "شماره موبایل یا رمز اشتباه است.",
    },
    fields: {
      passwordsDoNotMatch: "دو رمز یکی نیستند. دوباره بنویسید.",
    },
    general: {
      backToDashboard: "بازگشت به شروع کار",
      newPassword: "رمز تازه",
      notFound: "پیدا نشد",
      nothingFound: "این صفحه پیدا نشد",
      password: "رمز",
      payloadSettings: "تنظیمات پنل",
      resetPreferences: "برگشت چیدمان پنل به حالت اول",
      resetPreferencesDescription: "ستون‌ها و ترتیبی که برای فهرست‌ها انتخاب کرده‌اید، به حالت اول برمی‌گردد.",
      resettingPreferences: "کمی صبر کنید…",
      sorryNotFound: "شاید لینک آن عوض شده باشد یا اجازه دیدنش را نداشته باشید.",
    },
    validation: {
      username: "یک شماره موبایل معتبر وارد کنید.",
    },
    version: {
      published: "منتشرشده",
    },
  },
};
