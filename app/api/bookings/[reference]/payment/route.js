import { normalizeEmail, normalizeReference } from "../../../../../lib/server/booking-input.js";
import { getBookingWithPayment, getPayments, submitBookingReceipt } from "../../../../../lib/server/payments.js";
import { assertSameOrigin, limitOrResponse } from "../../../../../lib/server/security.js";
import { bookingLookupSchema, bookingReceiptSchema } from "../../../../../lib/server/validation/booking.js";

export const runtime = "nodejs";

function errorStatus(error) {
  if (error === "not_found") return 404;
  if (error === "cannot_pay") return 409;
  if (error === "receipt_required" || error === "receipt_too_large" || error === "receipt_type_invalid") return 400;
  return 500;
}

export async function GET(request, context) {
  const limited = await limitOrResponse(request, "booking-payment-read", { limit: 30, windowMs: 60_000 });
  if (limited) return limited;
  const { reference: pathReference } = await context.params;
  const url = new URL(request.url);
  const parsed = bookingLookupSchema.safeParse({
    reference: pathReference,
    email: url.searchParams.get("email") || "",
  });
  if (!parsed.success) return Response.json({ error: "invalid_input" }, { status: 400 });
  try {
    const found = await getBookingWithPayment(normalizeReference(parsed.data.reference), normalizeEmail(parsed.data.email));
    if (found.error) return Response.json({ error: found.error }, { status: 404 });
    const payments = await getPayments(found.raw.reference);
    return Response.json({ payments, booking: found.booking });
  } catch (error) {
    console.error("booking payment read failed", error);
    return Response.json({ error: "database_error" }, { status: 500 });
  }
}

export async function POST(request, context) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "booking-receipt", { limit: 8, windowMs: 10 * 60 * 1000 });
  if (limited) return limited;

  const { reference } = await context.params;
  let form;
  try { form = await request.formData(); } catch { return Response.json({ error: "invalid_form" }, { status: 400 }); }
  const parsed = bookingReceiptSchema.safeParse({
    reference: form.get("reference") || reference,
    email: form.get("email") || "",
    method: form.get("method") || "",
    amount: form.get("amount") || "",
    paymentReference: form.get("paymentReference") || "",
    note: form.get("note") || "",
  });
  if (!parsed.success) return Response.json({ error: "invalid_input" }, { status: 400 });
  const file = form.get("receipt");

  try {
    const result = await submitBookingReceipt({ ...parsed.data, file });
    if (result.error) return Response.json({ error: result.error }, { status: errorStatus(result.error) });
    return Response.json({ ok: true, booking: result.booking, payment: result.payment }, { status: 201 });
  } catch (error) {
    console.error("booking receipt submit failed", error);
    return Response.json({ error: "database_error" }, { status: 500 });
  }
}
