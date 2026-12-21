import { AuthPanel } from "@/components/auth/auth-panel";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { requireRole } from "@/lib/security/access";

export default async function StylistPage() {
  const user = await requireRole("STYLIST");
  return <div className="auth-page"><AuthPanel eyebrow="Stylist workspace" title={`Welcome, ${user.name ?? "stylist"}.`} description="Your appointment tools will be available here."><SignOutButton /></AuthPanel></div>;
}
