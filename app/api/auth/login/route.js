import { createSupabaseServerClient } from "../../../../lib/server/supabase/server.js";
import { assertSameOrigin, limitOrResponse } from "../../../../lib/server/security.js";
import { loginSchema } from "../../../../lib/server/validation/auth.js";
import { zodError } from "../../../../lib/server/validation/common.js";
import { ensureCustomerProfile, profileToCustomer } from "../../../../lib/server/customer-auth.js";

export const runtime = "nodejs";

export async function POST(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "auth-login", { limit: 7, windowMs: 15 * 60 * 1000 });
  if (limited) return limited;
  let body; try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return Response.json(zodError(parsed.error), { status: 400 });
  const { email, password } = parsed.data;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return Response.json({ error: "invalid_credentials" }, { status: 401 });
  let profile = null;
  try { profile = await ensureCustomerProfile(data.user); } catch {}
  return Response.json({ ok: true, customer: profileToCustomer(data.user, profile) });
}
