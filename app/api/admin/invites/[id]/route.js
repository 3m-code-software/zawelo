import { requireAdmin } from "../../../../../lib/server/auth.js";
import { getServiceSupabase, logAdminAction } from "../../../../../lib/server/admin.js";
import { assertSameOrigin, limitOrResponse } from "../../../../../lib/server/security.js";

export const runtime = "nodejs";

export async function DELETE(request, context) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "admin-invite-delete", { limit: 20, windowMs: 60_000 });
  if (limited) return limited;
  const { actor, error } = await requireAdmin(request, "admin");
  if (error) return error;
  const { id } = await context.params;
  const db = getServiceSupabase();
  const { error: dbError } = await db.from("admin_team_invites").delete().eq("id", id);
  if (dbError) return Response.json({ error: "database_error" }, { status: 500 });
  await logAdminAction({ actor, action: "team.invite_delete", entityType: "admin_team_invite", entityId: id, request });
  return Response.json({ ok: true });
}
