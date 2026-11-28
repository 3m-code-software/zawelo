import { getBooking, listBookings, setBookingStatus } from "../../../../lib/server/bookings.js";
import {
  answerTelegramCallback,
  bookingKeyboard,
  bookingText,
  editTelegramMessage,
  getTelegramAdmin,
  hasTelegramRole,
  isTelegramChatAllowed,
  sendTelegram,
  telegramConfig,
} from "../../../../lib/server/notify.js";

export const runtime = "nodejs";

const seenUpdates = new Map(); // idempotency: update_id -> timestamp
const NOTE_TTL = 10 * 60 * 1000;
const pendingNotes = new Map(); // chatId -> {reference, expires}

function rememberUpdate(id) {
  const now = Date.now();
  seenUpdates.set(id, now);
  for (const [k, t] of seenUpdates) if (now - t > 15 * 60 * 1000) seenUpdates.delete(k);
}

function isDuplicate(id) {
  const t = seenUpdates.get(id);
  return !!t && Date.now() - t < 15 * 60 * 1000;
}

function unauthorized() {
  return new Response("ok", { status: 200 }); // never leak webhook presence
}

function parseCommand(text = "") {
  const [cmd, ...rest] = String(text).trim().split(/\s+/);
  return { cmd: cmd.toLowerCase(), arg: rest.join(" ").trim() };
}

async function sendBooking(chatId, reference, prefix = "Booking") {
  const result = await getBooking(reference);
  if (result.error) {
    await sendTelegram(chatId, result.error === "not_found" ? `Booking ${reference} not found.` : "Database error.");
    return;
  }
  await sendTelegram(chatId, bookingText(result.raw, prefix), {
    reply_markup: bookingKeyboard(result.booking.reference, result.booking.status),
  });
}

async function handleStatus(chatId, actor, reference, status, messageId, callbackId) {
  const current = await getBooking(reference);
  if (current.error) {
    if (callbackId) await answerTelegramCallback(callbackId, "Booking not found");
    else await sendTelegram(chatId, "Booking not found.");
    return;
  }
  const actorLabel = actor ? `${actor.role}:${actor.chatId}` : String(chatId);
  const result = await setBookingStatus(reference, status, current.raw?.admin_note || "", `updated to ${status} via telegram (${actorLabel})`);
  if (result.error) {
    if (callbackId) await answerTelegramCallback(callbackId, "Error");
    await sendTelegram(chatId, `Could not update ${reference}: ${result.error}`);
    return;
  }
  const text = bookingText(result.raw, `updated to ${status} via telegram`);
  const markup = { reply_markup: bookingKeyboard(reference, status) };
  if (messageId) await editTelegramMessage(chatId, messageId, text, markup);
  else await sendTelegram(chatId, text, markup);
  if (callbackId) await answerTelegramCallback(callbackId, `Status: ${status}`);
}

