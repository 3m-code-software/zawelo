import { requireAdmin } from "../../../../lib/server/auth.js";
import { logAdminAction } from "../../../../lib/server/admin.js";
import { adminDb, publicBooking, tripsFor } from "../../../../lib/server/db.js";
import { limitOrResponse } from "../../../../lib/server/security.js";

export const runtime = "nodejs";

export async function GET(request) {
  const limited = await limitOrResponse(request, "admin-reports", { limit: 30, windowMs: 60_000 });
  if (limited) return limited;
  const { actor, error } = await requireAdmin(request, "viewer");
  if (error) return error;

  const db = adminDb();
  const [bookingsRes, paymentsRes, notificationsRes] = await Promise.all([
    db.from("bookings").select("*").order("created_at", { ascending: false }).limit(1000),
    db.from("booking_payments").select("status,amount,currency").limit(1000),
    db.from("booking_notifications").select("channel,status").limit(1000),
  ]);
  if (bookingsRes.error) return Response.json({ error: "database_error" }, { status: 500 });
  const bookings = bookingsRes.data || [];
  const payments = paymentsRes.data || [];
  const notifications = notificationsRes.data || [];

  const byStatus = { pending: 0, confirmed: 0, cancelled: 0, rejected: 0 };
  const paymentsByStatus = {};
  const notificationsByChannel = {};
  const topRooms = {};
  const today = new Date().toISOString().slice(0, 10);
  const until = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  let revenue = 0;
  let paid = 0;

  for (const row of bookings) {
    if (byStatus[row.status] !== undefined) byStatus[row.status] += 1;
    revenue += Number(row.total_amount || 0);
    paid += Number(row.paid_amount || 0);
    if (row.kind === "room") topRooms[row.slug] = (topRooms[row.slug] || 0) + 1;
  }
  for (const row of payments) {
    paymentsByStatus[row.status] = (paymentsByStatus[row.status] || 0) + 1;
  }
  for (const row of notifications) {
    notificationsByChannel[row.channel] = (notificationsByChannel[row.channel] || 0) + 1;
  }

  const upcoming = bookings.filter((row) => {
    const date = row.kind === "room" ? row.check_in : row.trip_date;
    return date && date >= today && date <= until && ["pending", "confirmed"].includes(row.status);
  });
  const grouped = await tripsFor(upcoming.slice(0, 20).map((row) => row.reference));

  await logAdminAction({
    actor,
    action: "reports.view",
    entityType: "operations",
    metadata: { bookings: bookings.length },
    request,
  });

  return Response.json({
    generatedAt: new Date().toISOString(),
    totals: {
      bookings: bookings.length,
      revenue: Number(revenue.toFixed(2)),
      paid: Number(paid.toFixed(2)),
      outstanding: Number(Math.max(0, revenue - paid).toFixed(2)),
    },
    byStatus,
    paymentsByStatus,
    notificationsByChannel,
    upcoming: {
      count: upcoming.length,
      bookings: upcoming.slice(0, 20).map((row) => publicBooking(row, grouped[row.reference] || [])),
    },
    topRooms: Object.entries(topRooms)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([slug, count]) => ({ slug, count })),
    recent: bookings.slice(0, 10).map((row) => publicBooking(row, [])),
  });
}
