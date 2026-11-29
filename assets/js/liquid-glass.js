/* ==========================================================================
   FLUVO v5 — Motor Liquid Glass Real (SVG Displacement + Specular Glint)
   ========================================================================== */

(() => {
  const MAX_REFRACT = 8;
  const DEBOUNCE_MS = 150;
  const SVG_NS = "http://www.w3.org/2000/svg";

  function supportsRealRefraction() {
    const ua = navigator.userAgent || "";
    const isChromium = /Chrome|Edg/.test(ua) && !/Firefox|FxiOS/.test(ua);
    const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isSafariOnly = /Safari/.test(ua) && !/Chrome|Edg/.test(ua);
    const hasMemory = typeof navigator.deviceMemory !== "number" || navigator.deviceMemory >= 4;
    const wideEnough = window.innerWidth >= 768;
    return isChromium && !isIOS && !isSafariOnly && hasMemory && wideEnough;
  }

  function buildDisplacementDataURL(w, h, radius, bevelMax = 22) {
    const cw = Math.max(2, Math.round(w));
    const ch = Math.max(2, Math.round(h));
    const hx = cw * 0.5;
    const hy = ch * 0.5;
    const r = Math.min(Math.max(0, radius), hx, hy);
    const bevel = Math.min(bevelMax, r > 0 ? r : bevelMax);

    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d", { willReadFrequently: false });
    if (!ctx) return "";

    const img = ctx.createImageData(cw, ch);
    const data = img.data;
    const bx = hx - r;
    const by = hy - r;

    for (let y = 0; y < ch; y++) {
      const dy = (y + 0.5) - hy;
      const ay = Math.abs(dy);
      const py = ay - by;
      const sy = dy >= 0 ? 1 : -1;

      for (let x = 0; x < cw; x++) {
        const dx = (x + 0.5) - hx;
        const ax = Math.abs(dx);
        const px = ax - bx;
        const sx = dx >= 0 ? 1 : -1;

        const idx = (y * cw + x) * 4;
        const qx = px > 0 ? px : 0;
        const qy = py > 0 ? py : 0;
        const cornerDist = Math.hypot(qx, qy);
        const sd = cornerDist + Math.min(Math.max(px, py), 0) - r;
        const distIn = -sd;

        if (distIn <= 0 || distIn >= bevel || bevel <= 0) {
          data[idx] = 128;
          data[idx + 1] = 128;
          data[idx + 2] = 128;
          data[idx + 3] = 255;
          continue;
        }

        let nx = 0;
        let ny = 0;
        if (cornerDist > 1e-4) {
          nx = (sx * qx) / cornerDist;
          ny = (sy * qy) / cornerDist;
        } else if (px > py) {
          nx = sx;
        } else {
          ny = sy;
        }

        const t = distIn / bevel;
        const mag = (1 - t) * (1 - t);

        data[idx] = Math.max(0, Math.min(255, Math.round(128 + nx * mag * 127)));
        data[idx + 1] = Math.max(0, Math.min(255, Math.round(128 + ny * mag * 127)));
        data[idx + 2] = 128;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL("image/png");
  }

  let defsSvg = null;
  const activeEls = [];
  const lastSize = new WeakMap();

  function ensureSvgDefs() {
    if (defsSvg) return defsSvg;
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "lg-svg-defs");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    const defs = document.createElementNS(SVG_NS, "defs");
    svg.appendChild(defs);
    document.body.appendChild(svg);
    defsSvg = defs;
    return defsSvg;
  }

  function clearRefraction(el) {
    el.style.backdropFilter = "";
    el.style.webkitBackdropFilter = "";
    el.removeAttribute("data-lg-active");
  }

  function applyFilterToElement(el, index) {
    const rect = el.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (w < 16 || h < 16) return;

    const cs = getComputedStyle(el);
    const rawRadius = parseFloat(cs.borderTopLeftRadius) || 20;
    const radius = Math.min(rawRadius, w * 0.5, h * 0.5);

    const prev = lastSize.get(el);
    if (prev && prev.w === w && prev.h === h && Math.abs(prev.r - radius) < 1) {
      return;
    }
    lastSize.set(el, { w, h, r: radius });

    const dataURL = buildDisplacementDataURL(w, h, radius);
    if (!dataURL) return;

    const defs = ensureSvgDefs();
    const filterId = `lg-${index}`;
    let filter = defs.querySelector(`#${filterId}`);
    if (!filter) {
      filter = document.createElementNS(SVG_NS, "filter");
      filter.setAttribute("id", filterId);
      filter.setAttribute("color-interpolation-filters", "sRGB");
      defs.appendChild(filter);
    }

    filter.setAttribute("x", "0");
    filter.setAttribute("y", "0");
    filter.setAttribute("width", String(w));
    filter.setAttribute("height", String(h));
    filter.setAttribute("filterUnits", "userSpaceOnUse");
    filter.setAttribute("primitiveUnits", "userSpaceOnUse");

    const strength = Number(el.dataset.lgStrength || 70);
    filter.innerHTML = "";

    const feImg = document.createElementNS(SVG_NS, "feImage");
    feImg.setAttribute("href", dataURL);
    feImg.setAttribute("x", "0");
    feImg.setAttribute("y", "0");
    feImg.setAttribute("width", String(w));
    feImg.setAttribute("height", String(h));
    feImg.setAttribute("preserveAspectRatio", "none");
    feImg.setAttribute("result", "map");

    const feDisp = document.createElementNS(SVG_NS, "feDisplacementMap");
    feDisp.setAttribute("in", "SourceGraphic");
    feDisp.setAttribute("in2", "map");
    feDisp.setAttribute("scale", String(strength));
    feDisp.setAttribute("xChannelSelector", "R");
    feDisp.setAttribute("yChannelSelector", "G");
    feDisp.setAttribute("result", "disp");

    const feSat = document.createElementNS(SVG_NS, "feColorMatrix");
    feSat.setAttribute("in", "disp");
    feSat.setAttribute("type", "saturate");
    feSat.setAttribute("values", "1.6");

    filter.appendChild(feImg);
    filter.appendChild(feDisp);
    filter.appendChild(feSat);

    const bf = `url(#${filterId}) blur(3px) saturate(170%)`;
    el.style.backdropFilter = bf;
    el.style.webkitBackdropFilter = bf;
    el.setAttribute("data-lg-active", "1");
  }

  function refreshAll() {
    if (!supportsRealRefraction()) {
      activeEls.forEach(clearRefraction);
      return;
    }
    activeEls.forEach((el, idx) => applyFilterToElement(el, idx));
  }

  function initSpecularGlint() {
    let pending = false;
    let lastEvt = null;

    document.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      lastEvt = e;
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        if (!lastEvt) return;
        const target = lastEvt.target && lastEvt.target.closest ? lastEvt.target.closest(".lg") : null;
        if (!target) return;
        const r = target.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const mx = Math.max(0, Math.min(100, ((lastEvt.clientX - r.left) / r.width) * 100));
        const my = Math.max(0, Math.min(100, ((lastEvt.clientY - r.top) / r.height) * 100));
        target.style.setProperty("--mx", `${mx.toFixed(1)}%`);
        target.style.setProperty("--my", `${my.toFixed(1)}%`);
      });
    }, { passive: true });
  }

  function init() {
    initSpecularGlint();

    const candidates = Array.from(document.querySelectorAll("[data-lg]")).slice(0, MAX_REFRACT);
    if (!candidates.length) return;
    activeEls.push(...candidates);

    let timer = null;
    const scheduleRefresh = () => {
      clearTimeout(timer);
      timer = setTimeout(refreshAll, DEBOUNCE_MS);
    };

    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(scheduleRefresh);
      activeEls.forEach((el) => ro.observe(el));
    }
    window.addEventListener("resize", scheduleRefresh, { passive: true });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(refreshAll);
    }
    refreshAll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
