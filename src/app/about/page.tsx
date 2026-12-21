import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeading } from "@/components/public/public-heading";

export const metadata: Metadata = { title: "About BookWise", description: "Learn about the BookWise salon and its personal approach to beauty and care." };

export default function AboutPage() {
  return <div className="public-shell"><PublicHeading eyebrow="A little about us" title="Make room for yourself." intro="BookWise is a welcoming one-salon team bringing hair, skin, nail and makeup care together in one thoughtful place." /><div className="editorial-grid"><article><span className="category-symbol" aria-hidden="true">✧</span><h2>Care that feels personal</h2><p>Every visit starts with clear choices and time to talk with your stylist. Our team brings care and attention to the details that matter to you.</p></article><article><span className="category-symbol" aria-hidden="true">◌</span><h2>Simple from the start</h2><p>Explore the service, see the duration and price, choose a stylist, and pick a time that works for your day.</p></article></div><Link className="button button-primary" href="/services">Explore services</Link></div>;
}
