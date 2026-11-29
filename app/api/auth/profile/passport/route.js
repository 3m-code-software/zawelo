import { requireCustomer, ensureCustomerProfile, profileToCustomer } from "../../../../../lib/server/customer-auth.js";
import { createSupabaseServerClient } from "../../../../../lib/server/supabase/server.js";
import { getServiceSupabase } from "../../../../../lib/server/admin.js";
import { assertSameOrigin, limitOrResponse } from "../../../../../lib/server/security.js";

export const runtime = "nodejs";

export async function POST(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "auth-passport", { limit: 8, windowMs: 60_000 });
  if (limited) return limited;
  const { customer, error } = await requireCustomer();
  if (error) return error;

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "file_required" }, { status: 400 });
  const type = String(file.type || "");
  if (!type.startsWith("image/") && type !== "application/pdf") return Response.json({ error: "invalid_file_type" }, { status: 400 });
  if (file.size > 10 * 1024 * 1024) return Response.json({ error: "file_too_large" }, { status: 400 });

  const db = getServiceSupabase();
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${customer.userId}/${Date.now()}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  const { error: uploadError } = await db.storage.from("customer-passports").upload(path, bytes, { upsert: true, contentType: file.type });
  if (uploadError) return Response.json({ error: "upload_failed", detail: uploadError.message }, { status: 500 });

  const passportImageUrl = path; // store private path
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "unauthorised" }, { status: 401 });
  const profile = await ensureCustomerProfile(user, { passportImageUrl, email: customer.email });
  const { data: signed } = await db.storage.from("customer-passports").createSignedUrl(path, 60 * 10);
  return Response.json({ ok: true, customer: profileToCustomer(user, profile), passportPath: path, signedUrl: signed?.signedUrl || null });
}

export async function GET(request) {
  const limited = await limitOrResponse(request, "auth-passport-get", { limit: 20, windowMs: 60_000 });
  if (limited) return limited;
  const { customer, error } = await requireCustomer();
  if (error) return error;
  const path = String(customer.passportImageUrl || "");
  if (!path) return Response.json({ error: "not_found" }, { status: 404 });
  // only allow access to own path
  if (!path.startsWith(`${customer.userId}/`)) return Response.json({ error: "forbidden" }, { status: 403 });
  const db = getServiceSupabase();
  const { data, error: signErr } = await db.storage.from("customer-passports").createSignedUrl(path, 60 * 10);
  if (signErr || !data?.signedUrl) return Response.json({ error: "sign_failed" }, { status: 500 });
  return Response.json({ ok: true, signedUrl: data.signedUrl, passportPath: path });
}
