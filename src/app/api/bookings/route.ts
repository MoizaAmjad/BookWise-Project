import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/security/access";
import { sendActionEmail } from "@/lib/security/email";
import { createCustomerBooking } from "@/lib/bookings/create";
import { bookingRequestSchema } from "@/lib/bookings/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const access = await requireApiRole("CUSTOMER");
  if (access.response) return access.response;
  if (!access.user.emailVerifiedAt) return NextResponse.json({ error: "Verify your email before confirming an appointment." }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter valid appointment details." }, { status: 400 }); }
  const parsed = bookingRequestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Check the service, stylist, appointment time and contact details." }, { status: 400 });
  try {
    const result = await createCustomerBooking(access.user.id, { ...parsed.data, startAt: new Date(parsed.data.startAt) });
    if (result.kind === "unverified") return NextResponse.json({ error: "Verify your email before confirming an appointment." }, { status: 403 });
    if (result.kind === "wrong-role") return NextResponse.json({ error: "You do not have access to create a customer booking." }, { status: 403 });
    if (result.kind === "invalid-email") return NextResponse.json({ error: "Use the email address on your signed-in account." }, { status: 400 });
    if (result.kind === "unavailable-slot") return NextResponse.json({ error: "This time was just taken. Please choose another." }, { status: 409 });
    if (result.kind === "unavailable") return NextResponse.json({ error: "We could not save this appointment. Please try again." }, { status: 503 });
    const booking = result.booking;
    const confirmUrl = `${process.env.APP_URL ?? "http://localhost:3000"}/bookings/${booking.referenceNumber}`;
    try { await sendActionEmail({ to: access.user.email ?? parsed.data.email, subject: `BookWise appointment ${booking.referenceNumber}`, actionUrl: confirmUrl }); } catch { /* Booking success does not depend on email delivery. */ }
    return NextResponse.json({
      booking: {
        id: booking.id,
        referenceNumber: booking.referenceNumber,
        service: booking.service.name,
        staff: booking.staff.user.name,
        startAt: booking.startAt.toISOString(),
        endAt: booking.endAt.toISOString(),
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        price: booking.quotedPrice.toString(),
        currency: result.settings.currency,
        timezone: result.settings.timezone,
      },
    }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "We could not save this appointment. Please try again." }, { status: 503 });
  }
}
