import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/security/access";
import { formatPrice, getSalonSettings } from "@/lib/public-data";
import { prisma } from "@/lib/database/client";

export const metadata: Metadata = { title: "Appointment confirmation", description: "Your BookWise appointment details and confirmation." };
export const dynamic = "force-dynamic";

export default async function BookingConfirmationPage({ params }: { params: Promise<{ reference: string }> }) {
  const user = await requireRole("CUSTOMER");
  const { reference } = await params;
  const booking = await prisma.booking.findFirst({ where: { referenceNumber: reference, customerId: user.id }, include: { service: true, staff: { include: { user: { select: { name: true } } } } } });
  if (!booking) notFound();
  const settings = await getSalonSettings();
  const timezone = settings?.timezone ?? "Asia/Karachi";
  const canChange = (booking.status === "PENDING" || booking.status === "CONFIRMED") && booking.startAt.getTime() > Date.now() + (settings?.cancellationWindowHrs ?? 24) * 60 * 60 * 1000;
  const date = new Intl.DateTimeFormat("en", { timeZone: timezone, weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(booking.startAt);
  const time = (value: Date) => new Intl.DateTimeFormat("en", { timeZone: timezone, hour: "numeric", minute: "2-digit" }).format(value);

  return <div className="public-shell booking-confirmation"><div className="confirmation-mark" aria-hidden="true">✓</div><p className="eyebrow">Your appointment is saved</p><h1>We’ll see you soon.</h1><p className="confirmation-reference">Reference {booking.referenceNumber}</p><section className="confirmation-card"><h2>{settings?.salonName ?? "BookWise Salon"}</h2><dl className="booking-review"><div><dt>Service</dt><dd>{booking.service.name}</dd></div><div><dt>Stylist</dt><dd>{booking.staff.user.name}</dd></div><div><dt>Date</dt><dd>{date}</dd></div><div><dt>Time</dt><dd>{time(booking.startAt)}–{time(booking.endAt)} ({timezone})</dd></div><div><dt>Price</dt><dd>{formatPrice(booking.quotedPrice, settings?.currency ?? "PKR")}</dd></div><div><dt>Payment</dt><dd>Pay at salon</dd></div><div><dt>Status</dt><dd>{booking.status}</dd></div></dl></section><div className="confirmation-actions"><a className="button button-secondary" href={`/api/bookings/${booking.id}/calendar`}>Add to Calendar</a><Link className="button button-primary" href="/account">View My Bookings</Link>{canChange ? <><Link className="button button-secondary" href={`/account?booking=${encodeURIComponent(booking.referenceNumber)}&action=reschedule`}>Reschedule</Link><Link className="button button-secondary" href={`/account?booking=${encodeURIComponent(booking.referenceNumber)}&action=cancel`}>Cancel booking</Link></> : null}</div></div>;
}
