import { requireAdmin } from "../../../../lib/server/auth.js";
import { adminDb, publicBooking, tripsFor } from "../../../../lib/server/db.js";
import { logAdminAction } from "../../../../lib/server/admin.js";

export const runtime = "nodejs";

export async function GET(request) {
  const { actor, error } = await requireAdmin(request, "viewer");
  if (error) return error;
  const status = new URL(request.url).searchParams.get("status");
  let query = adminDb().from("bookings").select("*").order("created_at", { ascending: false }).limit(250);
  if (["pending", "confirmed", "cancelled", "rejected"].includes(status)) {
    query = query.eq("status", status);
  }
  const { data, error: dbError } = await query;
  if (dbError) return Response.json({ error: "database_error" }, { status: 500 });

  const grouped = await tripsFor((data || []).map((row) => row.reference));
  await logAdminAction({ actor, action: "booking.list", entityType: "booking", metadata: { status: status || "all", count: (data || []).length }, request });
  return Response.json({
    bookings: (data || []).map((row) => publicBooking(row, grouped[row.reference] || [])),
  });
}
