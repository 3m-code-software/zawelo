import { requireAdmin } from "../../../../../lib/server/auth.js";
import { getCatalogItems } from "../../../../../lib/server/catalog.js";

export const runtime = "nodejs";

export async function GET(request) {
  const { error } = await requireAdmin(request, "admin");
  if (error) return error;
  try {
    const [rooms, trips] = await Promise.all([getCatalogItems("room"), getCatalogItems("trip")]);
    return Response.json({ exportedAt: new Date().toISOString(), rooms, trips });
  } catch {
    return Response.json({ error: "database_error" }, { status: 500 });
  }
}
