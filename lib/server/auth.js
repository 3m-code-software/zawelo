import { createSupabaseServerClient } from "./supabase/server.js";
import { getServiceSupabase, logAdminAction } from "./admin.js";

const ROLE_RANK = { viewer: 1, operator: 2, admin: 3, owner: 4 };

export function hasRole(role, required) {
  return (ROLE_RANK[role] || 0) >= (ROLE_RANK[required] || 99);
}

function profileToActor(user, profile) {
  if (!user) return null;
  return {
    userId: user.id,
    email: profile?.email || user.email || "",
    fullName: profile?.full_name || user.user_metadata?.full_name || "",
    phone: profile?.phone || "",
    avatarUrl: profile?.avatar_url || "",
    role: profile?.role || "viewer",
    isActive: profile?.is_active !== false,
    lastLoginAt: profile?.last_login_at || null,
    source: "supabase",
  };
}

async function getProfile(userId) {
  const db = getServiceSupabase();
  const { data } = await db.from("admin_profiles").select("*").eq("user_id", userId).maybeSingle();
  return data || null;
}

async function ensureBootstrapProfile(user) {
  const bootstrap = String(process.env.ADMIN_BOOTSTRAP_EMAIL || "").trim().toLowerCase();
  if (!bootstrap || !user?.email) return null;
  if (bootstrap !== String(user.email).trim().toLowerCase()) return null;
  const db = getServiceSupabase();
  const existing = await getProfile(user.id);
  if (existing) return existing;
  const payload = {
    user_id: user.id,
    email: user.email,
    full_name: user.user_metadata?.full_name || "Admin",
    phone: user.user_metadata?.phone || "",
    role: "owner",
    is_active: true,
  };
  const { data } = await db.from("admin_profiles").insert(payload).select("*").single();
  return data || null;
}

export async function getAdminSession() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    let profile = await getProfile(user.id);
    if (!profile) profile = await ensureBootstrapProfile(user);
    if (profile?.is_active === false) return null;
    return profileToActor(user, profile);
  } catch (error) {
    console.warn("supabase admin session check failed", error?.message || error);
    return null;
  }
}

export async function requireAdmin(request, requiredRole = "viewer") {
  const actor = await getAdminSession();
  if (!actor) return { error: Response.json({ error: "unauthorised" }, { status: 401 }) };
  if (!hasRole(actor.role, requiredRole)) {
    return { error: Response.json({ error: "forbidden" }, { status: 403 }), actor };
  }
  return { actor };
}

export async function isAdmin() {
  return !!(await getAdminSession());
}

export async function logAuthEvent(actor, action, request, metadata = {}) {
  await logAdminAction({ actor, action, entityType: "admin_session", entityId: actor?.userId || "", metadata, request });
}
