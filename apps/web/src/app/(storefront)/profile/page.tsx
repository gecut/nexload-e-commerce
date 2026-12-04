import { ProfileOverview } from "@/modules/profile";
import { requireSession } from "@/shared/lib/session.server";

export default async function ProfilePage() {
  await requireSession("/profile");

  return <ProfileOverview />;
}
