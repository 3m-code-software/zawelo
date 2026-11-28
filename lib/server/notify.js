/** Optional notifications. Only active when the relevant env vars are set. */
function telegramConfig() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_ADMIN_CHAT_ID;
  return token && chat ? { token, chat } : null;
}

export async function notifyAdmin(booking, event) {
  const config = telegramConfig();
  if (!config) return;
  const lines = [
    `Zawelo booking ${event}`,
    `Reference: ${booking.reference}`,
    `Status: ${booking.status}`,
    `Guest: ${booking.guest_name}`,
    `Email: ${booking.guest_email}`,
    `Phone: ${booking.country_code ? "+" + booking.country_code + " " : ""}${booking.guest_phone}`,
    `Item: ${booking.slug}`,
    `Dates: ${booking.check_in || booking.trip_date || "-"}${booking.check_out ? " → " + booking.check_out : ""}`,
    `Guests: ${booking.adults} adults, ${booking.children} children`,
    `Total: ${booking.total_amount} ${booking.currency}`,
  ];
  if (booking.special_requests) lines.push(`Requests: ${booking.special_requests}`);
  if (booking.admin_note) lines.push(`Note: ${booking.admin_note}`);

  try {
    await fetch(`https://api.telegram.org/bot${config.token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: config.chat, text: lines.join("\n") }),
      cache: "no-store",
    });
  } catch {
    // Notification failures must never fail the booking itself.
  }
}
