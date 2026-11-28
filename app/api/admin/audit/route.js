import { requireAdmin } from "../../../../lib/server/auth.js";
import { getServiceSupabase, logAdminAction } from "../../../../lib/server/admin.js";
import { limitOrResponse } from "../../../../lib/server/security.js";

export const runtime = "nodejs";

export async function GET(request) {
  const limited = await limitOrResponse(request, "admin-audit-list", { limit: 40, windowMs: 60_000 });
  if (limited) return limited;
  const { actor, error } = await requireAdmin(request, "admin");
  if (error) return error;
  const db = getServiceSupabase();
  const { data, error: dbError } = await db.from("admin_audit_logs").select("*").order("created_at", { ascending: false }).limit(100);
  if (dbError) return Response.json({ error: "database_error" }, { status: 500 });
  await logAdminAction({ actor, action: "audit.list", entityType: "admin_audit_log", request });
  return Response.json({ logs: data || [] });
}
