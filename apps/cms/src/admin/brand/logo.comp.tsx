import { BrandTile } from "./_mark.comp";

/** Payload `graphics.Logo`: shown on the login page. */
export function BrandLogo() {
  return (
    <span className="admin-brand">
      <BrandTile size="logo" />
      <span className="admin-brand__text">
        <span className="admin-brand__name">کلاهت‌باکس</span>
        <span className="admin-brand__tagline">پنل مدیریت فروشگاه</span>
      </span>
    </span>
  );
}
