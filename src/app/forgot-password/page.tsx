import { AuthPanel } from "@/components/auth/auth-panel";
import { RequestResetForm } from "@/components/auth/request-reset-form";

export default function ForgotPasswordPage() {
  return <div className="auth-page"><AuthPanel eyebrow="Account help" title="Reset your password." description="Enter your account email. We will send a reset link if an account matches."><RequestResetForm /></AuthPanel></div>;
}
