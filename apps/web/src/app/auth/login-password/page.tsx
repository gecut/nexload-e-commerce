import { redirect } from "next/navigation";

export default function LoginPasswordPage() {
  redirect("/auth?tab=password");
}
