import "@payloadcms/next/css";
import { handleServerFunctions, RootLayout } from "@payloadcms/next/layouts";
import { Vazirmatn } from "next/font/google";
import React from "react";

import { importMap } from "./admin/importMap";
import "./custom.scss";

import config from "@/payload.config";

import type { ServerFunctionClient } from "payload";

const fontSans = Vazirmatn({
  variable: "--font-sans",
  preload: true,
  subsets: ["arabic"],
});

type Args = {
  children: React.ReactNode;
};

const serverFunction: ServerFunctionClient = async function (args) {
  "use server";
  return handleServerFunctions({
    ...args,
    config,
    importMap,
  });
};

const Layout = ({ children }: Args) => (
  <RootLayout
    config={config}
    htmlProps={{
      className: fontSans.variable,
      dir: "rtl",
      lang: "fa",
    }}
    importMap={importMap}
    serverFunction={serverFunction}
  >
    {children}
  </RootLayout>
);

export default Layout;
