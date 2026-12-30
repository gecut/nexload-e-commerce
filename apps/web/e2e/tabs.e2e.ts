import { type BrowserContext, expect, type Page, test } from "@playwright/test";

import { publicApiUrl, rigSecrets } from "../scripts/rig/config.mjs";
import { warmedUp } from "../scripts/rig/stack.mjs";
import { callsOf, resetCalls, sample } from "./_storefront";

/** Two tabs of one browser: they share the cookies, so they share the cart, the wishlist and the session. */

// By its label and not its role: an open cart drawer takes the header out of the accessibility tree.
const cartButton = (page: Page) => page.locator('[data-site-header] button[aria-label^="سبد خرید"]').filter({ visible: true });
const account = (page: Page) => page.locator("[data-site-header]:visible").locator('a[href="/auth"], a[href="/profile"]').filter({ visible: true });
const heart = (page: Page) => page.locator("main").getByRole("button", { name: /علاقه‌مندی‌ها/u }).filter({ visible: true }).first();
const buy = (page: Page) => page.getByRole("button", { exact: true, name: "افزودن به سبد" }).filter({ visible: true }).first();
const more = (page: Page) => page.locator("main").getByRole("button", { name: "افزایش تعداد" }).filter({ visible: true }).first();

async function open(context: BrowserContext, address: string): Promise<Page> {
  const page = await context.newPage();

  await page.goto(address);
  await page.waitForLoadState("networkidle");

  return page;
}

/** Signs in as a visitor of the sample shop. Each test takes somebody else. */
async function signIn(page: Page, phone: string) {
  await page.goto("/auth?tab=password&return=%2Fshop");
  await fillSignIn(page, phone);
  await page.waitForURL("**/shop");
  await expect(account(page)).toHaveAttribute("href", "/profile");
  await page.waitForLoadState("networkidle");
}

/** The password form of the page that is open. */
async function fillSignIn(page: Page, phone: string) {
  await page.waitForLoadState("networkidle");
  await page.getByRole("textbox", { name: "شماره موبایل" }).fill(phone);
  await page.getByRole("textbox", { name: "رمز عبور" }).fill(rigSecrets().seedPassword as string);
  await page.getByRole("button", { name: "ورود به حساب" }).click();
}

test.beforeAll(() => warmedUp());

test("a cart that changes in one tab changes in the other, and neither takes back what the other did", async ({ context }) => {
  const [one, two] = [await open(context, sample.product), await open(context, sample.product)];

  await buy(one).click();
  await expect(cartButton(one)).toContainText("۱");
  await expect(cartButton(two)).toContainText("۱");
  await more(two).click();
  await expect(cartButton(two)).toContainText("۲");
  await expect(cartButton(one)).toContainText("۲");
});

test("an add in a tab that missed the changes counts on top of them", async ({ context }) => {
  // This tab cannot hear the other one, as if the cart had changed on a phone.
  const deaf = await context.newPage();

  await deaf.addInitScript(() => {
    Reflect.deleteProperty(window, "BroadcastChannel");
  });
  await deaf.goto(sample.product);
  await deaf.waitForLoadState("networkidle");
  const other = await open(context, sample.product);

  await more(other).click();
  await more(other).click();
  // The button shows the new number before the shop has it.
  const saved = other.waitForResponse((response) => response.request().method() === "PUT" && response.url().includes("/rpc/cart/items/"));

  await buy(other).click();
  await saved;
  await expect(cartButton(other)).toContainText("۳");
  await expect(cartButton(deaf)).not.toContainText("۳");

  // The visitor comes back to the tab and presses before the new cart is there.
  await deaf.route(/\/rpc\/cart$/u, async (route) => {
    await new Promise((resolve) => {
      setTimeout(resolve, 600);
    });
    await route.continue();
  });
  await deaf.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  await buy(deaf).click();
  await expect(cartButton(deaf)).toContainText("۴");
  await deaf.reload();
  await expect(cartButton(deaf)).toContainText("۴");
});

test("a sign-in and the wishlist reach the other tab, and the list page empties the hearts", async ({ context }) => {
  const [one, two] = [await open(context, "/shop"), await open(context, sample.product)];

  await expect(account(two)).toHaveAttribute("href", "/auth");
  await signIn(one, "09130000110");
  await expect(account(two)).toHaveAttribute("href", "/profile");

  await one.goto(sample.product);
  await one.waitForLoadState("networkidle");
  await heart(one).click();
  await expect(heart(one)).toHaveAttribute("aria-pressed", "true");
  await expect(heart(two)).toHaveAttribute("aria-pressed", "true");

  await one.goto("/profile/wish-list");
  await one.getByRole("button", { name: "حذف از علاقه‌مندی‌ها", exact: true }).click();
  await one.getByRole("button", { name: "حذف از فهرست" }).click();
  await expect(one.getByText("فهرست علاقه‌مندی‌ها خالی است")).toBeVisible();
  await expect(heart(two)).toHaveAttribute("aria-pressed", "false");
});

