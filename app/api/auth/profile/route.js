import { requireCustomer, ensureCustomerProfile, profileToCustomer } from "../../../../lib/server/customer-auth.js";
import { createSupabaseServerClient } from "../../../../lib/server/supabase/server.js";
import { assertSameOrigin, limitOrResponse } from "../../../../lib/server/security.js";
import { profileUpdateSchema } from "../../../../lib/server/validation/auth.js";
import { zodError } from "../../../../lib/server/validation/common.js";

export const runtime = "nodejs";

export async function PATCH(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "auth-profile", { limit: 20, windowMs: 60_000 });
  if (limited) return limited;
  const { customer, error } = await requireCustomer();
  if (error) return error;
  let body; try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) return Response.json(zodError(parsed.error), { status: 400 });

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "unauthorised" }, { status: 401 });
  const profile = await ensureCustomerProfile(user, { ...parsed.data, email: customer.email });
  return Response.json({ ok: true, customer: profileToCustomer(user, profile) });
}
