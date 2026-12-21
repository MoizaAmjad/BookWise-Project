import Link from "next/link";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";

const categories = ["Hair", "Skin", "Nails", "Makeup"];

export default function HomePage() {
  return (
    <div className="page-shell">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <StatusBadge tone="success">Your time, beautifully booked</StatusBadge>
          <h1 id="hero-title">A little time for <span>yourself.</span></h1>
          <p>Discover salon services, choose your stylist, and book a time that works for you.</p>
          <div className="hero-actions"><Link className="button button-primary" href="/book">Book appointment</Link><Link className="button button-secondary" href="/services">View services</Link></div>
          <div className="hero-note"><span className="note-dot" /> One salon. A team of stylists. Easy booking.</div>
        </div>
        <div className="hero-art" aria-label="Abstract botanical illustration representing a calm salon experience" role="img"><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-leaf leaf-one" /><div className="art-leaf leaf-two" /><div className="art-sun" /><div className="art-caption">Make room<br />for you.</div><span className="art-spark spark-one">✳</span><span className="art-spark spark-two">✦</span></div>
      </section>
      <section className="category-section" aria-labelledby="category-heading">
        <div className="section-heading"><div><p className="eyebrow">A good place to begin</p><h2 id="category-heading">Find your kind of care</h2></div><Link className="text-link" href="/services">Explore services <span aria-hidden="true">→</span></Link></div>
        <div className="category-grid">{categories.map((category, index) => <Card className={`category-card category-${index + 1}`} key={category}><span className="category-symbol" aria-hidden="true">{["✧", "◌", "✳", "✦"][index]}</span><h3>{category} care</h3><p>Thoughtful treatments, tailored to you.</p><Link href={`/services?category=${category.toLowerCase()}`} aria-label={`Explore ${category} services`}>Explore <span aria-hidden="true">↗</span></Link></Card>)}</div>
      </section>
      <section className="trust-strip" aria-label="BookWise benefits"><div><span className="trust-icon">01</span><strong>Choose with confidence</strong><span>Clear details for every service</span></div><div><span className="trust-icon">02</span><strong>Find your time</strong><span>See available appointment slots</span></div><div><span className="trust-icon">03</span><strong>Book in a few steps</strong><span>Your appointment, all in one place</span></div></section>
    </div>
  );
}
