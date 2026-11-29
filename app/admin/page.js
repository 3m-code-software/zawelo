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
              <button type="button" className="ad-nav-item is-active" data-ad-tab="bookings">Bookings</button>
              <button type="button" className="ad-nav-item" data-ad-tab="catalog">Catalog</button>
              <button type="button" className="ad-nav-item" data-ad-tab="team">Team &amp; Roles</button>
              <button type="button" className="ad-nav-item" data-ad-tab="audit">Audit Log</button>
              <button type="button" className="ad-nav-item" data-ad-tab="profile">My Profile</button>
              <a className="ad-nav-item" href="/en" target="_blank" rel="noreferrer">View site</a>
            </nav>
            <div className="ad-sidebar-foot">
              <div className="ad-actor" id="ad-actor"></div>
              <p className="ad-sidebar-hint">Tip: click a booking to view details and update its status.</p>
              <button type="button" id="ad-logout" className="ad-btn ad-btn-quiet ad-btn-full">Log out</button>
            </div>
          </aside>

          <section className="ad-main">
            <div className="ad-view" data-ad-view="bookings">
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
            </div>

            <div className="ad-view" data-ad-view="catalog" hidden>
              <header className="ad-head">
                <div>
                  <span className="ad-eyebrow">Catalog</span>
                  <h1>Rooms &amp; Trips Pricing</h1>
                  <p>Manage DB-backed prices and active status. Booking validation uses these values.</p>
                </div>
                <div className="ad-head-actions">
                  <a href="/api/admin/catalog/export" className="ad-btn ad-btn-quiet" target="_blank" rel="noopener">Export JSON</a>
                  <button type="button" id="ad-catalog-import" className="ad-btn ad-btn-quiet">Import JSON</button>
                  <input type="file" id="ad-catalog-import-file" accept="application/json" hidden />
                  <button type="button" id="ad-catalog-refresh" className="ad-btn ad-btn-quiet">Refresh</button>
                </div>
              </header>
              <section className="ad-card ad-pad"><h2 className="ad-h2">Rooms</h2><div id="ad-catalog-rooms" className="ad-table-wrap"></div></section>
              <section className="ad-card ad-pad"><h2 className="ad-h2">Trips</h2><div id="ad-catalog-trips" className="ad-table-wrap"></div></section>
            </div>

            <div className="ad-view" data-ad-view="team" hidden>
              <header className="ad-head">
                <div>
                  <span className="ad-eyebrow">Team</span>
                  <h1>Team &amp; Roles</h1>
                  <p>Create invites, manage roles, and connect Telegram access.</p>
                </div>
                <div className="ad-head-actions">
                  <button type="button" id="ad-team-refresh" className="ad-btn ad-btn-quiet">Refresh</button>
                </div>
              </header>
              <section className="ad-card ad-pad">
                <form id="ad-invite-form" className="ad-grid-form">
                  <label className="ad-field"><span>Name</span><input name="fullName" placeholder="Team member name" /></label>
                  <label className="ad-field"><span>Email</span><input name="email" type="email" placeholder="name@example.com" /></label>
                  <label className="ad-field"><span>Phone</span><input name="phone" placeholder="+20..." /></label>
                  <label className="ad-field"><span>Role</span><select name="role"><option value="viewer">Viewer</option><option value="operator">Operator</option><option value="admin">Admin</option><option value="owner">Owner</option></select></label>
                  <div className="ad-form-actions"><button type="submit" className="ad-btn">Create invite</button><span id="ad-invite-msg" className="ad-muted"></span></div>
                </form>
                <div id="ad-invite-result" className="ad-invite-result" hidden></div>
              </section>
              <section className="ad-card ad-pad"><h2 className="ad-h2">Team members</h2><div id="ad-team-list" className="ad-table-wrap"></div></section>
              <section className="ad-card ad-pad"><h2 className="ad-h2">Invites</h2><div id="ad-invite-list" className="ad-table-wrap"></div></section>
            </div>

            <div className="ad-view" data-ad-view="audit" hidden>
              <header className="ad-head">
                <div>
                  <span className="ad-eyebrow">Security</span>
                  <h1>Audit Log</h1>
                  <p>Track admin logins and important operations.</p>
                </div>
                <div className="ad-head-actions">
                  <button type="button" id="ad-audit-refresh" className="ad-btn ad-btn-quiet">Refresh</button>
                </div>
              </header>
              <section className="ad-card ad-pad"><div id="ad-audit-list" className="ad-table-wrap"><div className="ad-loading">Loading audit log…</div></div></section>
            </div>

            <div className="ad-view" data-ad-view="profile" hidden>
              <header className="ad-head">
                <div>
                  <span className="ad-eyebrow">Account</span>
                  <h1>My Profile</h1>
                  <p>Update your admin profile details and avatar.</p>
                </div>
              </header>
              <section className="ad-card ad-pad">
                <form id="ad-profile-form" className="ad-profile-form">
                  <div className="ad-avatar-row">
                    <img id="ad-avatar-preview" className="ad-avatar" alt="Admin avatar" />
                    <div>
                      <label className="ad-field"><span>Avatar image</span><input id="ad-avatar-file" type="file" accept="image/*" /></label>
                      <p className="ad-muted">Upload a square image for best results.</p>
                    </div>
                  </div>
                  <label className="ad-field"><span>Full name</span><input name="fullName" /></label>
                  <label className="ad-field"><span>Email</span><input name="email" disabled /></label>
                  <label className="ad-field"><span>Phone</span><input name="phone" /></label>
                  <label className="ad-field"><span>Role</span><input name="role" disabled /></label>
                  <div className="ad-form-actions"><button type="submit" className="ad-btn">Save profile</button><span id="ad-profile-msg" className="ad-muted"></span></div>
                </form>
              </section>
            </div>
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