export async function POST(request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (secret && request.headers.get("x-telegram-bot-api-secret-token") !== secret) return unauthorized();

  let update;
  try { update = await request.json(); } catch { return new Response("ok", { status: 200 }); }
  if (!update?.update_id || isDuplicate(update.update_id)) return new Response("ok", { status: 200 });
  rememberUpdate(update.update_id);

  const cfg = telegramConfig();
  if (!cfg) return new Response("ok", { status: 200 });

  const msg = update.message || update.edited_message;
  const cb = update.callback_query;
  const chatId = String(msg?.chat?.id || cb?.message?.chat?.id || "");
  const text = msg?.text || "";
  const actor = getTelegramAdmin(chatId);
  if (!actor) {
    if (cb?.id) await answerTelegramCallback(cb.id, "Not authorized");
    return new Response("ok", { status: 200 });
  }

  if (cb?.data) {
    const [, action, reference] = String(cb.data).split(":");
    const statusMap = { confirm: "confirmed", reject: "rejected", cancel: "cancelled", pending: "pending" };
    const status = statusMap[action];
    if (status && reference) {
      if (!hasTelegramRole(chatId, "operator")) {
        await answerTelegramCallback(cb.id, "View-only role");
        return new Response("ok", { status: 200 });
      }
      await handleStatus(chatId, actor, reference, status, cb.message?.message_id, cb.id);
    } else {
      await answerTelegramCallback(cb.id, "Unknown action");
    }
    return new Response("ok", { status: 200 });
  }

  if (!text) return new Response("ok", { status: 200 });
  const { cmd, arg } = parseCommand(text);

  const pendingNote = pendingNotes.get(chatId);
  if (pendingNote && pendingNote.expires > Date.now() && !cmd.startsWith("/")) {
    pendingNotes.delete(chatId);
    if (!hasTelegramRole(chatId, "operator")) {
      await sendTelegram(chatId, "View-only role: cannot save notes.");
      return new Response("ok", { status: 200 });
    }
    const current = await getBooking(pendingNote.reference);
    if (current.error) { await sendTelegram(chatId, "Booking not found."); return new Response("ok", { status: 200 }); }
    const actorLabel = `${actor.role}:${actor.chatId}`;
    const result = await setBookingStatus(pendingNote.reference, current.raw.status, text, `note updated via telegram (${actorLabel})`);
    if (result.error) await sendTelegram(chatId, `Could not save note: ${result.error}`);
    else await sendTelegram(chatId, bookingText(result.raw, "note updated"), { reply_markup: bookingKeyboard(result.booking.reference, result.booking.status) });
    return new Response("ok", { status: 200 });
  }

  if (cmd === "/start" || cmd === "/help") {
    await sendTelegram(chatId, [
      `Zawelo admin bot (${actor.role})`,
      "/pending — latest pending bookings",
      "/latest — latest bookings",
      "/booking ZW-XXXXXX — show booking",
      "/confirm ZW-XXXXXX — confirm (operator/admin)",
      "/reject ZW-XXXXXX — reject (operator/admin)",
      "/cancel ZW-XXXXXX — cancel (operator/admin)",
      "/note ZW-XXXXXX — then send note text (operator/admin)",
    ].join("\n"));
  } else if (cmd === "/pending" || cmd === "/latest") {
    const status = cmd === "/pending" ? "pending" : undefined;
    const result = await listBookings(status, 8);
    if (result.error) await sendTelegram(chatId, "Could not load bookings.");
    else if (!result.bookings.length) await sendTelegram(chatId, "No bookings found.");
    else {
      for (const b of result.bookings) {
        await sendTelegram(chatId, bookingText({
          ...b, guest_name: b.guestName, guest_email: b.guestEmail, guest_phone: b.guestPhone,
          country_code: b.countryCode, check_in: b.checkIn, check_out: b.checkOut, trip_date: b.tripDate,
          total_amount: b.total, currency: b.currency, special_requests: b.requests, admin_note: b.adminNote,
        }, b.status), { reply_markup: bookingKeyboard(b.reference, b.status) });
      }
    }
  } else if (["/booking", "/confirm", "/reject", "/cancel", "/note"].includes(cmd)) {
    const ref = arg.toUpperCase().replace(/\s+/g, "");
    if (!/^ZW-[A-Z0-9]+$/.test(ref)) {
      await sendTelegram(chatId, "Usage: " + cmd + " ZW-XXXXXX");
      return new Response("ok", { status: 200 });
    }
    if (cmd === "/booking") await sendBooking(chatId, ref);
    if (["/confirm", "/reject", "/cancel", "/note"].includes(cmd) && !hasTelegramRole(chatId, "operator")) {
      await sendTelegram(chatId, "View-only role: you can view bookings but cannot change status or notes.");
      return new Response("ok", { status: 200 });
    }
    if (cmd === "/confirm") await handleStatus(chatId, actor, ref, "confirmed");
    if (cmd === "/reject") await handleStatus(chatId, actor, ref, "rejected");
    if (cmd === "/cancel") await handleStatus(chatId, actor, ref, "cancelled");
    if (cmd === "/note") {
      const current = await getBooking(ref);
      if (current.error) await sendTelegram(chatId, "Booking not found.");
      else { pendingNotes.set(chatId, { reference: ref, expires: Date.now() + NOTE_TTL }); await sendTelegram(chatId, `Send the note for ${ref} in your next message.`); }
    }
  } else if (/^ZW-[A-Z0-9]+$/i.test(cmd)) {
    await sendBooking(chatId, cmd.toUpperCase());
  } else {
    await sendTelegram(chatId, "Unknown command. Send /help.");
  }

  return new Response("ok", { status: 200 });
}