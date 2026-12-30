import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

// Complete on the server for everybody: a read of cookies or of the address fails the build.
export const ensureStatic = "navigation";

export { LandingPage as default } from "@/modules/landing/server";