test("a press on a heart that does not know the list yet never takes the product off", async ({ context }) => {
  const page = await context.newPage();

  await signIn(page, "09130000111");
  await page.goto(sample.product);
  await page.waitForLoadState("networkidle");
  await heart(page).click();
  await expect(heart(page)).toHaveAttribute("aria-pressed", "true");

  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });

  await page.route(/\/rpc\/wishlist$/u, async (route) => {
    await held;
    await route.continue();
  });
  await page.reload();
  await page.waitForFunction(() => {
    const button = [...document.querySelectorAll("main button[aria-pressed]")].find((element) => element.getClientRects().length > 0);

    return button !== undefined && Object.keys(button).some((key) => key.startsWith("__reactProps"));
  });
  await expect(heart(page)).toHaveAttribute("aria-pressed", "false");
  await heart(page).click();
  await expect(heart(page)).toHaveAttribute("aria-pressed", "true");
  release();
  await page.waitForLoadState("networkidle");
  await expect(heart(page)).toHaveAttribute("aria-pressed", "true");
  await page.unroute(/\/rpc\/wishlist$/u);
  await page.reload();
  await expect(heart(page)).toHaveAttribute("aria-pressed", "true");
});

test("a guest who presses a heart meets the sign-in without a call to the shop", async ({ context }) => {
  const page = await open(context, sample.product);

  await resetCalls();
  await heart(page).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect((await callsOf("browserToApi")).filter((call) => /wishlist|cart/u.test(call))).toEqual([]);
});

test("a sign-out that fails says so, and one that works reaches the other tab without a new guest", async ({ context }) => {
  const [one, two] = [await context.newPage(), await context.newPage()];

  await signIn(one, "09130000112");
  await two.goto("/shop");
  await expect(account(two)).toHaveAttribute("href", "/profile");
  await one.goto("/profile");
  await one.waitForLoadState("networkidle");

  await one.route(/\/auth\/sign-out/u, (route) => route.abort());
  await one.getByRole("button", { name: "خروج از حساب" }).click();
  await expect(one.getByText("خروج انجام نشد")).toBeVisible();
  await expect(one).toHaveURL(/\/profile$/u);
  await expect(account(two)).toHaveAttribute("href", "/profile");

  await one.unroute(/\/auth\/sign-out/u);
  await resetCalls();
  await one.getByRole("button", { name: "خروج از حساب" }).click();
  await expect(one).toHaveURL(/:\d+\/$/u);
  await expect(account(one)).toHaveAttribute("href", "/auth");
  await expect(account(two)).toHaveAttribute("href", "/auth");
  await one.waitForLoadState("networkidle");
  await two.waitForLoadState("networkidle");
  expect((await callsOf("browserToApi")).filter((call) => call.includes("cart"))).toEqual([]);
  expect((await context.cookies(publicApiUrl)).map(({ name }) => name).filter((name) => name.startsWith("nexload_"))).toEqual([]);
});

/** Goes to the sign-in form by the links of the page, so the page before stays in memory. */
async function signInByLink(page: Page, phone: string) {
  await account(page).click();
  await page.waitForURL(/\/auth/u);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /رمز عبور/u }).first().click();
  await fillSignIn(page, phone);
  await expect(account(page)).toHaveAttribute("href", "/profile");
}

test("the next member in the same tab never sees the pages of the member before", async ({ context }) => {
  const page = await context.newPage();

  await signIn(page, "09130000113");
  await account(page).click();
  await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true })).toHaveText(/هانیه/u);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "خروج از حساب" }).click();
  await expect(account(page)).toHaveAttribute("href", "/auth");
  await signInByLink(page, "09130000114");
  if (!page.url().endsWith("/profile")) await account(page).click();
  await expect(page).toHaveURL(/\/profile$/u);
  await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true })).toHaveText(/یاسر/u);
});

test("a sign-in on the page of its own brings the cart of the member", async ({ context }) => {
  const page = await context.newPage();

  // The member keeps a cart, signs out, and comes back as a guest. An earlier run may have left it there.
  await signIn(page, "09130000115");
  await page.goto(sample.product);
  await page.waitForLoadState("networkidle");
  if (await cartButton(page).textContent() === "") {
    const saved = page.waitForResponse((response) => response.request().method() === "PUT" && response.url().includes("/rpc/cart/items/"));

    await buy(page).click();
    await saved;
  }
  await expect(cartButton(page)).toContainText(/[۱-۹]/u);
  const kept = await cartButton(page).getAttribute("aria-label") as string;

  await page.goto("/profile");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "خروج از حساب" }).click();
  await expect(account(page)).toHaveAttribute("href", "/auth");
  await expect(cartButton(page)).toHaveText("");
  await page.waitForLoadState("networkidle");
  await signInByLink(page, "09130000115");
  await expect(cartButton(page)).toHaveAttribute("aria-label", kept);
});

test("the wishlist page follows the hearts, its own and those of the other tab", async ({ context }) => {
  const [one, two] = [await context.newPage(), await context.newPage()];

  await signIn(one, "09130000116");
  await two.goto(sample.product);
  await two.waitForLoadState("networkidle");
  // The sample shop gave this member a list, so the product starts off it.
  if (await heart(two).getAttribute("aria-pressed") === "true") await heart(two).click();
  await expect(heart(two)).toHaveAttribute("aria-pressed", "false");
  await one.goto("/profile/wish-list");
  await one.waitForLoadState("networkidle");
  const cards = one.getByRole("button", { exact: true, name: "حذف از علاقه‌مندی‌ها" }).filter({ hasText: "حذف" });
  const before = await cards.count();

  await heart(two).click();
  await expect(cards).toHaveCount(before + 1);
  await heart(two).click();
  await expect(cards).toHaveCount(before);
});
