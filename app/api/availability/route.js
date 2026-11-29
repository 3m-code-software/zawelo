import { adminDb } from "../../../lib/server/db.js";
import { limitOrResponse } from "../../../lib/server/security.js";
import { availabilitySchema } from "../../../lib/server/validation/booking.js";
import { zodError } from "../../../lib/server/validation/common.js";
import { getCatalogItem } from "../../../lib/server/catalog.js";

export const runtime = "nodejs";

/** Returns half-open [checkIn, checkOut) ranges for one room, plus blocked dates/inventory. */
export async function GET(request) {
  const limited = await limitOrResponse(request, "availability", { limit: 60, windowMs: 60_000 });
  if (limited) return limited;
  const parsed = availabilitySchema.safeParse({ room: new URL(request.url).searchParams.get("room") || "" });
  if (!parsed.success) return Response.json({ ranges: [], blockedDates: [], ...zodError(parsed.error) }, { status: 400 });
  const raw = parsed.data.room;
  const slug = raw.startsWith("rooms/") ? raw : "rooms/" + raw;
  const db = adminDb();
  const [bookingsRes, catalogItem] = await Promise.all([
    db.from("bookings").select("check_in, check_out").eq("slug", slug).in("status", ["pending", "confirmed"]).not("check_in", "is", null).not("check_out", "is", null).gte("check_out", new Date().toISOString().slice(0, 10)),
    getCatalogItem("room", slug).catch(() => null),
  ]);
  if (bookingsRes.error) return Response.json({ ranges: [], blockedDates: [], error: "database_error" }, { status: 500 });
  const inventory = Number(catalogItem?.inventory ?? 1);
  const blockedDates = Array.isArray(catalogItem?.blockedDates) ? catalogItem.blockedDates : [];
  if (inventory <= 0) {
    return Response.json({ ranges: [], blockedDates, inventory, unavailable: true });
  }
  return Response.json({
    ranges: (bookingsRes.data || []).map((row) => [row.check_in, row.check_out]),
    blockedDates,
    inventory,
  });
}
