import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/security/access";
import { prisma } from "@/lib/database/client";
import { getSalonSettings } from "@/lib/public-data";

export const runtime = "nodejs";

function escapeIcs(value: string) { return value.replaceAll("\\", "\\\\").replaceAll(";", "\\;").replaceAll(",", "\\,").replaceAll("\r", "").replaceAll("\n", "\\n"); }
function utcStamp(value: Date) { return value.toISOString().replaceAll("-", "").replaceAll(":", "").replace(/\.\d{3}Z$/, "Z"); }

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await requireApiRole("CUSTOMER");
  if (access.response) return access.response;
  const { id } = await params;
  const booking = await prisma.booking.findFirst({ where: { id, customerId: access.user.id }, include: { service: { select: { name: true } }, staff: { include: { user: { select: { name: true } } } } } });
  if (!booking) return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
  const settings = await getSalonSettings();
  const description = escapeIcs(`${booking.service.name} with ${booking.staff.user.name}. Payment due at salon. Reference ${booking.referenceNumber}.`);
  const location = escapeIcs(settings?.address ?? settings?.salonName ?? "BookWise Salon");
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BookWise//Appointments//EN", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT", `UID:${booking.id}@bookwise.local`, `DTSTAMP:${utcStamp(new Date())}`, `DTSTART:${utcStamp(booking.startAt)}`, `DTEND:${utcStamp(booking.endAt)}`,
    `SUMMARY:${escapeIcs(`BookWise: ${booking.service.name}`)}`, `DESCRIPTION:${description}`, `LOCATION:${location}`, `X-WR-TIMEZONE:${escapeIcs(settings?.timezone ?? "Asia/Karachi")}`, "END:VEVENT", "END:VCALENDAR",
  ];
  return new Response(`${lines.join("\r\n")}\r\n`, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="bookwise-${booking.referenceNumber}.ics"`, "Cache-Control": "private, no-store" } });
}
