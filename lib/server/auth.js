import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "./supabase/server.js";
import { getServiceSupabase, logAdminAction } from "./admin.js";

export const ADMIN_COOKIE = "zw_admin";
const SIGNED = "zawelo-admin-v1";
const ROLE_RANK = { viewer: 1, operator: 2, admin: 3, owner: 4 };

function legacySecret() {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || "";
}

export function adminToken() {
  const secret = legacySecret();
  if (!secret) return "";
  return createHmac("sha256", secret).update(SIGNED).digest("hex");
}

export function passwordMatches(candidate, expected) {
  const a = Buffer.from(String(candidate || ""));
  const b = Buffer.from(String(expected || ""));
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
}

export function tokenMatches(candidate) {
  if (!candidate || typeof candidate !== "string") return false;
  const expected = adminToken();
  if (!expected) return false;
  const a = Buffer.from(candidate, "hex");
  const b = Buffer.from(expected, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  };
}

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
    if (user) {
      let profile = await getProfile(user.id);
      if (!profile) profile = await ensureBootstrapProfile(user);
      if (profile?.is_active !== false) return profileToActor(user, profile);
    }
  } catch (error) {
    console.warn("supabase admin session check failed", error?.message || error);
  }

  const store = await cookies();
  if (tokenMatches(store.get(ADMIN_COOKIE)?.value)) {
    return {
      userId: "legacy-admin",
      email: process.env.ADMIN_BOOTSTRAP_EMAIL || "legacy-admin",
      fullName: "Legacy Admin",
      phone: "",
      avatarUrl: "",
      role: "owner",
      isActive: true,
      lastLoginAt: null,
      source: "legacy",
    };
  }
  return null;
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
