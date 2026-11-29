/* Zawelo homepage interactions. Vanilla JS so the static markup stays a pixel-perfect copy. */
(() => {
  const root = document.documentElement;
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;",
  })[c]);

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

  /* Scroll reveal — same observer options and fallback as the reference. */
  const reveal = (el) => el.classList.add("in");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let io = null;
  if (!reduced && "IntersectionObserver" in window) {
    io = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) {
          reveal(entry.target);
          io.unobserve(entry.target);
        }
      }),
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 }
    );
  }
  const observeReveals = () => {
    document.querySelectorAll(".rv:not(.in)").forEach((el) => {
      if (io) io.observe(el); else reveal(el);
    });
  };
  observeReveals();
  if (io && "MutationObserver" in window) {
    let pending = null;
    new MutationObserver(() => {
      window.clearTimeout(pending);
      pending = window.setTimeout(observeReveals, 60);
    }).observe(document.body, { childList: true, subtree: true });
  }
  window.setTimeout(() => {
    document.querySelectorAll(".rv:not(.in)").forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight) reveal(el);
    });
  }, 1800);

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
    /* Button order is decrease then increase in every locale, so this works
       for all 8 languages without relying on translated aria-labels. */
    stepper.querySelectorAll("button").forEach((btn, index) => {
      btn.addEventListener("click", () => apply(index === 0 ? -1 : 1));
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

  /* Cairo clock — the reference formats it with the active page locale. */
  const clocks = [...document.querySelectorAll(".clock")];
  if (clocks.length) {
    const lang = root.lang || "ar";
    const fmt = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : lang, {
      timeZone: "Africa/Cairo", weekday: "short", hour: "2-digit", minute: "2-digit",
      hour12: lang === "ar" || lang === "en",
    });
    const tick = () => clocks.forEach((el) => { el.textContent = fmt.format(new Date()); });
    tick();
    window.setInterval(tick, 30000);
  }

  /* Booking summary — the reference fills the date line after hydration. */
  const summary = document.querySelector(".bf-sum-list li:first-child span");
  const dateInputs = [...document.querySelectorAll('input[type="date"]')];
  const dynamic = window.ZAWELO_DYNAMIC || {};
  if (summary && dateInputs.length >= 2 && dynamic.nights) {
    const lang = root.lang || "ar";
    const tag = lang === "ar" ? "ar-EG-u-nu-latn" : lang;
    const shortDate = new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", timeZone: "UTC" });
    const longDate = new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
    const labels = dynamic.nights[lang] || dynamic.nights.en;
    const updateSummary = () => {
      if (!dateInputs[0].value || !dateInputs[1].value) return;
      const from = new Date(dateInputs[0].value + "T00:00:00Z");
      const to = new Date(dateInputs[1].value + "T00:00:00Z");
      const nights = Math.max(0, Math.round((to - from) / 86400000));
      const label = labels[String(nights)] || `${nights} ${labels.word}`;
      summary.innerHTML = shortDate.format(from) + " → " + longDate.format(to) + "<small>" + label + "</small>";
    };
    updateSummary();
    dateInputs.forEach((input) => input.addEventListener("change", updateSummary));
  }

  /* Room booking card — the reference adds the price breakdown once a valid
     date range is present. */
  const card = [...document.querySelectorAll(".book-card")]
    .find((el) => el.querySelector('input[type="date"]'));
  const bookBtn = card?.querySelector(".btn");
  const nightPrice = card?.querySelector(".price b");
  if (card && bookBtn && nightPrice && dateInputs.length >= 2 && dynamic.booking) {
    const lang = root.lang || "ar";
    const labels = dynamic.nights?.[lang] || dynamic.nights?.en || {};
    const booking = dynamic.booking[lang] || dynamic.booking.en;
    const money = (value) => {
      const amount = String(value);
      switch (booking.money) {
        case "ar": return "\u2066$" + amount + "\u2069";
        case "fr": return amount + "\u00a0$US";
        case "de": case "ru": return amount + "\u00a0$";
        case "es": return amount + "\u00a0US$";
        case "it": return amount + "\u00a0USD";
        case "zh": return "US$" + amount;
        default: return "$" + amount;
      }
    };
    const baseBookText = bookBtn.textContent.trim();
    const updateCard = () => {
      if (!dateInputs[0].value || !dateInputs[1].value) return;
      const nights = Math.max(0, Math.round(
        (new Date(dateInputs[1].value + "T00:00:00Z") - new Date(dateInputs[0].value + "T00:00:00Z")) / 86400000
      ));
      const label = labels[String(nights)] || `${nights} ${labels.word}`;
      const rate = Number((nightPrice.textContent.match(/\d+/) || [0])[0]);
      const total = money(rate * nights);
      const oldCalc = card.querySelector(".calc");
      if (oldCalc) oldCalc.parentElement.remove();
      bookBtn.insertAdjacentHTML("beforebegin",
        '<div class=""><div class="calc" aria-live="polite"><div>' +
        '<button type="button" class="calc-toggle" aria-expanded="false">' +
        escapeHtml(label + " × " + money(rate)) +
        '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"></path></svg>' +
        '</button><span>' + escapeHtml(total) + '</span></div>' +
        '<div class="calc-total"><span>' + escapeHtml(booking.total) + '</span><b>' + escapeHtml(total) + '</b></div>' +
        '</div><p class="pay-note"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"></path><path d="M8.5 12l2.5 2.5 4.5-5"></path></svg> ' +
        escapeHtml(booking.note) + '</p></div>');
      card.querySelector(".calc-toggle")?.addEventListener("click", (event) => {
        const toggle = event.currentTarget;
        toggle.setAttribute("aria-expanded", toggle.getAttribute("aria-expanded") === "true" ? "false" : "true");
      });
      bookBtn.textContent = baseBookText + " · " + total;
      bookBtn.setAttribute("aria-disabled", "false");
      bookBtn.removeAttribute("tabindex");
    };
    updateCard();
    dateInputs.forEach((input) => input.addEventListener("change", updateCard));
  }

  /* Login dial-code picker — the reference hydrates 245 Intl.DisplayNames options. */
  const ccSelect = document.querySelector(".acc-cc select");
  const ccFace = document.querySelector(".acc-cc-face");
  if (ccSelect && !ccSelect.options.length && dynamic.countries?.length && window.Intl?.DisplayNames) {
    const lang = root.lang || "ar";
    const display = new Intl.DisplayNames([lang], { type: "region" });
    const flag = (code) => String.fromCodePoint(...[...code].map((ch) => 127397 + ch.charCodeAt(0)));
    const options = dynamic.countries.map((item) => ({ ...item, name: display.of(item.c) || item.c }));
    options.sort((a, b) => a.name.localeCompare(b.name, lang));
    const fragment = document.createDocumentFragment();
    options.forEach((item) => {
      const option = document.createElement("option");
      option.value = item.c;
      option.textContent = `${flag(item.c)} ${item.name} +${item.d}`;
      fragment.appendChild(option);
    });
    ccSelect.appendChild(fragment);
    ccSelect.value = "US";
    const syncFace = () => {
      const chosen = options.find((item) => item.c === ccSelect.value);
      if (ccFace && chosen) ccFace.textContent = `${flag(chosen.c)} +${chosen.d}`;
    };
    syncFace();
    ccSelect.addEventListener("change", syncFace);
  }

  /* Room availability calendar — the reference hydrates the skeleton on mount. */
  const calWrap = document.querySelector(".avail .cal");
  if (calWrap && dynamic.calendar) {
    const hint = document.querySelector(".avail-hint");
    const roomForm = document.querySelector(".book-card form");
    const inDate = roomForm?.querySelector('input[type="date"]');
    const outDate = roomForm?.querySelectorAll('input[type="date"]')[1];
    const lang = root.lang || "ar";
    const tag = lang === "ar" ? "ar-EG-u-nu-latn" : lang;
    const labels = dynamic.calendar[lang] || dynamic.calendar.en;
    const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;",
    })[c]);
    const iso = (date) => date.toISOString().slice(0, 10);
    const parse = (value) => new Date(value + "T00:00:00Z");
    const monthStart = (date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
    const addMonths = (date, count) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count, 1));
    const addDays = (date, count) => new Date(date.getTime() + count * 86400000);
    const weekday = new Intl.DateTimeFormat(tag, { weekday: "short", timeZone: "UTC" });
    const weekdayLong = new Intl.DateTimeFormat(tag, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
    const monthTitle = new Intl.DateTimeFormat(tag, { month: "long", year: "numeric", timeZone: "UTC" });
    const weekdays = Array.from({ length: 7 }, (_, i) => weekday.format(new Date(Date.UTC(2024, 0, 1 + i))));
    const min = parse(inDate?.min || iso(new Date()));
    const max = addDays(min, 60);
    let start = inDate?.value || "";
    let end = outDate?.value || "";
    let view = monthStart(start ? parse(start) : min);
    /* Real occupancy comes from confirmed/pending bookings; dates are half-open. */
    let bookedRanges = [];
    const isBooked = (key) => bookedRanges.some(([from, to]) => key >= from && key < to);
    const spansBooked = (from, to) => bookedRanges.some(([a, b]) => a < to && b > from);
    const chevron = (path) => '<svg class="ic flip" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"></path></svg>';

    const render = () => {
      const prevDisabled = view <= monthStart(min);
      const nextDisabled = addMonths(view, 2) > max;
      const months = [0, 1].map((offset) => {
        const first = addMonths(view, offset);
        const title = monthTitle.format(first);
        const cells = Array((first.getUTCDay() + 6) % 7).fill('<span class="cal-empty"></span>');
        for (let day = first; day.getUTCMonth() === first.getUTCMonth(); day = addDays(day, 1)) {
          const key = iso(day);
          const past = day < min || day > max;
          const selected = key === start || key === end;
          const inRange = !!start && !!end && key > start && key < end;
          const classes = ["cal-day"];
          if (past) classes.push("is-past");
          if (selected) classes.push("is-sel");
          if (key === start) classes.push("is-start");
          if (key === end) classes.push("is-end");
          if (inRange) classes.push("is-in");
          const booked = isBooked(key);
          if (booked) classes.push("is-booked");
          if (booked && !past) classes.push("is-off");
          cells.push(
            '<button type="button" class="' + classes.join(" ") + '"' +
            (past || booked ? " disabled" : "") +
            ' aria-pressed="' + (selected ? "true" : "false") + '"' +
            ' aria-label="' + escape(weekdayLong.format(day)) + (booked ? " — " + escape(labels.booked) : "") + '">' +
            day.getUTCDate() + "</button>"
          );
        }
        return '<div class="cal-month"><div class="cal-title">' + escape(title) + "</div>" +
          '<div class="cal-grid" role="grid" aria-label="' + escape(title) + '">' +
          weekdays.map((name) => '<span class="cal-wd" aria-hidden="true">' + escape(name) + "</span>").join("") +
          cells.join("") + "</div></div>";
      });
      calWrap.className = "cal cal-2";
      calWrap.removeAttribute("aria-busy");
      calWrap.innerHTML =
        '<div class="cal-nav">' +
        '<button type="button" class="cal-arrow"' + (prevDisabled ? " disabled" : "") +
        ' aria-label="' + escape(labels.prev) + '">' + chevron("M15 5l-7 7 7 7") + "</button>" +
        '<button type="button" class="cal-arrow"' + (nextDisabled ? " disabled" : "") +
        ' aria-label="' + escape(labels.next) + '">' + chevron("M9 5l7 7-7 7") + "</button>" +
        '</div><div class="cal-months">' + months.join("") + "</div>" +
        '<div class="cal-legend" aria-hidden="true">' +
        '<span><i class="lg-free"></i> ' + escape(labels.free) + "</span>" +
        '<span><i class="lg-booked"></i> ' + escape(labels.booked) + "</span>" +
        '<span><i class="lg-sel"></i> ' + escape(labels.selected) + "</span></div>";

      calWrap.querySelectorAll(".cal-arrow").forEach((button, index) => {
        button.addEventListener("click", () => {
          if (button.disabled) return;
          view = addMonths(view, index === 0 ? -1 : 1);
          render();
        });
      });
      calWrap.querySelectorAll(".cal-day:not([disabled])").forEach((button) => {
        button.addEventListener("click", () => {
          const months = [...calWrap.querySelectorAll(".cal-month")];
          const monthEl = button.closest(".cal-month");
          const first = addMonths(view, months.indexOf(monthEl));
          const dayNumber = [...monthEl.querySelectorAll(".cal-day")].indexOf(button) + 1;
          const key = iso(new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), dayNumber)));
          if (!start || end || key <= start) {
            start = key;
            end = "";
          } else {
            end = key;
            if (spansBooked(start, end)) end = "";
          }
          if (inDate) inDate.value = start;
          if (outDate) outDate.value = end;
          const nights = roomForm?.querySelector(".fld-nights output");
          if (nights && start && end) {
            nights.textContent = String(Math.round((parse(end) - parse(start)) / 86400000));
          }
          render();
        });
      });
      if (hint) hint.textContent = start && !end ? labels.pick : labels.hint;
    };

    render();
    const roomSlug = location.pathname.match(/\/rooms\/([^/]+)/)?.[1] || "";
    if (roomSlug) {
      fetch("/api/availability?room=" + encodeURIComponent(roomSlug))
        .then((response) => (response.ok ? response.json() : { ranges: [], blockedDates: [], inventory: 1 }))
        .then((data) => {
          bookedRanges = Array.isArray(data.ranges) ? data.ranges : [];
          blockedDates = new Set(Array.isArray(data.blockedDates) ? data.blockedDates : []);
          roomInventory = Number.isFinite(Number(data.inventory)) ? Number(data.inventory) : 1;
          render();
        })
        .catch(() => { bookedRanges = []; blockedDates = new Set(); roomInventory = 1; render(); });
    }
    [inDate, outDate].forEach((input) => input?.addEventListener("change", () => {
      start = inDate?.value || "";
      end = outDate?.value || "";
      if (start) view = monthStart(parse(start));
      render();
    }));
  }

  /* Trip date picker — the reference hydrates a one-month calendar in the
     booking card (the room page uses the two-month range calendar above). */
  const tripCal = document.querySelector(".book-card .cal[aria-busy='true']");
  if (tripCal && dynamic.calendar) {
    const lang = root.lang || "ar";
    const tag = lang === "ar" ? "ar-EG-u-nu-latn" : lang;
    const labels = dynamic.calendar[lang] || dynamic.calendar.en;
    const iso = (date) => date.toISOString().slice(0, 10);
    const parse = (value) => new Date(value + "T00:00:00Z");
    const monthStart = (date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
    const addMonths = (date, count) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count, 1));
    const addDays = (date, count) => new Date(date.getTime() + count * 86400000);
    const today = new Date();
    const min = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1));
    const max = addDays(min, 60);
    let view = monthStart(min);
    let picked = "";
    const weekday = new Intl.DateTimeFormat(tag, { weekday: "short", timeZone: "UTC" });
    const weekdayLong = new Intl.DateTimeFormat(tag, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
    const fullDate = new Intl.DateTimeFormat(tag, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    const monthTitle = new Intl.DateTimeFormat(tag, { month: "long", year: "numeric", timeZone: "UTC" });
    const weekdays = Array.from({ length: 7 }, (_, i) => weekday.format(new Date(Date.UTC(2024, 0, 1 + i))));
    const chevron = (path) => '<svg class="ic flip" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"></path></svg>';
    const check = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>';
    const form = tripCal.closest(".bc-form");
    const btn = document.querySelector(".book-card .btn");
    const baseBtnText = btn?.textContent.trim();

    const syncPick = () => {
      form?.querySelector(".bc-picked")?.remove();
      if (picked) {
        tripCal.insertAdjacentHTML(
          "afterend",
          '<p class="bc-picked">' + check + ' ' + escapeHtml(fullDate.format(parse(picked))) + '</p>'
        );
      }
      if (btn) {
        btn.textContent = picked ? (labels.continue || "Continue") : baseBtnText;
        if (picked) {
          btn.dataset.date = picked;
          btn.removeAttribute("disabled");
        } else {
          delete btn.dataset.date;
          btn.setAttribute("disabled", "");
        }
      }
    };

    const render = () => {
      const first = view;
      const title = monthTitle.format(first);
      const cells = Array((first.getUTCDay() + 6) % 7).fill('<span class="cal-empty"></span>');
      for (let day = first; day.getUTCMonth() === first.getUTCMonth(); day = addDays(day, 1)) {
        const key = iso(day);
        const past = day < min || day > max;
        const selected = key === picked;
        const classes = ["cal-day"];
        if (past) classes.push("is-past");
        if (selected) classes.push("is-sel", "is-start");
        cells.push(
          '<button type="button" class="' + classes.join(" ") + '"' + (past ? " disabled" : "") +
          ' aria-pressed="' + (selected ? "true" : "false") + '"' +
          ' aria-label="' + escapeHtml(weekdayLong.format(day)) + '">' + day.getUTCDate() + "</button>"
        );
      }
      tripCal.className = "cal";
      tripCal.removeAttribute("aria-busy");
      tripCal.innerHTML =
        '<div class="cal-nav">' +
        '<button type="button" class="cal-arrow"' + (view <= monthStart(min) ? " disabled" : "") +
        ' aria-label="' + escapeHtml(labels.prev) + '">' + chevron("M15 5l-7 7 7 7") + "</button>" +
        '<button type="button" class="cal-arrow"' + (addMonths(view, 1) > max ? " disabled" : "") +
        ' aria-label="' + escapeHtml(labels.next) + '">' + chevron("M9 5l7 7-7 7") + "</button>" +
        '</div><div class="cal-months"><div class="cal-month"><div class="cal-title">' + escapeHtml(title) + "</div>" +
        '<div class="cal-grid" role="grid" aria-label="' + escapeHtml(title) + '">' +
        weekdays.map((name) => '<span class="cal-wd" aria-hidden="true">' + escapeHtml(name) + "</span>").join("") +
        cells.join("") + "</div></div></div>";

      tripCal.querySelectorAll(".cal-arrow").forEach((button, index) => {
        button.addEventListener("click", () => {
          if (button.disabled) return;
          view = addMonths(view, index === 0 ? -1 : 1);
          render();
        });
      });
      tripCal.querySelectorAll(".cal-day:not([disabled])").forEach((button) => {
        button.addEventListener("click", () => {
          const monthEl = button.closest(".cal-month");
          const dayNumber = [...monthEl.querySelectorAll(".cal-day")].indexOf(button) + 1;
          picked = iso(new Date(Date.UTC(view.getUTCFullYear(), view.getUTCMonth(), dayNumber)));
          render();
          syncPick();
        });
      });
    };

    render();
    syncPick();
  }

  /* Support panel — closed by default, same behaviour as the reference widget */
  const fab = document.querySelector(".sup-fab");
  if (fab && !document.querySelector(".sup-panel")) {
    const contact = window.ZAWELO_CONTACT || {};
    const waNumber = contact.whatsapp || "201066094050";
    const waMessage = contact.whatsappMessage || "مرحباً زاولو! لدي استفسار.";
    const headset = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4" height="6" rx="1.6"/><rect x="17" y="13" width="4" height="6" rx="1.6"/><path d="M19 19c0 1.5-1.5 2.5-4 2.5h-2"/></svg>';
    const closeIcon = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    const chevron = '<svg class="ic flip sup-opt-go" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';

    const panel = document.createElement("div");
    panel.id = "sup-panel";
    panel.className = "sup-panel";
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-label", "المساعدة والتواصل");
    panel.hidden = true;
    /* .sup-panel{display:flex} outranks the UA [hidden] rule, so force it off. */
    panel.style.display = "none";
    panel.innerHTML =
      '<span class="sup-band" aria-hidden="true"></span>' +
      '<div class="sup-menu"><div class="sup-menu-top">' +
      '<button type="button" class="sup-iconbtn sup-menu-x" aria-label="إغلاق">' + closeIcon + '</button>' +
      '<span class="sup-menu-ic" aria-hidden="true">' + headset + '</span>' +
      '<h2>كيف يمكننا مساعدتك؟</h2>' +
      '<p>اختر الطريقة التي تفضّل التواصل بها معنا.</p></div>' +
      '<ul class="sup-opts">' +
      '<li><button type="button" class="sup-opt"><span class="sup-opt-ic is-bot">' +
      '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="16" height="11" rx="3.5"/><path d="M12 8V5"/><circle cx="12" cy="4" r="1.2"/><circle cx="9" cy="13.5" r="1.3" fill="currentColor"/><circle cx="15" cy="13.5" r="1.3" fill="currentColor"/><path d="M2 12.5v3M22 12.5v3"/></svg>' +
      '</span><span class="sup-opt-txt"><b>اسأل المساعد</b><small>إجابات فورية في أي وقت</small></span>' + chevron + '</button></li>' +
      '<li><button type="button" class="sup-opt"><span class="sup-opt-ic is-live">' +
      '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3.5V15H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M19 9h1a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-1v3l-3.5-3H12"/></svg>' +
      '</span><span class="sup-opt-txt"><b>تحدّث مع فريقنا</b><small>شخص حقيقي · يتطلب حساباً مجانياً</small></span>' + chevron + '</button></li>' +
      '<li><a class="sup-opt" href="https://wa.me/' + waNumber + '?text=' + encodeURIComponent(waMessage) + '" target="_blank" rel="noopener noreferrer"><span class="sup-opt-ic is-wa">' +
      '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 8.5c-.3 3.2 3 6.6 6.3 6.4l.9-1.6-2-1-1 .8a4 4 0 0 1-2.4-2.4l.8-1-1-2z"/></svg>' +
      '</span><span class="sup-opt-txt"><b>واتساب</b><small>راسل الاستقبال مباشرة</small></span>' + chevron + '</a></li>' +
      '</ul></div>';
    document.body.appendChild(panel);

    fab.setAttribute("aria-controls", "sup-panel");
    const fabIcon = fab.querySelector(".sup-fab-ic");
    const toggle = (open) => {
      panel.hidden = !open;
      panel.style.display = open ? "" : "none";
      fab.classList.toggle("is-open", open);
      fab.setAttribute("aria-expanded", String(open));
      fab.setAttribute("aria-label", open ? "إغلاق" : "المساعدة والتواصل");
      if (fabIcon) fabIcon.innerHTML = open ? closeIcon : headset;
    };
    fab.addEventListener("click", () => toggle(panel.hidden));
    panel.querySelector(".sup-menu-x")?.addEventListener("click", () => toggle(false));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") toggle(false);
    });
  }

  /* Promo bubble: homepage only, once per session, same as the reference. */
  const bubble = document.querySelector(".promo-bubble");
  if (bubble) {
    const lang = root.lang || "ar";
    const path = location.pathname.replace(/\/+$/, "");
    const excluded = /^\/[a-z]{2}\/(booking|account|my-booking|programs\/)/.test(location.pathname);
    const forced = new URLSearchParams(location.search).get("promo") === "1";
    const flag = (name) => {
      try { return sessionStorage.getItem(name); } catch (e) { return null; }
    };
    const setFlag = (name) => {
      try { sessionStorage.setItem(name, "1"); } catch (e) { /* storage unavailable */ }
    };
    const isHome = path === "/" + lang;
    const hidden = flag("gk-promo-bubble") !== null;
    const canShow = !excluded && !hidden && (forced || (isHome && flag("gk-promo-shown") !== "1"));
    if (canShow) window.setTimeout(() => {
      setFlag("gk-promo-shown");
      bubble.classList.add("is-on");
    }, 2600);
    bubble.querySelector(".promo-bubble-btn")?.addEventListener("click", () => {
      document.querySelector(".promo-bubble-x")?.click();
      document.getElementById("offers")?.scrollIntoView({ behavior: "smooth" });
      const fallback = [...document.querySelectorAll("h2")].find((h) => h.textContent.includes("أقم أكثر"));
      fallback?.scrollIntoView({ behavior: "smooth" });
    });
    bubble.querySelector(".promo-bubble-x")?.addEventListener("click", () => {
      try { sessionStorage.setItem("gk-promo-bubble", "0"); } catch (e) { /* storage unavailable */ }
      bubble.classList.remove("is-on");
    });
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

  /* Newsletter demo submit — only the actual newsletter form, never booking or manage forms. */
  document.querySelectorAll("form.news-form").forEach((form) => {
    const input = form.querySelector('input[type="email"]');
    if (!input) return;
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
