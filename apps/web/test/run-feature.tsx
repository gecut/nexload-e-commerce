import type { ComponentType, ReactNode } from "react";

import { Window } from "happy-dom";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { act, Activity, Fragment, useState } from "react";
import { createRoot } from "react-dom/client";

import { AccountGateContext, type AccountGateRequest } from "@/shared/lib/client";

import { leftOpen } from "./close-browsers";

type Call = { body: unknown; method: string; path: string };
/** What the shop answers: a value, or a function of the call that may also throw or wait. */
type Answer = unknown | ((call: Call) => unknown);

export type FeatureShop = {
  /** By method and path, such as `"POST /orders/7/cancel"`. A call that is not named here is refused, and `close` fails the test. */
  answers?: Record<string, Answer>;
  /** The cookies of the visitor, such as `nexload_sid_set=1` for a member. */
  cookie?: string;
  /** Every name of the browser stands in the global scope: `runLook` needs them to draw the look. */
  isWhole?: boolean;
  /** The address of the page. */
  url?: string;
  /** The provider that the feature reads, such as the one of the cart. */
  within?: ComponentType<{ children: ReactNode }>;
};

export type FeatureRun<Feature> = {
  /** Runs a press or another command of the feature and waits until everything it started has settled. */
  act: (press: (feature: Feature) => unknown) => Promise<void>;
  /** Every call to the shop, in order. */
  calls: Call[];
  close: () => Promise<void>;
  /** Every time the feature asked a guest to sign in; call its `onSignedIn` inside `act` to go on as a member. */
  gates: AccountGateRequest[];
  /** What the feature gives the look now. */
  now: Feature;
  /** Where the feature sent the browser, such as the payment page. */
  left: string[];
  /** Every use of the router, such as `"push /profile"`. */
  router: string[];
};

const apiPrefix = "/rpc";
// A press may lead to a call, an answer, a state and one more call; each needs its turn.
const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * A page that Next.js keeps while the visitor is elsewhere: hidden, its effects are stopped and its state stays. Give
 * `Kept` as `within`, and call `hide` and `show` inside `act`.
 */
export function keptPage() {
  let setHidden: (isHidden: boolean) => void = () => {};

  function Kept({ children }: { children: ReactNode }) {
    const [isHidden, change] = useState(false);

    setHidden = change;

    return <Activity mode={isHidden ? "hidden" : "visible"}>{children}</Activity>;
  }

  return { hide: () => setHidden(true), Kept, show: () => setHidden(false) };
}

/** The refusal of the shop, as the API sends it. */
export function refusal(status: number, code: string, message: string): Response {
  return Response.json({ code, data: null, defined: true, message, status }, { status });
}

/** Puts a browser into the global scope and gives the way to take it out again: the other tests run without one. */
function openBrowser({ cookie, isWhole, url }: Required<Pick<FeatureShop, "cookie" | "isWhole" | "url">>, fetch: typeof globalThis.fetch, left: string[]) {
  const browser = new Window({ url });

  for (const part of cookie.split("; ")) browser.document.cookie = part;
  browser.location.assign = (address: string) => {
    left.push(address);
  };
  const globals: Record<string, unknown> = {
    // What a look needs beside the names below, such as `KeyboardEvent` and `getComputedStyle`.
    ...(isWhole ? Object.fromEntries(Reflect.ownKeys(browser).filter((name) => typeof name === "string" && !(name in globalThis)).map((name) => [name, Reflect.get(browser, name) as unknown])) : {}),
    CSS: browser.CSS,
    document: browser.document,
    Element: browser.Element,
    Event: browser.Event,
    fetch,
    HTMLElement: browser.HTMLElement,
    HTMLInputElement: browser.HTMLInputElement,
    IS_REACT_ACT_ENVIRONMENT: true,
    localStorage: browser.localStorage,
    sessionStorage: browser.sessionStorage,
    window: browser,
  };
  const before = new Map(Object.keys(globals).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));

  for (const [name, value] of Object.entries(globals)) Object.defineProperty(globalThis, name, { configurable: true, value, writable: true });

  const close = async () => {
    leftOpen.delete(close);
    for (const [name, descriptor] of before) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
    await browser.happyDOM.close();
  };

  leftOpen.add(close);

  return close;
}

/** Runs the hook of a feature as a page would, without a page: the test presses and reads what the look would get. */
export async function runFeature<Feature>(
  useFeature: () => Feature,
  { answers = {}, cookie = "", isWhole = false, url = "http://localhost:3000/", within: Within = Fragment }: FeatureShop = {},
): Promise<FeatureRun<Feature>> {
  const calls: Call[] = [];
  const left: string[] = [];
  const router: string[] = [];
  const gates: AccountGateRequest[] = [];
  const unanswered: string[] = [];
  const closeBrowser = openBrowser({ cookie, isWhole, url }, (async (input: Request) => {
    const { pathname, search } = new URL(input.url);
    const text = await input.text();
    const isJson = input.headers.get("content-type")?.includes("json");
    const call = { body: text && isJson ? JSON.parse(text) as unknown : text, method: input.method, path: pathname.replace(apiPrefix, "") + search };
    const answer = answers[`${call.method} ${call.path}`] ?? answers[`${call.method} ${call.path.replace(search, "")}`];

    calls.push(call);
    if (answer === undefined) {
      unanswered.push(`${call.method} ${call.path}`);

      return refusal(500, "INTERNAL_SERVER_ERROR", "The test names no answer for this call.");
    }
    const value = await (typeof answer === "function" ? (answer as (call: Call) => unknown)(call) : answer);

    return value instanceof Response ? value.clone() : Response.json(value ?? null);
  }) as typeof globalThis.fetch, left);
  const run = { calls, gates, left, router } as FeatureRun<Feature>;
  const root = createRoot(document.body.appendChild(document.createElement("div")));
  const routes = {
    back: () => void router.push("back"),
    bfcacheId: "0",
    forward: () => void router.push("forward"),
    prefetch: () => {},
    push: (href: string) => void router.push(`push ${href}`),
    refresh: () => void router.push("refresh"),
    replace: (href: string) => void router.push(`replace ${href}`),
  };

  function Page() {
    run.now = useFeature();

    return null;
  }

  run.act = (press) => act(async () => {
    void press(run.now);
    for (let turn = 0; turn < 10; turn += 1) await settled();
  });
  run.close = async () => {
    await act(async () => root.unmount());
    await closeBrowser();
    if (unanswered.length > 0) throw new Error(`The test names no answer for ${unanswered.join(", ")}`);
  };
  await act(async () => {
    root.render(
      <AppRouterContext.Provider value={routes}>
        <AccountGateContext.Provider value={(request) => void gates.push(request)}>
          <Within>
            <Page />
          </Within>
        </AccountGateContext.Provider>
      </AppRouterContext.Provider>,
    );
    for (let turn = 0; turn < 10; turn += 1) await settled();
  });

  return run;
}
