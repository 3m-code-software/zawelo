import fallbackPricing from "../pricing.json";

export const LOCALES = ["ar", "en", "fr", "de", "es", "it", "ru", "zh"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DAY = 86400000;
const today = () => new Date().toISOString().slice(0, 10);

export function normalizeReference(value) {
  return String(value || "").trim().toUpperCase().replace(/\s+/g, "");
}

export function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

function validDate(value) {
  if (!DATE.test(value || "")) return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function int(value, fallback, min, max) {
  const number = Number.parseInt(value, 10);
  if (Number.isNaN(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

/** Validate and price a booking completely on the server. */
export function prepareBooking(body, pricing = fallbackPricing) {
  const rooms = pricing?.rooms || fallbackPricing.rooms || {};
  const tripsMap = pricing?.trips || fallbackPricing.trips || {};
  const kind = body?.kind === "trip" ? "trip" : "room";
  const locale = LOCALES.includes(body?.locale) ? body.locale : "ar";
  const guestName = String(body?.guestName || "").trim().slice(0, 120);
  const guestEmail = normalizeEmail(body?.guestEmail);
  const guestPhone = String(body?.guestPhone || "").replace(/[^\d]/g, "").slice(0, 24);
  const countryCode = String(body?.countryCode || "").replace(/[^\d]/g, "").slice(0, 4);
  const requests = String(body?.requests || "").trim().slice(0, 1000);
  const rawTrips = Array.isArray(body?.trips) ? body.trips.slice(0, 8) : [];

  if (guestName.length < 2 || !EMAIL.test(guestEmail) || guestPhone.length < 6) {
    return { error: "invalid_guest" };
  }

  const trips = [];
  for (const item of rawTrips) {
    const slug = String(item?.slug || "");
    const price = tripsMap[slug];
    if (price === undefined || price === null) return { error: "invalid_trip" };
    const persons = int(item?.persons, 2, 1, 12);
    trips.push({
      slug,
      persons,
      date: validDate(item?.date) ? item.date : null,
      price: Number(price),
      subtotal: Number(price) * persons,
    });
  }

  const adults = int(body?.adults, 2, 1, 12);
  const children = int(body?.children, 0, 0, 8);
  if (!trips.length && kind === "trip") return { error: "invalid_trip" };

  let slug = "";
  let checkIn = null;
  let checkOut = null;
  let tripDate = null;
  let nights = 0;
  let unitPrice = 0;

  if (kind === "room") {
    slug = String(body?.slug || "");
    if (rooms[slug] === undefined || rooms[slug] === null) return { error: "invalid_room" };
    checkIn = String(body?.checkIn || "");
    checkOut = String(body?.checkOut || "");
    if (!validDate(checkIn) || !validDate(checkOut) || checkIn < today()) return { error: "invalid_dates" };
    nights = Math.round((new Date(checkOut + "T00:00:00Z") - new Date(checkIn + "T00:00:00Z")) / DAY);
    if (nights < 1 || nights > 30) return { error: "invalid_dates" };
    unitPrice = Number(rooms[slug]);
  } else {
    slug = trips[0].slug;
    tripDate = trips.find((trip) => trip.date)?.date || null;
    if (!tripDate || tripDate < today()) return { error: "invalid_dates" };
    for (const trip of trips) {
      if (!trip.date) trip.date = tripDate;
    }
    unitPrice = trips[0].price;
  }

  const total = Number((unitPrice * nights + trips.reduce((sum, trip) => sum + trip.subtotal, 0)).toFixed(2));

  return {
    value: {
      kind,
      slug,
      locale,
      guest_name: guestName,
      guest_email: guestEmail,
      guest_phone: guestPhone,
      country_code: countryCode,
      check_in: checkIn,
      check_out: checkOut,
      trip_date: tripDate,
      adults,
      children,
      nights,
      unit_price: unitPrice,
      total_amount: total,
      currency: "USD",
      special_requests: requests,
      trips,
    },
  };
}
