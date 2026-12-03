import { OrderDetailPage } from "@/modules/orders";

export default async function ProfileOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <OrderDetailPage orderId={id} />;
}
