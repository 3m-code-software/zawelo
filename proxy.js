import { NextResponse } from "next/server";

// Keep the Arabic homepage at / while every route lives under app/[lang].
export function proxy(request) {
  if (request.nextUrl.pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/ar";
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/"] };
