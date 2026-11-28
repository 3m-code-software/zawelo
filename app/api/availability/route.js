import { adminDb } from "../../../lib/server/db.js";

export const runtime = "nodejs";

/** Returns half-open [checkIn, checkOut) ranges for one room. */
export async function GET(request) {
  const raw = new URL(request.url).searchParams.get("room") || "";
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
  return Response.json({
    ranges: (data || []).map((row) => [row.check_in, row.check_out]),
  });
}
