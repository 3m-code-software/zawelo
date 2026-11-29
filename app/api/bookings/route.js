import { randomBytes } from "node:crypto";

import { prepareBooking } from "../../../lib/server/booking-input.js";
import { adminDb } from "../../../lib/server/db.js";
import { notifyAdmin } from "../../../lib/server/notify.js";
import { notifyBookingEvent } from "../../../lib/server/notifications.js";
import { assertSameOrigin, limitOrResponse } from "../../../lib/server/security.js";
import { bookingCreateSchema } from "../../../lib/server/validation/booking.js";
import { zodError } from "../../../lib/server/validation/common.js";
import { getCustomerSession } from "../../../lib/server/customer-auth.js";
import { getCatalogItem, getCatalogPricing } from "../../../lib/server/catalog.js";

export const runtime = "nodejs";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeReference() { return "ZW-" + [...randomBytes(6)].map((byte) => ALPHABET[byte % ALPHABET.length]).join(""); }
function json(body, status = 200) { return Response.json(body, { status }); }

export async function POST(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "booking-create", { limit: 10, windowMs: 10 * 60 * 1000 });
  if (limited) return limited;

  let payload;
  try { payload = await request.json(); } catch { return json({ error: "invalid_json" }, 400); }
  const parsed = bookingCreateSchema.safeParse(payload);
  if (!parsed.success) return json(zodError(parsed.error), 400);

  const pricing = await getCatalogPricing();
  const prepared = prepareBooking(parsed.data, pricing);
  if (prepared.error) return json({ error: prepared.error }, 400);
  const { trips: bookingTrips, ...booking } = prepared.value;
  const customer = await getCustomerSession().catch(() => null);
  if (customer?.userId) booking.user_id = customer.userId;
  const db = adminDb();

  if (booking.kind === "room") {
    const catalogItem = await getCatalogItem("room", booking.slug).catch(() => null);
    const inventory = Number(catalogItem?.inventory ?? 1);
    const blockedDates = Array.isArray(catalogItem?.blockedDates) ? catalogItem.blockedDates : [];
    if (inventory <= 0) return json({ error: "dates_unavailable" }, 409);
    if (blockedDates.length) {
      const start = new Date(booking.check_in + "T00:00:00Z");
      const end = new Date(booking.check_out + "T00:00:00Z");
      for (let d = new Date(start); d < end; d.setUTCDate(d.getUTCDate() + 1)) {
        const iso = d.toISOString().slice(0, 10);
        if (blockedDates.includes(iso)) return json({ error: "dates_unavailable" }, 409);
      }
    }
    const { data: clash, error: clashError } = await db
      .from("bookings")
      .select("reference")
      .eq("slug", booking.slug)
      .in("status", ["pending", "confirmed"])
      .lt("check_in", booking.check_out)
      .gt("check_out", booking.check_in)
      .limit(1);
    if (clashError) { console.error("availability query", clashError); return json({ error: "database_error" }, 500); }
    if (clash?.length) return json({ error: "dates_unavailable" }, 409);
  }

  let inserted = null;
  let error = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const result = await db
      .from("bookings")
      .insert({ ...booking, reference: makeReference(), status: "pending", admin_note: "" })
      .select()
      .single();
    if (!result.error) { inserted = result.data; break; }
    if (result.error.code === "23P01") return json({ error: "dates_unavailable" }, 409);
    if (result.error.code === "40P01" && attempt < 3) { await new Promise((r) => setTimeout(r, 40 * (attempt + 1))); continue; }
    if (result.error.code !== "23505") { error = result.error; break; }
  }
  if (error || !inserted) { console.error("booking insert", error); return json({ error: "database_error" }, 500); }

  if (bookingTrips.length) {
    const { error: tripError } = await db.from("booking_trips").insert(
      bookingTrips.map((trip) => ({ reference: inserted.reference, slug: trip.slug, trip_date: trip.date, persons: trip.persons, unit_price: trip.price }))
    );
    if (tripError) { console.error("booking trips insert", tripError); return json({ error: "database_error" }, 500); }
  }

  await notifyAdmin(inserted, "created");
  try { await notifyBookingEvent(inserted, "booking_created"); } catch (e) { console.warn("customer creation notification failed", e?.message || e); }
  return json({ ok: true, reference: inserted.reference, status: inserted.status, total: Number(inserted.total_amount), currency: inserted.currency }, 201);
}
