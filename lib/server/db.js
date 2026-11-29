import { createClient } from "@supabase/supabase-js";

/** Server-only Supabase client. Service role bypasses RLS; never expose it. */
export function adminDb() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error("Supabase server credentials are not configured.");
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function publicBooking(row, trips = []) {
  if (!row) return null;
  return {
    reference: row.reference,
    kind: row.kind,
    slug: row.slug,
    locale: row.locale,
    userId: row.user_id || null,
    guestName: row.guest_name,
    guestEmail: row.guest_email,
    guestPhone: row.guest_phone,
    countryCode: row.country_code,
    checkIn: row.check_in,
    checkOut: row.check_out,
    tripDate: row.trip_date,
    adults: row.adults,
    children: row.children,
    nights: row.nights,
    unitPrice: Number(row.unit_price),
    total: Number(row.total_amount),
    currency: row.currency,
    requests: row.special_requests,
    status: row.status,
    adminNote: row.admin_note,
    paymentStatus: row.payment_status || "unpaid",
    paymentMethod: row.payment_method || "",
    depositAmount: Number(row.deposit_amount || 0),
    paidAmount: Number(row.paid_amount || 0),
    paymentCurrency: row.payment_currency || row.currency || "USD",
    paymentReference: row.payment_reference || "",
    receiptPath: row.receipt_url || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    trips: trips.map((trip) => ({
      slug: trip.slug,
      date: trip.trip_date,
      persons: trip.persons,
      price: Number(trip.unit_price),
    })),
  };
}

export async function tripsFor(references) {
  if (!references.length) return {};
  const db = adminDb();
  const { data, error } = await db
    .from("booking_trips")
    .select("reference, slug, trip_date, persons, unit_price")
    .in("reference", references)
    .order("created_at", { ascending: true });
  if (error) throw error;
  const grouped = {};
  for (const trip of data || []) {
    (grouped[trip.reference] ||= []).push(trip);
  }
  return grouped;
}
