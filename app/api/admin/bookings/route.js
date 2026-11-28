import { isAdmin } from "../../../../lib/server/auth.js";
import { adminDb, publicBooking, tripsFor } from "../../../../lib/server/db.js";

export const runtime = "nodejs";

export async function GET(request) {
  if (!(await isAdmin())) {
    return Response.json({ error: "unauthorised" }, { status: 401 });
  }
  const status = new URL(request.url).searchParams.get("status");
  let query = adminDb().from("bookings").select("*").order("created_at", { ascending: false }).limit(250);
  if (["pending", "confirmed", "cancelled", "rejected"].includes(status)) {
    query = query.eq("status", status);
  }
  const { data, error } = await query;
  if (error) return Response.json({ error: "database_error" }, { status: 500 });

  const grouped = await tripsFor((data || []).map((row) => row.reference));
  return Response.json({
    bookings: (data || []).map((row) => publicBooking(row, grouped[row.reference] || [])),
  });
}
