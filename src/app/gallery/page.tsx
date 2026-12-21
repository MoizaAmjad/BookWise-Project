import type { Metadata } from "next";
import { getPublicServices } from "@/lib/public-data";
import { EmptyContent, PublicError, PublicHeading } from "@/components/public/public-heading";

export const metadata: Metadata = { title: "Gallery", description: "A look at BookWise services and salon care." };
export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  try {
    const services = await getPublicServices();
    return <div className="public-shell"><PublicHeading eyebrow="A closer look" title="A little inspiration." intro="Explore the services and thoughtful details that make a BookWise visit yours." />{services.length ? <div className="gallery-grid">{services.map((service, index) => <figure className={`gallery-tile gallery-tone-${index % 4 + 1}`} key={service.id}>{service.photoUrl ? <div role="img" aria-label={`${service.name} photo`} style={{ backgroundImage: `url("${service.photoUrl.replaceAll('"', "")}")` }} /> : <span className="gallery-mark" aria-hidden="true">{["✧", "◌", "✳", "✦"][index % 4]}</span>}<figcaption><span>{service.category}</span><strong>{service.name}</strong></figcaption></figure>)}</div> : <EmptyContent>Service photos are being added. Browse the services to see what the team offers.</EmptyContent>}</div>;
  } catch { return <div className="public-shell"><PublicHeading eyebrow="A closer look" title="A little inspiration." intro="Explore the services and thoughtful details that make a BookWise visit yours." /><PublicError /></div>; }
}
