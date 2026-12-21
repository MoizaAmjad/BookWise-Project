import { AuthPanel } from "@/components/auth/auth-panel";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return <div className="auth-page"><AuthPanel eyebrow="Account help" title="Choose a new password." description="Use at least 8 characters for your new password."><ResetPasswordForm token={token} /></AuthPanel></div>;
}
