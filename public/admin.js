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
      button.disabled = true;
      try {
        const response = await fetch("/api/admin/login", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ password: form.password.value }),
        });
        if (!response.ok) throw new Error("bad password");
        window.location.reload();
      } catch {
        error.textContent = "Incorrect password. Please try again.";
        button.disabled = false;
      }
    });
    return;
  }

  const list = document.getElementById("ad-list");
  const count = document.getElementById("ad-count");
  const filter = document.getElementById("ad-filter");
  const logout = document.getElementById("ad-logout");

  const dateText = (booking) => {
    if (booking.kind === "trip") return booking.tripDate || "—";
    return `${booking.checkIn || "—"} → ${booking.checkOut || "—"} · ${booking.nights} nights`;
  };

  const row = (booking) => {
    const wrap = el("article", "ad-row");
    const top = el("div", "ad-row-top");
    const heading = el("div");
    heading.appendChild(el("span", "ad-ref", booking.reference));
    heading.appendChild(el("span", "ad-badge " + booking.status, booking.status));
    top.appendChild(heading);
    top.appendChild(el("time", "ad-meta", new Date(booking.createdAt).toLocaleString()));
    wrap.appendChild(top);

    const meta = el("div", "ad-meta");
    meta.appendChild(el("span", "", `${booking.guestName} · ${booking.guestEmail}`));
    meta.appendChild(el("span", "", `+${booking.countryCode || ""} ${booking.guestPhone}`));
    meta.appendChild(el("span", "", booking.slug.replace(/^rooms\//, "Room ").replace(/^trips\//, "Trip ")));
    meta.appendChild(el("span", "", `${booking.adults} adults · ${booking.children} children`));
    meta.appendChild(el("span", "", dateText(booking)));
    meta.appendChild(el("span", "", `${booking.total} ${booking.currency}`));
    wrap.appendChild(meta);

    if (booking.trips?.length) {
      const trips = el("p", "ad-detail");
      trips.appendChild(el("b", "", "Added trips: "));
      trips.appendChild(document.createTextNode(
        booking.trips.map((trip) => `${trip.slug.replace("trips/", "")} (${trip.date || "-"}, ${trip.persons}×)`).join(", ")
      ));
      wrap.appendChild(trips);
    }
    if (booking.requests) {
      const requests = el("p", "ad-detail");
      requests.appendChild(el("b", "", "Guest requests: "));
      requests.appendChild(document.createTextNode(booking.requests));
      wrap.appendChild(requests);
    }

    const actions = el("div", "ad-actions");
    const select = el("select");
    select.setAttribute("aria-label", `Status for ${booking.reference}`);
    ["pending", "confirmed", "cancelled", "rejected"].forEach((status) => {
      const option = el("option", "", status);
      option.value = status;
      if (status === booking.status) option.selected = true;
      select.appendChild(option);
    });
    const note = el("input");
    note.type = "text";
    note.maxLength = 1000;
    note.placeholder = "Internal note (optional)";
    note.value = booking.adminNote || "";
    note.setAttribute("aria-label", `Note for ${booking.reference}`);
    const save = el("button", "ad-btn", "Save");
    save.type = "button";
    const saved = el("span", "ad-saved");
    save.addEventListener("click", async () => {
      saved.textContent = "";
      save.disabled = true;
      try {
        const response = await fetch(`/api/admin/bookings/${encodeURIComponent(booking.reference)}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ status: select.value, note: note.value }),
        });
        if (!response.ok) throw new Error("save failed");
        saved.textContent = "Saved";
        const statusBadge = wrap.querySelector(".ad-badge");
        statusBadge.textContent = select.value;
        statusBadge.className = "ad-badge " + select.value;
      } catch {
        saved.textContent = "Could not save";
      } finally {
        save.disabled = false;
      }
    });
    actions.append(select, note, save, saved);
    wrap.appendChild(actions);
    return wrap;
  };

  async function load() {
    list.setAttribute("aria-busy", "true");
    list.textContent = "Loading…";
    try {
      const response = await fetch("/api/admin/bookings?status=" + encodeURIComponent(filter.value), {
        cache: "no-store",
      });
      if (response.status === 401) {
        window.location.reload();
        return;
      }
      if (!response.ok) throw new Error("load failed");
      const { bookings } = await response.json();
      list.textContent = "";
      count.textContent = `${bookings.length} booking${bookings.length === 1 ? "" : "s"}`;
      if (!bookings.length) {
        list.appendChild(el("p", "ad-empty", "No bookings in this view yet."));
        return;
      }
      bookings.forEach((booking) => list.appendChild(row(booking)));
    } catch {
      list.textContent = "Could not load bookings. Please refresh.";
    } finally {
      list.removeAttribute("aria-busy");
    }
  }

  filter?.addEventListener("change", load);
  logout?.addEventListener("click", async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.reload();
  });
  load();
})();
