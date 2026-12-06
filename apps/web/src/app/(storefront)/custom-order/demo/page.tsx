import { CustomOrderDemo } from "@/modules/custom-orders";

export const metadata = {
  title: "استودیو سفارش اختصاصی",
  robots: { index: false, follow: false },
};

export default function CustomOrderDemoRoute() {
  return <CustomOrderDemo />;
}
