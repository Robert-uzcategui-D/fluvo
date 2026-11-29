/* ==========================================================================
   FLUVO v5 — WebGL1 Liquid Ribbons Hero Backdrop
   ========================================================================== */

(() => {
  const hero = document.getElementById("top");
  const canvas = document.getElementById("heroRibbons");
  if (!hero || !canvas) return;

  const fallback = () => {
    hero.classList.add("no-webgl");
    canvas.remove();
  };

  let gl = null;
  try {
    gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
  } catch {
    gl = null;
  }

  if (!gl) {
    fallback();
    return;
  }

  const VERT = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const FRAG = `
    precision mediump float;
    varying vec2 v_uv;
    uniform vec2 u_res;
    uniform float u_time;
    uniform float u_scroll;
    uniform vec2 u_mouse;

    float ribbonBand(vec2 p, float yCenter, float amp, float freq, float phase, float width, float soft) {
      float wave = yCenter + amp * sin(p.x * freq + phase);
      float d = abs(p.y - wave);
      return 1.0 - smoothstep(width, width + soft, d);
    }

    void main() {
      float aspect = u_res.x / max(1.0, u_res.y);
      vec2 p = vec2((v_uv.x - 0.5) * aspect, v_uv.y - 0.5);

      float t = u_time * 0.22;
      vec2 m = (u_mouse - 0.5) * 0.08;
      float sy = u_scroll * 0.22;

      vec3 bg = vec3(0.9725, 0.9804, 0.9882);      // #F8FAFC
      vec3 orbCol = vec3(0.8588, 0.9176, 0.9961);  // #DBEAFE
      vec3 cLight = vec3(0.5765, 0.7725, 0.9922);  // #93C5FD
      vec3 cMid   = vec3(0.2314, 0.5098, 0.9647);  // #3B82F6
      vec3 cDeep  = vec3(0.0, 0.3216, 1.0);        // #0052FF

      vec3 col = bg;

      // Soft ambient #DBEAFE orbs
      vec2 orb1Pos = vec2(0.42 * aspect, 0.22 - sy * 0.6) + m * 0.4;
      vec2 orb2Pos = vec2(-0.34 * aspect, -0.26 - sy * 0.35) - m * 0.3;
      float orb1 = exp(-dot(p - orb1Pos, p - orb1Pos) * 2.1);
      float orb2 = exp(-dot(p - orb2Pos, p - orb2Pos) * 1.8);
      col = mix(col, orbCol, clamp(orb1 * 0.85 + orb2 * 0.7, 0.0, 0.9));

      // Three flowing liquid ribbons behind hero glass
      vec2 rp = p + vec2(0.0, sy) + m * 0.5;
      float r1 = ribbonBand(rp, -0.06 + rp.x * 0.14, 0.12, 2.2, t * 1.1, 0.045, 0.14);
      float r2 = ribbonBand(rp,  0.07 - rp.x * 0.10, 0.10, 2.7, -t * 0.9 + 1.8, 0.036, 0.11);
      float r3 = ribbonBand(rp, -0.19 + rp.x * 0.18, 0.09, 3.1, t * 0.8 + 3.4, 0.028, 0.09);

      // Right-side lens glow intensifies ribbons behind the glass phone
      float stageMask = smoothstep(-0.35, 0.55, v_uv.x);
      col = mix(col, cLight, r1 * (0.42 + 0.32 * stageMask));
      col = mix(col, cMid,   r2 * (0.36 + 0.38 * stageMask));
      col = mix(col, cDeep,  r3 * (0.30 + 0.42 * stageMask));

      // Subtle luminous highlight crest along ribbon 2
      float crest = ribbonBand(rp, 0.075 - rp.x * 0.10, 0.10, 2.7, -t * 0.9 + 1.8, 0.004, 0.032);
      col = mix(col, vec3(1.0), crest * 0.28 * stageMask);

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compile(type, src) {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) {
    fallback();
    return;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    fallback();
    return;
  }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const aPos = gl.getAttribLocation(prog, "a_pos");
  const uRes = gl.getUniformLocation(prog, "u_res");
  const uTime = gl.getUniformLocation(prog, "u_time");
  const uScroll = gl.getUniformLocation(prog, "u_scroll");
  const uMouse = gl.getUniformLocation(prog, "u_mouse");

  gl.useProgram(prog);
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  let w = 0;
  let h = 0;
  let mouseX = 0.5;
  let mouseY = 0.5;
  let targetMouseX = 0.5;
  let targetMouseY = 0.5;
  let scrollRatio = 0;
  let inView = true;
  let rafId = 0;
  const startTime = performance.now();

  const reduceMotionMQ = window.matchMedia("(prefers-reduced-motion: reduce)");

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const rect = hero.getBoundingClientRect();
    w = Math.max(1, Math.round(rect.width * dpr));
    h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  function renderFrame(now) {
    mouseX += (targetMouseX - mouseX) * 0.08;
    mouseY += (targetMouseY - mouseY) * 0.08;
    const elapsed = reduceMotionMQ.matches ? 2.4 : (now - startTime) * 0.001;

    gl.uniform2f(uRes, w, h);
    gl.uniform1f(uTime, elapsed);
    gl.uniform1f(uScroll, scrollRatio);
    gl.uniform2f(uMouse, mouseX, mouseY);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function tick(now) {
    rafId = 0;
    if (!inView || document.hidden) return;
    renderFrame(now);
    if (!reduceMotionMQ.matches) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function start() {
    if (rafId) return;
    resize();
    if (reduceMotionMQ.matches) {
      renderFrame(performance.now());
      return;
    }
    rafId = requestAnimationFrame(tick);
  }

  function stop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  window.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" || reduceMotionMQ.matches) return;
    targetMouseX = e.clientX / Math.max(1, window.innerWidth);
    targetMouseY = 1 - e.clientY / Math.max(1, window.innerHeight);
  }, { passive: true });

  window.addEventListener("scroll", () => {
    if (reduceMotionMQ.matches) {
      scrollRatio = 0;
      return;
    }
    const maxH = Math.max(1, hero.offsetHeight);
    scrollRatio = Math.max(0, Math.min(1.5, window.scrollY / maxH));
  }, { passive: true });

  window.addEventListener("resize", () => {
    resize();
    if (reduceMotionMQ.matches) renderFrame(performance.now());
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else if (inView) start();
  });

  if (reduceMotionMQ.addEventListener) {
    reduceMotionMQ.addEventListener("change", () => {
      stop();
      if (reduceMotionMQ.matches) {
        scrollRatio = 0;
        renderFrame(performance.now());
      } else if (inView) {
        start();
      }
    });
  }

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      if (inView && !document.hidden) start();
      else stop();
    }, { threshold: 0.01 });
    io.observe(hero);
  } else {
    start();
  }
})();
