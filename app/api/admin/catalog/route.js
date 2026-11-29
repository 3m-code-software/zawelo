import { requireAdmin } from "../../../../lib/server/auth.js";
import { logAdminAction } from "../../../../lib/server/admin.js";
import { assertSameOrigin, limitOrResponse } from "../../../../lib/server/security.js";
import { adminCatalogItemSchema } from "../../../../lib/server/validation/admin.js";
import { zodError } from "../../../../lib/server/validation/common.js";
import { getCatalogItems, getCatalogPricing, upsertCatalogItem } from "../../../../lib/server/catalog.js";

export const runtime = "nodejs";

export async function GET(request) {
  const { error } = await requireAdmin(request, "admin");
  if (error) return error;
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind");
  try {
    if (kind === "room" || kind === "trip") {
      const items = await getCatalogItems(kind);
      return Response.json({ items });
    }
    const [rooms, trips] = await Promise.all([getCatalogItems("room"), getCatalogItems("trip")]);
    return Response.json({ rooms, trips });
  } catch (e) {
    return Response.json({ error: "database_error" }, { status: 500 });
  }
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
  const { kind, ...payload } = parsed.data;
  try {
    const item = await upsertCatalogItem(kind, payload);
    await logAdminAction({ actor, action: "catalog.upsert", entityType: kind, entityId: payload.slug, metadata: payload, request });
    await getCatalogPricing({ fresh: true }).catch(() => null);
    return Response.json({ ok: true, item });
  } catch (e) {
    return Response.json({ error: "database_error" }, { status: 500 });
  }
}
