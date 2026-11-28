import { adminDb } from "../../../lib/server/db.js";
import { limitOrResponse } from "../../../lib/server/security.js";
import { availabilitySchema } from "../../../lib/server/validation/booking.js";
import { zodError } from "../../../lib/server/validation/common.js";

export const runtime = "nodejs";

/** Returns half-open [checkIn, checkOut) ranges for one room. */
export async function GET(request) {
  const limited = await limitOrResponse(request, "availability", { limit: 60, windowMs: 60_000 });
  if (limited) return limited;
  const parsed = availabilitySchema.safeParse({ room: new URL(request.url).searchParams.get("room") || "" });
  if (!parsed.success) return Response.json({ ranges: [], ...zodError(parsed.error) }, { status: 400 });
  const raw = parsed.data.room;
  const slug = raw.startsWith("rooms/") ? raw : "rooms/" + raw;
  const db = adminDb();
  const { data, error } = await db
    .from("bookings")
    .select("check_in, check_out")
    .eq("slug", slug)
    .in("status", ["pending", "confirmed"])
    .not("check_in", "is", null)
    .not("check_out", "is", null)
    .gte("check_out", new Date().toISOString().slice(0, 10));
  if (error) return Response.json({ ranges: [], error: "database_error" }, { status: 500 });
  return Response.json({ ranges: (data || []).map((row) => [row.check_in, row.check_out]) });
}
