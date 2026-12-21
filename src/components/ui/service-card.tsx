import Link from "next/link";

type ServiceCardProps = {
  name: string;
  category: string;
  durationMinutes: number;
  price: string;
  href: string;
  photoUrl?: string | null;
  priceIsEstimate?: boolean;
};

export function ServiceCard({ name, category, durationMinutes, price, href, photoUrl, priceIsEstimate = false }: ServiceCardProps) {
  return (
    <article className="service-card">
      <div
        className="service-card-photo"
        role="img"
        aria-label={photoUrl ? `${name} service photo` : `${category} service illustration`}
        style={photoUrl ? { backgroundImage: `url("${photoUrl.replaceAll('"', "")}")` } : undefined}
      >
        {!photoUrl ? <span aria-hidden="true">✧</span> : null}
      </div>
      <div className="service-card-content">
        <span className="eyebrow">{category}</span>
        <h3>{name}</h3>
        <p>{durationMinutes} min <span aria-hidden="true">·</span> {priceIsEstimate ? "Estimated price" : "Service price"}</p>
        <div className="service-card-footer">
          <strong>{price}</strong>
          <Link className="button button-primary" href={href} aria-label={`Book ${name}`}>Book</Link>
        </div>
      </div>
    </article>
  );
}
