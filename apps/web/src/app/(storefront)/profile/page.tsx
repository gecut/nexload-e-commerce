import { ProfileOverview } from "@/modules/account";
import { loadProfileOverview } from "@/modules/account/server";
import { requireSession } from "@/shared/lib/server";

export default async function ProfilePage() {
  const user = await requireSession("/profile");

  return <ProfileOverview initial={await loadProfileOverview(user)} />;
}
