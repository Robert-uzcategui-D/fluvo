/* ==========================================================================
   FLUVO v5 — Selector de Idiomas Dual (5 nativos + Google Translate 9 extra)
   ========================================================================== */

(() => {
  const NATIVE = ["es", "en", "pt", "fr", "de"];
  const EXTRA = ["it", "zh-CN", "ja", "ar", "ru", "ko", "nl", "tr", "hi"];
  const rawLang = (document.documentElement.lang || "es").slice(0, 2);
  const current = NATIVE.includes(rawLang) ? rawLang : "es";

  let gtLoaded = false;
  let pendingGtLang = null;

  function readGoogleTarget() {
    const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
    if (!match) return "";
    const parts = decodeURIComponent(match[1]).split("/");
    const target = parts[parts.length - 1] || "";
    return EXTRA.includes(target) ? target : "";
  }

  function clearGoogleCookie() {
    const past = "expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    document.cookie = `googtrans=; ${past}`;
    if (location.hostname) {
      document.cookie = `googtrans=; ${past}; domain=${location.hostname}`;
      document.cookie = `googtrans=; ${past}; domain=.${location.hostname}`;
    }
  }

  function setGoogleCookie(src, target) {
    const val = `/${src}/${target}`;
    document.cookie = `googtrans=${val}; path=/`;
    if (location.hostname && location.hostname !== "localhost" && !/^127\./.test(location.hostname)) {
      document.cookie = `googtrans=${val}; path=/; domain=.${location.hostname}`;
    }
  }

  function syncSelects(val) {
    document.querySelectorAll(".lang-select").forEach((sel) => {
      sel.value = val;
    });
  }

  window.googleTranslateElementInit = () => {
    if (!window.google || !window.google.translate || !window.google.translate.TranslateElement) return;
    new window.google.translate.TranslateElement({
      pageLanguage: current,
      autoDisplay: false,
    }, "google_translate_element");

    if (pendingGtLang) {
      const target = pendingGtLang;
      pendingGtLang = null;
      let tries = 0;
      const timer = setInterval(() => {
        const combo = document.querySelector(".goog-te-combo");
        tries++;
        if (combo) {
          combo.value = target;
          combo.dispatchEvent(new Event("change"));
          clearInterval(timer);
        } else if (tries >= 40) {
          clearInterval(timer);
        }
      }, 150);
    }
  };

  function triggerGoogleTranslate(targetLang) {
    setGoogleCookie(current, targetLang);
    pendingGtLang = targetLang;

    if (!document.getElementById("google_translate_element")) {
      const div = document.createElement("div");
      div.id = "google_translate_element";
      div.hidden = true;
      document.body.appendChild(div);
    }

    const combo = document.querySelector(".goog-te-combo");
    if (combo) {
      combo.value = targetLang;
      combo.dispatchEvent(new Event("change"));
      return;
    }

    if (!gtLoaded) {
      gtLoaded = true;
      const s = document.createElement("script");
      s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      s.async = true;
      s.onerror = () => {};
      document.head.appendChild(s);
    }
  }

  function handleSelectChange(value) {
    syncSelects(value);

    if (NATIVE.includes(value)) {
      const wasGoogle = document.documentElement.classList.contains("translated-ltr") ||
        document.documentElement.classList.contains("translated-rtl");
      clearGoogleCookie();
      try {
        localStorage.setItem("fluvo-lang", value);
      } catch {}

      if (value === current) {
        if (wasGoogle) location.reload();
        return;
      }

      const targetPath = value === "es" ? "/" : `/${value}/`;
      location.href = `${targetPath}${location.hash || ""}`;
      return;
    }

    if (EXTRA.includes(value)) {
      triggerGoogleTranslate(value);
    }
  }

  function init() {
    const selects = Array.from(document.querySelectorAll(".lang-select"));
    if (!selects.length) return;

    const gtTarget = readGoogleTarget();
    if (gtTarget) {
      syncSelects(gtTarget);
      triggerGoogleTranslate(gtTarget);
    } else {
      syncSelects(current);
    }

    selects.forEach((sel) => {
      sel.addEventListener("change", () => handleSelectChange(sel.value));
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
