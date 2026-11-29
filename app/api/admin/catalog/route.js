import { requireAdmin } from "../../../../lib/server/auth.js";
import { getServiceSupabase, logAdminAction } from "../../../../lib/server/admin.js";
import { assertSameOrigin, limitOrResponse } from "../../../../lib/server/security.js";
import { adminCatalogItemSchema } from "../../../../lib/server/validation/admin.js";
import { zodError } from "../../../../lib/server/validation/common.js";
import { getCatalogPricing } from "../../../../lib/server/catalog.js";

export const runtime = "nodejs";

export async function GET(request) {
  const { error } = await requireAdmin(request, "admin");
  if (error) return error;
  const db = getServiceSupabase();
  const [rooms, trips] = await Promise.all([
    db.from("catalog_rooms").select("*").order("sort_order", { ascending: true }),
    db.from("catalog_trips").select("*").order("sort_order", { ascending: true }),
  ]);
  if (rooms.error || trips.error) return Response.json({ error: "database_error" }, { status: 500 });
  return Response.json({ rooms: rooms.data || [], trips: trips.data || [] });
}

export async function PATCH(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "admin-catalog", { limit: 30, windowMs: 60_000 });
  if (limited) return limited;
  const { actor, error } = await requireAdmin(request, "admin");
  if (error) return error;
  let body; try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const parsed = adminCatalogItemSchema.safeParse(body);
  if (!parsed.success) return Response.json(zodError(parsed.error), { status: 400 });
  const { slug, kind, active, price, sortOrder } = parsed.data;
  const table = kind === "room" ? "catalog_rooms" : "catalog_trips";
  const patch = {};
  if (active !== undefined) patch.active = active;
  if (price !== undefined) patch.price = price;
  if (sortOrder !== undefined) patch.sort_order = sortOrder;
  if (!Object.keys(patch).length) return Response.json({ error: "no_updates" }, { status: 400 });
  const db = getServiceSupabase();
  const { data, error: dbError } = await db.from(table).update(patch).eq("slug", slug).select().maybeSingle();
  if (dbError) return Response.json({ error: "database_error" }, { status: 500 });
  if (!data) return Response.json({ error: "not_found" }, { status: 404 });
  await logAdminAction({ actor, action: "catalog.update", entityType: table, entityId: slug, metadata: patch, request });
  await getCatalogPricing({ fresh: true }).catch(() => null);
  return Response.json({ ok: true, item: data });
}
