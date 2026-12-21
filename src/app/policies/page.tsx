import type { Metadata } from "next";
import { PublicError, PublicHeading } from "@/components/public/public-heading";
import { getSalonSettings } from "@/lib/public-data";

export const metadata: Metadata = { title: "Policies", description: "Read BookWise appointment, cancellation and payment policies." };
export const dynamic = "force-dynamic";

export default async function PoliciesPage() {
  try {
    const settings = await getSalonSettings();
    const windowHours = settings?.cancellationWindowHrs ?? 24;
    return <div className="public-shell"><PublicHeading eyebrow="Before you visit" title="Our policies." intro="A few clear details help every appointment go smoothly." /><div className="policy-list"><section><h2>Appointments</h2><p>Choose a service and stylist, then select a time shown as available. Appointment times are shown in the salon’s local timezone.</p></section><section><h2>Cancellations and changes</h2><p>Please cancel or reschedule at least {windowHours} hours before your appointment. Changes inside this window may not be available. Contact the salon if you need help.</p></section><section><h2>Payment</h2><p>Payment is due at the salon after your appointment. BookWise does not collect card or online payment details.</p></section></div></div>;
  } catch { return <div className="public-shell"><PublicHeading eyebrow="Before you visit" title="Our policies." intro="A few clear details help every appointment go smoothly." /><PublicError /></div>; }
}
