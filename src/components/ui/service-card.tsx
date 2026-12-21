import Link from "next/link";
import Image from "next/image";

type ServiceCardProps = {
  name: string;
  category: string;
  durationMinutes: number;
  price: string;
  href: string;
  photoUrl?: string | null;
  priceIsEstimate?: boolean;
  detailsHref?: string;
};

export function ServiceCard({ name, category, durationMinutes, price, href, photoUrl, priceIsEstimate = false, detailsHref }: ServiceCardProps) {
  return (
    <article className="service-card">
      <div
        className="service-card-photo"
        role={photoUrl ? undefined : "img"}
        aria-label={photoUrl ? undefined : `${category} service illustration`}
      >
        {photoUrl ? <Image src={photoUrl} alt={`${name} service`} fill sizes="(max-width: 480px) 100vw, (max-width: 768px) 50vw, 33vw" unoptimized /> : <span aria-hidden="true">✧</span>}
      </div>
      <div className="service-card-content">
        <span className="eyebrow">{category}</span>
        <h3>{detailsHref ? <Link href={detailsHref}>{name}</Link> : name}</h3>
        <p>{durationMinutes} min <span aria-hidden="true">·</span> {priceIsEstimate ? "Estimated price" : "Service price"}</p>
        <div className="service-card-footer">
          <strong>{price}</strong>
          <Link className="button button-primary" href={href} aria-label={`Book ${name}`}>Book</Link>
        </div>
      </div>
    </article>
  );
}
