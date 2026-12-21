"use client";

import Link from "next/link";
import { useState } from "react";

const links = [
  ["Services", "/services"],
  ["Stylists", "/stylists"],
  ["About", "/about"],
  ["Gallery", "/gallery"],
  ["Contact", "/contact"],
] as const;

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="site-header">
      <Link className="brand" href="/" aria-label="BookWise home"><span className="brand-mark" aria-hidden="true">✿</span><span>BookWise</span></Link>
      <nav id="primary-navigation" className={`main-nav${menuOpen ? " is-open" : ""}`} aria-label="Main navigation">
        {links.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
        <Link href="/login">Login</Link>
      </nav>
      <Link className="button button-primary header-cta" href="/book">Book appointment</Link>
      <button className="mobile-menu-toggle" type="button" aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen((open) => !open)}><span /><span /><span /></button>
    </header>
  );
}
