import type { ReactNode } from "react";

import { Heart } from "@solar-icons/react-perf/category/like/Linear";
import { Pen } from "@solar-icons/react-perf/category/messages/Linear";
import { Bell } from "@solar-icons/react-perf/category/notifications/Linear";
import { Bag } from "@solar-icons/react-perf/category/shopping/Linear";
import { UserCircle } from "@solar-icons/react-perf/category/users/Linear";
import { match } from "ts-pattern";

import type { AccountGateReason } from "@/shared/lib/client";

export type AccountGateCopy = { body: string; icon: ReactNode; title: string };

/** What the gate says for each action: a title and one line on why an account is needed for it. */
export function accountGateCopy(reason: AccountGateReason): AccountGateCopy {
  return match(reason)
    .with("account", () => ({
      body: "سفارش‌ها، نشانی‌ها و اعلان‌هایتان در حساب شما نگه داشته می‌شود و فقط خودتان آن را می‌بینید.",
      icon: <UserCircle />,
      title: "برای دیدن این بخش وارد شوید",
    }))
    .with("wishlist", () => ({
      body: "تا فهرست علاقه‌مندی‌هایتان روی همهٔ دستگاه‌ها بماند و از تخفیف‌هایشان باخبر شوید.",
      icon: <Heart />,
      title: "علاقه‌مندی‌ها را برایتان نگه می‌داریم",
    }))
    .with("checkout", () => ({
      body: "تا سفارش، نشانی و پیگیری ارسال در حساب شما ثبت شود.",
      icon: <Bag />,
      title: "برای ثبت سفارش وارد شوید",
    }))
    .with("review", () => ({
      body: "نظر فقط از خریداران واقعی پذیرفته می‌شود تا برای بقیه قابل اعتماد باشد.",
      icon: <Pen />,
      title: "نظرتان را با نام خودتان ثبت کنید",
    }))
    .with("stock-alert", () => ({
      body: "تا پیامک موجود شدن به شماره خودتان برسد و هر وقت خواستید درخواست را لغو کنید.",
      icon: <Bell />,
      title: "وقتی موجود شد خبرتان می‌کنیم",
    }))
    .exhaustive();
}
