import { AuthPanel } from "@/components/auth/auth-panel";
import { RegisterForm } from "@/components/auth/register-form";

export default function RegisterPage() {
  return <div className="auth-page"><AuthPanel eyebrow="Make time for you" title="Create your account." description="Book, view, and manage your salon appointments in one place."><RegisterForm /></AuthPanel></div>;
}
