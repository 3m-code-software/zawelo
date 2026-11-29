import { requireCustomer } from "../../../../../lib/server/customer-auth.js";
import { adminDb, publicBooking, tripsFor } from "../../../../../lib/server/db.js";
import { assertSameOrigin, limitOrResponse } from "../../../../../lib/server/security.js";
import { bookingLookupSchema } from "../../../../../lib/server/validation/booking.js";
import { zodError } from "../../../../../lib/server/validation/common.js";
import { normalizeEmail, normalizeReference } from "../../../../../lib/server/booking-input.js";

export const runtime = "nodejs";

export async function POST(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "auth-booking-claim", { limit: 15, windowMs: 10 * 60 * 1000 });
  if (limited) return limited;
  const { customer, error } = await requireCustomer();
  if (error) return error;
  let body; try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const parsed = bookingLookupSchema.safeParse(body);
  if (!parsed.success) return Response.json(zodError(parsed.error), { status: 400 });
  const reference = normalizeReference(parsed.data.reference);
  const email = normalizeEmail(parsed.data.email);
  const db = adminDb();
  const { data, error: dbError } = await db.from("bookings").select("*").eq("reference", reference).eq("guest_email", email).maybeSingle();
  if (dbError) return Response.json({ error: "database_error" }, { status: 500 });
  if (!data) return Response.json({ error: "not_found" }, { status: 404 });
  if (data.user_id && data.user_id !== customer.userId) return Response.json({ error: "forbidden" }, { status: 403 });
  if (!data.user_id) {
    const { error: upErr } = await db.from("bookings").update({ user_id: customer.userId }).eq("reference", reference);
    if (upErr) return Response.json({ error: "database_error" }, { status: 500 });
    data.user_id = customer.userId;
  }
  const trips = await tripsFor([data.reference]);
  return Response.json({ ok: true, booking: publicBooking(data, trips[data.reference] || []) });
}
