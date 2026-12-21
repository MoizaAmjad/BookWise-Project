import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyContent, PublicError } from "@/components/public/public-heading";
import { ServiceGrid } from "@/components/public/service-grid";
import { getPublicServices, getSalonSettings, serviceCategories } from "@/lib/public-data";

export const metadata: Metadata = { title: "Salon services and appointments", description: "Explore salon services, meet the stylist team, and book an appointment at BookWise." };
export const dynamic = "force-dynamic";

export default async function HomePage() {
  let services: Awaited<ReturnType<typeof getPublicServices>> = [];
  let currency = "PKR";
  let salonName = "BookWise Salon";
  let failed = false;
  try {
    const [rows, settings] = await Promise.all([getPublicServices(), getSalonSettings()]);
    services = rows;
    currency = settings?.currency ?? currency;
    salonName = settings?.salonName ?? salonName;
  } catch { failed = true; }
  const activeCategories = serviceCategories.filter(({ value }) => services.some((service) => service.category === value));

  return <div className="page-shell">
    <section className="hero" aria-labelledby="hero-title"><div className="hero-copy"><StatusBadge tone="success">Your time, beautifully booked</StatusBadge><h1 id="hero-title">A little time for <span>yourself.</span></h1><p>Discover salon services, choose your stylist, and book a time that works for you.</p><div className="hero-actions"><Link className="button button-primary" href="/services">Book appointment</Link><Link className="button button-secondary" href="/services">View services</Link></div><div className="hero-note"><span className="note-dot" /> {salonName} · A team of stylists · Easy booking.</div></div>
      <div className="hero-image"><Image src="/images/salon-hero.webp" alt="A calm salon vanity with botanical details and colourful care products" width={900} height={720} sizes="(max-width: 480px) 100vw, (max-width: 768px) 40vw, 520px" priority /></div>
    </section>
    <section className="category-section" aria-labelledby="category-heading"><div className="section-heading"><div><p className="eyebrow">A good place to begin</p><h2 id="category-heading">Find your kind of care</h2></div><Link className="text-link" href="/services">Explore services <span aria-hidden="true">→</span></Link></div>
      {failed ? <PublicError /> : activeCategories.length ? <div className="category-grid">{activeCategories.map(({ value, label }, index) => <Card className={`category-card category-${index + 1}`} key={value}><span className="category-symbol" aria-hidden="true">{["✧", "◌", "✳", "✦"][index]}</span><h3>{label} care</h3><p>Thoughtful treatments, tailored to you.</p><Link href={`/services?category=${value.toLowerCase()}`} aria-label={`Explore ${label} services`}>Explore <span aria-hidden="true">↗</span></Link></Card>)}</div> : <EmptyContent>No active service categories are available right now.</EmptyContent>}
    </section>
    <section className="home-services" aria-labelledby="popular-heading"><div className="section-heading"><div><p className="eyebrow">A few guest favourites</p><h2 id="popular-heading">Popular services</h2></div><Link className="text-link" href="/services">See every service <span aria-hidden="true">→</span></Link></div>{failed ? <PublicError /> : services.length ? <ServiceGrid services={services.slice(0, 3)} currency={currency} /> : <EmptyContent>No active services are available right now.</EmptyContent>}</section>
    <section className="why-bookwise" aria-labelledby="why-heading"><p className="eyebrow">A thoughtful visit, from start to finish</p><h2 id="why-heading">A little care goes a long way.</h2><p>Clear service details, a team of experienced stylists, and simple online booking make it easier to plan your next visit.</p><Link className="button button-secondary" href="/stylists">Meet the stylists</Link></section>
    <section className="trust-strip" aria-label="BookWise benefits"><div><span className="trust-icon">01</span><strong>Choose with confidence</strong><span>Clear details for every service</span></div><div><span className="trust-icon">02</span><strong>Find your time</strong><span>See available appointment slots</span></div><div><span className="trust-icon">03</span><strong>Book in a few steps</strong><span>Your appointment, all in one place</span></div></section>
    <section className="home-contact"><div><p className="eyebrow">Visit {salonName}</p><h2>A good day starts here.</h2></div><div><p>Check our opening hours and get in touch to plan your visit.</p><Link className="button button-primary" href="/contact">Contact the salon</Link></div></section>
  </div>;
}
