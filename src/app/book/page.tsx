import type { Metadata } from "next";
import { auth } from "@/auth";
import { BookingWizard } from "@/components/bookings/booking-wizard";
import { PublicError, PublicHeading } from "@/components/public/public-heading";
import { categoryLabel, getPublicServices, getPublicStylists, getSalonSettings } from "@/lib/public-data";

export const metadata: Metadata = { title: "Book an appointment", description: "Choose your BookWise service to begin an appointment." };
export const dynamic = "force-dynamic";

export default async function BookPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const params = await searchParams as { service?: string; staff?: string; startAt?: string; step?: string };
  try {
    const [services, stylists, settings, session] = await Promise.all([getPublicServices(), getPublicStylists(), getSalonSettings(), auth()]);
    const options = services.map((service) => ({
      id: service.id,
      name: service.name,
      category: categoryLabel(service.category),
      durationMinutes: service.durationMinutes,
      price: service.price.toString(),
      priceIsEstimate: service.priceIsEstimate,
      stylists: stylists.filter((stylist) => stylist.services.some(({ service: linked }) => linked.id === service.id)).map((stylist) => ({ id: stylist.id, name: stylist.user.name })),
    }));
    const customer = session?.user?.role === "CUSTOMER" ? { name: session.user.name ?? "", email: session.user.email ?? "", phone: null, emailVerifiedAt: session.user.emailVerifiedAt } : null;
    return <div className="public-shell booking-page"><PublicHeading eyebrow="Your visit starts here" title="Let’s find your time." intro="Choose your service, stylist and a time that works for you." /><BookingWizard services={options} currency={settings?.currency ?? "PKR"} timezone={settings?.timezone ?? "Asia/Karachi"} cancellationWindowHours={settings?.cancellationWindowHrs ?? 24} customer={customer} initialServiceId={params.service} initialStaffId={params.staff} initialStartAt={params.startAt} /></div>;
  } catch { return <div className="public-shell"><PublicHeading eyebrow="Your visit starts here" title="Let’s find your time." intro="Choose a service to begin." /><PublicError /></div>; }
}
