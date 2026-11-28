import { createSupabaseServerClient } from "./supabase/server.js";
import { getServiceSupabase } from "./admin.js";

export function profileToCustomer(user, profile) {
  if (!user) return null;
  return {
    userId: user.id,
    email: profile?.email || user.email || "",
    fullName: profile?.full_name || user.user_metadata?.full_name || "",
    phone: profile?.phone || user.user_metadata?.phone || "",
    country: profile?.country || "",
    dateOfBirth: profile?.date_of_birth || null,
    avatarUrl: profile?.avatar_url || "",
    passportImageUrl: profile?.passport_image_url || "",
    details: profile?.details || "",
    createdAt: profile?.created_at || null,
  };
}

export async function getCustomerProfile(userId) {
  const db = getServiceSupabase();
  const { data } = await db.from("customer_profiles").select("*").eq("user_id", userId).maybeSingle();
  return data || null;
}

export async function ensureCustomerProfile(user, patch = {}) {
  if (!user?.id) return null;
  const db = getServiceSupabase();
  const existing = await getCustomerProfile(user.id);
  const payload = {
    user_id: user.id,
    email: String(patch.email || existing?.email || user.email || "").toLowerCase(),
    full_name: String(patch.fullName ?? existing?.full_name ?? user.user_metadata?.full_name ?? "").trim().slice(0, 120),
    phone: String(patch.phone ?? existing?.phone ?? user.user_metadata?.phone ?? "").trim().slice(0, 30),
    country: String(patch.country ?? existing?.country ?? "").trim().slice(0, 80),
    date_of_birth: patch.dateOfBirth ?? existing?.date_of_birth ?? null,
    avatar_url: String(patch.avatarUrl ?? existing?.avatar_url ?? "").trim(),
    passport_image_url: String(patch.passportImageUrl ?? existing?.passport_image_url ?? "").trim(),
    details: String(patch.details ?? existing?.details ?? "").trim().slice(0, 2000),
  };
  const query = existing
    ? db.from("customer_profiles").update(payload).eq("user_id", user.id).select("*").single()
    : db.from("customer_profiles").insert(payload).select("*").single();
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function getCustomerSession() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    let profile = await getCustomerProfile(user.id);
    if (!profile) profile = await ensureCustomerProfile(user);
    return profileToCustomer(user, profile);
  } catch (e) {
    console.warn("customer session check failed", e?.message || e);
    return null;
  }
}

export async function requireCustomer() {
  const customer = await getCustomerSession();
  if (!customer) return { error: Response.json({ error: "unauthorised" }, { status: 401 }) };
  return { customer };
}
