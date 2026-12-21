import Link from "next/link";
import { AuthPanel } from "@/components/auth/auth-panel";

export default function ForbiddenPage() {
  return <div className="auth-page"><AuthPanel eyebrow="Access restricted" title="This page is not available to your role." description="Sign in with the correct account or return to the home page."><Link className="button button-primary auth-submit" href="/">Back to BookWise</Link></AuthPanel></div>;
}
