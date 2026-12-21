import { ServiceCard } from "@/components/ui/service-card";
import { categoryLabel, formatPrice } from "@/lib/public-data";

type PublicService = {
  id: string;
  name: string;
  category: string;
  durationMinutes: number;
  price: { toString(): string };
  priceIsEstimate: boolean;
  photoUrl?: string | null;
};

export function ServiceGrid({ services, currency, showDetails = true }: { services: PublicService[]; currency: string; showDetails?: boolean }) {
  return <div className="public-service-grid">{services.map((service) => <div className="public-service-item" key={service.id}>
    <ServiceCard name={service.name} category={categoryLabel(service.category)} durationMinutes={service.durationMinutes} price={formatPrice(service.price, currency)} href={`/book?service=${service.id}`} photoUrl={service.photoUrl} priceIsEstimate={service.priceIsEstimate} detailsHref={showDetails ? `/services/${service.id}` : undefined} />
  </div>)}</div>;
}
