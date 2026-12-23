/** Payload `beforeLogin`: the heading above the login form. */
export function BrandLoginHeader() {
  return (
    <div className="admin-login-header">
      <h1 className="admin-login-header__title">ورود به پنل مدیریت</h1>
      <p className="admin-login-header__hint">با شماره موبایل و رمز خودتان وارد شوید.</p>
    </div>
  );
}

/** Payload `afterLogin`: below the button. The shop sends no email, so nobody can reset a password alone. */
export function BrandLoginHelp() {
  return <p className="admin-login-help">رمز را فراموش کرده‌اید؟ به مدیر فروشگاه بگویید.</p>;
}
