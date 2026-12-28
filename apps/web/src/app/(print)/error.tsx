"use client";

import { RouteError, type RouteErrorProps } from "@/shared/ui";

export default function ErrorPage({ error, retry }: RouteErrorProps) {
  return <RouteError error={error} retry={retry} />;
}
