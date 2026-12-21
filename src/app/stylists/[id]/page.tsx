import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { EmptyContent, PublicError } from "@/components/public/public-heading";
import { ServiceGrid } from "@/components/public/service-grid";
import { getPublicStylist, getSalonSettings, timeLabel, weekdayLabel } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try { const stylist = await getPublicStylist(id); return stylist ? { title: stylist.user.name, description: `Explore services and working hours for ${stylist.user.name} at BookWise.` } : { title: "Stylist not found" }; } catch { return { title: "Stylist profile" }; }
}

export default async function StylistProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const [stylist, settings] = await Promise.all([getPublicStylist(id), getSalonSettings()]);
    if (!stylist) notFound();
    const services = stylist.services.map(({ service }) => service);
    return <div className="public-shell"><Link className="back-link" href="/stylists">← All stylists</Link><article className="stylist-profile"><div className="stylist-avatar large" role="img" aria-label={`${stylist.user.name} profile illustration`}>{stylist.photoUrl ? <span className="stylist-photo" style={{ backgroundImage: `url("${stylist.photoUrl.replaceAll('"', "")}")` }} /> : <span aria-hidden="true">{stylist.user.name.slice(0, 1)}</span>}</div><div><p className="eyebrow">{stylist.specialties.join(" · ") || "BookWise stylist"}</p><h1>{stylist.user.name}</h1><p>{stylist.bio || "A thoughtful approach to your next salon visit."}</p><section><h2>Working hours</h2>{stylist.availability.length ? <ul className="hours-list">{stylist.availability.map((row) => <li key={row.weekday}><span>{weekdayLabel(row.weekday)}</span><span>{timeLabel(row.startTime)}–{timeLabel(row.endTime)}</span></li>)}</ul> : <EmptyContent>Approved working hours are not listed yet.</EmptyContent>}</section></div></article><section className="profile-services"><h2>Services offered</h2>{services.length ? <ServiceGrid services={services} currency={settings?.currency ?? "PKR"} /> : <EmptyContent>This stylist’s active services are being updated.</EmptyContent>}</section></div>;
  } catch (error) { if (error && typeof error === "object" && "digest" in error && String(error.digest).startsWith("NEXT_NOT_FOUND")) throw error; return <div className="public-shell"><PublicError /></div>; }
}
