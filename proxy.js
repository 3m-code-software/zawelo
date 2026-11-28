import { NextResponse } from "next/server";
import { rateLimit, requestIp } from "./lib/server/security.js";

// Keep the Arabic homepage at / while every route lives under app/[lang].
export function proxy(request) {
  const { pathname } = request.nextUrl;

  // Basic rate limiting for auth and admin mutation endpoints.
  if (pathname.startsWith("/api/admin/login") || pathname.startsWith("/api/telegram/webhook")) {
    const ip = requestIp(request);
    const limit = pathname.startsWith("/api/admin/login") ? 15 : 120;
    const rl = rateLimit(`${pathname}:${ip}`, { limit, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: { "Retry-After": String(Math.max(1, Math.ceil((rl.resetAt - Date.now()) / 1000))) } });
    }
  }

  if (pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/ar";
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/", "/api/admin/login", "/api/telegram/webhook"] };
