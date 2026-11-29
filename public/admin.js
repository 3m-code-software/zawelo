/* Zawelo reservations dashboard. Plain DOM code; user data is never injected as HTML. */
(() => {
  const root = document.getElementById("admin-root");
  if (!root) return;
  const authed = root.dataset.authed === "1";

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  };

  if (!authed) {
    const form = document.getElementById("ad-login-form");
    const error = document.getElementById("ad-error");
    form?.addEventListener("submit", async (event) => {
      event.preventDefault();
      error.textContent = "";
      const button = form.querySelector("button");
      const original = button.textContent;
      button.disabled = true;
      button.textContent = "Signing in...";
      try {
        const response = await fetch("/api/admin/login", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: form.email?.value || "", password: form.password.value }),
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || "bad password");
        window.location.reload();
      } catch (e) {
        error.textContent = e.message === "forbidden" ? "This account is not authorized for admin access." : "Incorrect email or password.";
        button.disabled = false;
        button.textContent = original;
      }
    });
    return;
  }

  const list = document.getElementById("ad-list");
  const count = document.getElementById("ad-count");
  const filter = document.getElementById("ad-filter");
  const search = document.getElementById("ad-search");
  const logout = document.getElementById("ad-logout");
  const refresh = document.getElementById("ad-refresh");
  const actorBox = document.getElementById("ad-actor");
  let actor = null;
  try {
    actor = root.dataset.actor ? JSON.parse(decodeURIComponent(root.dataset.actor)) : null;
    if (actor && actorBox) {
      actorBox.textContent = "";
      actorBox.appendChild(el("strong", "", actor.fullName || actor.email || "Admin"));
      actorBox.appendChild(el("span", "", `${actor.email || ""}${actor.role ? " · " + actor.role : ""}`));
    }
  } catch {}
  const roleRank = { viewer: 1, operator: 2, admin: 3, owner: 4 };
  const can = (required) => (roleRank[actor?.role] || 0) >= (roleRank[required] || 99);
  const tabs = Array.from(document.querySelectorAll("[data-ad-tab]"));
  const views = Array.from(document.querySelectorAll("[data-ad-view]"));
  tabs.forEach((t) => {
    const name = t.dataset.adTab;
    if ((name === "audit" || name === "team" || name === "catalog") && !can("admin")) t.hidden = true;
  });
  const stats = {
    total: document.getElementById("ad-stat-total"),
    pending: document.getElementById("ad-stat-pending"),
    confirmed: document.getElementById("ad-stat-confirmed"),
    closed: document.getElementById("ad-stat-closed"),
  };

  let allBookings = [];
  let visible = [];

  const catalogue = window.ZAWELO_BOOKING_DATA || { rooms: {}, trips: {} };
  const roomsBySlug = {};
  const tripsBySlug = {};
  Object.values(catalogue.rooms || {}).forEach((items) => (items || []).forEach((item) => { if (item?.slug) roomsBySlug[item.slug] = item; }));
  Object.values(catalogue.trips || {}).forEach((items) => (items || []).forEach((item) => { if (item?.slug) tripsBySlug[item.slug] = item; }));

  const fmtDateTime = (value) => {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };
  const fmtDay = (value) => {
    if (!value) return "—";
    const d = new Date(String(value).length <= 10 ? `${value}T00:00:00Z` : value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
  };
  const money = (amount, currency) => {
    const n = Number(amount);
    if (!Number.isFinite(n)) return `${amount ?? "—"} ${currency || "USD"}`.trim();
    try { return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD", maximumFractionDigits: 0 }).format(n); }
    catch { return `${n} ${currency || "USD"}`; }
  };
  const statusMeta = {
    pending: { label: "Pending review", className: "pending" },
    confirmed: { label: "Confirmed", className: "confirmed" },
    cancelled: { label: "Cancelled", className: "cancelled" },
    rejected: { label: "Rejected", className: "rejected" },
  };

  const roomName = (booking) => {
    if (booking.kind === "trip") {
      const key = String(booking.slug || "");
      const trip = tripsBySlug[key] || tripsBySlug[key.replace(/^trips\//, "")] || tripsBySlug[`trips/${key}`];
      return trip?.name || key.replace(/^trips\//, "") || "Trip";
    }
    const key = String(booking.slug || "");
    const room = roomsBySlug[key] || roomsBySlug[key.replace(/^rooms\//, "")] || roomsBySlug[`rooms/${key}`];
    return room?.name || key.replace(/^rooms\//, "") || "Room";
  };

  const stayText = (booking) => {
    if (booking.kind === "trip") return fmtDay(booking.tripDate);
    const nights = Number(booking.nights) || 0;
    return `${fmtDay(booking.checkIn)} → ${fmtDay(booking.checkOut)}${nights ? ` · ${nights} night${nights === 1 ? "" : "s"}` : ""}`;
  };

  const guestsText = (booking) => {
    const adults = Number(booking.adults) || 0;
    const children = Number(booking.children) || 0;
    return `${adults} adult${adults === 1 ? "" : "s"}${children ? ` · ${children} child${children === 1 ? "" : "ren"}` : ""}`;
  };

  const detail = (label, valueNode) => {
    const wrap = el("div", "ad-detail");
    wrap.appendChild(el("span", "ad-detail-label", label));
    const v = el("div", "ad-detail-value");
    if (valueNode instanceof Node) v.appendChild(valueNode);
    else v.textContent = valueNode == null || valueNode === "" ? "—" : String(valueNode);
    wrap.appendChild(v);
    return wrap;
  };

  const setStats = (bookings) => {
    const pending = bookings.filter((b) => b.status === "pending").length;
    const confirmed = bookings.filter((b) => b.status === "confirmed").length;
    const closed = bookings.filter((b) => b.status === "cancelled" || b.status === "rejected").length;
    stats.total.textContent = String(bookings.length);
    stats.pending.textContent = String(pending);
    stats.confirmed.textContent = String(confirmed);
    stats.closed.textContent = String(closed);
  };

  const row = (booking) => {
    const wrap = el("article", "ad-booking");
    wrap.dataset.ref = booking.reference;
    const meta = statusMeta[booking.status] || { label: booking.status || "Unknown", className: "pending" };

    const head = el("button", "ad-booking-head");
    head.type = "button";
    head.setAttribute("aria-expanded", "false");

    const main = el("div", "ad-booking-main");
    const refLine = el("div", "ad-ref-line");
    refLine.appendChild(el("span", "ad-ref", booking.reference));
    refLine.appendChild(el("span", `ad-badge ${meta.className}`, meta.label));
    if (booking.kind === "trip") refLine.appendChild(el("span", "ad-kind", "Trip only"));
    main.appendChild(refLine);
    main.appendChild(el("p", "ad-guest", booking.guestName || "Guest"));
    main.appendChild(el("p", "ad-sub", `${roomName(booking)} · ${stayText(booking)}`));
    head.appendChild(main);

    const right = el("div", "ad-booking-right");
    right.appendChild(el("div", "ad-price", money(booking.total, booking.currency)));
    right.appendChild(el("div", "ad-date", `Created ${fmtDateTime(booking.createdAt)}`));
    head.appendChild(right);
    wrap.appendChild(head);

    const body = el("div", "ad-booking-body");
    body.hidden = true;

    const details = el("div", "ad-details");
    details.appendChild(detail("Guest name", booking.guestName || "—"));
    const email = booking.guestEmail || "";
    if (email) {
      const emailLink = el("a", "", email);
      emailLink.href = `mailto:${email}`;
      details.appendChild(detail("Email", emailLink));
    } else {
      details.appendChild(detail("Email", "—"));
    }
    const phoneDigits = `${String(booking.countryCode || "").replace(/\D/g, "")}${String(booking.guestPhone || "").replace(/\D/g, "")}`;
    const phoneText = `+${String(booking.countryCode || "").replace(/\D/g, "")} ${booking.guestPhone || ""}`.trim();
    if (phoneDigits) {
      const phoneLink = el("a", "", phoneText);
      phoneLink.href = `https://wa.me/${phoneDigits}`;
      phoneLink.target = "_blank";
      phoneLink.rel = "noreferrer";
      details.appendChild(detail("Phone / WhatsApp", phoneLink));
    } else {
      details.appendChild(detail("Phone / WhatsApp", "—"));
    }
    details.appendChild(detail("Guests", guestsText(booking)));
    details.appendChild(detail(booking.kind === "trip" ? "Trip" : "Room", roomName(booking)));
    details.appendChild(detail("Stay dates", stayText(booking)));
    details.appendChild(detail("Total", money(booking.total, booking.currency)));
    details.appendChild(detail("Locale", String(booking.locale || "—").toUpperCase()));
    body.appendChild(details);

    if (booking.trips?.length) {
      const tripsBox = el("div", "ad-trips");
      tripsBox.appendChild(el("div", "ad-trips-title", "Added trips"));
      booking.trips.forEach((trip) => {
        const t = el("div", "ad-trip");
        const mainTrip = el("div", "ad-trip-main");
        const key = String(trip.slug || "");
        const tripItem = tripsBySlug[key] || tripsBySlug[key.replace(/^trips\//, "")] || tripsBySlug[`trips/${key}`];
        mainTrip.appendChild(el("b", "", tripItem?.name || key.replace(/^trips\//, "") || "Trip"));
        const metaParts = [];
        if (trip.date) metaParts.push(fmtDay(trip.date));
        const persons = Number(trip.persons) || 1;
        metaParts.push(`${persons} person${persons === 1 ? "" : "s"}`);
        mainTrip.appendChild(el("span", "", metaParts.join(" · ")));
        t.appendChild(mainTrip);
        const lineTotal = (Number(trip.price) || 0) * persons;
        t.appendChild(el("span", "ad-trip-price", money(lineTotal, booking.currency)));
        tripsBox.appendChild(t);
      });
      body.appendChild(tripsBox);
    }

    if (booking.requests) {
      const box = el("div", "ad-note-box");
      box.appendChild(el("strong", "", "Guest request: "));
      box.appendChild(document.createTextNode(booking.requests));
      body.appendChild(box);
    }
    if (booking.adminNote) {
      const box = el("div", "ad-note-box");
      box.appendChild(el("strong", "", "Internal note: "));
      box.appendChild(document.createTextNode(booking.adminNote));
      body.appendChild(box);
    }

    const actions = el("div", "ad-actions");
    if (can("operator")) {
    const select = el("select");
    select.setAttribute("aria-label", `Status for ${booking.reference}`);
    ["pending", "confirmed", "cancelled", "rejected"].forEach((status) => {
      const option = el("option", "", (statusMeta[status]?.label || status));
      option.value = status;
      if (status === booking.status) option.selected = true;
      select.appendChild(option);
    });
    const note = el("input");
    note.type = "text";
    note.maxLength = 1000;
    note.placeholder = "Add internal note (optional)";
    note.value = booking.adminNote || "";
    note.setAttribute("aria-label", `Note for ${booking.reference}`);
    const save = el("button", "ad-btn", "Save changes");
    save.type = "button";
    const saved = el("span", "ad-saved", "", );
    save.addEventListener("click", async (e) => {
      e.stopPropagation();
      saved.textContent = "";
      saved.className = "ad-saved";
      save.disabled = true;
      try {
        const response = await fetch(`/api/admin/bookings/${encodeURIComponent(booking.reference)}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ status: select.value, note: note.value }),
        });
        if (!response.ok) throw new Error("save failed");
        const payload = await response.json().catch(() => ({}));
        const updated = payload.booking || { ...booking, status: select.value, adminNote: note.value };
        allBookings = allBookings.map((b) => (b.reference === booking.reference ? { ...b, ...updated } : b));
        saved.textContent = "Saved";
        render();
        const newRow = list.querySelector(`[data-ref="${booking.reference}"]`);
        const newBody = newRow?.querySelector(".ad-booking-body");
        const newHead = newRow?.querySelector(".ad-booking-head");
        if (newBody) newBody.hidden = false;
        if (newHead) newHead.setAttribute("aria-expanded", "true");
      } catch {
        saved.textContent = "Save failed";
        saved.classList.add("is-error");
      } finally {
        save.disabled = false;
      }
    });
    [select, note].forEach((n) => n.addEventListener("click", (e) => e.stopPropagation()));
    actions.append(select, note, save, saved);
    } else {
      const hint = el("div","ad-note-box");
      hint.textContent = "You have read-only access to bookings.";
      actions.appendChild(hint);
    }
    body.appendChild(actions);

    head.addEventListener("click", () => {
      const open = body.hidden;
      body.hidden = !open;
      head.setAttribute("aria-expanded", String(open));
    });
    wrap.append(head, body);
    return wrap;
  };

  function applyFilters() {
    const q = String(search?.value || "").trim().toLowerCase();
    const status = String(filter?.value || "");
    visible = allBookings.filter((b) => {
      if (status && b.status !== status) return false;
      if (!q) return true;
      const item = roomName(b).toLowerCase();
      const tripNames = (b.trips || []).map((t) => {
        const key = String(t.slug || "");
        const tripItem = tripsBySlug[key] || tripsBySlug[key.replace(/^trips\//, "")] || tripsBySlug[`trips/${key}`];
        return tripItem?.name || key;
      }).join(" ").toLowerCase();
      const hay = [b.reference, b.guestName, b.guestEmail, b.guestPhone, b.slug, item, tripNames, b.status, b.checkIn, b.checkOut, b.tripDate, b.requests, b.adminNote]
        .filter(Boolean).join(" ").toLowerCase();
      return hay.includes(q);
    });
  }

  function render() {
    applyFilters();
    setStats(allBookings);
    list.textContent = "";
    count.textContent = `${visible.length} booking${visible.length === 1 ? "" : "s"}${allBookings.length !== visible.length ? ` of ${allBookings.length}` : ""}`;
    if (!visible.length) {
      const empty = el("div", "ad-empty");
      empty.appendChild(el("strong", "", allBookings.length ? "No bookings match your filters" : "No bookings yet"));
      empty.appendChild(el("p", "", allBookings.length ? "Try changing the status filter or search term." : "New booking requests will appear here."));
      list.appendChild(empty);
      return;
    }
    visible.forEach((booking) => list.appendChild(row(booking)));
  }

  async function load() {
    list.setAttribute("aria-busy", "true");
    list.textContent = "";
    list.appendChild(el("div", "ad-loading", "Loading bookings…"));
    refresh && (refresh.disabled = true);
    try {
      const response = await fetch("/api/admin/bookings", { cache: "no-store" });
      if (response.status === 401) { window.location.reload(); return; }
      if (!response.ok) throw new Error("load failed");
      const { bookings } = await response.json();
      allBookings = Array.isArray(bookings) ? bookings : [];
      render();
    } catch {
      list.textContent = "";
      const err = el("div", "ad-empty");
      err.appendChild(el("strong", "", "Could not load bookings"));
      err.appendChild(el("p", "", "Check your connection and try refreshing."));
      list.appendChild(err);
    } finally {
      list.removeAttribute("aria-busy");
      refresh && (refresh.disabled = false);
    }
  }

  // Tabs
  const showTab = async (name) => {
    if ((name === "audit" || name === "team" || name === "catalog") && !can("admin")) name = "bookings";
    tabs.forEach(t => t.classList.toggle("is-active", t.dataset.adTab === name));
    views.forEach(v => v.hidden = v.dataset.adView !== name);
    if (name === "audit") await loadAudit();
    if (name === "team") await loadTeam();
    if (name === "catalog") await loadCatalog();
    if (name === "profile") await loadProfile();
  };
  tabs.forEach(t => t.addEventListener("click", () => showTab(t.dataset.adTab)));

  const profileForm = document.getElementById("ad-profile-form");
  const profileMsg = document.getElementById("ad-profile-msg");
  const avatarPreview = document.getElementById("ad-avatar-preview");
  const avatarFile = document.getElementById("ad-avatar-file");
  async function loadProfile() {
    if (!profileForm) return;
    profileMsg.textContent = "Loading...";
    const r = await fetch("/api/admin/profile", { cache: "no-store" });
    const p = await r.json().catch(()=>({}));
    const profile = p.profile || {};
    profileForm.fullName.value = profile.full_name || profile.fullName || "";
    profileForm.email.value = profile.email || "";
    profileForm.phone.value = profile.phone || "";
    profileForm.role.value = profile.role || "";
    avatarPreview.src = profile.avatar_url || profile.avatarUrl || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96'%3E%3Crect width='100%25' height='100%25' fill='%23e7e2da'/%3E%3Ctext x='50%25' y='54%25' dominant-baseline='middle' text-anchor='middle' font-size='28' fill='%236b6577'%3EA%3C/text%3E%3C/svg%3E";
    profileMsg.textContent = "";
  }
  avatarFile?.addEventListener("change", async () => {
    const file = avatarFile.files?.[0];
    if (!file) return;
    profileMsg.textContent = "Uploading avatar...";
    const fd = new FormData(); fd.append("file", file);
    const r = await fetch("/api/admin/profile/avatar", { method: "POST", body: fd });
    const p = await r.json().catch(()=>({}));
    if (!r.ok) { profileMsg.textContent = p.error || "Upload failed"; return; }
    avatarPreview.src = p.avatarUrl; profileMsg.textContent = "Avatar updated.";
  });
  profileForm?.addEventListener("submit", async (e) => {
    e.preventDefault(); profileMsg.textContent = "Saving...";
    const r = await fetch("/api/admin/profile", { method: "PATCH", headers: {"content-type":"application/json"}, body: JSON.stringify({ fullName: profileForm.fullName.value, phone: profileForm.phone.value }) });
    const p = await r.json().catch(()=>({}));
    profileMsg.textContent = r.ok ? "Saved." : (p.error || "Save failed");
  });

  const auditList = document.getElementById("ad-audit-list");
  async function loadAudit() {
    if (!auditList) return;
    auditList.textContent = "Loading...";
    const r = await fetch("/api/admin/audit", { cache: "no-store" });
    const p = await r.json().catch(()=>({}));
    if (!r.ok) { auditList.textContent = p.error || "Failed to load audit log."; return; }
    const table = el("table", "ad-table");
    table.innerHTML = "<thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>Metadata</th></tr></thead>";
    const tb = document.createElement("tbody");
    (p.logs||[]).forEach(l => {
      const tr = document.createElement("tr");
      const md = JSON.stringify(l.metadata || {}).slice(0, 140);
      [fmtDateTime(l.created_at), l.actor_email || "—", l.action || "—", `${l.entity_type||""} ${l.entity_id||""}`.trim() || "—", md].forEach(v => { const td=document.createElement("td"); td.textContent=String(v); tr.appendChild(td); });
      tb.appendChild(tr);
    });
    table.appendChild(tb); auditList.textContent = ""; auditList.appendChild(table);
  }
  document.getElementById("ad-audit-refresh")?.addEventListener("click", loadAudit);

  const teamList = document.getElementById("ad-team-list");
  const inviteList = document.getElementById("ad-invite-list");
  const inviteForm = document.getElementById("ad-invite-form");
  const inviteMsg = document.getElementById("ad-invite-msg");
  const inviteResult = document.getElementById("ad-invite-result");
  async function loadCatalog() {
    const roomsEl = document.getElementById("ad-catalog-rooms");
    const tripsEl = document.getElementById("ad-catalog-trips");
    if (!roomsEl || !tripsEl) return;
    roomsEl.textContent = "Loading..."; tripsEl.textContent = "Loading...";
    const r = await fetch("/api/admin/catalog", { cache: "no-store" });
    const p = await r.json().catch(()=>({}));
    if (!r.ok) { roomsEl.textContent = p.error || "Failed"; tripsEl.textContent = p.error || "Failed"; return; }
    const render = (items, kind, host) => {
      host.textContent = "";
      const t = el("table","ad-table");
      t.innerHTML = "<thead><tr><th>Slug</th><th>Price</th><th>Sort</th><th>Inv</th><th>Blocked dates</th><th>Active</th><th>Action</th></tr></thead>";
      const tb = document.createElement("tbody");
      (items||[]).forEach(item => {
        const tr = document.createElement("tr");
        const price = document.createElement("input"); price.type="number"; price.step="0.01"; price.min="0"; price.value = String(item.price ?? 0); price.className="ad-input-inline";
        const sort = document.createElement("input"); sort.type="number"; sort.step="1"; sort.min="0"; sort.value = String(item.sort_order ?? item.sortOrder ?? 0); sort.className="ad-input-inline";
        const inv = document.createElement("input"); inv.type="number"; inv.step="1"; inv.min="0"; inv.max="1"; inv.value = String(item.inventory ?? 1); inv.className="ad-input-inline";
        const blocked = document.createElement("input"); blocked.type="text"; blocked.placeholder="2026-12-01,2026-12-02"; blocked.value = Array.isArray(item.blocked_dates||item.blockedDates) ? (item.blocked_dates||item.blockedDates).join(",") : ""; blocked.className="ad-input-inline";
        const active = document.createElement("input"); active.type="checkbox"; active.checked = !!item.active;
        const save = document.createElement("button"); save.className="ad-btn ad-btn-quiet"; save.type="button"; save.textContent="Save";
        save.addEventListener("click", async ()=>{
          save.disabled=true;
          const blockedDates = blocked.value.split(",").map(x=>x.trim()).filter(Boolean);
          const rr = await fetch("/api/admin/catalog", { method:"PATCH", headers:{"content-type":"application/json"}, body: JSON.stringify({ slug:item.slug, kind, price:Number(price.value), sortOrder:Number(sort.value), inventory:Number(inv.value), blockedDates, active:active.checked }) });
          save.disabled=false;
          if(!rr.ok){ const e=await rr.json().catch(()=>({})); alert(e.error||"Save failed"); } else { save.textContent="Saved"; setTimeout(()=>save.textContent="Save",1200); }
        });
        [item.slug, price, sort, inv, blocked, active, save].forEach(c=>{ const td=document.createElement("td"); if(c instanceof Node) td.appendChild(c); else td.textContent=String(c); tr.appendChild(td); });
        tb.appendChild(tr);
      });
      t.appendChild(tb); host.appendChild(t);
    };
    render(p.rooms, "room", roomsEl);
    render(p.trips, "trip", tripsEl);
  }
  document.getElementById("ad-catalog-refresh")?.addEventListener("click", loadCatalog);
  const importBtn = document.getElementById("ad-catalog-import");
  const importFile = document.getElementById("ad-catalog-import-file");
  importBtn?.addEventListener("click", () => importFile?.click());
  importFile?.addEventListener("change", async () => {
    const file = importFile.files?.[0]; if (!file) return;
    try {
      const body = JSON.parse(await file.text());
      const r = await fetch("/api/admin/catalog/import", { method:"POST", headers:{"content-type":"application/json"}, body: JSON.stringify(body) });
      const p = await r.json().catch(()=>({}));
      alert(r.ok ? `Imported ${p.imported||0}` : (p.error||"Import failed"));
      if (r.ok) await loadCatalog();
    } catch { alert("Invalid JSON"); }
    importFile.value = "";
  });

  async function loadTeam() {
    if (!teamList) return;
    teamList.textContent = "Loading...";
    const r = await fetch("/api/admin/team", { cache: "no-store" });
    const p = await r.json().catch(()=>({}));
    if (!r.ok) { teamList.textContent = p.error || "Failed to load team."; return; }
    const t = el("table", "ad-table");
    t.innerHTML = "<thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Active</th><th>Telegram</th><th>Action</th></tr></thead>";
    const tb = document.createElement("tbody");
    (p.members||[]).forEach(m => {
      const tr = document.createElement("tr");
      const roleSel = document.createElement("select");
      ["viewer","operator","admin","owner"].forEach(role => { const o=document.createElement("option"); o.value=role; o.textContent=role; if(m.role===role) o.selected=true; roleSel.appendChild(o); });
      const active = document.createElement("input"); active.type="checkbox"; active.checked=!!m.is_active;
      const save = document.createElement("button"); save.className="ad-btn ad-btn-quiet"; save.type="button"; save.textContent="Save";
      save.addEventListener("click", async ()=>{ save.disabled=true; const rr = await fetch(`/api/admin/team/${encodeURIComponent(m.user_id)}`, { method:"PATCH", headers:{"content-type":"application/json"}, body: JSON.stringify({ role: roleSel.value, isActive: active.checked }) }); save.disabled=false; if(!rr.ok) alert("Save failed"); else loadTeam(); });
      [m.full_name||"—", m.email||"—", roleSel, active, m.telegram_chat_id?"linked":"not linked", save].forEach(c=>{ const td=document.createElement("td"); if(c instanceof Node) td.appendChild(c); else td.textContent=String(c); tr.appendChild(td); });
      tb.appendChild(tr);
    });
    t.appendChild(tb); teamList.textContent=""; teamList.appendChild(t);

    inviteList.textContent = "";
    const it = el("table","ad-table"); it.innerHTML="<thead><tr><th>Email</th><th>Role</th><th>Expires</th><th>Status</th><th>Action</th></tr></thead>";
    const itb=document.createElement("tbody");
    (p.invites||[]).forEach(inv => {
      const tr=document.createElement("tr");
      const del=document.createElement("button"); del.className="ad-btn ad-btn-quiet"; del.type="button"; del.textContent="Delete";
      del.addEventListener("click", async ()=>{ await fetch(`/api/admin/invites/${encodeURIComponent(inv.id)}`, { method:"DELETE" }); loadTeam(); });
      const status = inv.accepted_at ? "Accepted" : (new Date(inv.expires_at).getTime()<Date.now()?"Expired":"Pending");
      [inv.email||"—", inv.role, fmtDateTime(inv.expires_at), status, del].forEach(c=>{ const td=document.createElement("td"); if(c instanceof Node) td.appendChild(c); else td.textContent=String(c); tr.appendChild(td); });
      itb.appendChild(tr);
    });
    it.appendChild(itb); inviteList.appendChild(it);
  }
  document.getElementById("ad-team-refresh")?.addEventListener("click", loadTeam);
  inviteForm?.addEventListener("submit", async (e)=>{
    e.preventDefault(); inviteMsg.textContent="Creating..."; inviteResult.hidden=true; inviteResult.textContent="";
    const body = { fullName: inviteForm.fullName.value, email: inviteForm.email.value, phone: inviteForm.phone.value, role: inviteForm.role.value };
    const r = await fetch('/api/admin/team', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(body) });
    const p = await r.json().catch(()=>({}));
    if(!r.ok){ inviteMsg.textContent=p.error||'Failed'; return; }
    inviteMsg.textContent='Invite created.'; inviteResult.hidden=false;
    inviteResult.innerHTML = `<strong>Invite link (send to team member):</strong><br><a href="${p.inviteUrl}" target="_blank" rel="noreferrer">${p.inviteUrl}</a>`;
    const copy = el('button','ad-btn ad-btn-quiet','Copy link'); copy.type='button'; copy.style.marginLeft='8px'; copy.addEventListener('click',()=>navigator.clipboard?.writeText(p.inviteUrl));
    inviteResult.appendChild(copy); inviteForm.reset(); loadTeam();
  });

  filter?.addEventListener("change", render);
  search?.addEventListener("input", render);
  refresh?.addEventListener("click", load);
  logout?.addEventListener("click", async () => { await fetch("/api/admin/logout", { method: "POST" }); window.location.reload(); });
  load();
})();
