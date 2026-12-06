import { CustomOrderDemo } from "./demo.page.client";

export const customOrderDemoRouteMetadata = {
  title: "استودیو سفارش اختصاصی",
  robots: { index: false, follow: false },
};

export function CustomOrderDemoRoutePage() {
  return <CustomOrderDemo />;
}
