"use client";

import { RouteError, type RouteErrorProps } from "@/shared/ui/route-error";

export default function ErrorPage({ error, retry }: RouteErrorProps) {
  return <RouteError error={error} retry={retry} />;
}
