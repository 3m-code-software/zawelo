import pricing from "../pricing.json";
import { getServiceSupabase } from "./admin.js";

let cache = { at: 0, value: null };
const TTL_MS = 60_000;

function normalizePricing(rows, fallbackMap) {
  const map = { ...fallbackMap };
  for (const row of rows || []) {
    const slug = String(row?.slug || "");
    if (!slug) continue;
    if (row.active === false || Number(row?.inventory) === 0) { delete map[slug]; continue; }
    const price = Number(row?.price);
    if (Number.isFinite(price) && price >= 0) map[slug] = price;
  }
  return map;
}

function normalizeItem(row) {
  if (!row) return null;
  return {
    slug: row.slug,
    kind: row.kind || (String(row.slug).startsWith("rooms/") ? "room" : "trip"),
    active: row.active !== false,
    price: Number(row.price ?? 0),
    currency: row.currency || "USD",
    sortOrder: Number(row.sort_order ?? 0),
    inventory: Number(row.inventory ?? (String(row.slug).startsWith("rooms/") ? 1 : 99)),
    blockedDates: Array.isArray(row.blocked_dates) ? row.blocked_dates : [],
    content: row.content && typeof row.content === "object" ? row.content : {},
    metadata: row.metadata && typeof row.metadata === "object" ? row.metadata : {},
    updatedAt: row.updated_at || null,
  };
}

export async function getCatalogPricing({ fresh = false } = {}) {
  const now = Date.now();
  if (!fresh && cache.value && now - cache.at < TTL_MS) return cache.value;
  const fallback = { rooms: { ...(pricing.rooms || {}) }, trips: { ...(pricing.trips || {}) } };
  try {
    const db = getServiceSupabase();
    const [roomsRes, tripsRes] = await Promise.all([
      db.from("catalog_rooms").select("slug,active,price,inventory"),
      db.from("catalog_trips").select("slug,active,price,inventory"),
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

export async function getCatalogItems(kind) {
  const db = getServiceSupabase();
  const table = kind === "room" ? "catalog_rooms" : "catalog_trips";
  const { data, error } = await db.from(table).select("*").order("sort_order", { ascending: true });
  if (error) throw error;
  return (data || []).map((row) => normalizeItem({ ...row, kind }));
}

export async function getCatalogItem(kind, slug) {
  const db = getServiceSupabase();
  const table = kind === "room" ? "catalog_rooms" : "catalog_trips";
  const { data, error } = await db.from(table).select("*").eq("slug", slug).maybeSingle();
  if (error) throw error;
  return normalizeItem(data ? { ...data, kind } : null);
}

export async function upsertCatalogItem(kind, payload) {
  const db = getServiceSupabase();
  const table = kind === "room" ? "catalog_rooms" : "catalog_trips";
  const row = {
    slug: payload.slug,
    active: payload.active !== false,
    price: Number(payload.price ?? 0),
    currency: payload.currency || "USD",
    sort_order: Number(payload.sortOrder ?? 0),
    inventory: Number(payload.inventory ?? (kind === "room" ? 1 : 99)),
    blocked_dates: Array.isArray(payload.blockedDates) ? payload.blockedDates.filter((d)=>/^\d{4}-\d{2}-\d{2}$/.test(String(d))).slice(0,366) : [],
    content: payload.content && typeof payload.content === "object" ? payload.content : {},
    metadata: payload.metadata && typeof payload.metadata === "object" ? payload.metadata : {},
  };
  const { data, error } = await db.from(table).upsert(row, { onConflict: "slug" }).select("*").maybeSingle();
  if (error) throw error;
  cache = { at: 0, value: null };
  return normalizeItem(data ? { ...data, kind } : null);
}

export async function getCatalogBlockedDates(slug) {
  const kind = String(slug).startsWith("rooms/") ? "room" : "trip";
  try {
    const item = await getCatalogItem(kind, slug);
    return Array.isArray(item?.blockedDates) ? item.blockedDates : [];
  } catch {
    return [];
  }
}

export async function getCatalogOverride(lang, key) {
  const kind = String(key).startsWith("rooms/") ? "room" : String(key).startsWith("trips/") ? "trip" : null;
  if (!kind) return null;
  try {
    const item = await getCatalogItem(kind, key);
    if (!item || item.active === false) return null;
    const c = item.content || {};
    const t = c.translations && typeof c.translations === "object" ? c.translations[lang] || {} : {};
    const title = String(t.title || c.title || "").trim();
    const description = String(t.description || c.description || "").trim();
    const markup = String(t.markup || c.markup || "").trim();
    if (!title && !description && !markup) return null;
    return { title, description, markup };
  } catch {
    return null;
  }
}
