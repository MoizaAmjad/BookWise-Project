import { AuthPanel } from "@/components/auth/auth-panel";
import { VerifyEmailForm } from "@/components/auth/verify-email-form";

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return <div className="auth-page"><AuthPanel eyebrow="One last step" title="Verify your email." description="Confirm your email address to finish setting up your account."><VerifyEmailForm token={token} /></AuthPanel></div>;
}
