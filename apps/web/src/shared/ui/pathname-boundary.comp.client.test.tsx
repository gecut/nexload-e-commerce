import assert from "node:assert/strict";
import test, { after } from "node:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { use } from "react";
import { renderToStaticMarkup } from "react-dom/server";

type ModuleMocker = { module: (specifier: string, factory: () => Record<string, unknown>) => void };

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = await import(bunTestSpecifier) as { mock: ModuleMocker };

// Bun module mocks are process-wide, so the real hook answers again once this file is done.
const realNavigation = { ...await import("next/navigation") };
const state: { pathname: string | undefined; suspended: boolean } = { pathname: undefined, suspended: false };
const unknown = new Promise<never>(() => {});

mock.module("next/navigation", () => ({
  ...realNavigation,
  usePathname: () => {
    // What Next.js does while it prerenders the shell of a route with an unknown parameter.
    if (state.suspended) use(unknown);

    return state.pathname ?? realNavigation.usePathname();
  },
}));

const { OverlayProvider } = await import("./overlay.provider.client");
const { PathnameBoundary } = await import("./pathname-boundary.comp.client");

after(() => {
  state.pathname = undefined;
  state.suspended = false;
});

const router = { back: () => {}, bfcacheId: "0", forward: () => {}, prefetch: () => {}, push: () => {}, refresh: () => {}, replace: () => {} };

function shell(children: React.ReactNode): string {
  return renderToStaticMarkup(<AppRouterContext.Provider value={router}>{children}</AppRouterContext.Provider>);
}

test("a known address reaches the content", () => {
  state.pathname = "/shop";
  state.suspended = false;

  assert.match(shell(<PathnameBoundary>{(pathname) => <p>{String(pathname)}</p>}</PathnameBoundary>), /<p>\/shop<\/p>/);
});

test("the shell of an unknown address still holds the content, without the address", () => {
  state.suspended = true;

  assert.match(shell(<PathnameBoundary>{(pathname) => <p>{String(pathname)}</p>}</PathnameBoundary>), /<p>null<\/p>/);
});

test("the overlay provider never takes the page out of the shell of an unknown address", () => {
  state.suspended = true;

  assert.match(shell(<OverlayProvider><main>page</main></OverlayProvider>), /<main>page<\/main>/);
});
