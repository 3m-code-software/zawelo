import { requireAdmin } from "../../../../../lib/server/auth.js";
import { logAdminAction } from "../../../../../lib/server/admin.js";
import { assertSameOrigin, limitOrResponse } from "../../../../../lib/server/security.js";
import { upsertCatalogItem, getCatalogPricing } from "../../../../../lib/server/catalog.js";

export const runtime = "nodejs";

export async function POST(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "admin-catalog-import", { limit: 10, windowMs: 60_000 });
  if (limited) return limited;
  const { actor, error } = await requireAdmin(request, "admin");
  if (error) return error;
  let body; try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const items = [...(Array.isArray(body?.rooms) ? body.rooms.map((x)=>({ ...x, kind:"room" })) : []), ...(Array.isArray(body?.trips) ? body.trips.map((x)=>({ ...x, kind:"trip" })) : [])];
  if (!items.length) return Response.json({ error: "invalid_input" }, { status: 400 });
  try {
    for (const item of items.slice(0, 200)) {
      if (!item?.slug || !item?.kind) continue;
      await upsertCatalogItem(item.kind, item);
    }
    await logAdminAction({ actor, action: "catalog.import", entityType: "catalog", entityId: "bulk", metadata: { count: items.length }, request });
    await getCatalogPricing({ fresh: true }).catch(() => null);
    return Response.json({ ok: true, imported: Math.min(items.length, 200) });
  } catch {
    return Response.json({ error: "database_error" }, { status: 500 });
  }
}
