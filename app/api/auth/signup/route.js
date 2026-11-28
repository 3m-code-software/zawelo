import { createSupabaseServerClient } from "../../../../lib/server/supabase/server.js";
import { assertSameOrigin, limitOrResponse } from "../../../../lib/server/security.js";
import { signupSchema } from "../../../../lib/server/validation/auth.js";
import { zodError } from "../../../../lib/server/validation/common.js";
import { ensureCustomerProfile, profileToCustomer } from "../../../../lib/server/customer-auth.js";

export const runtime = "nodejs";

export async function POST(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "auth-signup", { limit: 7, windowMs: 15 * 60 * 1000 });
  if (limited) return limited;
  let body; try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) return Response.json(zodError(parsed.error), { status: 400 });
  const { email, password, fullName, phone, country, dateOfBirth } = parsed.data;

  const supabase = await createSupabaseServerClient();
  const origin = new URL(request.url).origin;
  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: {
      data: { full_name: fullName, phone, country, date_of_birth: dateOfBirth },
      emailRedirectTo: `${origin}/ar/account`,
    },
  });
  if (error) return Response.json({ error: "signup_failed", detail: error.message }, { status: 400 });

  let profile = null;
  if (data.user) {
    try { profile = await ensureCustomerProfile(data.user, { fullName, phone, country, dateOfBirth, email }); } catch {}
  }
  return Response.json({
    ok: true,
    needsEmailConfirmation: !data.session,
    customer: profileToCustomer(data.user, profile),
  }, { status: 201 });
}
