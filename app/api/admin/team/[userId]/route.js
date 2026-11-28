import { requireAdmin } from "../../../../../lib/server/auth.js";
import { getServiceSupabase, logAdminAction } from "../../../../../lib/server/admin.js";
import { assertSameOrigin } from "../../../../../lib/server/security.js";

export const runtime = "nodejs";

export async function PATCH(request, context) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const { actor, error } = await requireAdmin(request, "admin");
  if (error) return error;
  const { userId } = await context.params;
  let body; try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const updates = {};
  if (body.role !== undefined) {
    if (!["owner","admin","operator","viewer"].includes(body.role)) return Response.json({ error: "invalid_role" }, { status: 400 });
    if (body.role === "owner" && actor.role !== "owner") return Response.json({ error: "forbidden" }, { status: 403 });
    updates.role = body.role;
  }
  if (typeof body.isActive === "boolean") updates.is_active = body.isActive;
  if (!Object.keys(updates).length) return Response.json({ error: "no_updates" }, { status: 400 });
  const db = getServiceSupabase();
  const { data, error: dbError } = await db.from("admin_profiles").update(updates).eq("user_id", userId).select("*").single();
  if (dbError) return Response.json({ error: "database_error" }, { status: 500 });
  await logAdminAction({ actor, action: "team.member_update", entityType: "admin_profile", entityId: userId, metadata: updates, request });
  return Response.json({ member: data });
}
