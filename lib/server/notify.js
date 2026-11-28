/** Telegram admin notifications + interactive bot helpers. */
import { adminDb } from "./db.js";

const ROLE_RANK = { viewer: 1, operator: 2, admin: 3, owner: 4 };

export function telegramConfig() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_ADMIN_CHAT_ID;
  return token && chat ? { token, chat } : null;
}

function normalizeRole(role) {
  const r = String(role || "").trim().toLowerCase();
  return ROLE_RANK[r] ? r : "viewer";
}

export function telegramAdmins() {
  const rawRoles = process.env.TELEGRAM_ADMIN_ROLES || "";
  const fromRoles = rawRoles
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [id, role] = entry.split(":").map((v) => v.trim());
      return id ? { chatId: String(id), role: normalizeRole(role) } : null;
    })
    .filter(Boolean);
  if (fromRoles.length) return fromRoles;
  const rawIds = process.env.TELEGRAM_ADMIN_CHAT_IDS || process.env.TELEGRAM_ADMIN_CHAT_ID || "";
  return rawIds
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean)
    .map((chatId, i) => ({ chatId: String(chatId), role: i === 0 ? "admin" : "operator" }));
}

export async function resolveTelegramActor(chatId) {
  const id = String(chatId || "").trim();
  if (!id) return null;
  try {
    const db = adminDb();
    const { data } = await db.from("admin_profiles").select("user_id,email,full_name,role,is_active,telegram_chat_id").eq("telegram_chat_id", id).eq("is_active", true).maybeSingle();
    if (data) return { chatId: id, role: normalizeRole(data.role), userId: data.user_id, email: data.email, fullName: data.full_name, source: "db" };
  } catch (e) { console.warn("telegram db role lookup failed", e?.message || e); }
  const env = telegramAdmins().find((a) => a.chatId === id);
  return env ? { ...env, source: "env" } : null;
}

export function getTelegramAdmin(chatId) {
  const id = String(chatId || "");
  return telegramAdmins().find((a) => a.chatId === id) || null;
}

export function isTelegramChatAllowed(chatId) {
  return !!getTelegramAdmin(chatId);
}

export function hasTelegramRole(chatId, required) {
  const admin = getTelegramAdmin(chatId);
  return !!admin && (ROLE_RANK[normalizeRole(admin.role)] || 0) >= (ROLE_RANK[required] || 99);
}

export function actorHasRole(actor, required) {
  return !!actor && (ROLE_RANK[normalizeRole(actor.role)] || 0) >= (ROLE_RANK[required] || 99);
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
  } catch {}
}
