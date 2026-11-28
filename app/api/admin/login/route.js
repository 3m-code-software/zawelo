import { cookies } from "next/headers";

import { ADMIN_COOKIE, adminCookieOptions, adminToken, getAdminSession, logAuthEvent, passwordMatches } from "../../../../lib/server/auth.js";
import { getServiceSupabase } from "../../../../lib/server/admin.js";
import { createSupabaseServerClient } from "../../../../lib/server/supabase/server.js";
import { assertSameOrigin, rateLimit, requestIp } from "../../../../lib/server/security.js";

export const runtime = "nodejs";

export async function POST(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const ip = requestIp(request);
  const rl = rateLimit(`admin-login:${ip}`, { limit: 10, windowMs: 60_000 });
  if (!rl.ok) return Response.json({ error: "rate_limited" }, { status: 429 });

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");

  if (email) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data?.user) return Response.json({ error: "unauthorised" }, { status: 401 });
      const db = getServiceSupabase();
      const { data: profile } = await db.from("admin_profiles").select("*").eq("user_id", data.user.id).maybeSingle();
      if (!profile || profile.is_active === false) {
        await supabase.auth.signOut();
        return Response.json({ error: "forbidden" }, { status: 403 });
      }
      await db.from("admin_profiles").update({ last_login_at: new Date().toISOString() }).eq("user_id", data.user.id);
      const actor = await getAdminSession();
      await logAuthEvent(actor, "admin.login", request, { method: "supabase" });
      return Response.json({ ok: true, actor });
    } catch (err) {
      console.error("admin supabase login failed", err);
      return Response.json({ error: "server_error" }, { status: 500 });
    }
  }

  // Legacy fallback during migration. Remove after all admins have Supabase accounts.
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !passwordMatches(password, expected)) {
    return Response.json({ error: "unauthorised" }, { status: 401 });
  }
  (await cookies()).set(ADMIN_COOKIE, adminToken(), adminCookieOptions());
  const actor = await getAdminSession();
  await logAuthEvent(actor, "admin.login", request, { method: "legacy_password" });
  return Response.json({ ok: true, actor });
}
