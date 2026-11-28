import { requireAdmin } from "../../../../../lib/server/auth.js";
import { setBookingStatus } from "../../../../../lib/server/bookings.js";
import { logAdminAction } from "../../../../../lib/server/admin.js";

export const runtime = "nodejs";

export async function PATCH(request, context) {
  const { actor, error } = await requireAdmin(request, "operator");
  if (error) return error;
  const { reference } = await context.params;
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const result = await setBookingStatus(reference, body.status, body.note, "updated to " + body.status);
  if (result.error) {
    const status = result.error === "not_found" ? 404 : result.error === "invalid_status" ? 400 : 500;
    return Response.json({ error: result.error }, { status });
  }
  await logAdminAction({ actor, action: "booking.update_status", entityType: "booking", entityId: reference, metadata: { status: body.status, hasNote: !!String(body.note || "").trim() }, request });
  return Response.json({ booking: result.booking });
}
