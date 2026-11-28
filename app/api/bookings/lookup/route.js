import { normalizeEmail, normalizeReference } from "../../../../lib/server/booking-input.js";
import { adminDb, publicBooking, tripsFor } from "../../../../lib/server/db.js";
import { assertSameOrigin, limitOrResponse } from "../../../../lib/server/security.js";
import { bookingLookupSchema } from "../../../../lib/server/validation/booking.js";
import { zodError } from "../../../../lib/server/validation/common.js";

export const runtime = "nodejs";

export async function POST(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "booking-lookup", { limit: 15, windowMs: 10 * 60 * 1000 });
  if (limited) return limited;

  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const parsed = bookingLookupSchema.safeParse(body);
  if (!parsed.success) return Response.json(zodError(parsed.error), { status: 400 });
  const reference = normalizeReference(parsed.data.reference);
  const email = normalizeEmail(parsed.data.email);

  const db = adminDb();
  const { data, error } = await db.from("bookings").select("*").eq("reference", reference).eq("guest_email", email).maybeSingle();
  if (error) return Response.json({ error: "database_error" }, { status: 500 });
  if (!data) return Response.json({ error: "not_found" }, { status: 404 });
  const trips = await tripsFor([data.reference]);
  return Response.json({ booking: publicBooking(data, trips[data.reference] || []) });
}
