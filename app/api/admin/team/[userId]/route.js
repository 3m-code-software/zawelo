import { requireAdmin } from "../../../../../lib/server/auth.js";
import { getServiceSupabase, logAdminAction } from "../../../../../lib/server/admin.js";
import { assertSameOrigin, limitOrResponse } from "../../../../../lib/server/security.js";
import { adminTeamPatchSchema } from "../../../../../lib/server/validation/admin.js";
import { zodError } from "../../../../../lib/server/validation/common.js";

export const runtime = "nodejs";

export async function PATCH(request, context) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "admin-team-patch", { limit: 20, windowMs: 60_000 });
  if (limited) return limited;
  const { actor, error } = await requireAdmin(request, "admin");
  if (error) return error;
  const { userId } = await context.params;
  let body; try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const parsed = adminTeamPatchSchema.safeParse(body);
  if (!parsed.success) return Response.json(zodError(parsed.error), { status: 400 });
  const updates = {};
  if (parsed.data.role !== undefined) {
    if (parsed.data.role === "owner" && actor.role !== "owner") return Response.json({ error: "forbidden" }, { status: 403 });
    updates.role = parsed.data.role;
  }
  if (typeof parsed.data.isActive === "boolean") updates.is_active = parsed.data.isActive;
  const db = getServiceSupabase();
  const { data, error: dbError } = await db.from("admin_profiles").update(updates).eq("user_id", userId).select().single();
  if (dbError) return Response.json({ error: "database_error" }, { status: 500 });
  await logAdminAction({ actor, action: "team.member_update", entityType: "admin_profile", entityId: userId, metadata: updates, request });
  return Response.json({ member: data });
}
