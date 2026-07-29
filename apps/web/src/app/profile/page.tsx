import { ProfilePanel } from "@/modules/profile/profile-panel";

export default function ProfilePage() {
  return (
    <section className="space-y-3">
      <h1 className="text-3xl font-black">حساب کاربری</h1>
      <p>نشانی‌ها، علاقه‌مندی‌ها و سفارش‌های شما از API امن فروشگاه دریافت می‌شوند.</p>
      <ProfilePanel />
    </section>
  );
}
