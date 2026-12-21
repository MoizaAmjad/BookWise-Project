import { AuthPanel } from "@/components/auth/auth-panel";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { requireRole } from "@/lib/security/access";

export default async function AdminPage() {
  const user = await requireRole("ADMIN");
  return <div className="auth-page"><AuthPanel eyebrow="Salon administration" title={`Welcome, ${user.name ?? "admin"}.`} description="Salon management tools will be available here."><SignOutButton /></AuthPanel></div>;
}
