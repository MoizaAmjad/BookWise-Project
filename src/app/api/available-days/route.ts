import { NextResponse } from "next/server";
import { z } from "zod";
import { getAvailableDays } from "@/lib/slots/service";

export const runtime = "nodejs";

const querySchema = z.object({ service: z.string().uuid(), staff: z.string().refine((value) => value === "ANY" || z.string().uuid().safeParse(value).success), month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) });

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const parsed = querySchema.safeParse({ service: params.get("service"), staff: params.get("staff"), month: params.get("month") });
  if (!parsed.success) return NextResponse.json({ error: "Provide a valid service, staff choice, and month (YYYY-MM)." }, { status: 400 });
  try {
    const days = await getAvailableDays(parsed.data.service, parsed.data.staff, parsed.data.month);
    return NextResponse.json({ days }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Availability is temporarily unavailable. Please try again." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
