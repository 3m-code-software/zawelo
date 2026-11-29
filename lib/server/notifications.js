import { adminDb } from "./db.js";
import { notifyAdmin } from "./notify.js";

const SITE = () => String(process.env.NEXT_PUBLIC_SITE_URL || "https://zawelo.vercel.app").replace(/\/$/, "");

export function bookingLinks(booking) {
  const reference = String(booking?.reference || "");
  const email = String(booking?.guest_email || "");
  const locale = String(booking?.locale || "ar");
  const manageUrl = `${SITE()}/${locale}/my-booking?reference=${encodeURIComponent(reference)}`;
  return {
    manageUrl,
    qrUrl: `${SITE()}/api/bookings/${encodeURIComponent(reference)}/qr?email=${encodeURIComponent(email)}`,
    whatsappUrl: `https://wa.me/${String(booking?.country_code || "20").replace(/\D/g, "")}${String(booking?.guest_phone || "").replace(/\D/g, "")}`,
    adminUrl: `${SITE()}/admin`,
  };
}

const AUTO_CHANNELS = () => String(process.env.AUTO_NOTIFY_CHANNELS || "email,whatsapp")
  .split(",")
  .map((value) => value.trim().toLowerCase())
  .filter((value) => ["email", "whatsapp"].includes(value));

export function bookingCustomerMessage(booking) {
  const links = bookingLinks(booking);
  const lines = [
    `Zawelo — ${booking?.reference || ""}`,
    `Status: ${booking?.status || "pending"}`,
    `Dates: ${booking?.check_in || booking?.trip_date || "-"}${booking?.check_out ? ` → ${booking.check_out}` : ""}`,
    `Total: ${booking?.total_amount || 0} ${booking?.currency || "USD"}`,
    `Payment: ${booking?.payment_status || "unpaid"}`,
    `Manage or download your QR: ${links.manageUrl}`,
  ];
  return lines.join("\n");
}

export async function recordNotification({ reference, channel, status, recipient, subject, payload, error }) {
  const db = adminDb();
  const { data, error: dbError } = await db.from("booking_notifications").insert({
    reference,
    channel,
    status,
    recipient: String(recipient || "").slice(0, 200),
    subject: String(subject || "").slice(0, 200),
    payload: payload && typeof payload === "object" ? payload : {},
    error: String(error || "").slice(0, 500),
  }).select().maybeSingle();
  if (dbError) console.warn("notification log insert failed", dbError.message);
  return data || null;
}

export async function dispatchNotification({ booking, channel, message = "" }) {
  const reference = String(booking?.reference || "");
  if (!reference) return { error: "invalid_booking" };
  const links = bookingLinks(booking);
  const text = String(message || bookingCustomerMessage(booking)).slice(0, 4000);
  const subject = `Zawelo booking ${reference}`;
  let status = "skipped";
  let error = "";
  let link = "";
  let recipient = "";

  try {
    if (channel === "email") {
      recipient = String(booking.guest_email || "");
      const apiKey = process.env.RESEND_API_KEY;
      if (!apiKey) {
        error = "email_provider_not_configured";
        link = `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      } else {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
          body: JSON.stringify({
            from: process.env.EMAIL_FROM || "Zawelo <onboarding@resend.dev>",
            to: [recipient],
            subject,
            text,
          }),
          cache: "no-store",
        });
        if (res.ok) status = "sent";
        else {
          status = "failed";
          error = `resend_${res.status}`;
        }
      }
    } else if (channel === "whatsapp") {
      recipient = `${String(booking.country_code || "20").replace(/\D/g, "")}${String(booking.guest_phone || "").replace(/\D/g, "")}`;
      link = links.whatsappUrl;
      const token = process.env.WHATSAPP_ACCESS_TOKEN;
      const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
      if (!token || !phoneId) {
        error = "whatsapp_provider_not_configured";
      } else {
        const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
          method: "POST",
          headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: recipient,
            type: "text",
            text: { body: text },
          }),
          cache: "no-store",
        });
        if (res.ok) status = "sent";
        else {
          status = "failed";
          error = `whatsapp_${res.status}`;
        }
      }
    } else if (channel === "qr") {
      status = "sent";
      link = links.qrUrl;
      recipient = String(booking.guest_email || "");
    } else if (channel === "telegram") {
      await notifyAdmin(booking, "customer notification", { keyboard: false });
      status = "sent";
      recipient = "admin";
    } else {
      status = "sent";
      recipient = "system";
    }
  } catch (e) {
    status = "failed";
    error = e?.message || "dispatch_failed";
  }

  const log = await recordNotification({
    reference,
    channel,
    status,
    recipient,
    subject,
    payload: { message: text, manageUrl: links.manageUrl, qrUrl: links.qrUrl },
    error,
  });
  return { ok: true, status, link, error, log };
}

/** Customer notification hook used by booking creation, status changes and payments. */
export async function notifyBookingEvent(booking, event = "update", message = "") {
  const channels = AUTO_CHANNELS();
  if (!booking?.reference || !channels.length) return [];
  const text = `${message || bookingCustomerMessage(booking)}${event ? `\nEvent: ${event}` : ""}`;
  const results = await Promise.allSettled(
    channels.map((channel) => dispatchNotification({ booking, channel, message: text }))
  );
  return results.map((result, index) => ({
    channel: channels[index],
    ok: result.status === "fulfilled",
    result: result.status === "fulfilled" ? result.value : { error: result.reason?.message || "dispatch_failed" },
  }));
}

export async function getBookingNotifications(reference, limit = 50) {
  const db = adminDb();
  const { data, error } = await db
    .from("booking_notifications")
    .select("*")
    .eq("reference", reference)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}
