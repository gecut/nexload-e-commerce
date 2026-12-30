import { instant } from "@next/playwright";
import { expect, type Page, test } from "@playwright/test";

import { warmedUp } from "../scripts/rig/stack.mjs";
import { phone, sample } from "./_storefront";

const header = (page: Page) => page.locator("[data-site-header]:visible");

/** Opens the page and lets its links load what they load ahead. A quiet network does not mean that React took over yet. */
async function arrive(page: Page, address: string) {
  await page.goto(address);
  await page.waitForLoadState("networkidle");
  await page.waitForFunction(() => {
    const control = [...document.querySelectorAll("main a, main button")].find((element) => element.getClientRects().length > 0);

    return control !== undefined && Object.keys(control).some((key) => key.startsWith("__reactProps"));
  });
}

test.beforeAll(() => warmedUp());

test.describe("a click shows the frame of the next page at once", () => {
  test.use(phone);

  const journeys = [
    { from: "/", frame: '[aria-label="در حال دریافت محصولات"], main h1', link: 'main a[href="/shop"]', to: "/shop" },
    { from: "/shop", frame: "[aria-busy=true], main h1", link: `main a[href="${sample.product}"]`, to: sample.product },
    { from: "/blogs", frame: "[aria-busy=true], main h1", link: `main a[href="${sample.article}"]`, to: sample.article },
    { from: "/", frame: "[aria-busy=true], main h1, main h2", link: 'footer a[href="/cart"]', to: "/cart" },
  ];

  for (const { from, frame, link, to } of journeys) {
    test(`${from} to ${to}`, async ({ page }) => {
      await arrive(page, from);
      const target = page.locator(link).filter({ visible: true }).first();

      await target.scrollIntoViewIfNeeded();
      // The first touch loads what a link at rest does not.
      await target.hover();
      await page.waitForLoadState("networkidle");
      await instant(page, async () => {
        await target.click();
        await page.waitForURL(`**${to}`);
        await expect(header(page)).toBeVisible();
        await expect(page.locator(frame).filter({ visible: true }).first()).toBeAttached();
      });
      await expect(page.locator("main h1, main h2").filter({ visible: true }).first()).toBeVisible();
    });
  }
});

test.describe("the page takes the place of its skeleton without a jump", () => {
  // The first block under the title or the path, in the skeleton and in the page alike.
  const blockTop = (page: Page) =>
    page.locator("main .gap-block").filter({ visible: true }).first().evaluate((element) => Math.round(element.getBoundingClientRect().top + scrollY));

  for (const [name, size] of [["phone", phone], ["desktop", { viewport: { height: 900, width: 1280 } }]] as const) {
    test.describe(name, () => {
      test.use(size);

      for (const [from, to] of [["/shop", sample.product], ["/blogs", sample.article], ["/", "/cart"]] as const) {
        test(to, async ({ page }) => {
          if (to === "/cart") {
            await arrive(page, sample.product);
            await page.getByRole("button", { name: /افزودن به سبد/u }).filter({ visible: true }).first().click();
            // The line stands in the cart.
            await expect(page.getByRole("dialog").getByRole("button", { exact: true, name: "حذف از سبد" })).toBeVisible();
            await page.waitForLoadState("networkidle");
          }
          await arrive(page, from);
          const link = page.locator(`main a[href="${to}"], footer a[href="${to}"]`).filter({ visible: true }).first();
          const skeleton = page.locator("main [aria-busy=true] .gap-block").filter({ visible: true });
          let expected = 0;

          await instant(page, async () => {
            // A click without a touch before it, which would bring the page itself.
            await link.evaluate((element: HTMLElement) => element.click());
            await page.waitForURL(`**${to}`);
            await expect(skeleton).toBeVisible();
            expected = await blockTop(page);
          });
          await expect(skeleton).toHaveCount(0);
          expect(await blockTop(page)).toBe(expected);
        });
      }
    });
  }
});

test("a press that starts far down the page lands at the top of the next one, without a glide", async ({ page }) => {
  await arrive(page, "/shop");
  await page.evaluate(() => window.scrollTo({ behavior: "instant", top: 1200 }));
  await page.evaluate(() => {
    const seen: number[] = [];

    Object.assign(window, { __tops: seen });
    const look = () => {
      if (location.pathname !== "/shop") seen.push(Math.round(scrollY));
      if (seen.length < 5) requestAnimationFrame(look);
    };

    look();
  });
  await page.locator('main li a[href^="/shop/"]').filter({ visible: true }).last().click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __tops: number[] }).__tops.length)).toBe(5);
  expect(await page.evaluate(() => (window as unknown as { __tops: number[] }).__tops)).toEqual([0, 0, 0, 0, 0]);
});

