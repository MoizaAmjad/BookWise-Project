import { NextResponse } from "next/server";
import { z } from "zod";
import { getAvailableSlots } from "@/lib/slots/service";
import { isLocalDate } from "@/lib/slots/engine";

export const runtime = "nodejs";

const querySchema = z.object({ service: z.string().uuid(), staff: z.string().refine((value) => value === "ANY" || z.string().uuid().safeParse(value).success), date: z.string().refine(isLocalDate) });

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const parsed = querySchema.safeParse({ service: params.get("service"), staff: params.get("staff"), date: params.get("date") });
  if (!parsed.success) return NextResponse.json({ error: "Provide a valid service, staff choice, and date (YYYY-MM-DD)." }, { status: 400 });
  try {
    const slots = await getAvailableSlots(parsed.data.service, parsed.data.staff, parsed.data.date);
    return NextResponse.json({ slots: slots.map((slot) => ({ startAt: slot.startAt.toISOString(), endAt: slot.endAt.toISOString(), staffIds: slot.staffIds })) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Availability is temporarily unavailable. Please try again." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
