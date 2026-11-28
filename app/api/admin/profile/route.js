import { requireAdmin } from "../../../../lib/server/auth.js";
import { getServiceSupabase, logAdminAction } from "../../../../lib/server/admin.js";
import { assertSameOrigin, limitOrResponse } from "../../../../lib/server/security.js";
import { adminProfilePatchSchema } from "../../../../lib/server/validation/admin.js";
import { zodError } from "../../../../lib/server/validation/common.js";

export const runtime = "nodejs";

export async function GET(request) {
  const { actor, error } = await requireAdmin(request, "viewer");
  if (error) return error;
  const db = getServiceSupabase();
  const { data } = await db.from("admin_profiles").select("*").eq("user_id", actor.userId).maybeSingle();
  return Response.json({ profile: data || actor });
}

export async function PATCH(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "admin-profile", { limit: 20, windowMs: 60_000 });
  if (limited) return limited;
  const { actor, error } = await requireAdmin(request, "viewer");
  if (error) return error;
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const parsed = adminProfilePatchSchema.safeParse(body);
  if (!parsed.success) return Response.json(zodError(parsed.error), { status: 400 });
  if (actor.source === "legacy") return Response.json({ error: "legacy_session_readonly" }, { status: 400 });

  const db = getServiceSupabase();
  const { data, error: dbError } = await db.from("admin_profiles").update({ full_name: parsed.data.fullName, phone: parsed.data.phone }).eq("user_id", actor.userId).select().single();
  if (dbError) return Response.json({ error: "database_error" }, { status: 500 });
  await logAdminAction({ actor, action: "profile.update", entityType: "admin_profile", entityId: actor.userId, request });
  return Response.json({ profile: data });
}
