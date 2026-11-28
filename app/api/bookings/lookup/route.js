import { normalizeEmail, normalizeReference } from "../../../../lib/server/booking-input.js";
import { adminDb, publicBooking, tripsFor } from "../../../../lib/server/db.js";

export const runtime = "nodejs";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const reference = normalizeReference(body.reference);
  const email = normalizeEmail(body.email);
  if (!reference || !email) {
    return Response.json({ error: "invalid_lookup" }, { status: 400 });
  }

  const db = adminDb();
  const { data, error } = await db
    .from("bookings")
    .select("*")
    .eq("reference", reference)
    .eq("guest_email", email)
    .maybeSingle();
  if (error) return Response.json({ error: "database_error" }, { status: 500 });
  if (!data) return Response.json({ error: "not_found" }, { status: 404 });

  const trips = await tripsFor([data.reference]);
  return Response.json({ booking: publicBooking(data, trips[data.reference] || []) });
}
