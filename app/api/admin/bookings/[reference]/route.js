import { isAdmin } from "../../../../../lib/server/auth.js";
import { adminDb, publicBooking, tripsFor } from "../../../../../lib/server/db.js";
import { notifyAdmin } from "../../../../../lib/server/notify.js";

export const runtime = "nodejs";

const STATUSES = ["pending", "confirmed", "cancelled", "rejected"];

export async function PATCH(request, context) {
  if (!(await isAdmin())) {
    return Response.json({ error: "unauthorised" }, { status: 401 });
  }
  const { reference } = await context.params;
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  if (!STATUSES.includes(body.status)) {
    return Response.json({ error: "invalid_status" }, { status: 400 });
  }

  const db = adminDb();
  const note = String(body.note || "").trim().slice(0, 1000);
  const { data, error } = await db
    .from("bookings")
    .update({ status: body.status, admin_note: note })
    .eq("reference", reference)
    .select()
    .maybeSingle();
  if (error) return Response.json({ error: "database_error" }, { status: 500 });
  if (!data) return Response.json({ error: "not_found" }, { status: 404 });

  await db.from("booking_events").insert({ reference, status: body.status, note });
  await notifyAdmin(data, "updated to " + body.status);

  const grouped = await tripsFor([reference]);
  return Response.json({ booking: publicBooking(data, grouped[reference] || []) });
}
