import Script from "next/script";

import { getAdminSession } from "../../lib/server/auth.js";
import "./admin.css";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const actor = await getAdminSession();
  const authed = !!actor;
  return (
    <main id="admin-root" data-authed={authed ? "1" : "0"} data-actor={actor ? encodeURIComponent(JSON.stringify({ email: actor.email, fullName: actor.fullName, role: actor.role, source: actor.source })) : ""}>
      {authed ? (
        <div className="ad-shell">
          <aside className="ad-sidebar">
            <div className="ad-brand">
              <span className="ad-eyebrow">Zawelo</span>
              <strong>Reservations</strong>
              <p>Manage booking requests, confirmations, and guest communication.</p>
            </div>
            <nav className="ad-nav" aria-label="Dashboard">
              <span className="ad-nav-item is-active">Bookings</span>
              <a className="ad-nav-item" href="/en" target="_blank" rel="noreferrer">View site</a>
            </nav>
            <div className="ad-sidebar-foot">
              <div className="ad-actor" id="ad-actor"></div>
              <p className="ad-sidebar-hint">Tip: click a booking to view details and update its status.</p>
              <button type="button" id="ad-logout" className="ad-btn ad-btn-quiet ad-btn-full">Log out</button>
            </div>
          </aside>

          <section className="ad-main">
            <header className="ad-head">
              <div>
                <span className="ad-eyebrow">Dashboard</span>
                <h1>Bookings</h1>
                <p>Review new requests, confirm stays, and keep booking details clear for the team.</p>
              </div>
              <div className="ad-head-actions">
                <button type="button" id="ad-refresh" className="ad-btn ad-btn-quiet">Refresh</button>
              </div>
            </header>

            <div className="ad-stats" aria-label="Booking stats">
              <div className="ad-stat"><span className="ad-stat-label">Total</span><strong id="ad-stat-total">0</strong><small>All bookings</small></div>
              <div className="ad-stat is-pending"><span className="ad-stat-label">Pending</span><strong id="ad-stat-pending">0</strong><small>Need review</small></div>
              <div className="ad-stat is-confirmed"><span className="ad-stat-label">Confirmed</span><strong id="ad-stat-confirmed">0</strong><small>Ready to host</small></div>
              <div className="ad-stat is-cancelled"><span className="ad-stat-label">Closed</span><strong id="ad-stat-closed">0</strong><small>Cancelled / rejected</small></div>
            </div>

            <section className="ad-card">
              <div className="ad-toolbar">
                <div className="ad-toolbar-left">
                  <label className="ad-field">
                    <span>Status</span>
                    <select id="ad-filter">
                      <option value="">All bookings</option>
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="cancelled">Cancelled</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </label>
                  <label className="ad-field ad-field-grow">
                    <span>Search</span>
                    <input id="ad-search" type="search" placeholder="Search by reference, guest, email, phone, room..." autoComplete="off" />
                  </label>
                </div>
                <span id="ad-count" className="ad-count" aria-live="polite" />
              </div>
              <div id="ad-list" className="ad-list" aria-busy="true">
                <div className="ad-loading">Loading bookings…</div>
              </div>
            </section>
          </section>
        </div>
      ) : (
        <div className="ad-login-wrap">
          <section className="ad-login">
            <span className="ad-eyebrow">Zawelo</span>
            <h1>Admin Login</h1>
            <p>Sign in to manage reservations, confirm bookings, and handle cancellations.</p>
            <form id="ad-login-form" className="ad-login-form">
              <label className="ad-field">
                <span>Email</span>
                <input type="email" name="email" autoComplete="username" placeholder="admin@zawelo.com" />
              </label>
              <label className="ad-field">
                <span>Password</span>
                <input type="password" name="password" autoComplete="current-password" placeholder="Enter your password" required />
              </label>
              <button type="submit" className="ad-btn ad-btn-full">Sign in</button>
              <p id="ad-error" className="ad-error" role="alert" />
            </form>
            <p className="ad-login-note">Use your Supabase admin account email. Legacy password-only login still works during migration if email is left empty.</p>
            <a href="/en" className="ad-link">← Back to website</a>
          </section>
        </div>
      )}
      <Script src="/booking-data.js" strategy="afterInteractive" />
      <Script src="/admin.js" strategy="afterInteractive" />
    </main>
  );
}
