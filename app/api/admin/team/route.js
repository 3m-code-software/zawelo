import { requireAdmin } from "../../../../lib/server/auth.js";
import { getServiceSupabase, logAdminAction } from "../../../../lib/server/admin.js";
import { assertSameOrigin, randomToken, sha256 } from "../../../../lib/server/security.js";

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
  const { actor, error } = await requireAdmin(request, "admin");
  if (error) return error;
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const email = String(body.email || "").trim().toLowerCase();
  const fullName = String(body.fullName || "").trim().slice(0, 120);
  const phone = String(body.phone || "").trim().slice(0, 40);
  const role = ["owner","admin","operator","viewer"].includes(body.role) ? body.role : "viewer";
  if (role === "owner" && actor.role !== "owner") return Response.json({ error: "forbidden" }, { status: 403 });

  const token = randomToken(24);
  const tokenHash = sha256(token);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const db = getServiceSupabase();
  const { data, error: dbError } = await db.from("admin_team_invites").insert({
    email, full_name: fullName, phone, role, token_hash: tokenHash,
    invited_by: actor.userId === "legacy-admin" ? null : actor.userId,
    invited_by_email: actor.email || "", expires_at: expiresAt,
  }).select("*").single();
  if (dbError) return Response.json({ error: "database_error", detail: dbError.message }, { status: 500 });
  await logAdminAction({ actor, action: "team.invite_create", entityType: "admin_team_invite", entityId: data.id, metadata: { email, role }, request });
  return Response.json({ invite: { ...data, token_hash: undefined }, token, inviteUrl: inviteUrl(token) });
}
