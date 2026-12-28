import type { ClientConfig, EditViewComponent, EditViewProps } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import {
  ConfigProvider,
  DocumentEventsProvider,
  Form,
  LivePreviewProvider,
  ServerFunctionsProvider,
  UploadHandlersProvider,
} from "@payloadcms/ui";
import { createElement, type FC } from "react";

import { cmsEnv } from "@/shared/lib";

import { fixtureServiceUser, fixtureStaffUser } from "../../../test/commerce-fixtures";
import { renderCard, textOf } from "../../../test/dashboard-fixtures";
import { importMap } from "../../app/(payload)/admin/importMap";
import { isPreviewToken } from "../../modules/content/_preview-token.service";
import configPromise from "../../payload.config";

const { globals } = await configPromise;
const page = globals.find(({ slug }) => slug === "home-page");
const livePreview = page?.admin.livePreview;

/** The address that the panel asks for, for this person. */
const urlFor = async (user: unknown) => {
  const url = livePreview?.url;

  assert.equal(typeof url, "function");

  return typeof url === "function" ? url({ req: { user } } as Parameters<typeof url>[0]) : undefined;
};

void test("staff get an address on the storefront with a valid token", async () => {
  const original = { siteUrl: cmsEnv.siteUrl, webUrl: cmsEnv.webUrl };

  // The browser of the staff opens the address, so it is the public one and not the internal WEB_URL.
  Object.assign(cmsEnv, { siteUrl: "https://shop.example.ir", webUrl: "http://web:3000" });
  try {
    for (const role of ["admin", "employee"] as const) {
      const url = new URL(await urlFor(fixtureStaffUser(role)) ?? "");

      assert.equal(`${url.origin}${url.pathname}`, "https://shop.example.ir/preview/home");
      assert.equal(isPreviewToken({ now: Date.now(), secret: cmsEnv.payloadSecret, token: url.searchParams.get("token") ?? "" }), true);
    }
  } finally {
    Object.assign(cmsEnv, original);
  }
});

void test("nobody else gets the address", async () => {
  assert.equal(await urlFor(null), null);
  assert.equal(await urlFor(fixtureServiceUser()), null);
  assert.equal(await urlFor({ ...fixtureStaffUser("employee"), status: "disabled" }), null);
});

/** The preview of the loaded config, drawn as the edit view of Payload draws it. */
function preview(isLivePreviewing: boolean): string {
  const path = page?.admin.components.views.edit.livePreview.Component as EditViewComponent;
  const Window = importMap[path as keyof typeof importMap] as FC<EditViewProps>;

  assert.equal(typeof Window, "function", "the import map knows the component");
  const config = { collections: [], globals: [], routes: { admin: "/admin", api: "/api" } } as unknown as ClientConfig;

  return renderCard(
    <ConfigProvider config={config}>
      <ServerFunctionsProvider serverFunction={() => Promise.resolve({})}>
        <UploadHandlersProvider>
          <DocumentEventsProvider>
            <Form initialState={{}}>
              <LivePreviewProvider
                breakpoints={livePreview?.breakpoints}
                isLivePreviewEnabled
                isLivePreviewing={isLivePreviewing}
                isPreviewEnabled={false}
                typeofLivePreviewURL="function"
                url="https://shop.example.ir/preview/home?token=fixture"
              >
                {createElement(Window, { globalSlug: "home-page" })}
              </LivePreviewProvider>
            </Form>
          </DocumentEventsProvider>
        </UploadHandlersProvider>
      </ServerFunctionsProvider>
    </ConfigProvider>,
  );
}

void test("the preview offers a phone first and a desktop, and holds the page of the site", () => {
  const html = preview(true);

  assert.match(textOf(html), /\|گوشی\|رایانه\|/u);
  assert.deepEqual([...html.matchAll(/aria-pressed="(\w+)"/gu)].map(([, pressed]) => pressed), ["true", "false"]);
  assert.match(html, /<section(?![^>]*hidden)[^>]*aria-label="پیش‌نمایش صفحه اصلی"/u);
  assert.match(html, /<iframe[^>]*id="live-preview-iframe"/u);
});

void test("the preview stays closed, and loads nothing, until staff open it", () => {
  const html = preview(false);

  assert.match(html, /<section[^>]*hidden=""/u);
  assert.doesNotMatch(html, /<iframe/u);
});
