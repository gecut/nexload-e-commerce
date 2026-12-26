"use client";

/*
 * Next shows this page for every uncaught error of a page or its layout, because there is no `error.tsx`. The styles of
 * the panel may be missing then, so everything stands in this file. The colours are those of `theme/tokens.css`.
 */
const styles = `
  :root { color-scheme: light; }
  body {
    display: grid; min-height: 100vh; margin: 0; place-items: center;
    background: #ffffff; color: #202638;
    font-family: Vazirmatn, Tahoma, system-ui, sans-serif; line-height: 1.8;
  }
  main { max-width: 440px; margin: 16px; padding: 32px; border-radius: 14px; background: #f0f3f8; text-align: center; }
  h1 { margin: 0 0 8px; font-size: 20px; }
  p { margin: 0 0 24px; font-size: 15px; }
  button {
    min-height: 44px; padding: 0 24px; border: 0; border-radius: 10px;
    background: #001b65; color: #ffffff; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer;
  }
  button:focus-visible { outline: 2px solid #001b65; outline-offset: 2px; }
`;

/** Loads the page again from the server: a new try of React alone would keep what is broken in the browser. */
const loadAgain = () => {
  window.location.reload();
};

export function AdminGlobalErrorPage() {
  return (
    <html dir="rtl" lang="fa">
      <body>
        <title>صفحه باز نشد.</title>
        <style>{styles}</style>
        <main>
          <h1>صفحه باز نشد.</h1>
          <p>چند دقیقه دیگر دوباره تلاش کنید. اگر باز هم نشد، به مسئول فنی سایت خبر دهید.</p>
          <button onClick={loadAgain} type="button">تلاش دوباره</button>
        </main>
      </body>
    </html>
  );
}
