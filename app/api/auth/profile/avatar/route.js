import { requireCustomer, ensureCustomerProfile, profileToCustomer } from "../../../../../lib/server/customer-auth.js";
import { createSupabaseServerClient } from "../../../../../lib/server/supabase/server.js";
import { getServiceSupabase } from "../../../../../lib/server/admin.js";
import { assertSameOrigin, limitOrResponse } from "../../../../../lib/server/security.js";

export const runtime = "nodejs";

export async function POST(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "auth-avatar", { limit: 10, windowMs: 60_000 });
  if (limited) return limited;
  const { customer, error } = await requireCustomer();
  if (error) return error;

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "file_required" }, { status: 400 });
  if (!String(file.type || "").startsWith("image/")) return Response.json({ error: "invalid_file_type" }, { status: 400 });
  if (file.size > 5 * 1024 * 1024) return Response.json({ error: "file_too_large" }, { status: 400 });

  const db = getServiceSupabase();
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${customer.userId}/${Date.now()}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  const { error: uploadError } = await db.storage.from("customer-avatars").upload(path, bytes, { upsert: true, contentType: file.type });
  if (uploadError) return Response.json({ error: "upload_failed", detail: uploadError.message }, { status: 500 });
  const { data: pub } = db.storage.from("customer-avatars").getPublicUrl(path);
  const avatarUrl = pub?.publicUrl || "";

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "unauthorised" }, { status: 401 });
  const profile = await ensureCustomerProfile(user, { avatarUrl, email: customer.email });
  return Response.json({ ok: true, customer: profileToCustomer(user, profile), avatarUrl });
}
