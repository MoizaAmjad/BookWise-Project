import { AuthPanel } from "@/components/auth/auth-panel";
import { SignInForm } from "@/components/auth/sign-in-form";

export default function LoginPage() {
  return <div className="auth-page"><AuthPanel eyebrow="Welcome back" title="Good to see you." description="Sign in to manage your BookWise appointments."><SignInForm /></AuthPanel></div>;
}
