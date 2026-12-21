import type { Metadata } from "next";
import Link from "next/link";
import { EmptyContent, PublicError, PublicHeading } from "@/components/public/public-heading";
import { getPublicStylists } from "@/lib/public-data";

export const metadata: Metadata = { title: "Our stylists", description: "Meet the BookWise salon team and explore their specialties and services." };
export const dynamic = "force-dynamic";

export default async function StylistsPage() {
  try {
    const stylists = await getPublicStylists();
    return <div className="public-shell"><PublicHeading eyebrow="Meet your team" title="Good hands, good company." intro="Get to know the stylists who make every BookWise visit personal." />
      {stylists.length ? <div className="stylist-grid">{stylists.map((stylist) => <article className="stylist-card" key={stylist.id}><div className="stylist-avatar" role="img" aria-label={`${stylist.user.name} profile illustration`}>{stylist.photoUrl ? <span className="stylist-photo" style={{ backgroundImage: `url("${stylist.photoUrl.replaceAll('"', "")}")` }} /> : <span aria-hidden="true">{stylist.user.name.slice(0, 1)}</span>}</div><div><p className="eyebrow">{stylist.specialties.join(" · ") || "BookWise stylist"}</p><h2>{stylist.user.name}</h2><p>{stylist.bio || "A thoughtful approach to your next salon visit."}</p><p className="stylist-service-list">{stylist.services.map(({ service }) => service.name).join(" · ")}</p><Link className="text-link" href={`/stylists/${stylist.id}`}>View profile <span aria-hidden="true">→</span></Link></div></article>)}</div> : <EmptyContent>Our stylist profiles are being prepared.</EmptyContent>}
    </div>;
  } catch { return <div className="public-shell"><PublicHeading eyebrow="Meet your team" title="Good hands, good company." intro="Get to know the stylists who make every BookWise visit personal." /><PublicError /></div>; }
}
