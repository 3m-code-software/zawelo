/* Zawelo homepage interactions. Vanilla JS so the static markup stays a pixel-perfect copy. */
(() => {
  const root = document.documentElement;

  /* Loader + scroll reveal */
  const finishLoader = () => {
    window.setTimeout(() => {
      root.classList.add("ld-done");
      const loader = document.getElementById("loader");
      if (loader) {
        loader.style.opacity = "0";
        loader.style.transition = "opacity .35s ease";
        window.setTimeout(() => loader.remove(), 380);
      }
    }, 420);
  };
  if (document.readyState === "complete") finishLoader();
  else window.addEventListener("load", finishLoader, { once: true });
  window.setTimeout(finishLoader, 1600);

  const revealables = [...document.querySelectorAll(".rv")];
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 }
    );
    revealables.forEach((el) => io.observe(el));
  } else {
    revealables.forEach((el) => el.classList.add("in"));
  }

  /* Mobile drawer */
  const burger = document.querySelector(".burger");
  const drawer = document.getElementById("drawer");
  const setMenu = (open) => {
    root.classList.toggle("menu-open", open);
    burger?.setAttribute("aria-expanded", String(open));
    burger?.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
    if (drawer) drawer.inert = !open;
  };
  if (drawer) drawer.inert = true;
  burger?.addEventListener("click", () => setMenu(!root.classList.contains("menu-open")));
  drawer?.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMenu(false);
  });

  /* Hero carousel */
  const hero = document.querySelector(".hs");
  if (hero) {
    const slides = [...hero.querySelectorAll(".hs-slide")];
    const dots = [...hero.querySelectorAll(".hs-dot")];
    const count = hero.querySelector(".hs-count b");
    const playBtn = hero.querySelector(".hs-play");
    let index = 0;
    let timer = null;
    const ms = parseInt(getComputedStyle(hero).getPropertyValue("--hs-ms"), 10) || 8000;

    const show = (next) => {
      index = (next + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        const on = i === index;
        slide.classList.toggle("is-on", on);
        slide.setAttribute("aria-hidden", String(!on));
        const video = slide.querySelector("video");
        if (video) {
          if (on) video.play().catch(() => {});
          else video.pause();
        }
      });
      dots.forEach((dot, i) => {
        dot.classList.toggle("is-on", i === index);
        dot.classList.toggle("is-run", i === index);
        dot.setAttribute("aria-selected", String(i === index));
      });
      if (count) count.textContent = String(index + 1).padStart(2, "0");
    };
    const start = () => {
      stop();
      timer = window.setInterval(() => show(index + 1), ms);
    };
    const stop = () => {
      if (timer) window.clearInterval(timer);
      timer = null;
      dots.forEach((d) => d.classList.remove("is-run"));
    };

    dots.forEach((dot, i) => dot.addEventListener("click", () => { show(i); start(); }));
    const arrows = hero.querySelectorAll(".hs-arrows .hs-btn");
    arrows.forEach((btn) => {
      if (btn.classList.contains("hs-play")) return;
      const label = btn.getAttribute("aria-label") || "";
      btn.addEventListener("click", () => {
        show(index + (label.includes("التالي") ? 1 : -1));
        start();
      });
    });
    playBtn?.addEventListener("click", () => {
      if (timer) {
        stop();
        playBtn.setAttribute("aria-label", "تشغيل العرض");
        playBtn.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>';
      } else {
        start();
        playBtn.setAttribute("aria-label", "إيقاف العرض");
        playBtn.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
      }
    });
    start();
  }

  /* Nights stepper */
  document.querySelectorAll(".fld-nights .stepper").forEach((stepper) => {
    const form = stepper.closest("form");
    const status = stepper.querySelector('[role="status"]') || stepper.querySelector("span");
    const checkIn = form?.querySelector('input[name="checkIn"]');
    const checkOut = form?.querySelector('input[name="checkOut"]');
    const apply = (delta) => {
      const current = parseInt(status?.textContent || "2", 10) || 2;
      const nights = Math.min(30, Math.max(1, current + delta));
      if (status) status.textContent = String(nights);
      if (checkIn?.value && checkOut) {
        const start = new Date(checkIn.value + "T00:00:00Z");
        start.setUTCDate(start.getUTCDate() + nights);
        checkOut.value = start.toISOString().slice(0, 10);
      }
    };
    stepper.querySelectorAll("button").forEach((btn) => {
      const label = btn.getAttribute("aria-label") || "";
      btn.addEventListener("click", () => apply(label.includes("زيادة") ? 1 : -1));
    });
    if (checkIn && checkOut) {
      checkIn.addEventListener("change", () => {
        const nights = parseInt(status?.textContent || "2", 10) || 2;
        const start = new Date(checkIn.value + "T00:00:00Z");
        if (Number.isNaN(start.getTime())) return;
        start.setUTCDate(start.getUTCDate() + nights);
        checkOut.value = start.toISOString().slice(0, 10);
      });
    }
  });

  /* Trip category chips */
  const chips = [...document.querySelectorAll(".chips .chip")];
  const cards = [...document.querySelectorAll(".trip-grid .tcard")];
  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const label = (chip.firstChild?.textContent || "").trim();
      const all = label === "الكل";
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      cards.forEach((card) => {
        card.hidden = !all && !card.textContent.includes(label);
      });
    });
  });

  /* Cairo clock */
  const clocks = [...document.querySelectorAll(".clock")];
  if (clocks.length) {
    const fmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
      timeZone: "Africa/Cairo", weekday: "long", hour: "2-digit", minute: "2-digit", hour12: true,
    });
    const tick = () => clocks.forEach((el) => { el.textContent = fmt.format(new Date()); });
    tick();
    window.setInterval(tick, 30000);
  }

  /* Support panel */
  const fab = document.querySelector(".sup-fab");
  if (fab && !document.querySelector(".sup-panel")) {
    const panel = document.createElement("div");
    panel.className = "sup-panel";
    panel.hidden = true;
    panel.innerHTML =
      '<button type="button" class="sup-x" aria-label="إغلاق">×</button>' +
      '<div class="sup-body"><strong>المساعدة والتواصل</strong>' +
      '<p>نرد عادةً خلال ساعة على واتساب.</p>' +
      '<a class="btn btn-teal" href="https://wa.me/201141276822" target="_blank" rel="noopener noreferrer">واتساب</a>' +
      '<a href="tel:+201141276822">+20 114 127 6822</a></div>';
    document.body.appendChild(panel);
    const panelClose = panel.querySelector(".sup-x");
    Object.assign(panelClose.style, { position: "absolute", insetInlineEnd: "10px", top: "8px", border: "0", background: "transparent", fontSize: "26px", cursor: "pointer", color: "var(--indigo)" });
    const toggle = (open) => {
      panel.hidden = !open;
      root.classList.toggle("sup-open", open);
      fab.setAttribute("aria-expanded", String(open));
    };
    fab.addEventListener("click", () => toggle(panel.hidden));
    panelClose.addEventListener("click", () => toggle(false));
  }

  /* Promo bubble: reveal after a short delay, hide on click, jump to offers */
  const bubble = document.querySelector(".promo-bubble");
  if (bubble) {
    window.setTimeout(() => bubble.classList.add("is-on"), 2600);
    bubble.querySelector(".promo-bubble-btn")?.addEventListener("click", () => {
      document.querySelector(".promo-bubble-x")?.click();
      document.getElementById("offers")?.scrollIntoView({ behavior: "smooth" });
      const fallback = [...document.querySelectorAll("h2")].find((h) => h.textContent.includes("أقم أكثر"));
      fallback?.scrollIntoView({ behavior: "smooth" });
    });
    bubble.querySelector(".promo-bubble-x")?.addEventListener("click", () => bubble.classList.remove("is-on"));
  }

  /* Gallery lightbox */
  document.querySelectorAll('a[href$=".jpg"], a[href$=".webp"]').forEach((link) => {
    const href = link.getAttribute("href");
    if (!href || !href.startsWith("/uploads/")) return;
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const overlay = document.createElement("div");
      Object.assign(overlay.style, {
        position: "fixed", inset: "0", zIndex: "9999", background: "rgba(10,8,30,.9)",
        display: "grid", placeItems: "center", padding: "24px", cursor: "zoom-out",
      });
      const img = document.createElement("img");
      img.src = href + (href.includes("?") ? "&" : "?") + "w=1600";
      Object.assign(img.style, { maxWidth: "100%", maxHeight: "100%", borderRadius: "14px" });
      overlay.appendChild(img);
      overlay.addEventListener("click", () => overlay.remove());
      document.body.appendChild(overlay);
    });
  });

  /* Newsletter demo submit */
  document.querySelectorAll('form').forEach((form) => {
    if (!form.querySelector('input[type="email"]')) return;
    if (form.classList.contains("bookbar")) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = form.querySelector('input[type="email"]');
      if (!input?.value) return;
      const msg = document.createElement("span");
      msg.textContent = " تم تسجيل اهتمامك — شكراً لك!";
      msg.style.color = "var(--ok)";
      form.appendChild(msg);
      input.value = "";
    });
  });
})();
