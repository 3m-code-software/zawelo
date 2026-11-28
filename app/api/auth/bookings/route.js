import { requireCustomer } from "../../../../lib/server/customer-auth.js";
import { adminDb, publicBooking, tripsFor } from "../../../../lib/server/db.js";
import { limitOrResponse } from "../../../../lib/server/security.js";

export const runtime = "nodejs";

export async function GET(request) {
  const limited = await limitOrResponse(request, "auth-bookings", { limit: 40, windowMs: 60_000 });
  if (limited) return limited;
  const { customer, error } = await requireCustomer();
  if (error) return error;
  const db = adminDb();
  const { data, error: dbError } = await db.from("bookings").select("*").eq("user_id", customer.userId).order("created_at", { ascending: false }).limit(50);
  if (dbError) return Response.json({ error: "database_error" }, { status: 500 });
  const refs = (data || []).map(r => r.reference);
  const grouped = await tripsFor(refs);
  return Response.json({ bookings: (data || []).map(r => publicBooking(r, grouped[r.reference] || [])) });
}
