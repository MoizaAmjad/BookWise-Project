import Link from "next/link";

export function Footer() {
  return <footer className="site-footer"><span>BookWise</span><span>Appointments made simple.</span><nav aria-label="Footer navigation"><Link href="/policies">Policies</Link><Link href="/faq">FAQ</Link><Link href="/contact">Contact</Link></nav></footer>;
}
