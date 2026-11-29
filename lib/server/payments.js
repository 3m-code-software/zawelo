import { randomUUID } from "node:crypto";

import { adminDb, publicBooking, tripsFor } from "./db.js";
import { notifyAdmin } from "./notify.js";
import { notifyBookingEvent, recordNotification } from "./notifications.js";

const BUCKET = "booking-receipts";
const MAX_BYTES = 6 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

const PAYMENT_STATUS = {
  approved: "deposit_paid",
  rejected: "failed",
  paid: "paid",
  refunded: "refunded",
  failed: "failed",
};

export async function receiptSignedUrl(path, expiresIn = 60 * 60 * 24 * 7) {
  if (!path) return "";
  const db = adminDb();
  const { data, error } = await db.storage.from(BUCKET).createSignedUrl(path, expiresIn);
  if (error) return "";
  return data?.signedUrl || "";
}

export function publicPayment(row, signedUrl = "") {
  if (!row) return null;
  return {
    id: row.id,
    reference: row.reference,
    kind: row.kind,
    status: row.status,
    amount: Number(row.amount || 0),
    currency: row.currency || "USD",
    method: row.method || "",
    note: row.note || "",
    actorEmail: row.actor_email || "",
    receiptPath: row.receipt_url || "",
    receiptUrl: signedUrl,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

export async function getPayments(reference, limit = 50) {
  const db = adminDb();
  const { data, error } = await db
    .from("booking_payments")
    .select("*")
    .eq("reference", reference)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return Promise.all((data || []).map(async (row) => publicPayment(row, await receiptSignedUrl(row.receipt_url))));
}

export async function getBookingWithPayment(reference, email = "") {
  const db = adminDb();
  let query = db.from("bookings").select("*").eq("reference", reference);
  if (email) query = query.eq("guest_email", email);
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  if (!data) return { error: "not_found" };
  const grouped = await tripsFor([data.reference]);
  return { booking: publicBooking(data, grouped[data.reference] || []), raw: data };
}

export async function submitBookingReceipt({ reference, email, method, amount, paymentReference, note, file }) {
  const found = await getBookingWithPayment(reference, email);
  if (found.error) return { error: found.error };
  if (["cancelled", "rejected"].includes(found.raw.status)) return { error: "cannot_pay" };
  if (!file || typeof file.arrayBuffer !== "function") return { error: "receipt_required" };
  if (Number(file.size || 0) > MAX_BYTES) return { error: "receipt_too_large" };
  const mime = String(file.type || "");
  if (!ALLOWED_MIME.has(mime)) return { error: "receipt_type_invalid" };

  const db = adminDb();
  const ext = EXTENSIONS[mime] || "bin";
  const path = `${reference}/${Date.now()}-${randomUUID()}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  const { error: uploadError } = await db.storage.from(BUCKET).upload(path, bytes, {
    contentType: mime,
    upsert: false,
  });
  if (uploadError) return { error: "upload_failed" };

  const { data: payment, error: paymentError } = await db.from("booking_payments").insert({
    reference,
    kind: "deposit",
    status: "submitted",
    amount: Number(amount),
    currency: found.raw.currency || "USD",
    method: String(method || "").slice(0, 60),
    receipt_url: path,
    note: String(note || "").slice(0, 1000),
    actor_email: String(email || "").slice(0, 200),
  }).select().maybeSingle();
  if (paymentError) return { error: "database_error" };

  const { data: updated, error: updateError } = await db.from("bookings").update({
    payment_status: "deposit_pending",
    payment_method: String(method || "").slice(0, 60),
    deposit_amount: Number(amount),
    payment_currency: found.raw.currency || "USD",
    payment_reference: String(paymentReference || "").slice(0, 120),
    receipt_url: path,
  }).eq("reference", reference).select().maybeSingle();
  if (updateError || !updated) return { error: "database_error" };

  await db.from("booking_events").insert({
    reference,
    status: updated.status,
    note: `Deposit receipt submitted (${method})`,
  });
  try {
    await recordNotification({
      reference,
      channel: "system",
      status: "sent",
      recipient: email,
      subject: "Deposit receipt submitted",
      payload: { amount: Number(amount), method, paymentReference },
      error: "",
    });
  } catch {}
  await notifyAdmin(updated, "deposit receipt submitted");
  try { await notifyBookingEvent(updated, "deposit_receipt_submitted"); } catch {}

  const grouped = await tripsFor([reference]);
  const rows = await getPayments(reference);
  return {
    ok: true,
    booking: publicBooking(updated, grouped[reference] || []),
    payment: rows.find((row) => row.id === payment?.id) || publicPayment(payment, await receiptSignedUrl(path)),
  };
}

export async function reviewBookingPayment({ reference, status, note, paidAmount, paymentId, actorEmail }) {
  const nextStatus = PAYMENT_STATUS[status];
  if (!nextStatus) return { error: "invalid_status" };
  const db = adminDb();
  let query = db.from("booking_payments").select("*").eq("reference", reference);
  query = paymentId ? query.eq("id", paymentId) : query.in("status", ["submitted", "pending"]);
  const { data: payment, error: findError } = await query.order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (findError) return { error: "database_error" };
  if (!payment) return { error: "not_found" };

  const { data: updatedPayment, error: paymentError } = await db.from("booking_payments").update({
    status,
    note: String(note || "").slice(0, 1000),
    actor_email: String(actorEmail || "").slice(0, 200),
  }).eq("id", payment.id).select().maybeSingle();
  if (paymentError) return { error: "database_error" };

  const patch = { payment_status: nextStatus };
  if (paidAmount !== undefined && paidAmount !== null) patch.paid_amount = Number(paidAmount);
  const { data: updatedBooking, error: bookingError } = await db.from("bookings").update(patch).eq("reference", reference).select().maybeSingle();
  if (bookingError || !updatedBooking) return { error: "database_error" };

  await db.from("booking_events").insert({
    reference,
    status: updatedBooking.status,
    note: `Payment ${status}${note ? `: ${note}` : ""}`,
  });
  try {
    await recordNotification({
      reference,
      channel: "system",
      status: "sent",
      recipient: actorEmail || "admin",
      subject: `Payment ${status}`,
      payload: { amount: Number(payment.amount), paymentStatus: nextStatus },
      error: "",
    });
  } catch {}
  await notifyAdmin(updatedBooking, `payment ${status}`);
  try { await notifyBookingEvent(updatedBooking, `payment_${status}`); } catch {}

  const grouped = await tripsFor([reference]);
  return {
    ok: true,
    booking: publicBooking(updatedBooking, grouped[reference] || []),
    payment: publicPayment(updatedPayment, await receiptSignedUrl(updatedPayment.receipt_url)),
  };
}
