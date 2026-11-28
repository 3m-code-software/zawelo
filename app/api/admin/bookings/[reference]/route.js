import { requireAdmin } from "../../../../../lib/server/auth.js";
import { setBookingStatus } from "../../../../../lib/server/bookings.js";
import { logAdminAction } from "../../../../../lib/server/admin.js";
import { assertSameOrigin, limitOrResponse } from "../../../../../lib/server/security.js";
import { adminBookingStatusSchema } from "../../../../../lib/server/validation/admin.js";
import { zodError } from "../../../../../lib/server/validation/common.js";

export const runtime = "nodejs";

export async function PATCH(request, context) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "admin-booking-status", { limit: 30, windowMs: 60_000 });
  if (limited) return limited;
  const { actor, error } = await requireAdmin(request, "operator");
  if (error) return error;
  const { reference } = await context.params;
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const parsed = adminBookingStatusSchema.safeParse(body);
  if (!parsed.success) return Response.json(zodError(parsed.error), { status: 400 });

  const result = await setBookingStatus(reference, parsed.data.status, parsed.data.note, "updated to " + parsed.data.status);
  if (result.error) {
    const status = result.error === "not_found" ? 404 : result.error === "invalid_status" ? 400 : 500;
    return Response.json({ error: result.error }, { status });
  }
  await logAdminAction({ actor, action: "booking.update_status", entityType: "booking", entityId: reference, metadata: { status: parsed.data.status, hasNote: !!parsed.data.note }, request });
  return Response.json({ booking: result.booking });
}
