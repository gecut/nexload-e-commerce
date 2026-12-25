import type { AdminView } from "./admin-view.util";

/** What the page of a colleague says about the login, beside the help of the mobile itself. */
export const staffLoginTexts = {
  mobile: "شماره موبایل بعد از ساخت حساب نمایش داده نمی‌شود.",
  mobileToSave: "برای ذخیره، شماره موبایل خودتان را وارد کنید. شماره موبایل حساب شما عوض نمی‌شود.",
  password: "رمز تازه را خودتان به همکار بگویید.",
} as const;

export const accessViews: Record<string, AdminView> = {
  "service-accounts": {
    // Payload draws the box of the API key itself, above these fields.
    form: [{ sidebar: ["active"] }, "name", "identifier", "scopes"],
    list: { columns: ["name", "active", "identifier", "updatedAt"] },
  },
  staff: {
    form: [
      { sidebar: ["role", "status"] },
      // Payload draws the mobile and the password itself, above these fields, without our help text.
      { component: "@/admin/staff/login-note.comp#StaffLoginNote", ui: "loginNote" },
      ["firstName", "lastName"],
      // Alone in its line: in a row Payload would not find it and add a second one.
      "username",
      { offForm: ["fullName"] },
    ],
    // Nobody may read the mobile, so a search or a column with it finds and shows nothing.
    list: { columns: ["fullName", "status", "role"], search: ["firstName", "lastName"] },
  },
};
