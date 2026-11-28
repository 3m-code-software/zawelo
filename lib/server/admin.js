import { adminDb } from "./db.js";

export function getServiceSupabase() {
  return adminDb();
}

export function getRequestMeta(request) {
  const headers = request?.headers;
  const forwarded = headers?.get?.("x-forwarded-for") || "";
  const ip = forwarded.split(",")[0].trim() || headers?.get?.("x-real-ip") || "";
  const userAgent = (headers?.get?.("user-agent") || "").slice(0, 500);
  return { ip, userAgent };
}

export async function logAdminAction({ actor, action, entityType = "", entityId = "", metadata = {}, request }) {
  try {
    const db = getServiceSupabase();
    const meta = request ? getRequestMeta(request) : { ip: "", userAgent: "" };
    await db.from("admin_audit_logs").insert({
      actor_user_id: actor?.userId || null,
      actor_email: actor?.email || "",
      action,
      entity_type: entityType,
      entity_id: String(entityId || ""),
      ip: meta.ip,
      user_agent: meta.userAgent,
      metadata: metadata && typeof metadata === "object" ? metadata : { value: metadata },
    });
  } catch (error) {
    console.error("admin audit log failed", error);
  }
}

