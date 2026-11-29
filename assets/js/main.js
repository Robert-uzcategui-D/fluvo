/* ==========================================================================
   FLUVO v5 — Interactividad, Parallax Unificado, Pinned 3 Toques y Formulario
   ========================================================================== */

(() => {
  const WA_BASE = "https://wa.me/584242220172";
  const MAIL_ADDR = "robertmoya217@gmail.com";
  const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");

  const STR = {
    es: {
      openMenu: "Abrir menú",
      closeMenu: "Cerrar menú",
      errName: "Por favor escribe tu nombre para preparar tu mensaje de WhatsApp.",
      okStatus: "Abriendo WhatsApp con tu solicitud lista…",
      waIntro: "Hola FLUVO Studio, quiero cotizar una página web.",
      waName: "Nombre",
      waCompany: "Empresa o rubro",
      waType: "Tipo de web",
      waBudget: "Presupuesto estimado",
      waDetails: "Detalles",
      waDefCompany: "No especificada",
      waDefMsg: "Quiero más información sobre tiempos y próximos pasos.",
      mailSubject: "Cotización FLUVO",
    },
    en: {
      openMenu: "Open menu",
      closeMenu: "Close menu",
      errName: "Please enter your name so we can prepare your WhatsApp message.",
      okStatus: "Opening WhatsApp with your request ready…",
      waIntro: "Hello FLUVO Studio, I would like a quote for a website.",
      waName: "Name",
      waCompany: "Company or industry",
      waType: "Website type",
      waBudget: "Estimated budget",
      waDetails: "Details",
      waDefCompany: "Not specified",
      waDefMsg: "I would like more details on timeline and next steps.",
      mailSubject: "FLUVO Quote",
    },
    pt: {
      openMenu: "Abrir menu",
      closeMenu: "Fechar menu",
      errName: "Por favor, informe seu nome para prepararmos sua mensagem no WhatsApp.",
      okStatus: "Abrindo o WhatsApp com sua solicitação pronta…",
      waIntro: "Olá FLUVO Studio, quero fazer um orçamento de site.",
      waName: "Nome",
      waCompany: "Empresa ou ramo",
      waType: "Tipo de site",
      waBudget: "Orçamento estimado",
      waDetails: "Detalhes",
      waDefCompany: "Não especificada",
      waDefMsg: "Quero mais informações sobre prazos e próximos passos.",
      mailSubject: "Orçamento FLUVO",
    },
    fr: {
      openMenu: "Ouvrir le menu",
      closeMenu: "Fermer le menu",
      errName: "Veuillez indiquer votre nom pour préparer votre message WhatsApp.",
      okStatus: "Ouverture de WhatsApp avec votre demande prête…",
      waIntro: "Bonjour FLUVO Studio, je souhaite un devis pour un site web.",
      waName: "Nom",
      waCompany: "Entreprise ou secteur",
      waType: "Type de site",
      waBudget: "Budget estimé",
      waDetails: "Détails",
      waDefCompany: "Non précisée",
      waDefMsg: "Je souhaite plus d'informations sur les délais et prochaines étapes.",
      mailSubject: "Devis FLUVO",
    },
    de: {
      openMenu: "Menü öffnen",
      closeMenu: "Menü schließen",
      errName: "Bitte geben Sie Ihren Namen ein, damit wir Ihre WhatsApp-Nachricht vorbereiten können.",
      okStatus: "WhatsApp wird mit Ihrer fertigen Anfrage geöffnet…",
      waIntro: "Hallo FLUVO Studio, ich möchte ein Angebot für eine Website anfordern.",
      waName: "Name",
      waCompany: "Unternehmen oder Branche",
      waType: "Website-Typ",
      waBudget: "Geschätztes Budget",
      waDetails: "Details",
      waDefCompany: "Nicht angegeben",
      waDefMsg: "Ich wünsche weitere Infos zu Zeitplan und den nächsten Schritten.",
      mailSubject: "FLUVO Angebot",
    },
  };

  const rawLang = (document.documentElement.lang || "es").slice(0, 2);
  const L = STR[rawLang] || STR.es;

  const nav = document.getElementById("nav");
  const hero = document.getElementById("top");
  const heroCopy = document.querySelector(".hero__copy");
  const burger = document.getElementById("burger");
  const mobileMenu = document.getElementById("mobileMenu");
  const mobileBar = document.getElementById("mobileBar");
  const cotizarEl = document.getElementById("cotizar");
  const contactoEl = document.getElementById("contacto");

  /* ---- 1. Mobile Menu ---- */
  function setMenuOpen(open) {
    if (!burger || !mobileMenu) return;
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? L.closeMenu : L.openMenu);
    if (open) {
      mobileMenu.hidden = false;
      requestAnimationFrame(() => mobileMenu.classList.add("is-open"));
    } else {
      mobileMenu.classList.remove("is-open");
      setTimeout(() => {
        if (!mobileMenu.classList.contains("is-open")) mobileMenu.hidden = true;
      }, 300);
    }
  }

  if (burger && mobileMenu) {
    burger.addEventListener("click", () => {
      const expanded = burger.getAttribute("aria-expanded") === "true";
      setMenuOpen(!expanded);
    });

    mobileMenu.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => setMenuOpen(false));
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && burger.getAttribute("aria-expanded") === "true") {
        setMenuOpen(false);
        burger.focus();
      }
    });
  }

  /* ---- 2. Reveals (IntersectionObserver) ---- */
  const revealEls = Array.from(document.querySelectorAll("[data-reveal]"));
  if ("IntersectionObserver" in window && !reduceMQ.matches) {
    const revIO = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const delay = Number(el.dataset.delay || 0);
        if (delay) el.style.setProperty("--reveal-delay", `${delay * 90}ms`);
        el.classList.add("is-in");
        obs.unobserve(el);
      });
    }, { threshold: 0.04, rootMargin: "0px 0px 120px 0px" });
    revealEls.forEach((el) => revIO.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  /* ---- 3. Metrics Count-Up ---- */
  const countEls = Array.from(document.querySelectorAll("[data-count]"));
  function renderCountFinal(el) {
    const target = Number(el.dataset.count || 0);
    const decimals = Number(el.dataset.decimals || 0);
    const prefix = el.dataset.prefix || "";
    const suffix = el.dataset.suffix || "";
    el.textContent = `${prefix}${target.toFixed(decimals)}${suffix}`;
  }

  if (countEls.length) {
    if ("IntersectionObserver" in window && !reduceMQ.matches) {
      const cntIO = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          obs.unobserve(el);
          const target = Number(el.dataset.count || 0);
          const decimals = Number(el.dataset.decimals || 0);
          const prefix = el.dataset.prefix || "";
          const suffix = el.dataset.suffix || "";
          const start = performance.now();
          const dur = 850;

          const step = (now) => {
            const p = Math.min(1, (now - start) / dur);
            const eased = 1 - Math.pow(1 - p, 3);
            const val = target * eased;
            el.textContent = `${prefix}${val.toFixed(decimals)}${suffix}`;
            if (p < 1) requestAnimationFrame(step);
            else el.textContent = `${prefix}${target.toFixed(decimals)}${suffix}`;
          };
          requestAnimationFrame(step);
        });
      }, { threshold: 0.4 });
      countEls.forEach((el) => cntIO.observe(el));
    } else {
      countEls.forEach(renderCountFinal);
    }
  }

  /* ---- 4. Pinned "3 Toques" State & Click Support ---- */
  const pinnedSec = document.getElementById("como");
  const stepBtns = Array.from(document.querySelectorAll(".step-card[data-step]"));
  const demoPanels = Array.from(document.querySelectorAll(".demo-panel[data-panel]"));
  const pinnedFill = document.getElementById("pinnedFill");
  let activeStep = 0;

  function setPinnedStep(idx) {
    const clamped = Math.max(0, Math.min(2, idx));
    if (clamped === activeStep && stepBtns[clamped]?.classList.contains("is-active")) return;
    activeStep = clamped;
    stepBtns.forEach((btn, i) => {
      const on = i === clamped;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", String(on));
    });
    demoPanels.forEach((panel, i) => {
      panel.classList.toggle("is-active", i === clamped);
    });
    if (pinnedFill) {
      pinnedFill.style.transform = `scaleX(${((clamped + 1) / 3).toFixed(3)})`;
    }
  }

  stepBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      setPinnedStep(Number(btn.dataset.step || 0));
    });
  });

  /* ---- 5. Cases Horizontal Nav Controls ---- */
  const casesPin = document.getElementById("casesPin");
  const casesTrack = document.getElementById("casesTrack");
  const casePrev = document.getElementById("casePrev");
  const caseNext = document.getElementById("caseNext");

  function scrollCasesBy(dir) {
    if (!casesTrack) return;
    if (window.innerWidth >= 1024 && casesPin) {
      const span = Math.max(1, casesPin.offsetHeight - window.innerHeight);
      window.scrollBy({ top: dir * (span * 0.28), behavior: reduceMQ.matches ? "auto" : "smooth" });
    } else {
      const cardW = (casesTrack.firstElementChild?.getBoundingClientRect().width || 320) + 24;
      casesTrack.scrollBy({ left: dir * cardW, behavior: reduceMQ.matches ? "auto" : "smooth" });
    }
  }

  if (casePrev) casePrev.addEventListener("click", () => scrollCasesBy(-1));
  if (caseNext) caseNext.addEventListener("click", () => scrollCasesBy(1));

  /* ---- 6. Process Line & Unified Scroll + Parallax rAF Loop ---- */
  const parallaxEls = Array.from(document.querySelectorAll("[data-parallax]"));
  const visibleParallax = new Set();
  const processRail = document.getElementById("processRail");
  const processFill = document.getElementById("processFill");
  const tiltChips = Array.from(document.querySelectorAll("[data-tilt]"));

  let mouseNormX = 0;
  let mouseNormY = 0;
  let smoothMouseX = 0;
  let smoothMouseY = 0;
  let loopNeeded = false;

  if ("IntersectionObserver" in window) {
    const pIO = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) visibleParallax.add(e.target);
        else visibleParallax.delete(e.target);
      });
      requestLoop();
    }, { rootMargin: "120px 0px" });
    parallaxEls.forEach((el) => pIO.observe(el));
  } else {
    parallaxEls.forEach((el) => visibleParallax.add(el));
  }

  function isInScreen(el, vh) {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.top < vh * 0.85 && r.bottom > vh * 0.15;
  }

  function updateFrame() {
    loopNeeded = false;
    const vh = window.innerHeight || 900;
    const vw = window.innerWidth || 1280;
    const sy = window.scrollY;
    const reduced = reduceMQ.matches;

    if (nav) nav.classList.toggle("is-scrolled", sy > 40);

    // Mobile sticky bar: show after hero, hide only while #cotizar or #contacto is visible
    if (mobileBar && hero) {
      const heroBottom = hero.offsetTop + hero.offsetHeight;
      const pastHero = sy > heroBottom - 140;
      const hideOnCotizar = isInScreen(cotizarEl, vh);
      const hideOnContacto = isInScreen(contactoEl, vh);
      mobileBar.classList.toggle("is-visible", pastHero && !hideOnCotizar && !hideOnContacto);
    }

    if (reduced) {
      parallaxEls.forEach((el) => { el.style.transform = ""; });
      if (heroCopy) {
        heroCopy.style.transform = "";
        heroCopy.style.opacity = "";
      }
      if (casesTrack) casesTrack.style.transform = "";
      if (processFill) processFill.style.transform = "scaleY(1)";
      return;
    }

    const mouseDiff = Math.abs(mouseNormX - smoothMouseX) + Math.abs(mouseNormY - smoothMouseY);
    if (mouseDiff > 0.002 && vw >= 960) {
      smoothMouseX += (mouseNormX - smoothMouseX) * 0.12;
      smoothMouseY += (mouseNormY - smoothMouseY) * 0.12;
      loopNeeded = true;
    }

    const vpCenter = vh * 0.5;
    visibleParallax.forEach((el) => {
      if (vw < 960 && el.classList.contains("chip-float")) {
        el.style.transform = "";
        return;
      }
      const speed = Number(el.dataset.parallax || 0);
      const rect = el.getBoundingClientRect();
      const elCenter = rect.top + rect.height * 0.5;
      const offsetY = (elCenter - vpCenter) * speed * -0.35;

      let tiltX = 0;
      let tiltY = 0;
      if (vw >= 960 && el.hasAttribute("data-tilt")) {
        const factor = Number(el.dataset.tilt || 1);
        tiltX = smoothMouseX * 8 * factor;
        tiltY = smoothMouseY * 8 * factor;
      }
      el.style.transform = `translate3d(${tiltX.toFixed(1)}px, ${(offsetY + tiltY).toFixed(1)}px, 0)`;
    });

    if (heroCopy) {
      const limit = Math.max(1, vh * 0.6);
      const p = Math.max(0, Math.min(1, sy / limit));
      const sc = 1 - p * 0.04;
      const op = 1 - p * 0.6;
      heroCopy.style.transform = `scale(${sc.toFixed(4)})`;
      heroCopy.style.opacity = op.toFixed(3);
    }

    if (pinnedSec && vw >= 768) {
      const rect = pinnedSec.getBoundingClientRect();
      const span = Math.max(1, pinnedSec.offsetHeight - vh);
      const prog = Math.max(0, Math.min(1, -rect.top / span));
      const stepIdx = prog < 0.34 ? 0 : prog < 0.68 ? 1 : 2;
      setPinnedStep(stepIdx);
    }

    if (processRail && processFill) {
      const rect = processRail.getBoundingClientRect();
      const prog = Math.max(0.12, Math.min(1, (vh * 0.72 - rect.top) / Math.max(1, rect.height)));
      processFill.style.transform = `scaleY(${prog.toFixed(3)})`;
    }

    if (casesPin && casesTrack) {
      if (vw >= 1024) {
        const rect = casesPin.getBoundingClientRect();
        const span = Math.max(1, casesPin.offsetHeight - vh);
        const prog = Math.max(0, Math.min(1, -rect.top / span));
        const maxShift = Math.max(0, casesTrack.scrollWidth - casesTrack.parentElement.clientWidth);
        casesTrack.style.transform = `translate3d(${(-prog * maxShift).toFixed(1)}px, 0, 0)`;
      } else {
        casesTrack.style.transform = "";
      }
    }

    if (loopNeeded) requestAnimationFrame(updateFrame);
  }

  let rafPending = false;
  function requestLoop() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      updateFrame();
    });
  }

  window.addEventListener("scroll", requestLoop, { passive: true });
  window.addEventListener("resize", requestLoop, { passive: true });

  window.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" || reduceMQ.matches || window.innerWidth < 960 || !tiltChips.length) return;
    mouseNormX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    mouseNormY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    requestLoop();
  }, { passive: true });

  if (reduceMQ.addEventListener) {
    reduceMQ.addEventListener("change", requestLoop);
  }

  requestLoop();

  /* ---- 7. Quote Form, Chips, Service Select & WhatsApp / Mailto ---- */
  const quoteForm = document.getElementById("quoteForm");
  const qName = document.getElementById("qName");
  const qCompany = document.getElementById("qCompany");
  const qMessage = document.getElementById("qMessage");
  const qTypeChips = document.getElementById("qTypeChips");
  const qBudgetChips = document.getElementById("qBudgetChips");
  const qStatus = document.getElementById("qStatus");
  const qMailto = document.getElementById("qMailto");

  function getSelectedValue(group, fallback) {
    const active = group?.querySelector(".chip-btn.is-selected");
    return active ? active.textContent.trim() : fallback;
  }

  function selectChipByIndex(group, index) {
    if (!group) return;
    const btns = Array.from(group.querySelectorAll(".chip-btn"));
    btns.forEach((btn, i) => {
      const match = i === index;
      btn.classList.toggle("is-selected", match);
      btn.setAttribute("aria-pressed", String(match));
    });
    syncMailtoHref();
  }

  function wireChips(group) {
    if (!group) return;
    group.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn");
      if (!btn) return;
      const btns = Array.from(group.querySelectorAll(".chip-btn"));
      const idx = btns.indexOf(btn);
      if (idx >= 0) selectChipByIndex(group, idx);
    });
  }

  wireChips(qTypeChips);
  wireChips(qBudgetChips);

  function buildMessageBody() {
    const name = (qName?.value || "").trim() || "—";
    const company = (qCompany?.value || "").trim() || L.waDefCompany;
    const type = getSelectedValue(qTypeChips, "Landing");
    const budget = getSelectedValue(qBudgetChips, "$300–600");
    const msg = (qMessage?.value || "").trim() || L.waDefMsg;

    return [
      L.waIntro,
      "",
      `${L.waName}: ${name}`,
      `${L.waCompany}: ${company}`,
      `${L.waType}: ${type}`,
      `${L.waBudget}: ${budget}`,
      `${L.waDetails}: ${msg}`,
    ].join("\n");
  }

  function buildWhatsAppURL() {
    return `${WA_BASE}?text=${encodeURIComponent(buildMessageBody())}`;
  }

  function buildMailtoURL() {
    const type = getSelectedValue(qTypeChips, "Web");
    const subject = `${L.mailSubject} — ${type}`;
    return `mailto:${MAIL_ADDR}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(buildMessageBody())}`;
  }

  function syncMailtoHref() {
    if (qMailto) qMailto.href = buildMailtoURL();
  }

  [qName, qCompany, qMessage].forEach((field) => {
    if (field) field.addEventListener("input", syncMailtoHref);
  });
  syncMailtoHref();

  document.querySelectorAll("[data-select-index]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.selectIndex || 0);
      selectChipByIndex(qTypeChips, idx);
      if (cotizarEl) cotizarEl.scrollIntoView({ behavior: reduceMQ.matches ? "auto" : "smooth" });
      setTimeout(() => qName?.focus({ preventScroll: true }), 450);
    });
  });

  function showStatus(msg, isError) {
    if (!qStatus) return;
    qStatus.hidden = false;
    qStatus.className = `form-status ${isError ? "form-status--error" : "form-status--ok"}`;
    qStatus.textContent = msg;
  }

  if (quoteForm) {
    quoteForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const nameVal = (qName?.value || "").trim();
      if (!nameVal) {
        showStatus(L.errName, true);
        qName?.focus();
        return;
      }

      const waUrl = buildWhatsAppURL();
      syncMailtoHref();
      showStatus(L.okStatus, false);
      window.open(waUrl, "_blank", "noopener,noreferrer");
    });
  }
})();
