import type { Metadata } from "next";
import Link from "next/link";
import { EmptyContent, PublicError, PublicHeading } from "@/components/public/public-heading";
import { formatPrice, getPublicService, getSalonSettings } from "@/lib/public-data";

export const metadata: Metadata = { title: "Book an appointment", description: "Choose your BookWise service to begin an appointment." };
export const dynamic = "force-dynamic";

export default async function BookPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const { service: serviceId } = await searchParams;
  if (!serviceId) return <div className="public-shell"><PublicHeading eyebrow="Your visit starts here" title="Choose a service." intro="Pick a service to see the next steps for your visit." /><Link className="button button-primary" href="/services">Browse services</Link></div>;
  try {
    const [service, settings] = await Promise.all([getPublicService(serviceId), getSalonSettings()]);
    if (!service) return <div className="public-shell"><PublicHeading eyebrow="Your visit starts here" title="Choose a service." intro="We couldn’t find that active service. Choose another service to continue." /><EmptyContent>That service may no longer be available.</EmptyContent><Link className="button button-secondary" href="/services">Browse services</Link></div>;
    const currency = settings?.currency ?? "PKR";
    const returnTo = `/book?service=${encodeURIComponent(service.id)}`;
    return <div className="public-shell"><PublicHeading eyebrow="Your visit starts here" title="Let’s find your time." intro="Your selected service is ready. Sign in to continue with your stylist and available times." /><section className="booking-entry-card"><p className="eyebrow">Selected service</p><h2>{service.name}</h2><p>{service.durationMinutes} minutes · {service.priceIsEstimate ? "Estimated price · " : ""}{formatPrice(service.price, currency)}</p><Link className="button button-primary" href={`/login?returnTo=${encodeURIComponent(returnTo)}`}>Sign in to continue</Link><Link className="button button-secondary" href="/services">Choose a different service</Link></section></div>;
  } catch { return <div className="public-shell"><PublicHeading eyebrow="Your visit starts here" title="Let’s find your time." intro="Choose a service to begin." /><PublicError /></div>; }
}
