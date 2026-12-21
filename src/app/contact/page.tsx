import type { Metadata } from "next";
import { PublicError, PublicHeading } from "@/components/public/public-heading";
import { getSalonSettings } from "@/lib/public-data";

export const metadata: Metadata = { title: "Contact", description: "Find BookWise salon contact details and opening hours." };
export const dynamic = "force-dynamic";

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function ContactPage() {
  try {
    const settings = await getSalonSettings();
    const hours = settings?.openingHours && typeof settings.openingHours === "object" ? settings.openingHours as Record<string, unknown> : {};
    return <div className="public-shell"><PublicHeading eyebrow="We’re here to help" title="Let’s plan your visit." intro="Contact the salon with a question or check when we’re open." /><div className="contact-grid"><section className="contact-card"><h2>{settings?.salonName ?? "BookWise Salon"}</h2>{settings?.address ? <p>{settings.address}</p> : <p>Contact us for the salon address.</p>}{settings?.phone ? <p><a href={`tel:${settings.phone}`}>{settings.phone}</a></p> : null}{settings?.email ? <p><a href={`mailto:${settings.email}`}>{settings.email}</a></p> : null}<p>Salon timezone: {settings?.timezone ?? "Asia/Karachi"}</p></section><section className="contact-card"><h2>Opening hours</h2><ul className="hours-list">{weekdays.map((day) => { const value = hours[day.toLowerCase()]; const period = Array.isArray(value) ? value : null; return <li key={day}><span>{day}</span><span>{period ? `${period[0]}–${period[1]}` : "Closed"}</span></li>; })}</ul></section></div></div>;
  } catch { return <div className="public-shell"><PublicHeading eyebrow="We’re here to help" title="Let’s plan your visit." intro="Contact the salon with a question or check when we’re open." /><PublicError /></div>; }
}
