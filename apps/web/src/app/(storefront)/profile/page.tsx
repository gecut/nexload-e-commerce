import { ProfileOverview } from "@/modules/profile";
import { loadProfileOverview } from "@/modules/profile/server";
import { requireSession } from "@/shared/lib/session.server";

export default async function ProfilePage() {
  const user = await requireSession("/profile");

  return <ProfileOverview initial={await loadProfileOverview(user)} />;
}
