import { requireAdmin } from "../../../../../lib/server/auth.js";
import { getServiceSupabase, logAdminAction } from "../../../../../lib/server/admin.js";
import { assertSameOrigin } from "../../../../../lib/server/security.js";

export const runtime = "nodejs";

export async function POST(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const { actor, error } = await requireAdmin(request, "viewer");
  if (error) return error;
  if (actor.source === "legacy") return Response.json({ error: "legacy_session_readonly" }, { status: 400 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "file_required" }, { status: 400 });
  if (!String(file.type || "").startsWith("image/")) return Response.json({ error: "invalid_file_type" }, { status: 400 });
  if (file.size > 5 * 1024 * 1024) return Response.json({ error: "file_too_large" }, { status: 400 });

  const db = getServiceSupabase();
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${actor.userId}/${Date.now()}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  // Ensure bucket exists (idempotent best-effort).
  try { await db.storage.createBucket("admin-avatars", { public: true, fileSizeLimit: "5MB" }); } catch {}

  const upload = await db.storage.from("admin-avatars").upload(path, bytes, { upsert: true, contentType: file.type || "image/jpeg" });
  if (upload.error) return Response.json({ error: "upload_failed", detail: upload.error.message }, { status: 500 });
  const { data: pub } = db.storage.from("admin-avatars").getPublicUrl(path);
  const avatarUrl = pub?.publicUrl || "";

  const { data, error: dbError } = await db.from("admin_profiles").update({ avatar_url: avatarUrl }).eq("user_id", actor.userId).select("*").single();
  if (dbError) return Response.json({ error: "database_error" }, { status: 500 });
  await logAdminAction({ actor, action: "admin.avatar_upload", entityType: "admin_profile", entityId: actor.userId, metadata: { path, size: file.size }, request });
  return Response.json({ avatarUrl, profile: data });
}
