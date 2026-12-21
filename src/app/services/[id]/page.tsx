import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicError } from "@/components/public/public-heading";
import { categoryLabel, formatPrice, getPublicService, getSalonSettings } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try {
    const service = await getPublicService(id);
    return service ? { title: service.name, description: service.description } : { title: "Service not found" };
  } catch { return { title: "Service details" }; }
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const [service, settings] = await Promise.all([getPublicService(id), getSalonSettings()]);
    if (!service) notFound();
    const currency = settings?.currency ?? "PKR";
    return <div className="public-shell"><Link className="back-link" href="/services">← All services</Link><article className="service-detail">
      <div className="service-detail-image" role="img" aria-label={service.photoUrl ? `${service.name} service photo` : `${categoryLabel(service.category)} service illustration`}>{service.photoUrl ? <Image src={service.photoUrl} alt={`${service.name} service`} fill sizes="(max-width: 700px) 100vw, 50vw" priority unoptimized /> : <span aria-hidden="true">✧</span>}</div>
      <div className="service-detail-copy"><p className="eyebrow">{categoryLabel(service.category)}</p><h1>{service.name}</h1><p>{service.description}</p><div className="detail-facts"><span>{service.durationMinutes} minutes</span><strong>{formatPrice(service.price, currency)}{service.priceIsEstimate ? <small> Estimated price</small> : null}</strong></div>
        {service.includes.length ? <section><h2>What’s included</h2><ul>{service.includes.map((item) => <li key={item}>{item}</li>)}</ul></section> : null}
        {service.prepNotes ? <section><h2>Before your visit</h2><p>{service.prepNotes}</p></section> : null}
        <section><h2>Available stylists</h2>{service.staff.length ? <ul>{service.staff.map(({ staff }) => <li key={staff.id}><Link href={`/stylists/${staff.id}`}>{staff.user.name}</Link></li>)}</ul> : <p>Stylist availability is being updated.</p>}</section>
        <Link className="button button-primary" href={`/book?service=${service.id}`}>Book appointment</Link>
      </div>
    </article></div>;
  } catch (error) { if (error && typeof error === "object" && "digest" in error && String(error.digest).startsWith("NEXT_NOT_FOUND")) throw error; return <div className="public-shell"><PublicError /></div>; }
}
