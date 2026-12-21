import { AuthPanel } from "@/components/auth/auth-panel";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { requireRole } from "@/lib/security/access";

export default async function AccountPage() {
  const user = await requireRole("CUSTOMER");
  return <div className="auth-page"><AuthPanel eyebrow="Your BookWise account" title={`Hello, ${user.name ?? "there"}.`} description="Your appointment tools will be available here."><SignOutButton /></AuthPanel></div>;
}
