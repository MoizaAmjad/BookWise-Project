import type { Metadata } from "next";
import Link from "next/link";
import { EmptyContent, PublicError, PublicHeading } from "@/components/public/public-heading";
import { ServiceGrid } from "@/components/public/service-grid";
import { getPublicServices, getSalonSettings, serviceCategories } from "@/lib/public-data";
import type { ServiceCategory } from "@prisma/client";

export const metadata: Metadata = { title: "Services", description: "Browse BookWise hair, skin, nails and makeup services, with pricing and appointment lengths." };
export const dynamic = "force-dynamic";

export default async function ServicesPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const params = await searchParams;
  const category = serviceCategories.find((item) => item.value.toLowerCase() === params.category?.toLowerCase())?.value;
  let services: Awaited<ReturnType<typeof getPublicServices>> = [];
  let currency = "PKR";
  let failed = false;
  try {
    const [rows, settings] = await Promise.all([getPublicServices(category as ServiceCategory | undefined), getSalonSettings()]);
    services = rows;
    currency = settings?.currency ?? currency;
  } catch { failed = true; }
  return <div className="public-shell"><PublicHeading eyebrow="Find your next favourite" title="Services made for you." intro="Explore thoughtful treatments from the BookWise team. Each service includes its duration and price before you book." />
    <nav className="filter-tabs" aria-label="Filter services by category">{[{ value: "all", label: "All" }, ...serviceCategories.map(({ value, label }) => ({ value: value.toLowerCase(), label }))].map(({ value, label }) => <Link key={value} aria-current={(category?.toLowerCase() ?? "all") === value ? "page" : undefined} href={value === "all" ? "/services" : `/services?category=${value}`}>{label}</Link>)}</nav>
    {failed ? <PublicError /> : services.length ? <ServiceGrid services={services} currency={currency} /> : <EmptyContent>No active services match this category.</EmptyContent>}
    <p className="public-footnote">Prices are in {currency}. Services marked estimated may vary after a stylist consultation.</p>
  </div>;
}
