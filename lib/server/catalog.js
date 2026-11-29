import pricing from "../pricing.json";
import { getServiceSupabase } from "./admin.js";

let cache = { at: 0, value: null };
const TTL_MS = 60_000;

function normalizePricing(rows, fallbackMap) {
  const map = { ...fallbackMap };
  for (const row of rows || []) {
    const slug = String(row?.slug || "");
    if (!slug) continue;
    if (row.active === false) { delete map[slug]; continue; }
    const price = Number(row?.price);
    if (Number.isFinite(price) && price >= 0) map[slug] = price;
  }
  return map;
}

export async function getCatalogPricing({ fresh = false } = {}) {
  const now = Date.now();
  if (!fresh && cache.value && now - cache.at < TTL_MS) return cache.value;
  const fallback = {
    rooms: { ...(pricing.rooms || {}) },
    trips: { ...(pricing.trips || {}) },
  };
  try {
    const db = getServiceSupabase();
    const [roomsRes, tripsRes] = await Promise.all([
      db.from("catalog_rooms").select("slug,active,price"),
      db.from("catalog_trips").select("slug,active,price"),
    ]);
    if (roomsRes.error) throw roomsRes.error;
    if (tripsRes.error) throw tripsRes.error;
    const value = {
      rooms: normalizePricing(roomsRes.data, fallback.rooms),
      trips: normalizePricing(tripsRes.data, fallback.trips),
      source: "db",
    };
    cache = { at: now, value };
    return value;
  } catch (error) {
    console.warn("catalog pricing fallback to json", error?.message || error);
    const value = { ...fallback, source: "json" };
    cache = { at: now, value };
    return value;
  }
}
