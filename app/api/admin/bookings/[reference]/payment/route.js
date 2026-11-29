import { normalizeReference } from "../../../../../../lib/server/booking-input.js";
import { requireAdmin } from "../../../../../../lib/server/auth.js";
import { logAdminAction } from "../../../../../../lib/server/admin.js";
import { getBookingNotifications } from "../../../../../../lib/server/notifications.js";
import { getPayments, reviewBookingPayment } from "../../../../../../lib/server/payments.js";
import { assertSameOrigin, limitOrResponse } from "../../../../../../lib/server/security.js";
import { adminPaymentSchema } from "../../../../../../lib/server/validation/booking.js";
import { zodError } from "../../../../../../lib/server/validation/common.js";

export const runtime = "nodejs";

export async function GET(request, context) {
  const limited = await limitOrResponse(request, "admin-payment-read", { limit: 60, windowMs: 60_000 });
  if (limited) return limited;
  const { error } = await requireAdmin(request, "viewer");
  if (error) return error;
  const reference = normalizeReference((await context.params).reference);
  try {
    const [payments, notifications] = await Promise.all([
      getPayments(reference),
      getBookingNotifications(reference),
    ]);
    return Response.json({ payments, notifications });
  } catch {
    return Response.json({ error: "database_error" }, { status: 500 });
  }
}

export async function PATCH(request, context) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "admin-payment-review", { limit: 30, windowMs: 60_000 });
  if (limited) return limited;
  const { actor, error } = await requireAdmin(request, "operator");
  if (error) return error;
  const reference = normalizeReference((await context.params).reference);
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const parsed = adminPaymentSchema.safeParse(body);
  if (!parsed.success) return Response.json(zodError(parsed.error), { status: 400 });

  try {
    const result = await reviewBookingPayment({
      reference,
      ...parsed.data,
      actorEmail: actor.email,
    });
    if (result.error) return Response.json({ error: result.error }, { status: 404 });
    await logAdminAction({
      actor,
      action: "payment.review",
      entityType: "booking",
      entityId: reference,
      metadata: { status: parsed.data.status, amount: result.payment?.amount || 0 },
      request,
    });
    return Response.json({ ok: true, booking: result.booking, payment: result.payment });
  } catch (error) {
    console.error("admin payment review failed", error);
    return Response.json({ error: "database_error" }, { status: 500 });
  }
}
