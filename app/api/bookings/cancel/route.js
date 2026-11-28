import { normalizeEmail, normalizeReference } from "../../../../lib/server/booking-input.js";
import { adminDb, publicBooking, tripsFor } from "../../../../lib/server/db.js";
import { notifyAdmin } from "../../../../lib/server/notify.js";
import { assertSameOrigin, limitOrResponse } from "../../../../lib/server/security.js";
import { bookingLookupSchema } from "../../../../lib/server/validation/booking.js";
import { zodError } from "../../../../lib/server/validation/common.js";

export const runtime = "nodejs";

export async function POST(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "booking-cancel", { limit: 8, windowMs: 10 * 60 * 1000 });
  if (limited) return limited;

  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const parsed = bookingLookupSchema.safeParse(body);
  if (!parsed.success) return Response.json(zodError(parsed.error), { status: 400 });
  const reference = normalizeReference(parsed.data.reference);
  const email = normalizeEmail(parsed.data.email);

  const db = adminDb();
  const { data: found, error: findError } = await db.from("bookings").select("*").eq("reference", reference).eq("guest_email", email).maybeSingle();
  if (findError) return Response.json({ error: "database_error" }, { status: 500 });
  if (!found) return Response.json({ error: "not_found" }, { status: 404 });
  if (found.status === "cancelled") { const trips = await tripsFor([found.reference]); return Response.json({ booking: publicBooking(found, trips[found.reference] || []) }); }
  if (found.status === "rejected") return Response.json({ error: "cannot_cancel" }, { status: 409 });
  const arrival = found.check_in || found.trip_date;
  if (arrival) {
    const cutoff = Date.parse(arrival + "T00:00:00Z") - 24 * 60 * 60 * 1000;
    if (!Number.isNaN(cutoff) && Date.now() >= cutoff) return Response.json({ error: "contact_hotel" }, { status: 409 });
  }

  const { data: updated, error: updateError } = await db.from("bookings").update({ status: "cancelled", admin_note: "Cancelled by guest" }).eq("reference", reference).select().single();
  if (updateError) return Response.json({ error: "database_error" }, { status: 500 });
  await db.from("booking_events").insert({ reference, status: "cancelled", note: "Cancelled by guest" });
  await notifyAdmin(updated, "cancelled by guest");
  const trips = await tripsFor([updated.reference]);
  return Response.json({ booking: publicBooking(updated, trips[updated.reference] || []) });
}
