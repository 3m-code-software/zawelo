import { test, expect } from "@playwright/test";

test("availability rejects missing room", async ({ request }) => {
  const r = await request.get("/api/availability");
  expect(r.status()).toBe(400);
  const body = await r.json();
  expect(body.error).toBe("invalid_input");
});

test("booking lookup validates input", async ({ request }) => {
  const r = await request.post("/api/bookings/lookup", { data: { reference: "bad", email: "bad" } });
  expect(r.status()).toBe(400);
  const body = await r.json();
  expect(body.error).toBe("invalid_input");
});

test("booking cancel validates input", async ({ request }) => {
  const r = await request.post("/api/bookings/cancel", { data: {} });
  expect(r.status()).toBe(400);
});

test("admin login validates input", async ({ request }) => {
  const r = await request.post("/api/admin/login", { data: { password: "" } });
  expect([400,429]).toContain(r.status());
});

test("admin endpoints require auth", async ({ request }) => {
  for (const path of ["/api/admin/me", "/api/admin/bookings", "/api/admin/audit", "/api/admin/team"]) {
    const r = await request.get(path);
    expect([401,403,429]).toContain(r.status());
  }
});

test("customer auth endpoints validate input", async ({ request }) => {
  const signup = await request.post("/api/auth/signup", { data: { email: "bad" } });
  expect([400,429]).toContain(signup.status());
  const login = await request.post("/api/auth/login", { data: { email: "bad", password: "" } });
  expect([400,429]).toContain(login.status());
});