test("one Back leaves a page that was opened from the menu", async ({ browser }) => {
  const context = await browser.newContext({ ...phone, ignoreHTTPSErrors: true });
  const page = await context.newPage();

  await arrive(page, "/");
  await page.getByRole("button", { name: /منو/u }).first().tap();
  await page.getByRole("dialog").locator('a[href="/shop"]').first().tap();
  await page.waitForURL("**/shop");
  await expect(page.locator("main li").filter({ visible: true }).first()).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/:\d+\/$/u);
  await page.goForward();
  await expect(page).toHaveURL(/\/shop$/u);
  await context.close();
});

test.describe("the filters of the shop", () => {
  const brand = (page: Page) => page.locator('aside input[name="brand"]').filter({ visible: true });
  const sort = (page: Page, value: string) => page.locator(`[data-focus-key="sort:${value}"]`).filter({ visible: true });

  test("keep the focus, the open folds and the shell of the page across the first press", async ({ page }) => {
    let documents = 0;

    await arrive(page, "/shop");
    page.on("request", (request) => {
      if (request.isNavigationRequest()) documents += 1;
    });
    await page.locator("aside button").filter({ hasText: "برند" }).first().click();
    const value = await brand(page).first().getAttribute("value");

    await brand(page).first().focus();
    await page.keyboard.press("Space");
    await page.waitForURL("**/shop/results?brand=*");
    await expect(brand(page).first()).toBeChecked();
    await expect(page.locator(`aside input[name="brand"][value="${value}"]`).filter({ visible: true })).toBeFocused();
    await sort(page, "price-asc").focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(/sort=price-asc/u);
    await expect(sort(page, "price-asc")).toBeFocused();
    expect(documents).toBe(0);
  });

  test("take a second press before the first one is answered", async ({ page }) => {
    await arrive(page, "/shop");
    // Both inside the page, so that nothing arrives in between.
    await page.evaluate(() => {
      const shown = (selector: string) =>
        [...document.querySelectorAll<HTMLElement>(selector)].find((element) => element.getClientRects().length > 0);

      shown('aside input[name="availability"]')?.click();
      setTimeout(() => shown('[data-focus-key="sort:price-desc"]')?.click(), 0);
    });
    await expect(page).toHaveURL(/inStock=1&sort=price-desc/u);
  });

  test("lead back to the stored page when the last one is taken off", async ({ page }) => {
    await arrive(page, "/shop/results?inStock=1&category=clothing");
    await page.getByRole("link", { name: "برداشتن فیلتر فقط موجودها" }).click();
    await expect(page).toHaveURL(/\/shop\/c\/clothing$/u);
  });

  test("start another page of the results at its first product", async ({ page }) => {
    await arrive(page, "/shop");
    await page.getByRole("link", { name: "صفحه ۲" }).filter({ visible: true }).click();
    await expect(page).toHaveURL(/\/shop\/page\/2$/u);
    await expect(page.locator('[data-focus-key="results"]').filter({ visible: true })).toBeFocused();
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  test("keep a price that is typed without a pause across the change of the page", async ({ page }) => {
    await arrive(page, "/shop");
    await page.getByRole("textbox", { name: "حداقل قیمت به تومان" }).click();
    await page.keyboard.type("300000", { delay: 60 });
    await page.keyboard.press("Tab");
    await page.keyboard.type("900000", { delay: 150 });
    await page.keyboard.press("Tab");
    await expect(page).toHaveURL(/results\?(?=.*min=300000)(?=.*max=900000)/u);
  });

  test("let a price go for good when its chip is pressed, and show none after going back", async ({ page }) => {
    const minimum = page.getByRole("textbox", { name: "حداقل قیمت به تومان" });

    await arrive(page, "/shop");
    await minimum.fill("300000");
    await minimum.press("Enter");
    await page.waitForURL(/min=300000/u);
    await page.getByRole("link", { name: /برداشتن فیلتر از/u }).click();
    await expect(page).toHaveURL(/\/shop$/u);
    // Longer than the panel waits before it applies a price.
    await page.waitForTimeout(1_200);
    await expect(page).toHaveURL(/\/shop$/u);
    await expect(minimum).toHaveValue("");

    await minimum.fill("300000");
    await minimum.press("Enter");
    await page.waitForURL(/min=300000/u);
    await page.goBack();
    await expect(page).toHaveURL(/\/shop$/u);
    await expect(minimum).toHaveValue("");
  });

  test("show the chosen category to a screen reader, also after another filter", async ({ page }) => {
    await arrive(page, "/shop");
    await page.locator('aside input[name="availability"]').filter({ visible: true }).first().focus();
    await page.keyboard.press("Space");
    await page.waitForURL(/inStock=1/u);
    await page.locator("aside button").filter({ hasText: "همهٔ دسته‌ها" }).click();
    await page.getByRole("radio", { name: "پوشاک", exact: true }).focus();
    await page.keyboard.press("Space");
    await page.waitForURL(/category=clothing/u);
    await expect(page.getByRole("radio", { name: "پوشاک", exact: true })).toBeChecked();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("پوشاک");
  });

  test("give the focus back after the sheet of a phone and after a search in a category", async ({ browser }) => {
    const context = await browser.newContext({ ...phone, ignoreHTTPSErrors: true });
    const page = await context.newPage();

    await arrive(page, "/shop");
    const trigger = page.locator("[data-mobile-filter-bar] button").first();

    await trigger.focus();
    await page.keyboard.press("Enter");
    await page.getByRole("dialog").getByText("فقط موجودها").tap();
    await page.getByRole("button", { name: "نمایش نتایج" }).press("Enter");
    await page.waitForURL(/inStock=1/u);
    await expect(trigger).toBeFocused();

    await arrive(page, "/shop/c/clothing");
    const search = page.getByRole("searchbox", { name: "جست‌وجوی محصول" });

    await search.fill("تی‌شرت");
    await search.press("Enter");
    await page.waitForURL(/results/u);
    await expect(page.getByRole("searchbox", { name: "جست‌وجوی محصول" })).toBeFocused();
    await context.close();
  });
});

test("the sign-in form stands in the page itself and keeps the way back", async ({ page, request }) => {
  expect(await (await request.get("/auth")).text()).toContain("<input");
  await page.goto("/auth?tab=password&return=%2Fcheckout");
  await expect(page.getByRole("heading", { name: "ورود با رمز عبور" })).toBeVisible();
  await expect(page.getByRole("link", { name: /فراموش/u })).toHaveAttribute("href", "/auth/reset-password?return=%2Fcheckout");
});

test("a line that drops right after the load leaves the page as it is, and the closed parts work once it is back", async ({ browser }) => {
  const context = await browser.newContext({ ...phone, ignoreHTTPSErrors: true });
  const page = await context.newPage();
  let isLineDown = false;

  await page.route(/\/_next\/static\/.*\.js/u, (route) => (isLineDown ? route.abort() : route.continue()));
  page.once("load", () => {
    isLineDown = true;
  });
  await page.goto(sample.product);
  await page.waitForTimeout(4_000);
  await expect(header(page)).toBeVisible();
  await expect(page.locator("main h1").filter({ visible: true })).not.toHaveText(/مشکلی/u);
  await page.getByRole("button", { name: /منو/u }).first().tap();
  await page.waitForTimeout(1_500);
  isLineDown = false;
  await page.getByRole("button", { name: /منو/u }).first().tap();
  await expect(page.getByRole("dialog").locator('a[href="/shop"]').first()).toBeVisible();
  await context.close();
});

test("text that was typed into the plain search field is still there when the live one takes over", async ({ page }) => {
  await page.route(/\/_next\/static\/.*\.js/u, async (route) => {
    if (await page.evaluate(() => document.readyState === "complete").catch(() => false)) {
      await new Promise((resolve) => {
        setTimeout(resolve, 1_500);
      });
    }
    await route.continue();
  });
  await page.goto("/about-us");
  const field = page.locator('[data-site-header] input[name="q"]').filter({ visible: true });

  // React shows the stand-in of the header for the first moment, with a field of its own.
  await page.waitForFunction(() => document.querySelector('template[id^="B:"]') === null);
  await field.fill("کیف");
  await page.keyboard.press("Tab");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2_500);
  await expect(field).toHaveValue("کیف");
});
