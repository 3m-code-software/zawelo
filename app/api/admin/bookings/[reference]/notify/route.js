import { normalizeReference } from "../../../../../../lib/server/booking-input.js";
import { requireAdmin } from "../../../../../../lib/server/auth.js";
import { logAdminAction } from "../../../../../../lib/server/admin.js";
import { dispatchNotification } from "../../../../../../lib/server/notifications.js";
import { getBookingWithPayment } from "../../../../../../lib/server/payments.js";
import { assertSameOrigin, limitOrResponse } from "../../../../../../lib/server/security.js";
import { adminNotifySchema } from "../../../../../../lib/server/validation/booking.js";
import { zodError } from "../../../../../../lib/server/validation/common.js";

export const runtime = "nodejs";

export async function POST(request, context) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "admin-notify", { limit: 20, windowMs: 60_000 });
  if (limited) return limited;
  const { actor, error } = await requireAdmin(request, "operator");
  if (error) return error;
  const { reference } = await context.params;
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const parsed = adminNotifySchema.safeParse(body);
  if (!parsed.success) return Response.json(zodError(parsed.error), { status: 400 });

  try {
    const found = await getBookingWithPayment(normalizeReference(reference));
    if (found.error) return Response.json({ error: found.error }, { status: 404 });
    const result = await dispatchNotification({ booking: found.raw, ...parsed.data });
    await logAdminAction({
      actor,
      action: "notification.send",
      entityType: "booking",
      entityId: reference,
      metadata: { channel: parsed.data.channel, status: result.status },
      request,
    });
    return Response.json(result);
  } catch (error) {
    console.error("admin notification failed", error);
    return Response.json({ error: "database_error" }, { status: 500 });
  }
}
