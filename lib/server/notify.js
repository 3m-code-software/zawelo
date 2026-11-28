/** Telegram admin notifications + interactive bot helpers. */
export function telegramConfig() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_ADMIN_CHAT_ID;
  return token && chat ? { token, chat } : null;
}

export function telegramAllowedChats() {
  const raw = process.env.TELEGRAM_ADMIN_CHAT_IDS || process.env.TELEGRAM_ADMIN_CHAT_ID || "";
  return raw.split(",").map((v) => v.trim()).filter(Boolean);
}

export function isTelegramChatAllowed(chatId) {
  const allowed = telegramAllowedChats();
  return !!chatId && allowed.includes(String(chatId));
}

async function telegramCall(token, method, body) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  return res.json().catch(() => ({}));
}

export function bookingText(booking, event) {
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
  return lines.join("\n");
}

export function bookingKeyboard(reference, status) {
  const actions = status === "pending"
    ? [["confirm", "Confirm"], ["reject", "Reject"], ["cancel", "Cancel"]]
    : status === "confirmed"
      ? [["cancel", "Cancel"], ["pending", "Pending"]]
      : [["pending", "Pending"], ["confirm", "Confirm"]];
  return {
    inline_keyboard: [
      actions.map(([action, label]) => ({ text: label, callback_data: `b:${action}:${reference}` })),
      [{ text: "Open admin", url: `${process.env.NEXT_PUBLIC_SITE_URL || "https://zawelo.vercel.app"}/admin` }],
    ],
  };
}

export async function sendTelegram(chatId, text, extra = {}) {
  const config = telegramConfig();
  if (!config) return null;
  return telegramCall(config.token, "sendMessage", { chat_id: chatId, text, ...extra });
}

export async function answerTelegramCallback(callbackQueryId, text = "") {
  const config = telegramConfig();
  if (!config) return null;
  return telegramCall(config.token, "answerCallbackQuery", { callback_query_id: callbackQueryId, text, show_alert: false });
}

export async function editTelegramMessage(chatId, messageId, text, extra = {}) {
  const config = telegramConfig();
  if (!config) return null;
  return telegramCall(config.token, "editMessageText", { chat_id: chatId, message_id: messageId, text, ...extra });
}

export async function notifyAdmin(booking, event, options = {}) {
  const config = telegramConfig();
  if (!config) return;
  const chat = options.chatId || config.chat;
  const text = bookingText(booking, event);
  const reply_markup = options.keyboard === false ? undefined : bookingKeyboard(booking.reference, booking.status);
  try {
    await sendTelegram(chat, text, reply_markup ? { reply_markup } : {});
  } catch {
    // Notification failures must never fail the booking itself.
  }
}
