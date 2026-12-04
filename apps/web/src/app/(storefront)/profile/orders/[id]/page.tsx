import { OrderDetailPage } from "@/modules/orders";
import { requireSession } from "@/shared/lib/session.server";

export default async function ProfileOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireSession(`/profile/orders/${encodeURIComponent(id)}`);

  return <OrderDetailPage orderId={id} />;
}
