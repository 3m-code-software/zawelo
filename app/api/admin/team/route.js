import { requireAdmin } from "../../../../lib/server/auth.js";
import { getServiceSupabase, logAdminAction } from "../../../../lib/server/admin.js";
import { assertSameOrigin, limitOrResponse, randomToken, sha256 } from "../../../../lib/server/security.js";
import { adminTeamInviteSchema } from "../../../../lib/server/validation/admin.js";
import { zodError } from "../../../../lib/server/validation/common.js";

export const runtime = "nodejs";

function inviteUrl(token) {
  const bot = process.env.TELEGRAM_BOT_USERNAME || "zawelo_notify_bot";
  return `https://t.me/${bot}?start=invite_${token}`;
}

export async function GET(request) {
  const { actor, error } = await requireAdmin(request, "admin");
  if (error) return error;
  const db = getServiceSupabase();
  const [{ data: members, error: mErr }, { data: invites, error: iErr }] = await Promise.all([
    db.from("admin_profiles").select("user_id,email,full_name,phone,role,is_active,last_login_at,created_at").order("created_at", { ascending: false }),
    db.from("admin_team_invites").select("*").order("created_at", { ascending: false }).limit(100),
  ]);
  if (mErr || iErr) return Response.json({ error: "database_error" }, { status: 500 });
  return Response.json({
    members: members || [],
    invites: (invites || []).map(i => ({ ...i, token_hash: undefined, inviteUrl: i.accepted_at ? null : undefined })),
  });
}

export async function POST(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "admin-team-invite", { limit: 15, windowMs: 60_000 });
  if (limited) return limited;
  const { actor, error } = await requireAdmin(request, "admin");
  if (error) return error;
  let body; try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const parsed = adminTeamInviteSchema.safeParse(body);
  if (!parsed.success) return Response.json(zodError(parsed.error), { status: 400 });
  const { email, fullName, phone, role } = parsed.data;
  if (role === "owner" && actor.role !== "owner") return Response.json({ error: "forbidden" }, { status: 403 });

  const token = randomToken(24);
  const db = getServiceSupabase();
  const { data, error: dbError } = await db.from("admin_team_invites").insert({
    email, full_name: fullName, phone, role, token_hash: sha256(token),
    invited_by: actor.userId, expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
  }).select().single();
  if (dbError) return Response.json({ error: "database_error" }, { status: 500 });
  await logAdminAction({ actor, action: "team.invite_create", entityType: "admin_team_invite", entityId: data.id, metadata: { email, role }, request });
  return Response.json({ invite: { ...data, token_hash: undefined }, inviteUrl: inviteUrl(token), telegramStart: `invite_${token}` }, { status: 201 });
}
