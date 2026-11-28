import { NextResponse } from "next/server";
import { rateLimit, requestIp } from "./lib/server/security.js";

// Keep the Arabic homepage at / while every route lives under app/[lang].
export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const ip = requestIp(request);

  const rules = [
    [pathname.startsWith("/api/admin/login"), "proxy:admin-login", { limit: 10, windowMs: 60_000 }],
    [pathname.startsWith("/api/auth/login"), "proxy:auth-login", { limit: 10, windowMs: 60_000 }],
    [pathname.startsWith("/api/auth/signup"), "proxy:auth-signup", { limit: 10, windowMs: 60_000 }],
    [pathname.startsWith("/api/auth/forgot-password"), "proxy:auth-forgot", { limit: 10, windowMs: 60_000 }],
    [pathname.startsWith("/api/auth/reset-password"), "proxy:auth-reset", { limit: 10, windowMs: 60_000 }],
    [pathname.startsWith("/api/telegram/webhook"), "proxy:telegram", { limit: 120, windowMs: 60_000 }],
    [pathname.startsWith("/api/bookings/lookup"), "proxy:booking-lookup", { limit: 20, windowMs: 60_000 }],
    [pathname.startsWith("/api/bookings/cancel"), "proxy:booking-cancel", { limit: 10, windowMs: 60_000 }],
    [pathname.startsWith("/api/bookings"), "proxy:booking-create", { limit: 15, windowMs: 60_000 }],
    [pathname.startsWith("/api/availability"), "proxy:availability", { limit: 60, windowMs: 60_000 }],
  ];
  for (const [match, name, opts] of rules) {
    if (!match) continue;
    const rl = await rateLimit(`${name}:${ip}`, opts);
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

export const config = { matcher: ["/", "/api/admin/login", "/api/auth/:path*", "/api/telegram/webhook", "/api/bookings/:path*", "/api/availability"] };
