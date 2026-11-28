import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import crypto from "node:crypto";

const buckets = new Map();
let upstash = null;

function getUpstash() {
  if (upstash) return upstash;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  upstash = new Ratelimit({
    redis: new Redis({ url, token }),
    limiter: Ratelimit.slidingWindow(10, "1 m"),
    prefix: "zawelo-rl",
  });
  return upstash;
}

export async function rateLimit(key, { limit = 20, windowMs = 60_000 } = {}) {
  const now = Date.now();
  const rl = getUpstash();
  if (rl) {
    try {
      // Upstash fixed window via dynamic limiter; use limit helper for custom limits.
      const r = await new Ratelimit({
        redis: rl.redis,
        limiter: Ratelimit.slidingWindow(limit, `${Math.max(1, Math.ceil(windowMs / 1000))} s`),
        prefix: "zawelo-rl",
      }).limit(key);
      return { ok: r.success, remaining: r.remaining, resetAt: r.reset };
    } catch (e) {
      console.warn("upstash rate limit failed, falling back to memory", e?.message || e);
    }
  }

  const entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, resetAt: now + windowMs };
  }
  if (entry.count >= limit) return { ok: false, remaining: 0, resetAt: entry.resetAt };
  entry.count += 1;
  return { ok: true, remaining: limit - entry.count, resetAt: entry.resetAt };
}

export async function limitOrResponse(request, name, opts) {
  const ip = requestIp(request);
  const r = await rateLimit(`${name}:${ip}`, opts);
  if (r.ok) return null;
  return Response.json({ error: "rate_limited" }, {
    status: 429,
    headers: { "Retry-After": String(Math.max(1, Math.ceil((r.resetAt - Date.now()) / 1000))) },
  });
}

export function requestIp(request) {
  const fwd = request?.headers?.get?.("x-forwarded-for") || "";
  return fwd.split(",")[0].trim() || request?.headers?.get?.("x-real-ip") || "unknown";
}

export function sameOrigin(request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!origin || !host) return true;
  try { return new URL(origin).host === host; } catch { return false; }
}

export function assertSameOrigin(request) {
  if (!sameOrigin(request)) return Response.json({ error: "invalid_origin" }, { status: 403 });
  return null;
}

export function randomToken(bytes = 24) { return crypto.randomBytes(bytes).toString("base64url"); }
export function sha256(value) { return crypto.createHash("sha256").update(String(value)).digest("hex"); }
