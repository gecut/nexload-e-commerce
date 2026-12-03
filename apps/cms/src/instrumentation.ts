import { configureServiceLogger } from "@repo/observability";

export function register (): void {
  configureServiceLogger("cms");
}
