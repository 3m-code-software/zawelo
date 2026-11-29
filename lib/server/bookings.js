import { adminDb, publicBooking, tripsFor } from "./db.js";
import { notifyAdmin } from "./notify.js";
import { notifyBookingEvent } from "./notifications.js";

export const STATUSES = ["pending", "confirmed", "cancelled", "rejected"];

export async function setBookingStatus(reference, status, note = "", eventLabel = `updated to ${status}`) {
  if (!STATUSES.includes(status)) return { error: "invalid_status" };
  const db = adminDb();
  const cleanNote = String(note || "").trim().slice(0, 1000);
  const { data, error } = await db
    .from("bookings")
    .update({ status, admin_note: cleanNote })
    .eq("reference", String(reference || "").trim().toUpperCase())
    .select()
    .maybeSingle();
  if (error) return { error: "database_error" };
  if (!data) return { error: "not_found" };

  await db.from("booking_events").insert({ reference: data.reference, status, note: cleanNote });
  await notifyAdmin(data, eventLabel);
  try { await notifyBookingEvent(data, eventLabel); } catch (e) { console.warn("customer status notification failed", e?.message || e); }

  const grouped = await tripsFor([data.reference]);
  return { booking: publicBooking(data, grouped[data.reference] || []), raw: data };
}

export async function getBooking(reference) {
  const db = adminDb();
  const ref = String(reference || "").trim().toUpperCase();
  const { data, error } = await db.from("bookings").select("*").eq("reference", ref).maybeSingle();
  if (error) return { error: "database_error" };
  if (!data) return { error: "not_found" };
  const grouped = await tripsFor([ref]);
  return { booking: publicBooking(data, grouped[ref] || []), raw: data };
}

export async function listBookings(status, limit = 10) {
  let query = adminDb().from("bookings").select("*").order("created_at", { ascending: false }).limit(limit);
  if (STATUSES.includes(status)) query = query.eq("status", status);
  const { data, error } = await query;
  if (error) return { error: "database_error" };
  const grouped = await tripsFor((data || []).map((row) => row.reference));
  return { bookings: (data || []).map((row) => publicBooking(row, grouped[row.reference] || [])) };
}